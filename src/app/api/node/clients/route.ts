import { NextRequest, NextResponse } from 'next/server';
import { authenticateNode } from '@/lib/auth-node';
import { supabaseAdmin } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  const node = await authenticateNode(req);
  if (!node) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid JSON' }, { status: 422 });

  const now = new Date().toISOString();

  // Upsert klien yang sedang terhubung
  if (Array.isArray(body.clients)) {
    for (const c of body.clients) {
      const mac = String(c?.m || '').toUpperCase();
      if (!mac) continue;

      await supabaseAdmin.from('node_devices').upsert(
        {
          node_id: node.id,
          mac_address: mac,
          rssi: Number(c?.r ?? 0),
          last_seen_at: now,
        },
        { onConflict: 'node_id,mac_address' }
      );
    }
  }

  // Update counter perangkat yang ditolak
  if (Array.isArray(body.denied)) {
    for (const d of body.denied) {
      const mac = String(d?.m || '').toUpperCase();
      const n = Number(d?.n ?? 1);
      if (!mac) continue;

      const { data: existing } = await supabaseAdmin
        .from('node_devices')
        .select('id, denied_count')
        .eq('node_id', node.id)
        .eq('mac_address', mac)
        .single();

      if (existing) {
        await supabaseAdmin
          .from('node_devices')
          .update({ denied_count: (existing.denied_count || 0) + n, last_seen_at: now })
          .eq('id', existing.id);
      } else {
        await supabaseAdmin.from('node_devices').insert({
          node_id: node.id,
          mac_address: mac,
          status: 'pending',
          denied_count: n,
          last_seen_at: now,
        });
      }
    }
  }

  return NextResponse.json({ ok: true });
}