import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth-session';
import { supabaseAdmin } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'master_admin') {
    return NextResponse.json(
      { error: 'Forbidden: khusus Master Admin AXEN' },
      { status: 403 }
    );
  }

  const [nodesRes, logsRes, wavesRes, vouchersRes, devicesRes] = await Promise.all([
    supabaseAdmin.from('nodes').select('*').order('id'),
    supabaseAdmin
      .from('security_logs')
      .select('*, nodes(name)')
      .order('created_at', { ascending: false })
      .limit(50),
    supabaseAdmin
      .from('wifi_waves')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(30),
    supabaseAdmin
      .from('vouchers')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50),
    supabaseAdmin
      .from('node_devices')
      .select('*')
      .order('last_seen_at', { ascending: false }),
  ]);

  return NextResponse.json({
    nodes: nodesRes.data || [],
    logs: logsRes.data || [],
    waves: wavesRes.data || [],
    vouchers: vouchersRes.data || [],
    devices: devicesRes.data || [],
  });
}