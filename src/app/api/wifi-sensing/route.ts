import { NextRequest, NextResponse } from 'next/server';
import { authenticateNode } from '@/lib/auth-node';
import { supabaseAdmin } from '@/lib/supabase';

const MAC_REGEX = /^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/;
const sanitizeMac = (m?: string) => {
  if (!m) return 'NONE';
  if (['NONE', 'UNKNOWN', 'SCANNER'].includes(m)) return m;
  return MAC_REGEX.test(m) ? m.toUpperCase() : 'UNKNOWN';
};

async function recordLog(params: {
  nodeId: number;
  category: string;
  severity: 'WARNING' | 'CRITICAL';
  metricValue: string;
  sourceMac?: string;
  details: string;
  cooldownSec: number;
}) {
  const sinceIso = new Date(Date.now() - params.cooldownSec * 1000).toISOString();
  const { data: recent } = await supabaseAdmin
    .from('security_logs')
    .select('id')
    .eq('node_id', params.nodeId)
    .eq('category', params.category)
    .gte('created_at', sinceIso)
    .limit(1);

  if (recent && recent.length > 0) return;

  await supabaseAdmin.from('security_logs').insert({
    node_id: params.nodeId,
    category: params.category,
    severity: params.severity,
    metric_value: params.metricValue,
    source_mac: params.sourceMac || 'NONE',
    details: params.details,
    status: 'OPEN',
  });
}

export async function POST(req: NextRequest) {
  const node = await authenticateNode(req);
  if (!node) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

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
        .update({ status: ok ? 'UP' : 'DOWN', last_latency_ms: ms })
        .eq('id', serverId)
        .eq('node_id', node.id);
    }
  }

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
  });

  const dosLimit = Number(node.dos_limit ?? 15);
  if (detected) {
    await recordLog({
      nodeId: node.id,
      category: 'CSI_MOTION',
      severity: 'WARNING',
      metricValue: `ΔA=${wave.toFixed(2)} / τ=${threshold.toFixed(2)}`,
      details: 'Gangguan amplitudo gelombang CSI melewati ambang batas',
      cooldownSec: 5,
    });
  }
  if (deauth_pps >= dosLimit) {
    await recordLog({
      nodeId: node.id,
      category: 'DEAUTH_FLOOD',
      severity: 'CRITICAL',
      metricValue: `${deauth_pps} pkt/s`,
      sourceMac: attacker_mac,
      details: `Deauth/Disassoc Flood (batas ${dosLimit} pkt/s)`,
      cooldownSec: 5,
    });
  }
  if (rogue_ap_count > 0) {
    await recordLog({
      nodeId: node.id,
      category: 'EVIL_TWIN_AP',
      severity: 'CRITICAL',
      metricValue: `${rogue_ap_count} rogue AP`,
      sourceMac: rogue_bssid,
      details: 'Evil Twin AP terdeteksi',
      cooldownSec: 10,
    });
  }
  if (probe_pps >= 2 * dosLimit) {
    await recordLog({
      nodeId: node.id,
      category: 'PROBE_FLOOD',
      severity: 'WARNING',
      metricValue: `${probe_pps} pkt/s`,
      sourceMac: attacker_mac,
      details: `Probe request flood (batas ${2 * dosLimit} pkt/s)`,
      cooldownSec: 8,
    });
  }
  if (packet_loss >= 25) {
    await recordLog({
      nodeId: node.id,
      category: 'LINK_DEGRADATION',
      severity: 'WARNING',
      metricValue: `${packet_loss.toFixed(1)}%`,
      details: 'Packet loss >= 25%',
      cooldownSec: 10,
    });
  }

  return NextResponse.json({
    ok: true,
    csi_threshold: Number(node.csi_threshold ?? 3.87),
  });
}