'use client';

import { useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  LayoutGrid,
  ShieldAlert,
  Ticket,
  ShoppingBag,
  Cpu,
  ExternalLink,
  Check,
  X,
  LogOut,
  Wifi,
  MapPin,
  Plus,
  RefreshCw,
  Copy,
  KeyRound,
  Save,
  Crosshair,
} from 'lucide-react';
import { SidebarShell } from '../../components/SidebarShell';

type SessionUser = {
  id: number;
  name: string;
  email: string;
  role: 'master_admin' | 'shop_admin' | 'mitra' | 'client';
};

type NodeRow = {
  id: number;
  name: string;
  location: string;
  last_seen_at: string | null;
  last_ip: string | null;
  policy_mode: string;
  floor_plan_x?: number | null;
  floor_plan_y?: number | null;
  api_token?: string | null;
};

type LogRow = {
  id: number;
  category: string;
  severity: string;
  metric_value: string;
  source_mac: string;
  created_at: string;
  nodes?: { name: string };
};

type OrderRow = {
  id: number;
  order_code: string;
  customer_name: string;
  whatsapp: string;
  amount: number;
  status: string;
  voucher_code: string | null;
};

type VoucherRow = {
  id: number;
  code: string;
  duration_minutes: number;
  status: string;
  mac_address: string | null;
};

type TabId = 'overview' | 'nodes' | 'orders' | 'logs' | 'vouchers';

const PLAN_W = 600;
const PLAN_H = 340;

export default function MasterAdminPage() {
  const router = useRouter();
  const planRef = useRef<HTMLDivElement>(null);

  const [user, setUser] = useState<SessionUser | null>(null);
  const [tab, setTab] = useState<TabId>('overview');
  const [nodes, setNodes] = useState<NodeRow[]>([]);
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [vouchers, setVouchers] = useState<VoucherRow[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);

  // State manajemen Node & Denah
  const [selectedNodeId, setSelectedNodeId] = useState<number | null>(null);
  const [nodeFeedback, setNodeFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busyNode, setBusyNode] = useState(false);
  const [copiedToken, setCopiedToken] = useState(false);

  // Form tambah node baru
  const [newName, setNewName] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [newX, setNewX] = useState(120);
  const [newY, setNewY] = useState(80);
  const [newToken, setNewToken] = useState('');

  // Form edit node terpilih
  const [editName, setEditName] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editX, setEditX] = useState(0);
  const [editY, setEditY] = useState(0);
  const [manualToken, setManualToken] = useState('');
  const [latestToken, setLatestToken] = useState<string | null>(null);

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
    const [ovRes, ordRes, nodesRes] = await Promise.all([
      fetch('/api/admin/overview'),
      fetch('/api/orders'),
      fetch('/api/admin/nodes'),
    ]);

    if (ovRes.ok) {
      const ov = await ovRes.json();
      setLogs(ov.logs || []);
      setVouchers(ov.vouchers || []);
      if (!nodesRes.ok && ov.nodes) setNodes(ov.nodes);
    }
    if (nodesRes.ok) {
      const data = await nodesRes.json();
      const list: NodeRow[] = Array.isArray(data) ? data : data.nodes || [];
      setNodes(list);
    }
    if (ordRes.ok) setOrders(await ordRes.json());
  };

  useEffect(() => {
    if (!user) return;
    loadAll();
    const t = setInterval(loadAll, 3000);
    return () => clearInterval(t);
  }, [user]);

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) ?? null;

  useEffect(() => {
    if (!selectedNode) return;
    setEditName(selectedNode.name);
    setEditLocation(selectedNode.location || '');
    setEditX(selectedNode.floor_plan_x ?? 120);
    setEditY(selectedNode.floor_plan_y ?? 80);
    setLatestToken(selectedNode.api_token ?? null);
    setManualToken('');
  }, [selectedNodeId]);

  const showNotice = (type: 'ok' | 'err', text: string) => {
    setNodeFeedback({ type, text });
    window.setTimeout(() => setNodeFeedback(null), 4000);
  };

  async function updateOrder(id: number, action: 'pay' | 'reject') {
    const res = await fetch('/api/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, action }),
    });
    if (res.ok) loadAll();
  }

  async function handleCreateNode(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setBusyNode(true);
    try {
      const payload: Record<string, unknown> = {
        name: newName.trim(),
        location: newLocation.trim() || 'Lantai 1',
        floor_plan_x: Number(newX),
        floor_plan_y: Number(newY),
      };
      if (newToken.trim()) payload.api_token = newToken.trim();

      const res = await fetch('/api/admin/nodes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice('err', data.error || 'Gagal menambah node.');
        return;
      }
      const created: NodeRow = data.node ?? data;
      setNewName('');
      setNewLocation('');
      setNewToken('');
      await loadAll();
      if (created?.id) setSelectedNodeId(created.id);
      if (created?.api_token || data.api_token) {
        setLatestToken(created?.api_token ?? data.api_token);
      }
      showNotice('ok', `Node "${created?.name || payload.name}" berhasil ditambahkan.`);
    } finally {
      setBusyNode(false);
    }
  }

  async function handleUpdateNode(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedNode) return;
    setBusyNode(true);
    try {
      const res = await fetch(`/api/admin/nodes/${selectedNode.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editName.trim(),
          location: editLocation.trim(),
          floor_plan_x: Number(editX),
          floor_plan_y: Number(editY),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice('err', data.error || 'Gagal menyimpan perubahan node.');
        return;
      }
      await loadAll();
      showNotice('ok', 'Nama, lokasi, dan koordinat denah tersimpan.');
    } finally {
      setBusyNode(false);
    }
  }

  async function handleRotateToken() {
    if (!selectedNode) return;
    setBusyNode(true);
    try {
      const res = await fetch(`/api/admin/nodes/${selectedNode.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rotate_token: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice('err', data.error || 'Gagal rotate token.');
        return;
      }
      const token = data.api_token ?? data.node?.api_token ?? null;
      if (token) setLatestToken(token);
      await loadAll();
      showNotice('ok', 'NODE_TOKEN berhasil di-regenerate.');
    } finally {
      setBusyNode(false);
    }
  }

  async function handleSetManualToken() {
    if (!selectedNode || !manualToken.trim()) return;
    setBusyNode(true);
    try {
      const res = await fetch(`/api/admin/nodes/${selectedNode.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ api_token: manualToken.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice('err', data.error || 'Gagal set token manual.');
        return;
      }
      setLatestToken(data.api_token ?? data.node?.api_token ?? manualToken.trim());
      setManualToken('');
      await loadAll();
      showNotice('ok', 'NODE_TOKEN manual berhasil disimpan.');
    } finally {
      setBusyNode(false);
    }
  }

  const handlePlanClick = (e: MouseEvent<HTMLDivElement>) => {
    if (!planRef.current) return;
    const rect = planRef.current.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * PLAN_W);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * PLAN_H);
    const clampedX = Math.max(0, Math.min(PLAN_W, x));
    const clampedY = Math.max(0, Math.min(PLAN_H, y));

    if (selectedNode) {
      setEditX(clampedX);
      setEditY(clampedY);
    } else {
      setNewX(clampedX);
      setNewY(clampedY);
    }
  };

  const handleCopyToken = async (token: string) => {
    try {
      await navigator.clipboard.writeText(token);
      setCopiedToken(true);
      window.setTimeout(() => setCopiedToken(false), 1800);
    } catch {
      // Abaikan kalau clipboard diblokir browser
    }
  };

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

  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  const navLabels: Record<TabId, string> = {
    overview: 'Dashboard AXEN',
    nodes: 'Manajemen Node & Denah',
    logs: 'Logs WIDS (P1)',
    orders: 'Pesanan Toko (P2)',
    vouchers: 'Vouchers (P2)',
  };

  return (
    <SidebarShell
      storageKey="axen-admin-sidebar"
      brandSubtitle="Master Admin"
      brandHref="/admin"
      activeId={tab}
      sectionLabel="MAIN"
      searchPlaceholder="Cari menu admin..."
      items={[
        {
          id: 'overview',
          label: 'Dashboard',
          icon: LayoutGrid,
          onClick: () => setTab('overview'),
          children: [
            {
              id: 'nodes',
              label: 'Node & Denah',
              badge: nodes.length,
              onClick: () => setTab('nodes'),
            },
            {
              id: 'logs',
              label: 'Logs WIDS',
              badge: criticalCount,
              badgeClassName: 'border-rose-400/35 bg-rose-500/20 text-rose-300',
              onClick: () => setTab('logs'),
            },
            {
              id: 'orders',
              label: 'Pesanan Toko',
              badge: pendingOrders,
              badgeClassName: 'border-amber-400/35 bg-amber-500/20 text-amber-300',
              onClick: () => setTab('orders'),
            },
            {
              id: 'vouchers',
              label: 'Vouchers',
              badge: vouchers.length,
              onClick: () => setTab('vouchers'),
            },
          ],
        },
        {
          id: 'nodes-quick',
          label: 'Node & Denah',
          icon: MapPin,
          badge: nodes.length,
          onClick: () => setTab('nodes'),
        },
        {
          id: 'logs-quick',
          label: 'Keamanan WIDS',
          icon: ShieldAlert,
          badge: criticalCount,
          badgeClassName: 'border-rose-400/35 bg-rose-500/20 text-rose-300',
          onClick: () => setTab('logs'),
        },
        {
          id: 'orders-quick',
          label: 'Pesanan',
          icon: ShoppingBag,
          badge: pendingOrders,
          badgeClassName: 'border-amber-400/35 bg-amber-500/20 text-amber-300',
          onClick: () => setTab('orders'),
        },
        {
          id: 'vouchers-quick',
          label: 'Voucher Aktif',
          icon: Ticket,
          onClick: () => setTab('vouchers'),
        },
      ]}
      secondaryLabel="NODES"
      secondaryItems={
        nodes.length > 0
          ? nodes.slice(0, 4).map((n) => {
              const online = Boolean(
                n.last_seen_at && Date.now() - new Date(n.last_seen_at).getTime() < 30_000
              );
              return {
                id: String(n.id),
                label: n.name,
                subtitle: online ? n.last_ip || 'Online' : 'Offline',
                initials: n.name.slice(0, 2).toUpperCase(),
                online,
                onClick: () => {
                  setSelectedNodeId(n.id);
                  setTab('nodes');
                },
              };
            })
          : [
              {
                id: 'node-empty',
                label: 'ESP-Router',
                subtitle: 'Menunggu node...',
                initials: 'ER',
                online: false,
                onClick: () => setTab('nodes'),
              },
            ]
      }
      profile={{
        name: user.name,
        subtitle: 'MASTER ADMIN',
        initials: initials || 'MA',
        online: true,
        actions: [
          { id: 'shop', label: 'Buka Toko (Client)', href: '/', icon: ExternalLink },
          { id: 'logout', label: 'Keluar', onClick: handleLogout, icon: LogOut, variant: 'danger' },
        ],
      }}
      mobileRightSlot={
        <>
          <Link
            href="/"
            className="btn-3d-ghost inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-bold text-slate-100"
          >
            <ExternalLink className="h-3 w-3" /> Toko
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1 rounded-xl border border-rose-400/25 bg-rose-500/15 px-2.5 py-1.5 text-[11px] font-bold text-rose-300"
          >
            <LogOut className="h-3 w-3" />
          </button>
        </>
      }
    >
      <main className="flex-1 p-4 sm:p-6 lg:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/12 pb-4 anim-up">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white">
              {navLabels[tab]}
            </h1>
            <p className="mt-0.5 text-xs text-slate-300/80">
              Pemantauan real-time WIDS, manajemen node &amp; denah, dan pesanan voucher AXEN.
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

        {nodeFeedback && (
          <div
            className={`mb-5 rounded-2xl border px-4 py-3 text-xs font-bold ${
              nodeFeedback.type === 'ok'
                ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
                : 'border-rose-400/35 bg-rose-500/15 text-rose-200'
            }`}
          >
            {nodeFeedback.text}
          </div>
        )}

        <div key={tab} className="space-y-6 anim-spring">
          {tab === 'nodes' && (
            <div className="grid gap-6 xl:grid-cols-12">
              {/* Kiri: Denah Interaktif & Daftar Node */}
              <div className="space-y-6 xl:col-span-7">
                <section className="slab-3d beam-border overflow-hidden rounded-3xl p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="flex items-center gap-2 text-sm font-extrabold text-white">
                        <MapPin className="h-4 w-4 text-sky-300" />
                        Denah Koordinat Node ({PLAN_W} × {PLAN_H})
                      </h2>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        Klik area denah untuk mengisi koordinat {selectedNode ? `node "${selectedNode.name}"` : 'node baru'}.
                      </p>
                    </div>
                    {selectedNode && (
                      <button
                        type="button"
                        onClick={() => setSelectedNodeId(null)}
                        className="btn-3d-ghost rounded-xl px-3 py-1.5 text-[11px] font-bold text-slate-200"
                      >
                        Mode Tambah Baru
                      </button>
                    )}
                  </div>

                  <div
                    ref={planRef}
                    onClick={handlePlanClick}
                    className="relative aspect-[600/340] w-full cursor-crosshair overflow-hidden rounded-2xl border border-sky-300/25 bg-[#070d1c]"
                    style={{
                      backgroundImage:
                        'linear-gradient(to right, rgba(148,163,184,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.12) 1px, transparent 1px)',
                      backgroundSize: '30px 30px',
                    }}
                  >
                    {nodes.map((n) => {
                      const online = Boolean(
                        n.last_seen_at && Date.now() - new Date(n.last_seen_at).getTime() < 30_000
                      );
                      const isSel = n.id === selectedNodeId;
                      const px = isSel ? editX : n.floor_plan_x ?? 120;
                      const py = isSel ? editY : n.floor_plan_y ?? 80;
                      return (
                        <button
                          key={n.id}
                          type="button"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            setSelectedNodeId(n.id);
                          }}
                          style={{
                            left: `${(px / PLAN_W) * 100}%`,
                            top: `${(py / PLAN_H) * 100}%`,
                          }}
                          className="group absolute -translate-x-1/2 -translate-y-1/2 focus:outline-none"
                          title={`${n.name} (${px}, ${py})`}
                        >
                          <span
                            className={`flex h-4 w-4 items-center justify-center rounded-full ring-2 transition ${
                              isSel
                                ? 'scale-125 bg-sky-400 ring-white shadow-[0_0_16px_rgba(56,189,248,0.95)]'
                                : online
                                ? 'bg-emerald-400 ring-[#070d1c] shadow-[0_0_12px_rgba(52,211,153,0.8)]'
                                : 'bg-slate-400 ring-[#070d1c]'
                            }`}
                          />
                          <span className="mt-1 block whitespace-nowrap rounded-md border border-white/15 bg-slate-950/90 px-1.5 py-0.5 font-mono text-[9px] font-bold text-slate-100">
                            {n.name}
                          </span>
                        </button>
                      );
                    })}

                    {/* Preview marker node baru saat mode tambah */}
                    {!selectedNode && (
                      <div
                        style={{
                          left: `${(newX / PLAN_W) * 100}%`,
                          top: `${(newY / PLAN_H) * 100}%`,
                        }}
                        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                      >
                        <Crosshair className="h-5 w-5 text-amber-300 drop-shadow-[0_0_8px_rgba(252,211,77,0.8)]" />
                      </div>
                    )}
                  </div>
                </section>

                <section className="slab-3d overflow-hidden rounded-3xl">
                  <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-5 py-4">
                    <h2 className="flex items-center gap-2 text-sm font-extrabold text-white">
                      <Cpu className="h-4 w-4 text-sky-300" />
                      Daftar Node Terdaftar
                    </h2>
                    <span className="keycap-3d rounded-lg px-2.5 py-0.5 font-mono text-[11px] font-bold text-sky-200 tabular-nums">
                      {nodes.length}
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-white/10 bg-slate-950/35 text-[11px] uppercase tracking-wider text-slate-300/80">
                          <th className="px-5 py-3 font-bold">Nama</th>
                          <th className="px-4 py-3 font-bold">Lokasi</th>
                          <th className="px-4 py-3 font-bold">Koordinat</th>
                          <th className="px-5 py-3 font-bold">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.07]">
                        {nodes.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="px-5 py-8 text-center text-slate-400">
                              Belum ada node terdaftar.
                            </td>
                          </tr>
                        ) : (
                          nodes.map((n) => {
                            const online = Boolean(
                              n.last_seen_at && Date.now() - new Date(n.last_seen_at).getTime() < 30_000
                            );
                            const isSel = n.id === selectedNodeId;
                            return (
                              <tr
                                key={n.id}
                                onClick={() => setSelectedNodeId(n.id)}
                                className={`cursor-pointer transition-colors ${
                                  isSel ? 'bg-sky-500/15' : 'hover:bg-sky-400/[0.06]'
                                }`}
                              >
                                <td className="whitespace-nowrap px-5 py-3.5 font-bold text-white">
                                  {n.name}
                                </td>
                                <td className="whitespace-nowrap px-4 py-3.5 text-slate-300">
                                  {n.location || '-'}
                                </td>
                                <td className="whitespace-nowrap px-4 py-3.5 font-mono text-sky-200 tabular-nums">
                                  ({n.floor_plan_x ?? 0}, {n.floor_plan_y ?? 0})
                                </td>
                                <td className="whitespace-nowrap px-5 py-3.5">
                                  <span
                                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                                      online
                                        ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-300'
                                        : 'border-white/15 bg-white/[0.05] text-slate-400'
                                    }`}
                                  >
                                    <span
                                      className={`h-1.5 w-1.5 rounded-full ${
                                        online ? 'bg-emerald-400' : 'bg-slate-500'
                                      }`}
                                    />
                                    {online ? 'Online' : 'Offline'}
                                  </span>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>

              {/* Kanan: Form Tambah Node / Edit Node & Rotate Token */}
              <div className="space-y-6 xl:col-span-5">
                {!selectedNode ? (
                  <form onSubmit={handleCreateNode} className="slab-3d rounded-3xl p-5 space-y-4">
                    <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                      <Plus className="h-4 w-4 text-sky-300" />
                      <h2 className="text-sm font-extrabold text-white">Tambah Node Baru</h2>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-[11px] font-bold text-slate-300">Nama Node</label>
                      <input
                        required
                        placeholder="Contoh: Node Ruang A"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        className="input-3d w-full rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-[11px] font-bold text-slate-300">Lokasi</label>
                      <input
                        required
                        placeholder="Contoh: Lantai 1"
                        value={newLocation}
                        onChange={(e) => setNewLocation(e.target.value)}
                        className="input-3d w-full rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1.5 block text-[11px] font-bold text-slate-300">floor_plan_x</label>
                        <input
                          type="number"
                          value={newX}
                          onChange={(e) => setNewX(Number(e.target.value))}
                          className="input-3d w-full rounded-xl px-3.5 py-2.5 font-mono text-xs text-white outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-[11px] font-bold text-slate-300">floor_plan_y</label>
                        <input
                          type="number"
                          value={newY}
                          onChange={(e) => setNewY(Number(e.target.value))}
                          className="input-3d w-full rounded-xl px-3.5 py-2.5 font-mono text-xs text-white outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-[11px] font-bold text-slate-300">
                        api_token <span className="font-normal text-slate-400">(opsional, auto wids_...)</span>
                      </label>
                      <input
                        placeholder="Kosongkan untuk generate otomatis"
                        value={newToken}
                        onChange={(e) => setNewToken(e.target.value)}
                        className="input-3d w-full rounded-xl px-3.5 py-2.5 font-mono text-xs text-white outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={busyNode}
                      className="btn-3d flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-extrabold text-white disabled:opacity-60"
                    >
                      <Plus className="h-4 w-4" />
                      {busyNode ? 'Menyimpan...' : 'Tambah Node'}
                    </button>
                  </form>
                ) : (
                  <>
                    <form onSubmit={handleUpdateNode} className="slab-3d rounded-3xl p-5 space-y-4">
                      <div className="flex items-center justify-between border-b border-white/10 pb-3">
                        <h2 className="flex items-center gap-2 text-sm font-extrabold text-white">
                          <Save className="h-4 w-4 text-sky-300" />
                          Edit Node #{selectedNode.id}
                        </h2>
                        <button
                          type="button"
                          onClick={() => setSelectedNodeId(null)}
                          className="text-[11px] font-bold text-slate-400 hover:text-white"
                        >
                          Batal
                        </button>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-[11px] font-bold text-slate-300">Nama Node</label>
                        <input
                          required
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="input-3d w-full rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-[11px] font-bold text-slate-300">Lokasi</label>
                        <input
                          required
                          value={editLocation}
                          onChange={(e) => setEditLocation(e.target.value)}
                          className="input-3d w-full rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="mb-1.5 block text-[11px] font-bold text-slate-300">floor_plan_x</label>
                          <input
                            type="number"
                            value={editX}
                            onChange={(e) => setEditX(Number(e.target.value))}
                            className="input-3d w-full rounded-xl px-3.5 py-2.5 font-mono text-xs text-white outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1.5 block text-[11px] font-bold text-slate-300">floor_plan_y</label>
                          <input
                            type="number"
                            value={editY}
                            onChange={(e) => setEditY(Number(e.target.value))}
                            className="input-3d w-full rounded-xl px-3.5 py-2.5 font-mono text-xs text-white outline-none"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={busyNode}
                        className="btn-3d flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-extrabold text-white disabled:opacity-60"
                      >
                        <Save className="h-4 w-4" />
                        {busyNode ? 'Menyimpan...' : 'Simpan Perubahan'}
                      </button>
                    </form>

                    <div className="slab-3d rounded-3xl p-5 space-y-4">
                      <div className="flex items-center justify-between border-b border-white/10 pb-3">
                        <h2 className="flex items-center gap-2 text-sm font-extrabold text-white">
                          <KeyRound className="h-4 w-4 text-amber-300" />
                          Manajemen NODE_TOKEN
                        </h2>
                      </div>

                      {latestToken && (
                        <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-3 py-2.5">
                          <code className="truncate font-mono text-[11px] font-bold text-emerald-200">
                            {latestToken}
                          </code>
                          <button
                            type="button"
                            onClick={() => handleCopyToken(latestToken)}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/15 bg-white/[0.08] px-2 py-1 text-[10px] font-bold text-white hover:bg-white/[0.15]"
                          >
                            <Copy className="h-3 w-3" />
                            {copiedToken ? 'Tersalin' : 'Salin'}
                          </button>
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={busyNode}
                        onClick={handleRotateToken}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/15 px-4 py-2.5 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-60"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Regenerate Token Otomatis
                      </button>

                      <div className="flex gap-2">
                        <input
                          placeholder="Set manual (wids_...)"
                          value={manualToken}
                          onChange={(e) => setManualToken(e.target.value)}
                          className="input-3d min-w-0 flex-1 rounded-xl px-3 py-2 font-mono text-xs text-white outline-none"
                        />
                        <button
                          type="button"
                          disabled={busyNode || !manualToken.trim()}
                          onClick={handleSetManualToken}
                          className="btn-3d-ghost shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold text-sky-200 disabled:opacity-50"
                        >
                          Simpan
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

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
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  l.severity === 'CRITICAL' ? 'animate-pulse bg-rose-400' : 'bg-amber-400'
                                }`}
                              />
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
    </SidebarShell>
  );
}