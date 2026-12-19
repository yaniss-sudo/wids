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

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!['master_admin', 'viewer'].includes(user.role)) {
    return NextResponse.json({ error: 'Forbidden: khusus Master Admin atau Viewer AXEN' }, { status: 403 });
  }

  const { data, error } = await supabaseAdmin
    .from('nodes')
    .select('*')
    .order('id');

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ nodes: data || [] });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role !== 'master_admin') {
    return NextResponse.json({ error: 'Forbidden: khusus Master Admin AXEN' }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const name = String(body?.name || '').trim();
  const location = body?.location ? String(body.location).trim() : null;
  const floor_plan_x = typeof body?.floor_plan_x === 'number' ? body.floor_plan_x : null;
  const floor_plan_y = typeof body?.floor_plan_y === 'number' ? body.floor_plan_y : null;

  if (!name) {
    return NextResponse.json({ error: 'Nama node wajib diisi' }, { status: 400 });
  }

  // Generate token otomatis dengan format wids_... (sama seperti di ESP32)
  const api_token = body?.api_token ? String(body.api_token).trim() : generateNodeToken();
  const token_hash = hashToken(api_token);

  const { data, error } = await supabaseAdmin
    .from('nodes')
    .insert({
      name,
      location,
      floor_plan_x,
      floor_plan_y,
      api_token,
      token_hash,
    })
    .select('*')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, node: data }, { status: 201 });
}