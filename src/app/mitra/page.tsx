'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, Receipt, Ticket, Wifi, CheckCircle2 } from 'lucide-react';

type SessionUser = { id: number; name: string; email: string; role: string };
type OrderRow = { id: number; order_code: string; customer_name: string; amount: number; status: string; voucher_code: string | null };

export default function MitraPage() {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [orders, setOrders] = useState<OrderRow[]>([]);

  useEffect(() => {
    fetch('/api/auth/me').then(async (res) => {
      if (!res.ok) return router.replace('/login');
      const { user: u } = await res.json();
      if (u.role !== 'mitra') return router.replace('/');
      setUser(u);
    });
  }, [router]);

  useEffect(() => {
    if (!user) return;
    fetch('/api/orders').then(async (res) => {
      if (res.ok) setOrders(await res.json());
    });
  }, [user]);

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
  }

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#07090e] text-sm text-slate-400">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-white/10 border-t-cyan-400" />
        <span className="font-mono text-xs">Memeriksa akses Mitra...</span>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#07090e] text-slate-100">
      <div className="pointer-events-none fixed inset-0 axen-grid opacity-60" />

      <header className="sticky top-0 z-20 border-b border-white/[0.07] bg-[#07090e]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 shadow-lg shadow-cyan-500/20">
              <Wifi className="h-4 w-4 text-slate-950 stroke-[2.5]" />
            </span>
            <div>
              <div className="text-sm font-extrabold tracking-tight text-white">AXEN · Panel Mitra</div>
              <div className="text-xs text-slate-400">{user.name}</div>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
          >
            <LogOut className="h-3.5 w-3.5" /> Keluar
          </button>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-5xl px-4 py-7 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/[0.07] bg-[#0c1018]/90 p-5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Total Transaksi</span>
              <Receipt className="h-4 w-4 text-cyan-400" />
            </div>
            <div className="mt-2 font-mono text-2xl font-extrabold text-white tabular-nums">
              {orders.length}
            </div>
          </div>
          <div className="rounded-2xl border border-white/[0.07] bg-[#0c1018]/90 p-5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Pesanan Lunas</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-2 font-mono text-2xl font-extrabold text-emerald-400 tabular-nums">
              {orders.filter((o) => o.status === 'paid').length}
            </div>
          </div>
          <div className="rounded-2xl border border-white/[0.07] bg-[#0c1018]/90 p-5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Voucher Terbit</span>
              <Ticket className="h-4 w-4 text-blue-400" />
            </div>
            <div className="mt-2 font-mono text-2xl font-extrabold text-white tabular-nums">
              {orders.filter((o) => o.voucher_code).length}
            </div>
          </div>
        </div>

        <section className="mt-6 overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0c1018]/90">
          <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
            <h1 className="text-sm font-bold text-white">Riwayat Pesanan Mitra</h1>
            <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-0.5 font-mono text-[11px] text-slate-400 tabular-nums">
              {orders.length} data
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/[0.06] bg-white/[0.02] text-[11px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3 font-semibold">Order</th>
                  <th className="px-4 py-3 font-semibold">Pelanggan</th>
                  <th className="px-4 py-3 font-semibold">Nominal</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Voucher</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                      Belum ada transaksi mitra.
                    </td>
                  </tr>
                ) : (
                  orders.map((o) => (
                    <tr key={o.id} className="transition hover:bg-white/[0.02]">
                      <td className="whitespace-nowrap px-5 py-3 font-mono font-semibold text-cyan-300">
                        {o.order_code}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-200">{o.customer_name}</td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-white tabular-nums">
                        Rp{o.amount.toLocaleString('id-ID')}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                            o.status === 'paid'
                              ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-400'
                              : o.status === 'rejected'
                              ? 'border-rose-500/25 bg-rose-500/10 text-rose-400'
                              : 'border-amber-500/25 bg-amber-500/10 text-amber-400'
                          }`}
                        >
                          {o.status}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3">
                        {o.voucher_code ? (
                          <span className="rounded-md border border-white/10 bg-[#07090e] px-2 py-0.5 font-mono font-semibold text-white">
                            {o.voucher_code}
                          </span>
                        ) : (
                          <span className="text-slate-600">-</span>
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