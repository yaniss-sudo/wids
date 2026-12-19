'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, X, LogOut, ExternalLink } from 'lucide-react';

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
      <div className="flex min-h-screen items-center justify-center bg-[#0a0f1c] text-sm text-slate-400">
        Memeriksa akses Admin Toko...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0f1c] text-slate-100">
      <header className="border-b border-slate-800 bg-[#0d1424]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <div>
            <div className="font-extrabold text-white">AXEN Toko · Admin Pengelola (P2)</div>
            <div className="text-xs text-slate-400">{user.name} ({user.role})</div>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <Link href="/" className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 text-slate-300 hover:text-white">
              <ExternalLink className="h-3.5 w-3.5" /> Toko
            </Link>
            <button onClick={handleLogout} className="inline-flex items-center gap-1 rounded-lg bg-red-600/20 px-3 py-1.5 text-red-400 hover:bg-red-600/30">
              <LogOut className="h-3.5 w-3.5" /> Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        <div className="rounded-xl border border-slate-800 bg-[#111827] p-5">
          <h1 className="text-base font-bold text-white">Verifikasi Pesanan & Penerbitan Voucher</h1>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="py-2">Order</th>
                  <th>Pelanggan</th>
                  <th>Nominal</th>
                  <th>Status / Voucher</th>
                  <th className="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className="py-2.5 font-mono text-white">{o.order_code}</td>
                    <td>{o.customer_name} ({o.whatsapp})</td>
                    <td>Rp{o.amount.toLocaleString('id-ID')}</td>
                    <td>
                      <span className={o.status === 'paid' ? 'text-emerald-400' : o.status === 'rejected' ? 'text-red-400' : 'text-amber-400'}>
                        {o.status}
                      </span>
                      {o.voucher_code ? <span className="ml-2 font-mono text-white">{o.voucher_code}</span> : null}
                    </td>
                    <td className="space-x-2 py-2.5 text-right">
                      {o.status === 'pending' && (
                        <>
                          <button onClick={() => updateOrder(o.id, 'pay')} className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-white hover:bg-emerald-500">
                            <Check className="h-3 w-3" /> Lunas
                          </button>
                          <button onClick={() => updateOrder(o.id, 'reject')} className="inline-flex items-center gap-1 rounded bg-red-600/20 px-2.5 py-1 text-red-400 hover:bg-red-600/30">
                            <X className="h-3 w-3" /> Tolak
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}