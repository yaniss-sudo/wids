'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Mail, Lock, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { LogoMark } from '../../components/Logo';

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
      if (role === 'master_admin' || role === 'viewer') router.push('/admin');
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
    <div className="scope-dark relative isolate flex min-h-screen items-center justify-center overflow-hidden px-4 py-12">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/img/kucing-jahe.jpg" alt="" className="anim-drift absolute inset-0 -z-30 h-full w-full object-cover object-[50%_30%] saturate-[1.15]" />
      {/* lapisan warna: hijau dari kiri-bawah, oranye hangat dari kanan-atas, putih lembut di tengah */}
      <div aria-hidden className="absolute inset-0 -z-20 bg-[linear-gradient(135deg,rgba(8,60,36,0.78)_0%,rgba(8,40,28,0.38)_45%,rgba(255,140,40,0.22)_100%)]" />
      <div aria-hidden className="anim-shine absolute -right-24 -top-24 -z-10 h-[420px] w-[420px] rounded-full bg-ember-400/35 blur-[110px]" />
      <div aria-hidden className="anim-shine absolute -bottom-32 -left-24 -z-10 h-[420px] w-[420px] rounded-full bg-brand-400/30 blur-[120px]" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_45%,rgba(255,255,255,0.10),transparent_60%),linear-gradient(180deg,transparent_55%,rgba(4,16,11,0.55))]" />

      <div className="anim-spring relative w-full max-w-[380px]">
        <span className="anim-bob absolute -top-10 left-1/2 z-10 flex h-[80px] w-[80px] -translate-x-1/2 items-center justify-center rounded-full border-2 border-white/70 bg-[#0b1d16] p-2.5 shadow-[0_16px_34px_-10px_rgba(0,0,0,0.8),0_0_0_6px_rgba(255,155,61,0.18)]">
          <LogoMark className="h-full w-full" />
        </span>

        <div className="glass-login rounded-[30px] px-7 pb-7 pt-14">
          <h1 className="text-center text-xl font-bold text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)]">Masuk ke AXEN</h1>
          <p className="mt-1 text-center text-xs text-white/85">Master Admin, Admin Toko, Mitra, atau Viewer</p>

          {error && (
            <div key={error} role="alert" className="anim-shake mt-5 rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-2.5 text-xs font-semibold text-rose-200">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-6 space-y-3.5">
            <label className="relative block">
              <span className="sr-only">Email</span>
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/70" />
              <input type="email" required autoComplete="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)}
                className="input-login w-full rounded-xl py-3.5 pl-10 pr-3.5 text-sm text-white placeholder-white/60 outline-none" />
            </label>
            <label className="relative block">
              <span className="sr-only">Kata sandi</span>
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/70" />
              <input type={show ? 'text' : 'password'} required autoComplete="current-password" placeholder="Kata sandi" value={password} onChange={(e) => setPassword(e.target.value)}
                className="input-login w-full rounded-xl py-3.5 pl-10 pr-11 text-sm text-white placeholder-white/60 outline-none" />
              <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                className="absolute right-2.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-white/70 transition hover:text-white">
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </label>

            <button disabled={loading} type="submit" className="btn-login mt-2 w-full rounded-xl py-3.5 text-sm font-bold disabled:opacity-60">
              {loading ? 'Memeriksa…' : 'Masuk'}
            </button>
          </form>

          <Link href="/" className="group mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-white/85 transition-colors duration-300 hover:text-ember-200">
            <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" /> Kembali ke toko voucher
          </Link>
        </div>
      </div>
    </div>
  );
}