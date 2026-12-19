import { NextRequest, NextResponse } from 'next/server';
import { authenticateNode } from '@/lib/auth-node';
import { supabaseAdmin } from '@/lib/supabase';
import { detectAnomalyMAD, recordSecurityLog } from '@/lib/wids-engine';

const MAC_REGEX = /^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/;
const sanitizeMac = (m?: string) => {
  if (!m) return 'NONE';
  if (['NONE', 'UNKNOWN', 'SCANNER'].includes(m)) return m;
  return MAC_REGEX.test(m) ? m.toUpperCase() : 'UNKNOWN';
};

export async function POST(req: NextRequest) {
  const node = await authenticateNode(req);
  if (!node) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 422 });
  }

  const wave = Number(body.wave ?? 0);
  const threshold = Number(body.threshold ?? node.csi_threshold ?? 3.87);
  const detected = Boolean(body.detected);
  const pps = Math.max(0, Math.floor(Number(body.pps ?? 0)));
  const gateway_rtt = Math.max(0, Number(body.gateway_rtt ?? 0));
  const packet_loss = Math.min(100, Math.max(0, Number(body.packet_loss ?? 0)));
  const upload_kbps = Math.max(0, Number(body.upload_kbps ?? 0));
  const deauth_pps = Math.max(0, Math.floor(Number(body.deauth_pps ?? 0)));
  const beacon_pps = Math.max(0, Math.floor(Number(body.beacon_pps ?? 0)));
  const probe_pps = Math.max(0, Math.floor(Number(body.probe_pps ?? 0)));
  const rogue_ap_count = Math.max(0, Math.floor(Number(body.rogue_ap_count ?? 0)));
  const rogue_bssid = sanitizeMac(body.rogue_bssid as string);
  const attacker_mac = sanitizeMac(body.attacker_mac as string);

  // Simpan hasil cek server target jika ESP32 mengirim field "checks"
  if (Array.isArray(body.checks)) {
    for (const c of body.checks) {
      const serverId = Number(c?.id);
      const ok = Boolean(c?.ok);
      const ms = Math.max(0, Math.floor(Number(c?.ms ?? 0)));
      if (!serverId) continue;

      await supabaseAdmin.from('server_checks').insert({
        server_id: serverId,
        node_id: node.id,
        ok,
        latency_ms: ms,
      });

      await supabaseAdmin
        .from('servers')
        .update({
          status: ok ? 'UP' : 'DOWN',
          last_latency_ms: ms,
        })
        .eq('id', serverId)
        .eq('node_id', node.id);
    }
  }

  // Hitung skor anomali adaptif (Median + MAD)
  const anomalyScore = await detectAnomalyMAD(
    node.id,
    node.name,
    { pps, gateway_rtt, packet_loss, deauth_pps, beacon_pps, probe_pps, rogue_ap_count },
    attacker_mac
  );

  // Simpan telemetri ke wifi_waves
  await supabaseAdmin.from('wifi_waves').insert({
    node_id: node.id,
    wave,
    threshold,
    detected,
    pps,
    gateway_rtt,
    packet_loss,
    upload_kbps,
    deauth_pps,
    beacon_pps,
    probe_pps,
    rogue_ap_count,
    rogue_bssid,
    attacker_mac,
    anomaly_score: anomalyScore,
  });

  // Aturan Ambang (Threshold Rules)
  const dosLimit = Number(node.dos_limit ?? 15);

  if (detected) {
    await recordSecurityLog({
      nodeId: node.id,
      nodeName: node.name,
      category: 'CSI_MOTION',
      severity: 'WARNING',
      metricValue: `ΔA=${wave.toFixed(2)} / τ=${threshold.toFixed(2)}`,
      details: 'Gangguan amplitudo gelombang CSI melewati ambang batas',
      cooldownSec: 5,
    });
  }
  if (deauth_pps >= dosLimit) {
    await recordSecurityLog({
      nodeId: node.id,
      nodeName: node.name,
      category: 'DEAUTH_FLOOD',
      severity: 'CRITICAL',
      metricValue: `${deauth_pps} pkt/s`,
      sourceMac: attacker_mac,
      details: `Serangan Deauth/Disassoc Flood terdeteksi (batas ${dosLimit} pkt/s)`,
      cooldownSec: 5,
    });
  }
  if (rogue_ap_count > 0) {
    await recordSecurityLog({
      nodeId: node.id,
      nodeName: node.name,
      category: 'EVIL_TWIN_AP',
      severity: 'CRITICAL',
      metricValue: `${rogue_ap_count} rogue AP`,
      sourceMac: rogue_bssid,
      details: 'Terdeteksi Evil Twin AP (SSID sama, BSSID berbeda)',
      cooldownSec: 10,
    });
  }
  if (probe_pps >= 2 * dosLimit) {
    await recordSecurityLog({
      nodeId: node.id,
      nodeName: node.name,
      category: 'PROBE_FLOOD',
      severity: 'WARNING',
      metricValue: `${probe_pps} pkt/s`,
      sourceMac: attacker_mac,
      details: `Probe request flood terdeteksi (batas ${2 * dosLimit} pkt/s)`,
      cooldownSec: 8,
    });
  }
  if (packet_loss >= 25) {
    await recordSecurityLog({
      nodeId: node.id,
      nodeName: node.name,
      category: 'LINK_DEGRADATION',
      severity: 'WARNING',
      metricValue: `${packet_loss.toFixed(1)}%`,
      details: 'Degradasi tautan nirkabel (packet loss >= 25%)',
      cooldownSec: 10,
    });
  }

  // Balasan JSON sesuai ekspektasi kode ESP32
  return NextResponse.json({
    ok: true,
    csi_threshold: Number(node.csi_threshold ?? 3.87),
    anomaly_score: anomalyScore,
  });
}