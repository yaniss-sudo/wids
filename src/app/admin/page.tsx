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
      <div className="scene-bg flex min-h-screen flex-col items-center justify-center gap-4 font-mono text-xs text-slate-300">
        <div className="relative flex items-center justify-center">
          <span className="anim-ripple absolute h-14 w-14 rounded-full border border-sky-400/50" />
          <span className="keycap-3d relative flex h-12 w-12 items-center justify-center rounded-2xl">
            <Wifi className="h-5 w-5 text-sky-200" />
          </span>
        </div>
        <span>Memeriksa akses Master Admin AXEN...</span>
      </div>
    );
  }

  const onlineCount = nodes.filter(
    (n) => n.last_seen_at && Date.now() - new Date(n.last_seen_at).getTime() < 30_000
  ).length;
  const criticalCount = logs.filter((l) => l.severity === 'CRITICAL').length;
  const pendingOrders = orders.filter((o) => o.status === 'pending').length;

  const navItems = [
    {
      id: 'overview',
      label: 'Dashboard AXEN',
      icon: Activity,
    },
    {
      id: 'logs',
      label: 'Logs WIDS (P1)',
      icon: ShieldAlert,
      badge: criticalCount,
      badgeColor: 'border-rose-400/35 bg-rose-500/20 text-rose-300',
    },
    {
      id: 'orders',
      label: 'Pesanan Toko (P2)',
      icon: ShoppingBag,
      badge: pendingOrders,
      badgeColor: 'border-amber-400/35 bg-amber-500/20 text-amber-300',
    },
    {
      id: 'vouchers',
      label: 'Vouchers (P2)',
      icon: Ticket,
    },
  ];

  return (
    <div className="scene-bg relative flex min-h-screen overflow-x-hidden text-slate-100">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="perspective-grid absolute inset-x-[-20%] top-[28%] h-[78%]" />
        <div className="orb-drift-a absolute -left-24 top-10 h-96 w-96 rounded-full bg-sky-500/18 blur-[110px]" />
        <div className="orb-drift-b absolute -right-24 top-40 h-[440px] w-[440px] rounded-full bg-indigo-500/20 blur-[120px]" />
      </div>

      <aside className="sticky top-0 z-20 hidden h-screen w-68 shrink-0 flex-col p-4 md:flex anim-up">
        <div className="slab-3d-hero beam-border flex h-full flex-col overflow-hidden rounded-3xl p-4">
          <div className="flex items-center gap-3 border-b border-white/10 px-2 pb-4 pt-1">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-600 shadow-[0_4px_0_rgba(21,52,145,0.9),0_8px_18px_rgba(56,189,248,0.3)] ring-1 ring-white/30">
              <Wifi className="h-4 w-4 text-white stroke-[2.5]" />
            </span>
            <div>
              <div className="text-sm font-extrabold leading-tight tracking-wide text-white">AXEN</div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-sky-300">Master Admin</div>
            </div>
          </div>

          <nav className="mt-5 flex-1 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id as typeof tab)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-bold transition-all duration-200 ${
                    active
                      ? 'slab-3d-selected -translate-y-0.5 text-white'
                      : 'border border-transparent text-slate-300/80 hover:translate-x-1 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className={`h-4 w-4 ${active ? 'text-sky-300' : 'text-slate-400'}`} />
                    {item.label}
                  </span>
                  {item.badge ? (
                    <span className={`rounded-lg border px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums ${item.badgeColor}`}>
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          <div className="space-y-2 border-t border-white/10 pt-4 text-xs">
            <div className="input-3d rounded-xl px-3 py-2.5">
              <div className="truncate font-bold leading-tight text-white">{user.name}</div>
              <div className="mt-0.5 truncate font-mono text-[10px] text-sky-300/80">{user.email}</div>
            </div>
            <Link
              href="/"
              className="btn-3d-ghost flex items-center gap-2 rounded-xl px-3 py-2 font-semibold text-slate-200"
            >
              <ExternalLink className="h-3.5 w-3.5 text-sky-300" /> Buka Toko (Client)
            </Link>
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-2 rounded-xl border border-rose-400/25 bg-rose-500/12 px-3 py-2 font-semibold text-rose-300 transition hover:bg-rose-500/22"
            >
              <LogOut className="h-3.5 w-3.5" /> Keluar
            </button>
          </div>
        </div>
      </aside>

      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 px-4 pt-3 md:hidden">
          <div className="glass-nav rounded-2xl p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-600 ring-1 ring-white/30">
                  <Wifi className="h-4 w-4 text-white" />
                </span>
                <span className="text-sm font-extrabold text-white">AXEN Admin</span>
              </div>
              <div className="flex items-center gap-2">
                <Link href="/" className="btn-3d-ghost inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-bold text-slate-100">
                  <ExternalLink className="h-3 w-3" /> Toko
                </Link>
                <button onClick={handleLogout} className="inline-flex items-center gap-1 rounded-xl border border-rose-400/25 bg-rose-500/15 px-2.5 py-1.5 text-[11px] font-bold text-rose-300">
                  <LogOut className="h-3 w-3" /> Keluar
                </button>
              </div>
            </div>
            <div className="mt-3 flex gap-1.5 overflow-x-auto pb-0.5">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id as typeof tab)}
                  className={`shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-bold transition ${
                    tab === item.id
                      ? 'slab-3d-selected text-white'
                      : 'border border-white/10 bg-white/[0.04] text-slate-300'
                  }`}
                >
                  {item.label}
                  {item.badge ? ` (${item.badge})` : ''}
                </button>
              ))}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/12 pb-4 anim-up">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-white">
                {navItems.find((i) => i.id === tab)?.label}
              </h1>
              <p className="mt-0.5 text-xs text-slate-300/80">
                Pemantauan real-time WIDS &amp; pesanan voucher jaringan AXEN.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/12 px-3.5 py-1.5 text-xs font-bold text-emerald-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              LIVE · 3s
            </div>
          </div>

          <div className="slab-3d mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-2.5 rounded-2xl px-5 py-3.5 text-xs font-semibold text-slate-300 anim-up anim-d1">
            <span className="inline-flex items-center gap-2">
              <Cpu className="h-4 w-4 text-sky-300" />
              Node Online: <strong className="font-mono text-sm text-white tabular-nums">{onlineCount}/{nodes.length}</strong>
            </span>
            <span className="inline-flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-rose-400" />
              Insiden Kritis: <strong className="font-mono text-sm text-rose-300 tabular-nums">{criticalCount}</strong>
            </span>
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 text-amber-300" />
              Menunggu: <strong className="font-mono text-sm text-amber-300 tabular-nums">{pendingOrders}</strong>
            </span>
          </div>

          <div key={tab} className="space-y-6 anim-spring">
            {(tab === 'overview' || tab === 'logs') && (
              <section className="slab-3d beam-border overflow-hidden rounded-3xl">
                <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-5 py-4">
                  <h2 className="flex items-center gap-2 text-sm font-extrabold text-white">
                    <ShieldAlert className="h-4 w-4 text-sky-300" />
                    Log Serangan WIDS (Project 1 — AXEN)
                  </h2>
                  <span className="keycap-3d rounded-lg px-2.5 py-0.5 font-mono text-[11px] font-bold text-sky-200 tabular-nums">
                    {logs.length}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/10 bg-slate-950/35 text-[11px] uppercase tracking-wider text-slate-300/80">
                        <th className="px-5 py-3 font-bold">Waktu</th>
                        <th className="px-4 py-3 font-bold">Node</th>
                        <th className="px-4 py-3 font-bold">Kategori</th>
                        <th className="px-4 py-3 font-bold">Severity</th>
                        <th className="px-4 py-3 font-bold">Metrik</th>
                        <th className="px-5 py-3 font-bold">MAC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.07]">
                      {logs.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-5 py-10 text-center font-medium text-slate-400">
                            Belum ada log serangan.
                          </td>
                        </tr>
                      ) : (
                        logs.map((l) => (
                          <tr key={l.id} className="transition-colors hover:bg-sky-400/[0.06]">
                            <td className="whitespace-nowrap px-5 py-3.5 font-mono text-slate-300 tabular-nums">
                              {new Date(l.created_at).toLocaleTimeString('id-ID')}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 font-medium text-slate-100">
                              {l.nodes?.name || '-'}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 font-bold text-white">
                              {l.category}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                                  l.severity === 'CRITICAL'
                                    ? 'border-rose-400/35 bg-rose-500/18 text-rose-300'
                                    : 'border-amber-400/35 bg-amber-500/15 text-amber-300'
                                }`}
                              >
                                <span className={`h-1.5 w-1.5 rounded-full ${l.severity === 'CRITICAL' ? 'bg-rose-400 animate-pulse' : 'bg-amber-400'}`} />
                                {l.severity}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 font-mono text-sky-200">
                              {l.metric_value}
                            </td>
                            <td className="whitespace-nowrap px-5 py-3.5 font-mono text-slate-300">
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
              <section className="slab-3d overflow-hidden rounded-3xl">
                <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-5 py-4">
                  <h2 className="flex items-center gap-2 text-sm font-extrabold text-white">
                    <ShoppingBag className="h-4 w-4 text-sky-300" />
                    Pesanan Toko Voucher (Project 2)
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
            )}

            {tab === 'vouchers' && (
              <section className="slab-3d overflow-hidden rounded-3xl">
                <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-5 py-4">
                  <h2 className="flex items-center gap-2 text-sm font-extrabold text-white">
                    <Ticket className="h-4 w-4 text-sky-300" />
                    Daftar Voucher (Project 2)
                  </h2>
                  <span className="keycap-3d rounded-lg px-2.5 py-0.5 font-mono text-[11px] font-bold text-sky-200 tabular-nums">
                    {vouchers.length}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/10 bg-slate-950/35 text-[11px] uppercase tracking-wider text-slate-300/80">
                        <th className="px-5 py-3 font-bold">Kode</th>
                        <th className="px-4 py-3 font-bold">Durasi</th>
                        <th className="px-4 py-3 font-bold">Status</th>
                        <th className="px-5 py-3 font-bold">MAC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.07]">
                      {vouchers.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-5 py-10 text-center font-medium text-slate-400">
                            Belum ada voucher.
                          </td>
                        </tr>
                      ) : (
                        vouchers.map((v) => (
                          <tr key={v.id} className="transition-colors hover:bg-sky-400/[0.06]">
                            <td className="whitespace-nowrap px-5 py-3.5">
                              <span className="input-3d rounded-lg px-2.5 py-1 font-mono font-bold text-white">
                                {v.code}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 font-mono text-sky-200 tabular-nums">
                              {v.duration_minutes} mnt
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-slate-200">
                              {v.status}
                            </td>
                            <td className="whitespace-nowrap px-5 py-3.5 font-mono text-slate-300">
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
          </div>
        </main>
      </div>
    </div>
  );
}