import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth-session';
import { supabaseAdmin } from '@/lib/supabase';

export async function GET() {
  const { data, error } = await supabaseAdmin
    .from('packages')
    .select('*')
    .order('duration_minutes');

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ packages: data || [] });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role !== 'shop_admin' && user.role !== 'master_admin') {
    return NextResponse.json({ error: 'Forbidden: khusus Pengelola / Master Admin' }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const name = String(body?.name || '').trim();
  const duration_minutes = Number(body?.duration_minutes || 0);
  const price = Number(body?.price || 0);

  if (!name || duration_minutes <= 0) {
    return NextResponse.json({ error: 'Nama dan durasi (> 0 menit) wajib diisi' }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from('packages')
    .insert({
      name,
      duration_minutes,
      price,
      is_active: body?.is_active !== false,
      created_by: user.id,
    })
    .select('*')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, package: data }, { status: 201 });
}