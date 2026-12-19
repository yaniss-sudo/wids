import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser, hashPassword } from '@/lib/auth-session';
import { supabaseAdmin } from '@/lib/supabase';

const ALLOWED_ROLES = ['master_admin', 'shop_admin', 'mitra', 'client', 'viewer'] as const;

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role !== 'master_admin') {
    return NextResponse.json({ error: 'Forbidden: khusus Master Admin' }, { status: 403 });
  }

  const { data, error } = await supabaseAdmin
    .from('users')
    .select('id, name, email, role')
    .order('id');

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ users: data || [] });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role !== 'master_admin') {
    return NextResponse.json({ error: 'Forbidden: khusus Master Admin' }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const name = String(body?.name || '').trim();
  const email = String(body?.email || '').trim().toLowerCase();
  const password = String(body?.password || '');
  const role = String(body?.role || 'mitra').trim();

  if (!name || !email || !password) {
    return NextResponse.json({ error: 'Nama, email, dan password wajib diisi' }, { status: 400 });
  }
  if (!ALLOWED_ROLES.includes(role as (typeof ALLOWED_ROLES)[number])) {
    return NextResponse.json({ error: 'Role tidak valid' }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from('users')
    .insert({
      name,
      email,
      password_hash: hashPassword(password),
      role,
    })
    .select('id, name, email, role')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, user: data }, { status: 201 });
}