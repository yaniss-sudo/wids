'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  ShieldAlert,
  Ticket,
  ShoppingBag,
  Cpu,
  ExternalLink,
  Check,
  X,
  LogOut,
} from 'lucide-react';

type SessionUser = {
  id: number;
  name: string;
  email: string;
  role: 'master_admin' | 'shop_admin' | 'mitra' | 'client';
};

type NodeRow = { id: number; name: string; location: string; last_seen_at: string | null; last_ip: string | null; policy_mode: string };
type LogRow = { id: number; category: string; severity: string; metric_value: string; source_mac: string; created_at: string; nodes?: { name: string } };
type OrderRow = { id: number; order_code: string; customer_name: string; whatsapp: string; amount: number; status: string; voucher_code: string | null };
type VoucherRow = { id: number; code: string; duration_minutes: number; status: string; mac_address: string | null };

export default function MasterAdminPage() {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [tab, setTab] = useState<'overview' | 'orders' | 'logs' | 'vouchers'>('overview');
  const [nodes, setNodes] = useState<NodeRow[]>([]);
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [vouchers, setVouchers] = useState<VoucherRow[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);

  useEffect(() => {
    fetch('/api/auth/me').then(async (res) => {
      if (!res.ok) return router.replace('/login');
      const { user: u } = await res.json();
      if (u.role === 'shop_admin') return router.replace('/admin/toko');
      if (u.role === 'mitra') return router.replace('/mitra');
      if (u.role !== 'master_admin') return router.replace('/');
      setUser(u);
    });
  }, [router]);

  const loadAll = async () => {
    const [ovRes, ordRes] = await Promise.all([
      fetch('/api/admin/overview'),
      fetch('/api/orders'),
    ]);
    if (ovRes.ok) {
      const ov = await ovRes.json();
      setNodes(ov.nodes || []);
      setLogs(ov.logs || []);
      setVouchers(ov.vouchers || []);
    }
    if (ordRes.ok) setOrders(await ordRes.json());
  };

  useEffect(() => {
    if (!user) return;
    loadAll();
    const t = setInterval(loadAll, 3000);
    return () => clearInterval(t);
  }, [user]);

  async function updateOrder(id: number, action: 'pay' | 'reject') {
    const res = await fetch('/api/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, action }),
    });
    if (res.ok) loadAll();
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0a0f1c] text-sm text-slate-400">
        Memeriksa akses Master Admin AXEN...
      </div>
    );
  }

  const onlineCount = nodes.filter(
    (n) => n.last_seen_at && Date.now() - new Date(n.last_seen_at).getTime() < 30_000
  ).length;
  const criticalCount = logs.filter((l) => l.severity === 'CRITICAL').length;
  const pendingOrders = orders.filter((o) => o.status === 'pending').length;

  return (
    <div className="flex min-h-screen bg-[#0a0f1c] text-slate-100">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-800 bg-[#0d1424] p-4 md:flex">
        <div className="px-2 py-2">
          <div className="text-lg font-extrabold tracking-wide text-white">AXEN</div>
          <div className="text-xs text-blue-400">Master Admin · Semua Proyek</div>
        </div>

        <nav className="mt-6 flex-1 space-y-1 text-sm">
          {[
            { id: 'overview', label: 'Dashboard AXEN', icon: Activity },
            { id: 'logs', label: 'Logs WIDS (P1)', icon: ShieldAlert, badge: criticalCount },
            { id: 'orders', label: 'Pesanan Toko (P2)', icon: ShoppingBag, badge: pendingOrders },
            { id: 'vouchers', label: 'Vouchers (P2)', icon: Ticket },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id as typeof tab)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left transition ${
                  tab === item.id ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {item.badge ? (
                  <span className="rounded-full bg-slate-950/60 px-2 py-0.5 text-[10px] font-bold">{item.badge}</span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-slate-800 pt-4 text-xs">
          <div className="px-2 text-slate-400">
            <div className="font-semibold text-white">{user.name}</div>
            <div>{user.email}</div>
          </div>
          <Link href="/" className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-slate-300 hover:bg-slate-800">
            <ExternalLink className="h-3.5 w-3.5" /> Buka Toko (Client)
          </Link>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-red-400 hover:bg-red-500/10"
          >
            <LogOut className="h-3.5 w-3.5" /> Keluar
          </button>
        </div>
      </aside>

      <main className="flex-1 p-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-[#111827] p-5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Node Online</span>
              <Cpu className="h-4 w-4 text-blue-400" />
            </div>
            <div className="mt-2 text-2xl font-bold text-white">{onlineCount} / {nodes.length}</div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#111827] p-5">
            <div className="text-xs text-slate-400">Insiden Kritis (P1)</div>
            <div className="mt-2 text-2xl font-bold text-red-400">{criticalCount}</div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#111827] p-5">
            <div className="text-xs text-slate-400">Pesanan Menunggu (P2)</div>
            <div className="mt-2 text-2xl font-bold text-amber-400">{pendingOrders}</div>
          </div>
        </div>

        {(tab === 'overview' || tab === 'logs') && (
          <section className="mt-6 rounded-xl border border-slate-800 bg-[#111827] p-5">
            <h2 className="text-sm font-bold text-white">Log Serangan WIDS (Project 1 — AXEN)</h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="py-2">Waktu</th>
                    <th>Node</th>
                    <th>Kategori</th>
                    <th>Severity</th>
                    <th>Metrik</th>
                    <th>MAC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {logs.map((l) => (
                    <tr key={l.id}>
                      <td className="py-2.5 text-slate-400">{new Date(l.created_at).toLocaleTimeString('id-ID')}</td>
                      <td>{l.nodes?.name || '-'}</td>
                      <td className="font-medium text-white">{l.category}</td>
                      <td className={l.severity === 'CRITICAL' ? 'font-bold text-red-400' : 'text-amber-400'}>
                        {l.severity}
                      </td>
                      <td className="text-slate-300">{l.metric_value}</td>
                      <td className="font-mono text-slate-400">{l.source_mac}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {(tab === 'overview' || tab === 'orders') && (
          <section className="mt-6 rounded-xl border border-slate-800 bg-[#111827] p-5">
            <h2 className="text-sm font-bold text-white">Pesanan Toko Voucher (Project 2)</h2>
            <div className="mt-3 overflow-x-auto">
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
                            <button
                              onClick={() => updateOrder(o.id, 'pay')}
                              className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-white hover:bg-emerald-500"
                            >
                              <Check className="h-3 w-3" /> Lunas
                            </button>
                            <button
                              onClick={() => updateOrder(o.id, 'reject')}
                              className="inline-flex items-center gap-1 rounded bg-red-600/20 px-2.5 py-1 text-red-400 hover:bg-red-600/30"
                            >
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
          </section>
        )}

        {tab === 'vouchers' && (
          <section className="mt-6 rounded-xl border border-slate-800 bg-[#111827] p-5">
            <h2 className="text-sm font-bold text-white">Daftar Voucher (Project 2)</h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="py-2">Kode</th>
                    <th>Durasi</th>
                    <th>Status</th>
                    <th>MAC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {vouchers.map((v) => (
                    <tr key={v.id}>
                      <td className="py-2.5 font-mono font-bold text-white">{v.code}</td>
                      <td>{v.duration_minutes} mnt</td>
                      <td>{v.status}</td>
                      <td className="font-mono text-slate-400">{v.mac_address || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}