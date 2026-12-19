import { NextRequest, NextResponse } from 'next/server';
import { authenticateNode } from '@/lib/auth-node';
import { supabaseAdmin } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  const node = await authenticateNode(req);
  if (!node) return NextResponse.json({ authorized: false, message: 'Token node tidak valid.' }, { status: 401 });

  const body = await req.json().catch(() => null);
  const code = String(body?.code || '').trim().toUpperCase();
  const mac = String(body?.mac_address || '').trim().toUpperCase();

  if (!code || !mac) {
    return NextResponse.json({ authorized: false, message: 'Kode voucher dan MAC wajib diisi.' }, { status: 400 });
  }

  const { data: voucher } = await supabaseAdmin
    .from('vouchers')
    .select('*')
    .eq('code', code)
    .single();

  if (!voucher) {
    return NextResponse.json({ authorized: false, message: 'Kode voucher tidak ditemukan.' }, { status: 404 });
  }

  if (voucher.status === 'expired' || voucher.status === 'revoked') {
    return NextResponse.json({ authorized: false, message: 'Voucher sudah kedaluwarsa atau dicabut.' }, { status: 403 });
  }

  const now = new Date();

  if (voucher.status === 'active') {
    if (voucher.mac_address && voucher.mac_address !== mac) {
      return NextResponse.json({ authorized: false, message: 'Voucher sudah digunakan di perangkat lain.' }, { status: 403 });
    }
    if (voucher.expires_at && new Date(voucher.expires_at) < now) {
      await supabaseAdmin.from('vouchers').update({ status: 'expired' }).eq('id', voucher.id);
      return NextResponse.json({ authorized: false, message: 'Masa aktif voucher telah habis.' }, { status: 403 });
    }
  } else {
    // Aktivasi pertama kali & kunci ke alamat MAC
    const expiresAt = new Date(now.getTime() + voucher.duration_minutes * 60_000);
    await supabaseAdmin
      .from('vouchers')
      .update({
        status: 'active',
        node_id: node.id,
        mac_address: mac,
        activated_at: now.toISOString(),
        expires_at: expiresAt.toISOString(),
      })
      .eq('id', voucher.id);
  }

  // Izinkan MAC perangkat di allowlist node
  await supabaseAdmin.from('node_devices').upsert(
    {
      node_id: node.id,
      mac_address: mac,
      name: `Voucher ${code}`,
      status: 'allowed',
      last_seen_at: now.toISOString(),
    },
    { onConflict: 'node_id,mac_address' }
  );

  return NextResponse.json({ authorized: true, message: 'Voucher aktif.' });
}