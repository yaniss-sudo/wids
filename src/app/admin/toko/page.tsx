'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Check,
  X,
  LogOut,
  ExternalLink,
  Wifi,
  ShoppingBag,
  Clock,
  CheckCircle2,
} from 'lucide-react';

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
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#07090e] text-sm text-slate-400">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-white/10 border-t-cyan-400" />
        <span className="font-mono text-xs">Memeriksa akses Admin Toko...</span>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#07090e] text-slate-100">
      <div className="pointer-events-none fixed inset-0 axen-grid opacity-60" />

      <header className="sticky top-0 z-20 border-b border-white/[0.07] bg-[#07090e]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 shadow-lg shadow-cyan-500/20">
              <Wifi className="h-4 w-4 text-slate-950 stroke-[2.5]" />
            </span>
            <div>
              <div className="text-sm font-extrabold tracking-tight text-white">
                AXEN Toko · Admin Pengelola (P2)
              </div>
              <div className="text-xs text-slate-400">
                {user.name} <span className="font-mono text-cyan-400/90">({user.role})</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-xs">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 font-medium text-slate-300 transition hover:border-cyan-400/40 hover:text-white"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Toko
            </Link>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-1.5 font-semibold text-rose-300 transition hover:bg-rose-500/20"
            >
              <LogOut className="h-3.5 w-3.5" /> Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-5xl px-4 py-7 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/[0.07] bg-[#0c1018]/90 p-5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Total Pesanan</span>
              <ShoppingBag className="h-4 w-4 text-cyan-400" />
            </div>
            <div className="mt-2 font-mono text-2xl font-extrabold text-white tabular-nums">
              {orders.length}
            </div>
          </div>
          <div className="rounded-2xl border border-white/[0.07] bg-[#0c1018]/90 p-5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Menunggu Verifikasi</span>
              <Clock className="h-4 w-4 text-amber-400" />
            </div>
            <div className="mt-2 font-mono text-2xl font-extrabold text-amber-400 tabular-nums">
              {orders.filter((o) => o.status === 'pending').length}
            </div>
          </div>
          <div className="rounded-2xl border border-white/[0.07] bg-[#0c1018]/90 p-5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Lunas / Terbit</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-2 font-mono text-2xl font-extrabold text-emerald-400 tabular-nums">
              {orders.filter((o) => o.status === 'paid').length}
            </div>
          </div>
        </div>

        <section className="mt-6 overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0c1018]/90">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-5 py-4">
            <h1 className="text-sm font-bold text-white">
              Verifikasi Pesanan & Penerbitan Voucher
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              AUTO 4s
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/[0.06] bg-white/[0.02] text-[11px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3 font-semibold">Order</th>
                  <th className="px-4 py-3 font-semibold">Pelanggan</th>
                  <th className="px-4 py-3 font-semibold">Nominal</th>
                  <th className="px-4 py-3 font-semibold">Status / Voucher</th>
                  <th className="px-5 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                      Belum ada pesanan masuk.
                    </td>
                  </tr>
                ) : (
                  orders.map((o) => (
                    <tr key={o.id} className="transition hover:bg-white/[0.02]">
                      <td className="whitespace-nowrap px-5 py-3 font-mono font-semibold text-cyan-300">
                        {o.order_code}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-200">
                        {o.customer_name}{' '}
                        <span className="font-mono text-slate-500">({o.whatsapp})</span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-white tabular-nums">
                        Rp{o.amount.toLocaleString('id-ID')}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                            o.status === 'paid'
                              ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-400'
                              : o.status === 'rejected'
                              ? 'border-rose-500/25 bg-rose-500/10 text-rose-400'
                              : 'border-amber-500/25 bg-amber-500/10 text-amber-400'
                          }`}
                        >
                          {o.status}
                        </span>
                        {o.voucher_code ? (
                          <span className="ml-2 rounded border border-white/10 bg-[#07090e] px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                            {o.voucher_code}
                          </span>
                        ) : null}
                      </td>
                      <td className="whitespace-nowrap space-x-2 px-5 py-3 text-right">
                        {o.status === 'pending' && (
                          <>
                            <button
                              onClick={() => updateOrder(o.id, 'pay')}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1.5 text-[11px] font-bold text-slate-950 transition hover:bg-emerald-400"
                            >
                              <Check className="h-3 w-3 stroke-[2.5]" /> Lunas
                            </button>
                            <button
                              onClick={() => updateOrder(o.id, 'reject')}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-500/25 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-rose-300 transition hover:bg-rose-500/20"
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