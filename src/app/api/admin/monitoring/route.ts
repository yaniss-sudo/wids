import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth-session';
import { supabaseAdmin } from '@/lib/supabase';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!['master_admin', 'viewer'].includes(user.role)) {
    return NextResponse.json({ error: 'Forbidden: khusus Master Admin atau Viewer AXEN' }, { status: 403 });
  }

  const [nodesRes, wavesRes, logsRes] = await Promise.all([
    supabaseAdmin.from('nodes').select('id, name, location, floor_plan_x, floor_plan_y').order('id'),
    supabaseAdmin.from('wifi_waves').select('*').order('created_at', { ascending: false }).limit(200),
    supabaseAdmin.from('security_logs').select('*, nodes(name)').order('created_at', { ascending: false }).limit(100),
  ]);

  const nodes = nodesRes.data || [];
  const waves = wavesRes.data || [];
  const logs = logsRes.data || [];

  // Gabungkan metrik kecepatan & serangan terbaru ke masing-masing node
  const node_metrics = nodes.map((node) => {
    const latestWave = waves.find((w) => w.node_id === node.id) || null;
    const nodeLogs = logs.filter((l) => l.node_id === node.id);

    return {
      node_id: node.id,
      name: node.name,
      location: node.location ?? null,
      online: latestWave
        ? Date.now() - new Date(latestWave.created_at).getTime() < 30_000
        : false,
      network: latestWave
        ? {
            upload_kbps: latestWave.upload_kbps ?? 0,
            gateway_rtt: latestWave.gateway_rtt ?? 0,
            packet_loss: latestWave.packet_loss ?? 0,
            pps: latestWave.pps ?? 0,
            updated_at: latestWave.created_at,
          }
        : null,
      attack: latestWave
        ? {
            deauth_pps: latestWave.deauth_pps ?? 0,
            beacon_pps: latestWave.beacon_pps ?? 0,
            probe_pps: latestWave.probe_pps ?? 0,
            rogue_ap_count: latestWave.rogue_ap_count ?? 0,
            rogue_bssid: latestWave.rogue_bssid ?? 'NONE',
            attacker_mac: latestWave.attacker_mac ?? 'NONE',
          }
        : null,
      recent_incidents: nodeLogs.slice(0, 10),
    };
  });

  return NextResponse.json({
    node_metrics,
    security_logs: logs,
  });
}