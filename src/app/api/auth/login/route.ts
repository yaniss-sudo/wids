import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { hashPassword, setSessionCookie } from '@/lib/auth-session';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const email = String(body?.email || '').trim().toLowerCase();
  const password = String(body?.password || '');

  if (!email || !password) {
    return NextResponse.json({ error: 'Email dan kata sandi wajib diisi' }, { status: 400 });
  }

  const { data: user, error } = await supabaseAdmin
    .from('users')
    .select('id, name, email, password_hash, role')
    .eq('email', email)
    .single();

  if (error || !user) {
    return NextResponse.json(
      { error: `DB/User error: ${error?.message || 'user tidak ditemukan'}` },
      { status: 401 }
    );
  }

  if (user.password_hash !== hashPassword(password)) {
    return NextResponse.json(
      { error: 'Password hash tidak cocok' },
      { status: 401 }
    );
  }

  const sessionUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };

  const res = NextResponse.json({ ok: true, user: sessionUser });
  setSessionCookie(res, sessionUser);
  return res;
}