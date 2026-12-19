import crypto from 'crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export type UserRole = 'master_admin' | 'shop_admin' | 'mitra' | 'client' | 'viewer';

export type SessionUser = {
  id: number;
  name: string;
  email: string;
  role: UserRole;
};

const COOKIE_NAME = 'axen_session';
const SECRET = process.env.AUTH_SECRET || 'dev-secret-ganti-di-vercel';

function sign(payload: string) {
  return crypto.createHmac('sha256', SECRET).update(payload).digest('base64url');
}

export function hashPassword(password: string) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

export function createSessionToken(user: SessionUser) {
  const data = Buffer.from(JSON.stringify(user)).toString('base64url');
  return `${data}.${sign(data)}`;
}

export function verifySessionToken(token?: string | null): SessionUser | null {
  if (!token) return null;
  const [data, sig] = token.split('.');
  if (!data || !sig || sign(data) !== sig) return null;
  try {
    return JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) as SessionUser;
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  return verifySessionToken(store.get(COOKIE_NAME)?.value);
}

export function setSessionCookie(res: NextResponse, user: SessionUser) {
  res.cookies.set(COOKIE_NAME, createSessionToken(user), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24,
  });
}

export function clearSessionCookie(res: NextResponse) {
  res.cookies.set(COOKIE_NAME, '', { path: '/', maxAge: 0 });
}