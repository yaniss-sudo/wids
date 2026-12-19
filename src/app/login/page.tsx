'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ShieldCheck, Mail, Lock, ArrowLeft, Eye, EyeOff } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) return setError(data.error || 'Email atau kata sandi salah');

      const role = data?.user?.role;
      if (role === 'master_admin') router.push('/admin');
      else if (role === 'shop_admin') router.push('/admin/toko');
      else if (role === 'mitra') router.push('/mitra');
      else router.push('/');
    } catch {
      setError('Tidak bisa terhubung ke server. Coba lagi.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative isolate flex min-h-screen items-center justify-center overflow-hidden px-4 py-12">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/img/wifi-orange.jpg" alt="" className="anim-drift absolute inset-0 -z-20 h-full w-full scale-110 object-cover blur-[14px]" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_40%,rgba(14,60,38,0.55),rgba(5,14,11,0.92)_70%)]" />

      <div className="anim-spring relative w-full max-w-[380px]">
        <span className="absolute -top-9 left-1/2 z-10 flex h-[72px] w-[72px] -translate-x-1/2 items-center justify-center rounded-full border border-white/20 bg-[#0b1d16] text-brand-300 shadow-[0_12px_30px_-10px_rgba(0,0,0,0.8)]">
          <ShieldCheck className="h-8 w-8" />
        </span>

        <div className="glass-card rounded-[28px] px-7 pb-7 pt-14">
          <h1 className="text-center text-xl font-bold text-white">Masuk ke AXEN</h1>
          <p className="mt-1 text-center text-xs text-slate-300">Master Admin, Admin Toko, atau Mitra</p>

          {error && (
            <div key={error} role="alert" className="anim-shake mt-5 rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-2.5 text-xs font-semibold text-rose-200">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-6 space-y-3.5">
            <label className="relative block">
              <span className="sr-only">Email</span>
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input type="email" required autoComplete="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)}
                className="input-3d w-full rounded-xl py-3.5 pl-10 pr-3.5 text-sm text-white placeholder-slate-400 outline-none" />
            </label>
            <label className="relative block">
              <span className="sr-only">Kata sandi</span>
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input type={show ? 'text' : 'password'} required autoComplete="current-password" placeholder="Kata sandi" value={password} onChange={(e) => setPassword(e.target.value)}
                className="input-3d w-full rounded-xl py-3.5 pl-10 pr-11 text-sm text-white placeholder-slate-400 outline-none" />
              <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                className="absolute right-2.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:text-white">
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </label>

            <button disabled={loading} type="submit" className="btn-3d mt-2 w-full rounded-xl py-3.5 text-sm font-bold disabled:opacity-60">
              {loading ? 'Memeriksa…' : 'Masuk'}
            </button>
          </form>

          <Link href="/" className="group mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 transition-colors hover:text-brand-300">
            <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" /> Kembali ke toko voucher
          </Link>
        </div>
      </div>
    </div>
  );
}
