import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth-session';
import { supabaseAdmin } from '@/lib/supabase';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let query = supabaseAdmin
    .from('mitra_payments')
    .select('*, users:mitra_id(name, email)')
    .order('created_at', { ascending: false });

  if (user.role === 'mitra') {
    query = query.eq('mitra_id', user.id);
  } else if (user.role !== 'shop_admin' && user.role !== 'master_admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const payments = data || [];
  const total_confirmed = payments
    .filter((p) => p.status === 'confirmed')
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const total_pending = payments
    .filter((p) => p.status === 'pending')
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  return NextResponse.json({
    summary: {
      total_confirmed,
      total_pending,
      count: payments.length,
    },
    payments,
  });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role !== 'mitra') {
    return NextResponse.json({ error: 'Forbidden: khusus Mitra' }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const amount = Number(body?.amount || 0);
  const proof_url = String(body?.proof_url || '').trim();
  const request_id = body?.request_id ? Number(body.request_id) : null;
  const note = body?.note ? String(body.note).trim() : null;

  if (amount <= 0) {
    return NextResponse.json({ error: 'Nominal bayar wajib > 0' }, { status: 400 });
  }
  if (!proof_url) {
    return NextResponse.json({ error: 'Bukti pembayaran wajib dilampirkan' }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from('mitra_payments')
    .insert({
      mitra_id: user.id,
      request_id,
      amount,
      proof_url,
      note,
      status: 'pending',
    })
    .select('*')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, payment: data }, { status: 201 });
}