import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth-session';
import { supabaseAdmin } from '@/lib/supabase';

function makeCode(prefix = 'AX') {
  return `${prefix}${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role !== 'master_admin') {
    return NextResponse.json({ error: 'Forbidden: khusus Master Admin' }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const quantity = Math.min(Math.max(Number(body?.quantity || 1), 1), 50);
  const duration_minutes = Number(body?.duration_minutes || 60);
  const prefix = String(body?.prefix || 'AX').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 4) || 'AX';

  if (duration_minutes <= 0) {
    return NextResponse.json({ error: 'Durasi wajib > 0 menit' }, { status: 400 });
  }

  const rows = Array.from({ length: quantity }, () => ({
    code: makeCode(prefix),
    duration_minutes,
    status: 'unused',
  }));

  const { data, error } = await supabaseAdmin
    .from('vouchers')
    .insert(rows)
    .select('*');

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, count: data?.length || 0, vouchers: data || [] }, { status: 201 });
}