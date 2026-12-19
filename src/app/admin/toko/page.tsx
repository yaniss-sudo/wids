'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, X, LogOut, ExternalLink, Wifi, ShoppingBag, Clock, CheckCircle2 } from 'lucide-react';

type SessionUser = { id: number; name: string; email: string; role: string };
type OrderRow = { id: number; order_code: string; customer_name: string; whatsapp: string; amount: number; status: string; voucher_code: string | null };

export default function ShopAdminPage() {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [orders, setOrders] = useState<OrderRow[]>([]);

  useEffect(() => {
    fetch('/api/auth/me').then(async (res) => {
      if (!res.ok) return router.replace('/login');
      const { user: u } = await res.json();
      if (!['shop_admin', 'master_admin'].includes(u.role)) return router.replace('/');
      setUser(u);
    });
  }, [router]);

  const loadOrders = async () => {
    const res = await fetch('/api/orders');
    if (res.ok) setOrders(await res.json());
  };

  useEffect(() => {
    if (!user) return;
    loadOrders();
    const t = setInterval(loadOrders, 4000);
    return () => clearInterval(t);
  }, [user]);

  async function updateOrder(id: number, action: 'pay' | 'reject') {
    const res = await fetch('/api/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, action }),
    });
    if (res.ok) loadOrders();
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
  }

  if (!user) {
    return (
      <div className="scene-bg flex min-h-screen flex-col items-center justify-center gap-4 font-mono text-xs text-slate-300">
        <div className="relative flex items-center justify-center">
          <span className="anim-ripple absolute h-14 w-14 rounded-full border border-sky-400/50" />
          <span className="keycap-3d relative flex h-12 w-12 items-center justify-center rounded-2xl">
            <Wifi className="h-5 w-5 text-sky-200" />
          </span>
        </div>
        <span>Memeriksa akses Admin Toko...</span>
      </div>
    );
  }

  const pendingCount = orders.filter((o) => o.status === 'pending').length;
  const paidCount = orders.filter((o) => o.status === 'paid').length;

  return (
    <div className="scene-bg relative min-h-screen overflow-x-hidden pb-14 text-slate-100">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="perspective-grid absolute inset-x-[-20%] top-[28%] h-[78%]" />
        <div className="orb-drift-a absolute -left-24 top-10 h-96 w-96 rounded-full bg-sky-500/18 blur-[110px]" />
        <div className="orb-drift-b absolute -right-24 top-40 h-[440px] w-[440px] rounded-full bg-indigo-500/20 blur-[120px]" />
      </div>

      <header className="sticky top-0 z-30 px-4 py-3.5 sm:px-6 anim-up">
        <div className="glass-nav mx-auto flex max-w-5xl items-center justify-between gap-3 rounded-2xl px-4 py-2.5 sm:px-5">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-600 shadow-[0_4px_0_rgba(21,52,145,0.9),0_8px_18px_rgba(56,189,248,0.3)] ring-1 ring-white/30">
              <Wifi className="h-4 w-4 text-white stroke-[2.5]" />
            </span>
            <div>
              <div className="text-sm font-extrabold leading-tight text-white">AXEN Toko · Admin Pengelola (P2)</div>
              <div className="font-mono text-[11px] text-sky-300/80">
                {user.name} ({user.role})
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-xs">
            <Link
              href="/"
              className="btn-3d-ghost inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-bold text-slate-100"
            >
              <ExternalLink className="h-3.5 w-3.5 text-sky-300" /> Toko
            </Link>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/25 bg-rose-500/15 px-3.5 py-2 font-bold text-rose-300 shadow-[0_3px_0_rgba(76,5,25,0.8)] transition hover:-translate-y-0.5 hover:bg-rose-500/25 active:translate-y-0.5"
            >
              <LogOut className="h-3.5 w-3.5" /> Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/12 pb-4 anim-up anim-d1">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white">
              Verifikasi Pesanan &amp; Penerbitan Voucher
            </h1>
            <p className="mt-0.5 text-xs text-slate-300/80">
              Konfirmasi pembayaran pelanggan untuk menerbitkan kode voucher otomatis.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/12 px-3.5 py-1.5 text-xs font-bold text-emerald-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            LIVE · 4s
          </div>
        </div>

        <div className="slab-3d mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-2.5 rounded-2xl px-5 py-3.5 text-xs font-semibold text-slate-300 anim-up anim-d2">
          <span className="inline-flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-sky-300" />
            Total Pesanan: <strong className="font-mono text-sm text-white tabular-nums">{orders.length}</strong>
          </span>
          <span className="inline-flex items-center gap-2">
            <Clock className="h-4 w-4 text-amber-300" />
            Menunggu: <strong className="font-mono text-sm text-amber-300 tabular-nums">{pendingCount}</strong>
          </span>
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            Lunas: <strong className="font-mono text-sm text-emerald-300 tabular-nums">{paidCount}</strong>
          </span>
        </div>

        <section className="slab-3d beam-border overflow-hidden rounded-3xl anim-spring anim-d3">
          <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-5 py-4">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-white">
              <ShoppingBag className="h-4 w-4 text-sky-300" />
              Daftar Pesanan Masuk
            </h2>
            <span className="keycap-3d rounded-lg px-2.5 py-0.5 font-mono text-[11px] font-bold text-sky-200 tabular-nums">
              {orders.length}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 bg-slate-950/35 text-[11px] uppercase tracking-wider text-slate-300/80">
                  <th className="px-5 py-3 font-bold">Order</th>
                  <th className="px-4 py-3 font-bold">Pelanggan</th>
                  <th className="px-4 py-3 font-bold">Nominal</th>
                  <th className="px-4 py-3 font-bold">Status / Voucher</th>
                  <th className="px-5 py-3 text-right font-bold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.07]">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center font-medium text-slate-400">
                      Belum ada pesanan masuk.
                    </td>
                  </tr>
                ) : (
                  orders.map((o) => (
                    <tr key={o.id} className="transition-colors hover:bg-sky-400/[0.06]">
                      <td className="whitespace-nowrap px-5 py-3.5 font-mono font-bold text-sky-300">
                        {o.order_code}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-slate-100">
                        {o.customer_name} <span className="font-mono text-slate-400">({o.whatsapp})</span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono font-bold text-white tabular-nums">
                        Rp{o.amount.toLocaleString('id-ID')}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                            o.status === 'paid'
                              ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-300'
                              : o.status === 'rejected'
                              ? 'border-rose-400/30 bg-rose-500/15 text-rose-300'
                              : 'border-amber-400/30 bg-amber-500/15 text-amber-300'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              o.status === 'paid'
                                ? 'bg-emerald-400'
                                : o.status === 'rejected'
                                ? 'bg-rose-400'
                                : 'bg-amber-400'
                            }`}
                          />
                          {o.status}
                        </span>
                        {o.voucher_code ? (
                          <span className="input-3d ml-2 rounded-lg px-2 py-0.5 font-mono text-xs font-bold text-white">
                            {o.voucher_code}
                          </span>
                        ) : null}
                      </td>
                      <td className="whitespace-nowrap space-x-2 px-5 py-3 text-right">
                        {o.status === 'pending' && (
                          <>
                            <button
                              onClick={() => updateOrder(o.id, 'pay')}
                              className="inline-flex items-center gap-1 rounded-xl border border-emerald-300/40 bg-gradient-to-b from-emerald-500 to-emerald-700 px-3 py-1.5 text-[11px] font-bold text-white shadow-[0_3px_0_#065f46,0_8px_16px_-4px_rgba(16,185,129,0.45),inset_0_1px_0_rgba(255,255,255,0.35)] transition hover:-translate-y-0.5 active:translate-y-0.5"
                            >
                              <Check className="h-3 w-3" /> Lunas
                            </button>
                            <button
                              onClick={() => updateOrder(o.id, 'reject')}
                              className="inline-flex items-center gap-1 rounded-xl border border-rose-400/30 bg-rose-500/15 px-3 py-1.5 text-[11px] font-bold text-rose-300 shadow-[0_3px_0_rgba(76,5,25,0.85)] transition hover:-translate-y-0.5 hover:bg-rose-500/25 active:translate-y-0.5"
                            >
                              <X className="h-3 w-3" /> Tolak
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}