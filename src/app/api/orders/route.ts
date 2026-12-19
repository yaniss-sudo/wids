import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth-session';
import { supabaseAdmin } from '@/lib/supabase';
import crypto from 'crypto';

function genCode(len: number) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from(crypto.randomBytes(len))
    .map((b) => chars[b % chars.length])
    .join('');
}

// GET /api/orders
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('code')?.trim().toUpperCase();
  const status = req.nextUrl.searchParams.get('status');

  // Akses publik (client) hanya untuk cek 1 pesanan spesifik lewat kode order
  if (code) {
    const { data, error } = await supabaseAdmin
      .from('orders')
      .select('*, packages(name, duration_minutes, price)')
      .eq('order_code', code)
      .single();

    if (error || !data) return NextResponse.json([]);
    return NextResponse.json([data]);
  }

  // Daftar semua pesanan wajib login sebagai master_admin, shop_admin, mitra, atau viewer
  const user = await getSessionUser();
  if (!user || !['master_admin', 'shop_admin', 'mitra', 'viewer'].includes(user.role)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let query = supabaseAdmin
    .from('orders')
    .select('*, packages(name, duration_minutes, price)')
    .order('created_at', { ascending: false });

  if (user.role === 'mitra') {
    query = query.eq('mitra_id', user.id);
  }
  if (status && status !== 'all') {
    query = query.eq('status', status);
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data || []);
}

// POST /api/orders (publik / client buat pesanan)
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const packageId = Number(body?.package_id);
  const customerName = String(body?.customer_name || '').trim();
  const whatsapp = String(body?.whatsapp || '').trim();
  const mitraId = body?.mitra_id ? Number(body.mitra_id) : null;

  if (!packageId || !customerName || !whatsapp) {
    return NextResponse.json({ error: 'Data pesanan tidak lengkap' }, { status: 400 });
  }

  const { data: pkg } = await supabaseAdmin
    .from('packages')
    .select('*')
    .eq('id', packageId)
    .single();

  if (!pkg) {
    return NextResponse.json({ error: 'Paket tidak ditemukan' }, { status: 404 });
  }

  const orderCode = genCode(12);
  const { data: order, error } = await supabaseAdmin
    .from('orders')
    .insert({
      order_code: orderCode,
      package_id: pkg.id,
      mitra_id: mitraId,
      customer_name: customerName,
      whatsapp,
      amount: pkg.price,
      status: 'pending',
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(order, { status: 201 });
}

// PATCH /api/orders (verifikasi lunas / tolak -> khusus master_admin & shop_admin)
export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!['master_admin', 'shop_admin'].includes(user.role)) {
    return NextResponse.json(
      { error: 'Forbidden: hanya Master Admin AXEN atau Admin Toko' },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const orderId = Number(body?.id);
  const action = body?.action as 'pay' | 'reject';

  if (!orderId || !['pay', 'reject'].includes(action)) {
    return NextResponse.json({ error: 'Parameter tidak valid' }, { status: 400 });
  }

  const { data: order } = await supabaseAdmin
    .from('orders')
    .select('*, packages(duration_minutes)')
    .eq('id', orderId)
    .single();

  if (!order) {
    return NextResponse.json({ error: 'Pesanan tidak ditemukan' }, { status: 404 });
  }

  if (action === 'reject') {
    await supabaseAdmin.from('orders').update({ status: 'rejected' }).eq('id', orderId);
    return NextResponse.json({ ok: true, status: 'rejected' });
  }

  // Idempoten: kalau sudah lunas, jangan terbitkan voucher ganda
  if (order.status === 'paid' && order.voucher_code) {
    return NextResponse.json({
      ok: true,
      status: 'paid',
      voucher_code: order.voucher_code,
    });
  }

  const voucherCode = genCode(6);
  const durationMinutes = order.packages?.duration_minutes || 60;

  await supabaseAdmin.from('vouchers').insert({
    code: voucherCode,
    package_id: order.package_id,
    order_id: order.id,
    mitra_id: order.mitra_id,
    duration_minutes: durationMinutes,
    status: 'available',
  });

  await supabaseAdmin
    .from('orders')
    .update({ status: 'paid', voucher_code: voucherCode })
    .eq('id', orderId);

  return NextResponse.json({ ok: true, status: 'paid', voucher_code: voucherCode });
}