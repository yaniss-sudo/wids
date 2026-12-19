import { NextRequest, NextResponse } from 'next/server';
import { authenticateNode } from '@/lib/auth-node';
import { supabaseAdmin } from '@/lib/supabase';

export async function GET(req: NextRequest) {
  const node = await authenticateNode(req);
  if (!node) return new NextResponse('Unauthorized', { status: 401 });

  const { data: devices } = await supabaseAdmin
    .from('node_devices')
    .select('mac_address, status')
    .eq('node_id', node.id);

  const lines: string[] = [
    `M|${node.policy_mode || 'allowlist'}|${node.policy_max_clients || 4}`,
  ];

  for (const d of devices || []) {
    if (d.status === 'allowed') lines.push(`A|${d.mac_address}`);
    else if (d.status === 'blocked') lines.push(`B|${d.mac_address}`);
  }

  return new NextResponse(lines.join('\n'), {
    status: 200,
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}