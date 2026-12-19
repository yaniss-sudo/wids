'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';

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
      <div className="flex min-h-screen items-center justify-center bg-[#0a0f1c] text-sm text-slate-400">
        Memeriksa akses Mitra...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0f1c] text-slate-100">
      <header className="border-b border-slate-800 bg-[#0d1424]">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4">
          <div>
            <div className="font-extrabold text-white">AXEN · Panel Mitra</div>
            <div className="text-xs text-slate-400">{user.name}</div>
          </div>
          <button onClick={handleLogout} className="inline-flex items-center gap-1 rounded-lg bg-red-600/20 px-3 py-1.5 text-xs text-red-400 hover:bg-red-600/30">
            <LogOut className="h-3.5 w-3.5" /> Keluar
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-6">
        <div className="rounded-xl border border-slate-800 bg-[#111827] p-5">
          <h1 className="text-base font-bold text-white">Riwayat Pesanan Mitra</h1>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="py-2">Order</th>
                  <th>Pelanggan</th>
                  <th>Nominal</th>
                  <th>Status</th>
                  <th>Voucher</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-4 text-center text-slate-500">Belum ada transaksi mitra.</td>
                  </tr>
                ) : (
                  orders.map((o) => (
                    <tr key={o.id}>
                      <td className="py-2.5 font-mono text-white">{o.order_code}</td>
                      <td>{o.customer_name}</td>
                      <td>Rp{o.amount.toLocaleString('id-ID')}</td>
                      <td>{o.status}</td>
                      <td className="font-mono text-white">{o.voucher_code || '-'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}