'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Shield, Mail, Lock, ArrowLeft, Wifi, Radio } from 'lucide-react';
import { TiltCard } from '../../components/TiltCard';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error || 'Email atau kata sandi salah');
      return;
    }

    const role = data?.user?.role;
    if (role === 'master_admin') router.push('/admin');
    else if (role === 'shop_admin') router.push('/admin/toko');
    else if (role === 'mitra') router.push('/mitra');
    else router.push('/');
  }

  return (
    <div className="scene-bg relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10 text-slate-100">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="perspective-grid absolute inset-x-[-20%] top-[32%] h-[74%]" />
        <div className="orb-drift-a absolute -left-20 top-10 h-96 w-96 rounded-full bg-sky-500/20 blur-[120px]" />
        <div className="orb-drift-b absolute -right-20 bottom-10 h-[420px] w-[420px] rounded-full bg-indigo-500/24 blur-[120px]" />
      </div>

      <TiltCard
        intensity={5}
        glareColor="rgba(125, 211, 252, 0.14)"
        className="slab-3d-hero beam-border relative z-10 w-full max-w-3xl overflow-hidden rounded-3xl anim-spring"
      >
        <div className="grid md:grid-cols-12">
          <div className="p-6 sm:p-9 md:col-span-7">
            <div className="flex items-center gap-3">
              <span className="keycap-3d inline-flex h-11 w-11 items-center justify-center rounded-2xl">
                <Shield className="h-5 w-5 text-sky-200" />
              </span>
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-white">AXEN Login</h1>
                <p className="text-xs text-slate-300/80">Master Admin, Admin Toko, atau Mitra</p>
              </div>
            </div>

            {error && (
              <div
                key={error}
                className="mt-5 rounded-xl border border-rose-400/35 bg-rose-500/15 px-4 py-2.5 text-xs font-semibold text-rose-300 anim-shake"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-200">Email</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-sky-300/60" />
                  <input
                    type="email"
                    required
                    placeholder="master@axen.local"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input-3d w-full rounded-xl py-3 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-200">Kata Sandi</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-sky-300/60" />
                  <input
                    type="password"
                    required
                    placeholder="Masukkan kata sandi"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input-3d w-full rounded-xl py-3 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 outline-none"
                  />
                </div>
              </div>

              <button
                disabled={loading}
                type="submit"
                className="btn-3d mt-2 w-full rounded-xl py-3 text-sm font-extrabold tracking-wide text-white disabled:opacity-60"
              >
                {loading ? 'MEMERIKSA...' : 'MASUK'}
              </button>
            </form>

            <div className="mt-6 border-t border-white/10 pt-5">
              <Link
                href="/"
                className="group inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300/80 transition-colors hover:text-sky-300"
              >
                <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
                Kembali ke Toko Voucher
              </Link>
            </div>
          </div>

          <div className="relative hidden overflow-hidden border-l border-white/10 bg-[#0d1428]/70 md:col-span-5 md:flex md:items-center md:justify-center">
            <div className="liquid-a absolute -right-12 -top-12 h-64 w-64 bg-gradient-to-br from-sky-400/45 via-blue-600/35 to-indigo-700/40 blur-sm" />
            <div className="liquid-b absolute -bottom-16 -left-14 h-72 w-72 bg-gradient-to-tr from-indigo-500/40 via-cyan-500/25 to-blue-700/35 blur-sm" />

            <div className="anim-float-3d relative z-10 flex flex-col items-center rounded-3xl border border-white/25 bg-slate-900/55 px-7 py-8 text-center shadow-2xl backdrop-blur-xl">
              <div className="relative flex items-center justify-center">
                <span className="anim-ripple absolute h-16 w-16 rounded-full border border-sky-300/60" />
                <span className="anim-ripple-delay absolute h-16 w-16 rounded-full border border-indigo-300/50" />
                <span className="keycap-3d relative flex h-14 w-14 items-center justify-center rounded-2xl">
                  <Wifi className="h-7 w-7 text-sky-200 stroke-[2.2]" />
                </span>
              </div>
              <div className="mt-5 text-sm font-extrabold tracking-wide text-white">AXEN Control</div>
              <div className="mt-1 inline-flex items-center gap-1.5 font-mono text-[11px] text-sky-200">
                <Radio className="h-3.5 w-3.5" /> ESP-Router WIDS
              </div>
            </div>
          </div>
        </div>
      </TiltCard>
    </div>
  );
}