import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth-session';
import { supabaseAdmin } from '@/lib/supabase';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let query = supabaseAdmin
    .from('voucher_requests')
    .select('*, users(name, email), packages(name, price)')
    .order('created_at', { ascending: false });

  if (user.role === 'mitra') {
    query = query.eq('mitra_id', user.id);
  } else if (user.role !== 'master_admin' && user.role !== 'shop_admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ requests: data || [] });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role !== 'mitra') {
    return NextResponse.json({ error: 'Forbidden: khusus Mitra' }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const package_id = body?.package_id ? Number(body.package_id) : null;
  const duration_minutes = Number(body?.duration_minutes || 60);
  const quantity = Math.min(Math.max(Number(body?.quantity || 1), 1), 100);
  const note = body?.note ? String(body.note).trim() : null;

  if (duration_minutes <= 0) {
    return NextResponse.json({ error: 'Durasi wajib > 0 menit' }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from('voucher_requests')
    .insert({
      mitra_id: user.id,
      package_id,
      duration_minutes,
      quantity,
      note,
      status: 'pending',
    })
    .select('*')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, request: data }, { status: 201 });
}