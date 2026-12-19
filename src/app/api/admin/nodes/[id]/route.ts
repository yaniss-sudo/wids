import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth-session';
import { supabaseAdmin } from '@/lib/supabase';

function generateNodeToken() {
  return `wids_${crypto.randomBytes(24).toString('hex')}`;
}

function hashToken(token: string) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role !== 'master_admin') {
    return NextResponse.json({ error: 'Forbidden: khusus Master Admin AXEN' }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const updates: Record<string, unknown> = {};

  if (typeof body?.name === 'string' && body.name.trim()) {
    updates.name = body.name.trim();
  }
  if (body?.location !== undefined) {
    updates.location = body.location ? String(body.location).trim() : null;
  }
  if (typeof body?.floor_plan_x === 'number') {
    updates.floor_plan_x = body.floor_plan_x;
  }
  if (typeof body?.floor_plan_y === 'number') {
    updates.floor_plan_y = body.floor_plan_y;
  }

  // Ganti token: kirim { rotate_token: true } untuk acak baru, atau { api_token: "..." }
  if (body?.rotate_token === true) {
    const newToken = generateNodeToken();
    updates.api_token = newToken;
    updates.token_hash = hashToken(newToken);
  } else if (typeof body?.api_token === 'string' && body.api_token.trim()) {
    const newToken = body.api_token.trim();
    updates.api_token = newToken;
    updates.token_hash = hashToken(newToken);
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: 'Tidak ada data yang diubah' }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from('nodes')
    .update(updates)
    .eq('id', id)
    .select('*')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, node: data });
}