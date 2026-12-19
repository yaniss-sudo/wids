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
  Radio,
  Wifi,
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
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#07090e] text-sm text-slate-400">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-white/10 border-t-cyan-400" />
        <span className="font-mono text-xs">Memeriksa akses Master Admin AXEN...</span>
      </div>
    );
  }

  const onlineCount = nodes.filter(
    (n) => n.last_seen_at && Date.now() - new Date(n.last_seen_at).getTime() < 30_000
  ).length;
  const criticalCount = logs.filter((l) => l.severity === 'CRITICAL').length;
  const pendingOrders = orders.filter((o) => o.status === 'pending').length;

  const navItems = [
    { id: 'overview', label: 'Dashboard AXEN', icon: Activity },
    { id: 'logs', label: 'Logs WIDS (P1)', icon: ShieldAlert, badge: criticalCount },
    { id: 'orders', label: 'Pesanan Toko (P2)', icon: ShoppingBag, badge: pendingOrders },
    { id: 'vouchers', label: 'Vouchers (P2)', icon: Ticket },
  ];

  return (
    <div className="relative flex min-h-screen bg-[#07090e] text-slate-100">
      <div className="pointer-events-none fixed inset-0 axen-grid opacity-50" />

      <aside className="sticky top-0 z-20 hidden h-screen w-64 shrink-0 flex-col border-r border-white/[0.07] bg-[#0a0e16]/95 p-4 backdrop-blur-xl md:flex">
        <div className="flex items-center gap-2.5 px-2 py-2">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 shadow-lg shadow-cyan-500/20 ring-1 ring-white/15">
            <Wifi className="h-4 w-4 text-slate-950 stroke-[2.5]" />
          </span>
          <div>
            <div className="text-base font-extrabold leading-tight tracking-wide text-white">AXEN</div>
            <div className="text-[11px] font-medium text-cyan-400">Master Admin · Semua Proyek</div>
          </div>
        </div>

        <nav className="mt-6 flex-1 space-y-1 text-sm">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id as typeof tab)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition ${
                  active
                    ? 'border border-cyan-400/25 bg-cyan-400/12 text-cyan-200 shadow-inner'
                    : 'border border-transparent text-slate-400 hover:bg-white/[0.04] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={`h-4 w-4 ${active ? 'text-cyan-400' : 'text-slate-500'}`} />
                  {item.label}
                </span>
                {item.badge ? (
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                      item.id === 'logs'
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-white/[0.07] pt-4 text-xs">
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
            <div className="truncate font-semibold text-white">{user.name}</div>
            <div className="truncate text-[11px] text-slate-400">{user.email}</div>
          </div>
          <Link
            href="/"
            className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-slate-300 transition hover:bg-white/[0.05] hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5 text-slate-400" /> Buka Toko (Client)
          </Link>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-rose-400 transition hover:bg-rose-500/10"
          >
            <LogOut className="h-3.5 w-3.5" /> Keluar
          </button>
        </div>
      </aside>

      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-white/[0.07] bg-[#07090e]/85 px-4 py-3 backdrop-blur-xl md:hidden">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600">
                <Wifi className="h-3.5 w-3.5 text-slate-950 stroke-[2.5]" />
              </span>
              <div className="text-sm font-extrabold text-white">AXEN Admin</div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/"
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] text-slate-300"
              >
                <ExternalLink className="h-3 w-3" /> Toko
              </Link>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-500/25 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-300"
              >
                <LogOut className="h-3 w-3" /> Keluar
              </button>
            </div>
          </div>

          <div className="mt-3 flex gap-1.5 overflow-x-auto pb-0.5">
            {navItems.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id as typeof tab)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition ${
                    active
                      ? 'border-cyan-400/30 bg-cyan-400/15 text-cyan-200'
                      : 'border-white/[0.07] bg-white/[0.02] text-slate-400'
                  }`}
                >
                  {item.label}
                  {item.badge ? (
                    <span className="font-mono text-[10px] text-white/90">({item.badge})</span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-white">
                {navItems.find((i) => i.id === tab)?.label}
              </h1>
              <p className="mt-0.5 text-xs text-slate-400">
                Pemantauan real-time WIDS & manajemen toko voucher AXEN.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-mono font-semibold text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              LIVE · 3s
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="relative overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0c1018]/90 p-5">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent" />
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Node Online</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-400/20 bg-cyan-400/10">
                  <Cpu className="h-4 w-4 text-cyan-400" />
                </span>
              </div>
              <div className="mt-2 font-mono text-3xl font-extrabold text-white tabular-nums">
                {onlineCount} <span className="text-lg font-medium text-slate-500">/ {nodes.length}</span>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0c1018]/90 p-5">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-rose-400/40 to-transparent" />
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Insiden Kritis (P1)</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/20 bg-rose-500/10">
                  <ShieldAlert className="h-4 w-4 text-rose-400" />
                </span>
              </div>
              <div className="mt-2 font-mono text-3xl font-extrabold text-rose-400 tabular-nums">
                {criticalCount}
              </div>
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0c1018]/90 p-5">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/40 to-transparent" />
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Pesanan Menunggu (P2)</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-amber-500/20 bg-amber-500/10">
                  <ShoppingBag className="h-4 w-4 text-amber-400" />
                </span>
              </div>
              <div className="mt-2 font-mono text-3xl font-extrabold text-amber-400 tabular-nums">
                {pendingOrders}
              </div>
            </div>
          </div>

          {tab === 'overview' && nodes.length > 0 && (
            <section className="mt-6 rounded-2xl border border-white/[0.07] bg-[#0c1018]/90 p-5">
              <div className="mb-3.5 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                  <Radio className="h-4 w-4 text-cyan-400" />
                  Status Node ESP32
                </h2>
                <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                  {nodes.length} node terdaftar
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {nodes.map((n) => {
                  const isOnline =
                    !!n.last_seen_at && Date.now() - new Date(n.last_seen_at).getTime() < 30_000;
                  return (
                    <div
                      key={n.id}
                      className="rounded-xl border border-white/[0.06] bg-[#07090e]/80 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-bold text-white">{n.name}</span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                            isOnline
                              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                              : 'border-slate-700 bg-slate-800/60 text-slate-400'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isOnline ? 'bg-emerald-400' : 'bg-slate-500'
                            }`}
                          />
                          {isOnline ? 'ONLINE' : 'OFFLINE'}
                        </span>
                      </div>
                      <div className="mt-1.5 text-[11px] text-slate-400">{n.location}</div>
                      <div className="mt-2.5 flex items-center justify-between border-t border-white/[0.05] pt-2 font-mono text-[10px] text-slate-500">
                        <span>{n.last_ip || 'No IP'}</span>
                        <span className="rounded bg-white/[0.04] px-1.5 py-0.5 text-slate-300">
                          {n.policy_mode}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {(tab === 'overview' || tab === 'logs') && (
            <section className="mt-6 overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0c1018]/90">
              <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
                <h2 className="text-sm font-bold text-white">Log Serangan WIDS (Project 1 — AXEN)</h2>
                <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-0.5 font-mono text-[11px] text-slate-400 tabular-nums">
                  {logs.length} log
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/[0.06] bg-white/[0.02] text-[11px] uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Waktu</th>
                      <th className="px-4 py-3 font-semibold">Node</th>
                      <th className="px-4 py-3 font-semibold">Kategori</th>
                      <th className="px-4 py-3 font-semibold">Severity</th>
                      <th className="px-4 py-3 font-semibold">Metrik</th>
                      <th className="px-5 py-3 font-semibold">MAC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {logs.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                          Belum ada log serangan terdeteksi.
                        </td>
                      </tr>
                    ) : (
                      logs.map((l) => (
                        <tr key={l.id} className="transition hover:bg-white/[0.02]">
                          <td className="whitespace-nowrap px-5 py-3 font-mono text-slate-400 tabular-nums">
                            {new Date(l.created_at).toLocaleTimeString('id-ID')}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-slate-200">
                            {l.nodes?.name || '-'}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 font-semibold text-white">
                            {l.category}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <span
                              className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold ${
                                l.severity === 'CRITICAL'
                                  ? 'border-rose-500/30 bg-rose-500/15 text-rose-300'
                                  : 'border-amber-500/30 bg-amber-500/15 text-amber-300'
                              }`}
                            >
                              {l.severity}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 font-mono text-slate-300">
                            {l.metric_value}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3 font-mono text-slate-400">
                            {l.source_mac}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {(tab === 'overview' || tab === 'orders') && (
            <section className="mt-6 overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0c1018]/90">
              <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
                <h2 className="text-sm font-bold text-white">Pesanan Toko Voucher (Project 2)</h2>
                <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-0.5 font-mono text-[11px] text-slate-400 tabular-nums">
                  {orders.length} pesanan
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
                        <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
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
          )}

          {tab === 'vouchers' && (
            <section className="mt-6 overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0c1018]/90">
              <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
                <h2 className="text-sm font-bold text-white">Daftar Voucher (Project 2)</h2>
                <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-0.5 font-mono text-[11px] text-slate-400 tabular-nums">
                  {vouchers.length} voucher
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/[0.06] bg-white/[0.02] text-[11px] uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Kode</th>
                      <th className="px-4 py-3 font-semibold">Durasi</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 font-semibold">MAC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {vouchers.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-5 py-8 text-center text-slate-500">
                          Belum ada voucher yang diterbitkan.
                        </td>
                      </tr>
                    ) : (
                      vouchers.map((v) => (
                        <tr key={v.id} className="transition hover:bg-white/[0.02]">
                          <td className="whitespace-nowrap px-5 py-3">
                            <span className="rounded-md border border-white/10 bg-[#07090e] px-2.5 py-1 font-mono font-bold tracking-wider text-white">
                              {v.code}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 font-mono text-slate-300 tabular-nums">
                            {v.duration_minutes} mnt
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <span className="inline-flex rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-semibold text-slate-200">
                              {v.status}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-5 py-3 font-mono text-slate-400">
                            {v.mac_address || '-'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}