import { supabaseAdmin } from './supabase';

// --- 1. Telegram Notifier ---
export async function sendTelegram(text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;

  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text }), // teks biasa tanpa parse_mode
      signal: AbortSignal.timeout(5000),
    });
  } catch (err) {
    console.error('[Telegram] gagal kirim:', err);
  }
}

// --- 2. Log + Cooldown + Korelasi Lintas Node (30 detik) ---
export async function recordSecurityLog(params: {
  nodeId: number;
  nodeName: string;
  category: string;
  severity: 'WARNING' | 'CRITICAL';
  metricValue: string;
  sourceMac?: string | null;
  details: string;
  cooldownSec: number;
}) {
  const sinceIso = new Date(Date.now() - params.cooldownSec * 1000).toISOString();

  // Cek cooldown per node per kategori
  const { data: recent } = await supabaseAdmin
    .from('security_logs')
    .select('id')
    .eq('node_id', params.nodeId)
    .eq('category', params.category)
    .gte('created_at', sinceIso)
    .limit(1);

  if (recent && recent.length > 0) return null;

  // Korelasi insiden: kategori sama di >= 2 node dalam 30 detik
  const window30s = new Date(Date.now() - 30_000).toISOString();
  const { data: otherLogs } = await supabaseAdmin
    .from('security_logs')
    .select('id, node_id, incident_id')
    .eq('category', params.category)
    .neq('node_id', params.nodeId)
    .gte('created_at', window30s);

  let incidentId: number | null = null;
  if (otherLogs && otherLogs.length > 0) {
    const existingInc = otherLogs.find((l) => l.incident_id !== null);
    const affectedNodes = Array.from(
      new Set([params.nodeId, ...otherLogs.map((l) => l.node_id)])
    );

    if (existingInc) {
      incidentId = existingInc.incident_id;
      await supabaseAdmin
        .from('incidents')
        .update({
          node_ids: affectedNodes,
          event_count: affectedNodes.length,
          last_event_at: new Date().toISOString(),
        })
        .eq('id', incidentId);
    } else {
      const { data: newInc } = await supabaseAdmin
        .from('incidents')
        .insert({
          category: params.category,
          severity: params.severity,
          source: params.sourceMac || 'UNKNOWN',
          node_ids: affectedNodes,
          event_count: affectedNodes.length,
          status: 'OPEN',
        })
        .select('id')
        .single();
      incidentId = newInc?.id ?? null;
    }
  }

  const { data: log } = await supabaseAdmin
    .from('security_logs')
    .insert({
      node_id: params.nodeId,
      incident_id: incidentId,
      category: params.category,
      severity: params.severity,
      metric_value: params.metricValue,
      source_mac: params.sourceMac || 'NONE',
      details: params.details,
      status: 'OPEN',
    })
    .select()
    .single();

  // Kirim Telegram jika sesuai TELEGRAM_MIN_SEVERITY
  const minSev = process.env.TELEGRAM_MIN_SEVERITY || 'WARNING';
  const shouldNotify =
    params.severity === 'CRITICAL' || (minSev === 'WARNING' && params.severity === 'WARNING');

  if (shouldNotify) {
    const msg = [
      `[${params.severity}] ${params.category}`,
      `Node: ${params.nodeName}`,
      `Metrik: ${params.metricValue}`,
      `Detail: ${params.details}`,
      params.sourceMac && params.sourceMac !== 'NONE' ? `Sumber: ${params.sourceMac}` : '',
      incidentId ? `Terkorelasi Lintas Node (Incident #${incidentId})` : '',
    ]
      .filter(Boolean)
      .join('\n');

    await sendTelegram(msg);
  }

  return log;
}

// --- 3. Anomaly Detector (Median + MAD) ---
function median(arr: number[]): number {
  const s = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 !== 0 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export async function detectAnomalyMAD(
  nodeId: number,
  nodeName: string,
  current: {
    pps: number;
    gateway_rtt: number;
    packet_loss: number;
    deauth_pps: number;
    beacon_pps: number;
    probe_pps: number;
    rogue_ap_count: number;
  },
  sourceMac?: string | null
): Promise<number> {
  // Ambil 500 sampel terakhir
  const { data: rows } = await supabaseAdmin
    .from('wifi_waves')
    .select('pps, gateway_rtt, packet_loss, deauth_pps, beacon_pps, probe_pps, rogue_ap_count, anomaly_score')
    .eq('node_id', nodeId)
    .order('created_at', { ascending: false })
    .limit(500);

  if (!rows || rows.length < 65) return 0; // butuh min 60 baseline + 5 terbaru

  const recent5 = rows.slice(0, 5);
  const baseline = rows.slice(5).filter((r) => (r.anomaly_score || 0) < 4);
  if (baseline.length < 60) return 0;

  const features: Array<{
    key: keyof typeof current;
    label: string;
    minScale: number;
    forceCritical?: boolean;
  }> = [
    { key: 'pps', label: 'Laju paket CSI', minScale: 10 },
    { key: 'gateway_rtt', label: 'RTT gateway', minScale: 3 },
    { key: 'packet_loss', label: 'Packet loss', minScale: 5 },
    { key: 'deauth_pps', label: 'Deauth/Disassoc', minScale: 2, forceCritical: true },
    { key: 'beacon_pps', label: 'Beacon', minScale: 4 },
    { key: 'probe_pps', label: 'Probe', minScale: 4 },
    { key: 'rogue_ap_count', label: 'Rogue AP', minScale: 1, forceCritical: true },
  ];

  let maxZ = 0;

  for (const f of features) {
    const baseVals = baseline.map((r) => Number(r[f.key] || 0));
    const m = median(baseVals);
    const mad = median(baseVals.map((v) => Math.abs(v - m)));
    const scale = Math.max(1.4826 * mad, f.minScale);

    const valNow = Number(current[f.key] || 0);
    const zNow = (valNow - m) / scale;
    if (zNow > maxZ) maxZ = zNow;

    if (zNow >= 4) {
      // Minimal 3 dari 5 sampel terakhir juga melewati ambang z >= 4
      const hits = recent5.filter((r) => (Number(r[f.key] || 0) - m) / scale >= 4).length;
      if (hits >= 3) {
        const severity: 'WARNING' | 'CRITICAL' =
          zNow >= 8 || f.forceCritical ? 'CRITICAL' : 'WARNING';

        await recordSecurityLog({
          nodeId,
          nodeName,
          category: 'AI_ANOMALY',
          severity,
          metricValue: `${f.label}=${valNow} (normal≈${m.toFixed(0)}, z=${zNow.toFixed(1)})`,
          sourceMac,
          details: `Detektor anomali adaptif: ${f.label} menyimpang dari baseline (z=${zNow.toFixed(1)}, minimal 3 dari 5 sampel terakhir)`,
          cooldownSec: 15,
        });
      }
    }
  }

  return Number(maxZ.toFixed(1));
}