import { NextRequest, NextResponse } from 'next/server';
import { authenticateNode } from '@/lib/auth-node';
import { supabaseAdmin } from '@/lib/supabase';

export async function GET(req: NextRequest) {
  const node = await authenticateNode(req);
  if (!node) return new NextResponse('Unauthorized', { status: 401 });

  const { data: servers } = await supabaseAdmin
    .from('servers')
    .select('id, type, host, port')
    .eq('node_id', node.id)
    .eq('enabled', true);

  const lines = (servers || []).map(
    (s) => `${s.id}|${s.type}|${s.host}|${s.port || 80}`
  );

  return new NextResponse(lines.join('\n'), {
    status: 200,
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}