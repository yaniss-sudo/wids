'use client';

import { useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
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
  Users,
  Wand2,
  Activity,
  Gauge,
  Eye,
} from 'lucide-react';
import type { SessionUser, UserRole } from '@/lib/auth-session';
import { SidebarShell } from '../../components/SidebarShell';
import { OverviewPanel } from '../../components/OverviewPanel';
import type { WaveRow } from '../../components/OverviewPanel';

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

type NodeMetric = {
  node_id?: number;
  id?: number;
  name?: string;
  node_name?: string;
  location?: string;
  online?: boolean;
  last_ip?: string | null;
  network?: {
    upload_kbps?: number | null;
    gateway_rtt?: number | null;
    packet_loss?: number | null;
    pps?: number | null;
  };
  attack?: {
    deauth_pps?: number | null;
    beacon_pps?: number | null;
    probe_pps?: number | null;
    rogue_ap_count?: number | null;
    rogue_bssid?: string | null;
    attacker_mac?: string | null;
  };
};

type SecurityLogRow = {
  id: number | string;
  node_id?: number;
  node_name?: string;
  category?: string;
  severity?: string;
  metric_value?: string;
  source_mac?: string;
  attacker_mac?: string;
  rogue_bssid?: string;
  created_at?: string;
  nodes?: { name?: string };
};

type UserRow = {
  id: number;
  name: string;
  email: string;
  role: string;
  created_at?: string;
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

type TabId = 'overview' | 'monitoring' | 'nodes' | 'users' | 'orders' | 'logs' | 'vouchers';

const PLAN_W = 600;
const PLAN_H = 340;

function fmtNum(v: number | null | undefined, suffix = '') {
  if (v === null || v === undefined || Number.isNaN(Number(v))) return '-';
  return `${Number(v).toLocaleString('id-ID')}${suffix}`;
}

export default function MasterAdminPage() {
  const router = useRouter();
  const planRef = useRef<HTMLDivElement>(null);

  const [user, setUser] = useState<SessionUser | null>(null);
  const [tab, setTab] = useState<TabId>('overview');
  const [nodes, setNodes] = useState<NodeRow[]>([]);
  const [nodeMetrics, setNodeMetrics] = useState<NodeMetric[]>([]);
  const [securityLogs, setSecurityLogs] = useState<SecurityLogRow[]>([]);
  const [usersList, setUsersList] = useState<UserRow[]>([]);
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [vouchers, setVouchers] = useState<VoucherRow[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [waves, setWaves] = useState<WaveRow[]>([]);

  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Node & Denah
  const [selectedNodeId, setSelectedNodeId] = useState<number | null>(null);
  const [busyNode, setBusyNode] = useState(false);
  const [copiedToken, setCopiedToken] = useState(false);
  const [newName, setNewName] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [newX, setNewX] = useState(120);
  const [newY, setNewY] = useState(80);
  const [newToken, setNewToken] = useState('');
  const [editName, setEditName] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editX, setEditX] = useState(0);
  const [editY, setEditY] = useState(0);
  const [manualToken, setManualToken] = useState('');
  const [latestToken, setLatestToken] = useState<string | null>(null);

  // Kelola Akun
  const [uName, setUName] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uPassword, setUPassword] = useState('');
  const [uRole, setURole] = useState<Exclude<UserRole, 'client'>>('mitra');
  const [busyUser, setBusyUser] = useState(false);

  // Generate Voucher Langsung
  const [genQty, setGenQty] = useState(10);
  const [genDuration, setGenDuration] = useState(60);
  const [genPrefix, setGenPrefix] = useState('AXN');
  const [busyGen, setBusyGen] = useState(false);
  const [generatedCodes, setGeneratedCodes] = useState<string[]>([]);

  const isViewer = user?.role === 'viewer';

  useEffect(() => {
    fetch('/api/auth/me').then(async (res) => {
      if (!res.ok) return router.replace('/login');
      const { user: u } = await res.json();
      if (u.role === 'shop_admin') return router.replace('/admin/toko');
      if (u.role === 'mitra') return router.replace('/mitra');
      if (u.role !== 'master_admin' && u.role !== 'viewer') return router.replace('/');
      setUser(u);
    });
  }, [router]);

  const showNotice = (type: 'ok' | 'err', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => setNotice(null), 4000);
  };

  const loadAll = async (currentRole?: UserRole) => {
    const role = currentRole ?? user?.role;
    const [ovRes, ordRes, nodesRes, usersRes, monRes] = await Promise.all([
      fetch('/api/admin/overview'),
      fetch('/api/orders'),
      fetch('/api/admin/nodes'),
      role === 'master_admin' ? fetch('/api/admin/users') : Promise.resolve(null),
      fetch('/api/admin/monitoring'),
    ]);

    if (ovRes.ok) {
      const ov = await ovRes.json();
      setLogs(ov.logs || []);
      setVouchers(ov.vouchers || []);
      setWaves(ov.waves || []);
      if (!nodesRes.ok && ov.nodes) setNodes(ov.nodes);
    }
    if (nodesRes.ok) {
      const data = await nodesRes.json();
      setNodes(Array.isArray(data) ? data : data.nodes || []);
    }
    if (usersRes && usersRes.ok) {
      const data = await usersRes.json();
      setUsersList(Array.isArray(data) ? data : data.users || []);
    }
    if (monRes.ok) {
      const mon = await monRes.json();
      setNodeMetrics(Array.isArray(mon.node_metrics) ? mon.node_metrics : []);
      setSecurityLogs(Array.isArray(mon.security_logs) ? mon.security_logs : []);
    }
    if (ordRes.ok) setOrders(await ordRes.json());
  };

  useEffect(() => {
    if (!user) return;
    loadAll(user.role);
    const t = setInterval(() => loadAll(user.role), 3000);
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
  }, [selectedNodeId, selectedNode]);

  async function updateOrder(id: number, action: 'pay' | 'reject') {
    if (isViewer) return;
    const res = await fetch('/api/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, action }),
    });
    if (res.ok) loadAll();
  }

  async function handleCreateNode(e: React.FormEvent) {
    e.preventDefault();
    if (isViewer || !newName.trim()) return;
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
      if (!res.ok) return showNotice('err', data.error || 'Gagal menambah node.');
      const created: NodeRow = data.node ?? data;
      setNewName('');
      setNewLocation('');
      setNewToken('');
      await loadAll();
      if (created?.id) setSelectedNodeId(created.id);
      if (created?.api_token || data.api_token) setLatestToken(created?.api_token ?? data.api_token);
      showNotice('ok', `Node "${created?.name || payload.name}" berhasil ditambahkan.`);
    } finally {
      setBusyNode(false);
    }
  }

  async function handleUpdateNode(e: React.FormEvent) {
    e.preventDefault();
    if (isViewer || !selectedNode) return;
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
      if (!res.ok) return showNotice('err', data.error || 'Gagal menyimpan perubahan node.');
      await loadAll();
      showNotice('ok', 'Nama, lokasi, dan koordinat denah tersimpan.');
    } finally {
      setBusyNode(false);
    }
  }

  async function handleRotateToken() {
    if (isViewer || !selectedNode) return;
    setBusyNode(true);
    try {
      const res = await fetch(`/api/admin/nodes/${selectedNode.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rotate_token: true }),
      });
      const data = await res.json();
      if (!res.ok) return showNotice('err', data.error || 'Gagal rotate token.');
      const token = data.api_token ?? data.node?.api_token ?? null;
      if (token) setLatestToken(token);
      await loadAll();
      showNotice('ok', 'NODE_TOKEN berhasil di-regenerate.');
    } finally {
      setBusyNode(false);
    }
  }

  async function handleSetManualToken() {
    if (isViewer || !selectedNode || !manualToken.trim()) return;
    setBusyNode(true);
    try {
      const res = await fetch(`/api/admin/nodes/${selectedNode.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ api_token: manualToken.trim() }),
      });
      const data = await res.json();
      if (!res.ok) return showNotice('err', data.error || 'Gagal set token manual.');
      setLatestToken(data.api_token ?? data.node?.api_token ?? manualToken.trim());
      setManualToken('');
      await loadAll();
      showNotice('ok', 'NODE_TOKEN manual berhasil disimpan.');
    } finally {
      setBusyNode(false);
    }
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    if (isViewer) return;
    setBusyUser(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: uName.trim(),
          email: uEmail.trim(),
          password: uPassword,
          role: uRole,
        }),
      });
      const data = await res.json();
      if (!res.ok) return showNotice('err', data.error || 'Gagal membuat akun.');
      setUName('');
      setUEmail('');
      setUPassword('');
      await loadAll();
      showNotice('ok', `Akun "${data.user?.name || uName}" berhasil dibuat.`);
    } finally {
      setBusyUser(false);
    }
  }

  async function handleGenerateVouchers(e: React.FormEvent) {
    e.preventDefault();
    if (isViewer) return;
    setBusyGen(true);
    try {
      const res = await fetch('/api/admin/vouchers/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quantity: Number(genQty),
          duration_minutes: Number(genDuration),
          prefix: genPrefix.trim() || 'AXN',
        }),
      });
      const data = await res.json();
      if (!res.ok) return showNotice('err', data.error || 'Gagal generate voucher.');
      const list = Array.isArray(data.vouchers)
        ? data.vouchers.map((v: VoucherRow | string) => (typeof v === 'string' ? v : v.code))
        : Array.isArray(data.codes)
        ? data.codes
        : [];
      setGeneratedCodes(list);
      await loadAll();
      showNotice('ok', `Berhasil generate ${list.length || genQty} voucher.`);
    } finally {
      setBusyGen(false);
    }
  }

  const handlePlanClick = (e: MouseEvent<HTMLDivElement>) => {
    if (isViewer || !planRef.current) return;
    const rect = planRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(PLAN_W, Math.round(((e.clientX - rect.left) / rect.width) * PLAN_W)));
    const y = Math.max(0, Math.min(PLAN_H, Math.round(((e.clientY - rect.top) / rect.height) * PLAN_H)));
    if (selectedNode) {
      setEditX(x);
      setEditY(y);
    } else {
      setNewX(x);
      setNewY(y);
    }
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedToken(true);
      window.setTimeout(() => setCopiedToken(false), 1800);
    } catch {
      // Abaikan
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
          <span className="anim-ripple absolute h-14 w-14 rounded-full border border-brand-400/50" />
          <span className="keycap-3d relative flex h-12 w-12 items-center justify-center rounded-2xl">
            <Wifi className="h-5 w-5 text-brand-200" />
          </span>
        </div>
        <span>Memeriksa akses AXEN...</span>
      </div>
    );
  }

  const onlineFromMetrics = nodeMetrics.filter((m) => Boolean(m.online)).length;
  const onlineFromNodes = nodes.filter(
    (n) => n.last_seen_at && Date.now() - new Date(n.last_seen_at).getTime() < 30_000
  ).length;
  const onlineCount = nodeMetrics.length > 0 ? onlineFromMetrics : onlineFromNodes;
  const totalNodesCount = nodeMetrics.length > 0 ? nodeMetrics.length : nodes.length;

  const totalUploadKbps = nodeMetrics.reduce((acc, m) => acc + (Number(m.network?.upload_kbps) || 0), 0);
  const peakDeauthPps = nodeMetrics.reduce(
    (max, m) => Math.max(max, Number(m.attack?.deauth_pps) || 0),
    0
  );

  const effectiveLogs = securityLogs.length > 0 ? securityLogs : logs;
  const criticalCount = effectiveLogs.filter((l) => l.severity === 'CRITICAL').length;
  const pendingOrders = orders.filter((o) => o.status === 'pending').length;
  const paidOrders = orders.filter((o) => o.status === 'paid');
  const paidTotal = paidOrders.reduce((a, o) => a + (Number(o.amount) || 0), 0);
  const vouchersAvailable = vouchers.filter((v) => v.status === 'available').length;

  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  const navLabels: Record<TabId, string> = {
    overview: 'Dashboard AXEN',
    monitoring: 'Monitoring Serangan & Kecepatan Jaringan',
    nodes: 'Manajemen Node & Denah',
    users: 'Kelola Akun (Admin / Mitra / Viewer)',
    logs: 'Logs WIDS (P1)',
    orders: 'Pesanan Toko (P2)',
    vouchers: 'Vouchers & Generate',
  };

  return (
    <SidebarShell
      storageKey="axen-admin-sidebar"
      brandSubtitle={isViewer ? 'Viewer (Read-Only)' : 'Master Admin'}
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
            { id: 'monitoring', label: 'Monitoring Node', badge: nodeMetrics.length, onClick: () => setTab('monitoring') },
            { id: 'nodes', label: 'Node & Denah', badge: nodes.length, onClick: () => setTab('nodes') },
            ...(!isViewer ? [{ id: 'users', label: 'Kelola Akun', badge: usersList.length, onClick: () => setTab('users') }] : []),
            { id: 'logs', label: 'Logs WIDS', badge: criticalCount, badgeClassName: 'border-rose-400/35 bg-rose-500/20 text-rose-300', onClick: () => setTab('logs') },
            { id: 'orders', label: 'Pesanan Toko', badge: pendingOrders, badgeClassName: 'border-amber-400/35 bg-amber-500/20 text-amber-300', onClick: () => setTab('orders') },
            { id: 'vouchers', label: 'Vouchers', badge: vouchers.length, onClick: () => setTab('vouchers') },
          ],
        },
        { id: 'monitoring-quick', label: 'Monitoring Node', icon: Activity, badge: nodeMetrics.length, onClick: () => setTab('monitoring') },
        { id: 'nodes-quick', label: 'Node & Denah', icon: MapPin, badge: nodes.length, onClick: () => setTab('nodes') },
        ...(!isViewer ? [{ id: 'users-quick', label: 'Kelola Akun', icon: Users, badge: usersList.length, onClick: () => setTab('users') }] : []),
        { id: 'logs-quick', label: 'Keamanan WIDS', icon: ShieldAlert, badge: criticalCount, badgeClassName: 'border-rose-400/35 bg-rose-500/20 text-rose-300', onClick: () => setTab('logs') },
        { id: 'orders-quick', label: 'Pesanan', icon: ShoppingBag, badge: pendingOrders, badgeClassName: 'border-amber-400/35 bg-amber-500/20 text-amber-300', onClick: () => setTab('orders') },
        { id: 'vouchers-quick', label: 'Voucher', icon: Ticket, onClick: () => setTab('vouchers') },
      ]}
      secondaryLabel="NODES"
      secondaryItems={
        nodeMetrics.length > 0
          ? nodeMetrics.slice(0, 4).map((m, idx) => {
              const label = m.name || m.node_name || `Node ${m.node_id ?? idx + 1}`;
              return {
                id: String(m.node_id ?? m.id ?? idx),
                label,
                subtitle: m.online ? `${fmtNum(m.network?.upload_kbps, ' kbps')}` : 'Offline',
                initials: label.slice(0, 2).toUpperCase(),
                online: Boolean(m.online),
                onClick: () => setTab('monitoring'),
              };
            })
          : nodes.length > 0
          ? nodes.slice(0, 4).map((n) => {
              const online = Boolean(n.last_seen_at && Date.now() - new Date(n.last_seen_at).getTime() < 30_000);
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
          : [{ id: 'node-empty', label: 'ESP-Router', subtitle: 'Menunggu node...', initials: 'ER', online: false, onClick: () => setTab('monitoring') }]
      }
      profile={{
        name: user.name,
        avatarSrc: /yanis/i.test(user.name) ? '/img/yanissullah.jpg' : undefined,
        subtitle: isViewer ? 'VIEWER (DOSEN)' : 'MASTER ADMIN',
        initials: initials || (isViewer ? 'VW' : 'MA'),
        online: true,
        actions: [
          ...(!isViewer ? [{ id: 'shop-admin', label: 'Admin Pengelola', href: '/admin/toko', icon: ShoppingBag }] : []),
          { id: 'shop', label: 'Buka Toko (Client)', href: '/', icon: ExternalLink },
          { id: 'logout', label: 'Keluar', onClick: handleLogout, icon: LogOut, variant: 'danger' },
        ],
      }}
      mobileRightSlot={
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1 rounded-xl border border-rose-400/25 bg-rose-500/15 px-2.5 py-1.5 text-[11px] font-bold text-rose-300"
        >
          <LogOut className="h-3 w-3" />
        </button>
      }
    >
      <main className="flex-1 p-4 sm:p-6 lg:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/12 pb-4 anim-up">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white">{navLabels[tab]}</h1>
            <p className="mt-0.5 text-xs text-slate-300/80">
              {isViewer
                ? 'Akses pemantauan read-only untuk viewer.mohon maaf Seluruh aksi dan perubahan data dinonaktifkan.'
                : 'Pemantauan real-time WIDS, telemetri jaringan per node, manajemen akun, dan voucher AXEN.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {isViewer && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/35 bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-sky-200">
                <Eye className="h-3.5 w-3.5" />
                MODE READ-ONLY
              </span>
            )}
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/12 px-3.5 py-1.5 text-xs font-bold text-emerald-300">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              LIVE · 3s
            </div>
          </div>
        </div>

        <div className="slab-3d mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-2.5 rounded-2xl px-5 py-3.5 text-xs font-semibold text-slate-300 anim-up anim-d1">
          <span className="inline-flex items-center gap-2">
            <Cpu className="h-4 w-4 text-brand-300" />
            Node Online: <strong className="font-mono text-sm text-white tabular-nums">{onlineCount}/{totalNodesCount}</strong>
          </span>
          <span className="inline-flex items-center gap-2">
            <Gauge className="h-4 w-4 text-brand-300" />
            Upload Total: <strong className="font-mono text-sm text-brand-200 tabular-nums">{totalUploadKbps.toLocaleString('id-ID')} kbps</strong>
          </span>
          <span className="inline-flex items-center gap-2">
            <Activity className="h-4 w-4 text-amber-300" />
            Peak Deauth: <strong className="font-mono text-sm text-amber-200 tabular-nums">{peakDeauthPps.toLocaleString('id-ID')} pps</strong>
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

        {notice && (
          <div
            className={`mb-5 rounded-2xl border px-4 py-3 text-xs font-bold ${
              notice.type === 'ok'
                ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
                : 'border-rose-400/35 bg-rose-500/15 text-rose-200'
            }`}
          >
            {notice.text}
          </div>
        )}

        <div key={tab} className="space-y-6 anim-spring">
          {tab === 'monitoring' && (
            <div className="space-y-6">
              <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {nodeMetrics.length === 0 ? (
                  <div className="slab-3d col-span-full rounded-3xl p-8 text-center text-xs text-slate-400">
                    Belum ada telemetri node dari <code className="font-mono text-brand-300">GET /api/admin/monitoring</code>.
                  </div>
                ) : (
                  nodeMetrics.map((m, idx) => {
                    const id = m.node_id ?? m.id ?? idx;
                    const title = m.name || m.node_name || `Node #${id}`;
                    const rogueCount = Number(m.attack?.rogue_ap_count) || 0;
                    const deauth = Number(m.attack?.deauth_pps) || 0;
                    const underAttack = rogueCount > 0 || deauth > 0;
                    return (
                      <div
                        key={id}
                        className={`slab-3d rounded-3xl p-5 space-y-4 ${
                          underAttack ? 'border-rose-400/35' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-3">
                          <div>
                            <div className="text-sm font-extrabold text-white">{title}</div>
                            <div className="font-mono text-[10px] text-slate-400">
                              {m.location || 'Lokasi belum diatur'} {m.last_ip ? `· ${m.last_ip}` : ''}
                            </div>
                          </div>
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                              m.online
                                ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-300'
                                : 'border-white/15 bg-white/[0.05] text-slate-400'
                            }`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${m.online ? 'bg-emerald-400' : 'bg-slate-500'}`} />
                            {m.online ? 'Online' : 'Offline'}
                          </span>
                        </div>

                        <div>
                          <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-brand-300/90">
                            Jaringan
                          </div>
                          <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                            <div className="rounded-xl border border-white/10 bg-slate-950/40 px-3 py-2">
                              <div className="text-[10px] text-slate-400">Upload</div>
                              <div className="font-bold text-white">{fmtNum(m.network?.upload_kbps, ' kbps')}</div>
                            </div>
                            <div className="rounded-xl border border-white/10 bg-slate-950/40 px-3 py-2">
                              <div className="text-[10px] text-slate-400">Gateway RTT</div>
                              <div className="font-bold text-white">{fmtNum(m.network?.gateway_rtt, ' ms')}</div>
                            </div>
                            <div className="rounded-xl border border-white/10 bg-slate-950/40 px-3 py-2">
                              <div className="text-[10px] text-slate-400">Packet Loss</div>
                              <div className="font-bold text-white">{fmtNum(m.network?.packet_loss, '%')}</div>
                            </div>
                            <div className="rounded-xl border border-white/10 bg-slate-950/40 px-3 py-2">
                              <div className="text-[10px] text-slate-400">PPS</div>
                              <div className="font-bold text-white">{fmtNum(m.network?.pps)}</div>
                            </div>
                          </div>
                        </div>

                        <div>
                          <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-rose-300/90">
                            Serangan (WIDS)
                          </div>
                          <div className="grid grid-cols-3 gap-2 font-mono text-xs">
                            <div className="rounded-xl border border-white/10 bg-slate-950/40 px-2.5 py-2">
                              <div className="text-[9px] text-slate-400">Deauth</div>
                              <div className="font-bold text-rose-300">{fmtNum(m.attack?.deauth_pps)}</div>
                            </div>
                            <div className="rounded-xl border border-white/10 bg-slate-950/40 px-2.5 py-2">
                              <div className="text-[9px] text-slate-400">Beacon</div>
                              <div className="font-bold text-amber-200">{fmtNum(m.attack?.beacon_pps)}</div>
                            </div>
                            <div className="rounded-xl border border-white/10 bg-slate-950/40 px-2.5 py-2">
                              <div className="text-[9px] text-slate-400">Probe</div>
                              <div className="font-bold text-brand-200">{fmtNum(m.attack?.probe_pps)}</div>
                            </div>
                          </div>
                          <div className="mt-2.5 space-y-1 rounded-xl border border-white/10 bg-slate-950/35 px-3 py-2 font-mono text-[11px] text-slate-300">
                            <div className="flex items-center justify-between">
                              <span className="text-slate-400">Rogue AP</span>
                              <span className={rogueCount > 0 ? 'font-bold text-rose-300' : 'text-slate-200'}>
                                {rogueCount}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-slate-400">Rogue BSSID</span>
                              <span className="truncate text-amber-200">{m.attack?.rogue_bssid || '-'}</span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-slate-400">Attacker MAC</span>
                              <span className="truncate text-rose-200">{m.attack?.attacker_mac || '-'}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </section>

              <section className="slab-3d beam-border overflow-hidden rounded-3xl">
                <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-5 py-4">
                  <h2 className="flex items-center gap-2 text-sm font-extrabold text-white">
                    <ShieldAlert className="h-4 w-4 text-rose-300" />
                    Riwayat Insiden Keamanan (security_logs)
                  </h2>
                  <span className="keycap-3d rounded-lg px-2.5 py-0.5 font-mono text-[11px] font-bold text-brand-200">
                    {securityLogs.length}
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
                        <th className="px-4 py-3 font-bold">Attacker MAC</th>
                        <th className="px-5 py-3 font-bold">Rogue BSSID</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.07]">
                      {securityLogs.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-5 py-8 text-center text-slate-400">
                            Belum ada riwayat insiden serangan.
                          </td>
                        </tr>
                      ) : (
                        securityLogs.map((s) => (
                          <tr key={s.id} className="hover:bg-brand-400/[0.06]">
                            <td className="px-5 py-3.5 font-mono text-slate-300">
                              {s.created_at ? new Date(s.created_at).toLocaleTimeString('id-ID') : '-'}
                            </td>
                            <td className="px-4 py-3.5 text-slate-100">
                              {s.node_name || s.nodes?.name || (s.node_id ? `Node #${s.node_id}` : '-')}
                            </td>
                            <td className="px-4 py-3.5 font-bold text-white">{s.category || '-'}</td>
                            <td className="px-4 py-3.5">
                              <span
                                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                                  s.severity === 'CRITICAL'
                                    ? 'border-rose-400/35 bg-rose-500/18 text-rose-300'
                                    : 'border-amber-400/35 bg-amber-500/15 text-amber-300'
                                }`}
                              >
                                {s.severity || 'INFO'}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 font-mono text-brand-200">{s.metric_value || '-'}</td>
                            <td className="px-4 py-3.5 font-mono text-rose-200">
                              {s.attacker_mac || s.source_mac || '-'}
                            </td>
                            <td className="px-5 py-3.5 font-mono text-amber-200">{s.rogue_bssid || '-'}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {tab === 'nodes' && (
            <div className="grid gap-6 xl:grid-cols-12">
              <div className={`space-y-6 ${isViewer ? 'xl:col-span-12' : 'xl:col-span-7'}`}>
                <section className="slab-3d beam-border overflow-hidden rounded-3xl p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="flex items-center gap-2 text-sm font-extrabold text-white">
                        <MapPin className="h-4 w-4 text-brand-300" />
                        Denah Koordinat Node ({PLAN_W} × {PLAN_H})
                      </h2>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {isViewer
                          ? 'Mode read-only: posisi titik node ditampilkan sesuai koordinat tersimpan.'
                          : `Klik area denah untuk mengisi koordinat ${selectedNode ? `node "${selectedNode.name}"` : 'node baru'}.`}
                      </p>
                    </div>
                    {!isViewer && selectedNode && (
                      <button type="button" onClick={() => setSelectedNodeId(null)} className="btn-3d-ghost rounded-xl px-3 py-1.5 text-[11px] font-bold text-slate-200">
                        Mode Tambah Baru
                      </button>
                    )}
                  </div>
                  <div
                    ref={planRef}
                    onClick={handlePlanClick}
                    className={`relative aspect-[600/340] w-full scope-dark overflow-hidden rounded-2xl border border-brand-300/25 bg-[#08120f] ${
                      isViewer ? 'cursor-default' : 'cursor-crosshair'
                    }`}
                    style={{
                      backgroundImage:
                        'linear-gradient(to right, rgba(148,163,184,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.12) 1px, transparent 1px)',
                      backgroundSize: '30px 30px',
                    }}
                  >
                    {nodes.map((n) => {
                      const online = Boolean(n.last_seen_at && Date.now() - new Date(n.last_seen_at).getTime() < 30_000);
                      const isSel = !isViewer && n.id === selectedNodeId;
                      const px = isSel ? editX : n.floor_plan_x ?? 120;
                      const py = isSel ? editY : n.floor_plan_y ?? 80;
                      return (
                        <button
                          key={n.id}
                          type="button"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            if (!isViewer) setSelectedNodeId(n.id);
                          }}
                          style={{ left: `${(px / PLAN_W) * 100}%`, top: `${(py / PLAN_H) * 100}%` }}
                          className="group absolute -translate-x-1/2 -translate-y-1/2 focus:outline-none"
                        >
                          <span
                            className={`flex h-4 w-4 items-center justify-center rounded-full ring-2 transition ${
                              isSel ? 'scale-125 bg-brand-400 ring-white shadow-[0_0_16px_rgba(61,220,132,0.95)]' : online ? 'bg-emerald-400 ring-[#08120f]' : 'bg-slate-400 ring-[#08120f]'
                            }`}
                          />
                          <span className="mt-1 block whitespace-nowrap rounded-md border border-white/15 bg-slate-950/90 px-1.5 py-0.5 font-mono text-[9px] font-bold text-slate-100">
                            {n.name}
                          </span>
                        </button>
                      );
                    })}
                    {!isViewer && !selectedNode && (
                      <div style={{ left: `${(newX / PLAN_W) * 100}%`, top: `${(newY / PLAN_H) * 100}%` }} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2">
                        <Crosshair className="h-5 w-5 text-amber-300" />
                      </div>
                    )}
                  </div>
                </section>

                <section className="slab-3d overflow-hidden rounded-3xl">
                  <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-5 py-4">
                    <h2 className="flex items-center gap-2 text-sm font-extrabold text-white">
                      <Cpu className="h-4 w-4 text-brand-300" /> Daftar Node
                    </h2>
                    <span className="keycap-3d rounded-lg px-2.5 py-0.5 font-mono text-[11px] font-bold text-brand-200">{nodes.length}</span>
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
                          <tr><td colSpan={4} className="px-5 py-8 text-center text-slate-400">Belum ada node terdaftar.</td></tr>
                        ) : (
                          nodes.map((n) => {
                            const online = Boolean(n.last_seen_at && Date.now() - new Date(n.last_seen_at).getTime() < 30_000);
                            return (
                              <tr
                                key={n.id}
                                onClick={() => { if (!isViewer) setSelectedNodeId(n.id); }}
                                className={`${isViewer ? '' : 'cursor-pointer'} transition-colors ${!isViewer && n.id === selectedNodeId ? 'bg-brand-500/15' : 'hover:bg-brand-400/[0.06]'}`}
                              >
                                <td className="px-5 py-3.5 font-bold text-white">{n.name}</td>
                                <td className="px-4 py-3.5 text-slate-300">{n.location || '-'}</td>
                                <td className="px-4 py-3.5 font-mono text-brand-200">({n.floor_plan_x ?? 0}, {n.floor_plan_y ?? 0})</td>
                                <td className="px-5 py-3.5">
                                  <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${online ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-300' : 'border-white/15 bg-white/[0.05] text-slate-400'}`}>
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

              {!isViewer && (
                <div className="space-y-6 xl:col-span-5">
                  {!selectedNode ? (
                    <form onSubmit={handleCreateNode} className="slab-3d rounded-3xl p-5 space-y-4">
                      <h2 className="flex items-center gap-2 border-b border-white/10 pb-3 text-sm font-extrabold text-white">
                        <Plus className="h-4 w-4 text-brand-300" /> Tambah Node Baru
                      </h2>
                      <input required placeholder="Nama Node" value={newName} onChange={(e) => setNewName(e.target.value)} className="input-3d w-full rounded-xl px-3.5 py-2.5 text-xs text-white outline-none" />
                      <input required placeholder="Lokasi (contoh: Lantai 1)" value={newLocation} onChange={(e) => setNewLocation(e.target.value)} className="input-3d w-full rounded-xl px-3.5 py-2.5 text-xs text-white outline-none" />
                      <div className="grid grid-cols-2 gap-3">
                        <input type="number" placeholder="X" value={newX} onChange={(e) => setNewX(Number(e.target.value))} className="input-3d w-full rounded-xl px-3.5 py-2.5 font-mono text-xs text-white outline-none" />
                        <input type="number" placeholder="Y" value={newY} onChange={(e) => setNewY(Number(e.target.value))} className="input-3d w-full rounded-xl px-3.5 py-2.5 font-mono text-xs text-white outline-none" />
                      </div>
                      <input placeholder="api_token (opsional, auto wids_...)" value={newToken} onChange={(e) => setNewToken(e.target.value)} className="input-3d w-full rounded-xl px-3.5 py-2.5 font-mono text-xs text-white outline-none" />
                      <button type="submit" disabled={busyNode} className="btn-3d flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-extrabold text-white disabled:opacity-60">
                        <Plus className="h-4 w-4" /> {busyNode ? 'Menyimpan...' : 'Tambah Node'}
                      </button>
                    </form>
                  ) : (
                    <>
                      <form onSubmit={handleUpdateNode} className="slab-3d rounded-3xl p-5 space-y-4">
                        <div className="flex items-center justify-between border-b border-white/10 pb-3">
                          <h2 className="flex items-center gap-2 text-sm font-extrabold text-white">
                            <Save className="h-4 w-4 text-brand-300" /> Edit Node #{selectedNode.id}
                          </h2>
                          <button type="button" onClick={() => setSelectedNodeId(null)} className="text-[11px] font-bold text-slate-400 hover:text-white">Batal</button>
                        </div>
                        <input required value={editName} onChange={(e) => setEditName(e.target.value)} className="input-3d w-full rounded-xl px-3.5 py-2.5 text-xs text-white outline-none" />
                        <input required value={editLocation} onChange={(e) => setEditLocation(e.target.value)} className="input-3d w-full rounded-xl px-3.5 py-2.5 text-xs text-white outline-none" />
                        <div className="grid grid-cols-2 gap-3">
                          <input type="number" value={editX} onChange={(e) => setEditX(Number(e.target.value))} className="input-3d w-full rounded-xl px-3.5 py-2.5 font-mono text-xs text-white outline-none" />
                          <input type="number" value={editY} onChange={(e) => setEditY(Number(e.target.value))} className="input-3d w-full rounded-xl px-3.5 py-2.5 font-mono text-xs text-white outline-none" />
                        </div>
                        <button type="submit" disabled={busyNode} className="btn-3d flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-extrabold text-white disabled:opacity-60">
                          <Save className="h-4 w-4" /> Simpan Perubahan
                        </button>
                      </form>

                      <div className="slab-3d rounded-3xl p-5 space-y-4">
                        <h2 className="flex items-center gap-2 border-b border-white/10 pb-3 text-sm font-extrabold text-white">
                          <KeyRound className="h-4 w-4 text-amber-300" /> NODE_TOKEN
                        </h2>
                        {latestToken && (
                          <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-3 py-2.5">
                            <code className="truncate font-mono text-[11px] font-bold text-emerald-200">{latestToken}</code>
                            <button type="button" onClick={() => handleCopy(latestToken)} className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/15 bg-white/[0.08] px-2 py-1 text-[10px] font-bold text-white">
                              <Copy className="h-3 w-3" /> {copiedToken ? 'Tersalin' : 'Salin'}
                            </button>
                          </div>
                        )}
                        <button type="button" disabled={busyNode} onClick={handleRotateToken} className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/15 px-4 py-2.5 text-xs font-bold text-amber-200">
                          <RefreshCw className="h-3.5 w-3.5" /> Regenerate Token Otomatis
                        </button>
                        <div className="flex gap-2">
                          <input placeholder="Set manual (wids_...)" value={manualToken} onChange={(e) => setManualToken(e.target.value)} className="input-3d min-w-0 flex-1 rounded-xl px-3 py-2 font-mono text-xs text-white outline-none" />
                          <button type="button" disabled={busyNode || !manualToken.trim()} onClick={handleSetManualToken} className="btn-3d-ghost rounded-xl px-3.5 py-2 text-xs font-bold text-brand-200">
                            Simpan
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {tab === 'users' && !isViewer && (
            <div className="grid gap-6 lg:grid-cols-12">
              <form onSubmit={handleCreateUser} className="slab-3d rounded-3xl p-5 space-y-4 lg:col-span-4">
                <h2 className="flex items-center gap-2 border-b border-white/10 pb-3 text-sm font-extrabold text-white">
                  <Plus className="h-4 w-4 text-brand-300" /> Buat Akun Baru
                </h2>
                <input required placeholder="Nama Lengkap" value={uName} onChange={(e) => setUName(e.target.value)} className="input-3d w-full rounded-xl px-3.5 py-2.5 text-xs text-white outline-none" />
                <input required type="email" placeholder="Email" value={uEmail} onChange={(e) => setUEmail(e.target.value)} className="input-3d w-full rounded-xl px-3.5 py-2.5 text-xs text-white outline-none" />
                <input required type="password" placeholder="Password" value={uPassword} onChange={(e) => setUPassword(e.target.value)} className="input-3d w-full rounded-xl px-3.5 py-2.5 text-xs text-white outline-none" />
                <select
                  value={uRole}
                  onChange={(e) => setURole(e.target.value as Exclude<UserRole, 'client'>)}
                  className="input-3d w-full rounded-xl bg-slate-950 px-3.5 py-2.5 text-xs text-white outline-none"
                >
                  <option value="mitra">Mitra</option>
                  <option value="shop_admin">Admin Pengelola (shop_admin)</option>
                  <option value="master_admin">Master Admin</option>
                  <option value="viewer">Viewer (Read-Only / Dosen)</option>
                </select>
                <button type="submit" disabled={busyUser} className="btn-3d flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-extrabold text-white disabled:opacity-60">
                  <Plus className="h-4 w-4" /> {busyUser ? 'Menyimpan...' : 'Buat Akun'}
                </button>
              </form>

              <section className="slab-3d overflow-hidden rounded-3xl lg:col-span-8">
                <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-5 py-4">
                  <h2 className="flex items-center gap-2 text-sm font-extrabold text-white">
                    <Users className="h-4 w-4 text-brand-300" /> Daftar Akun
                  </h2>
                  <span className="keycap-3d rounded-lg px-2.5 py-0.5 font-mono text-[11px] font-bold text-brand-200">{usersList.length}</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/10 bg-slate-950/35 text-[11px] uppercase tracking-wider text-slate-300/80">
                        <th className="px-5 py-3 font-bold">Nama</th>
                        <th className="px-4 py-3 font-bold">Email</th>
                        <th className="px-5 py-3 font-bold">Role</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.07]">
                      {usersList.length === 0 ? (
                        <tr><td colSpan={3} className="px-5 py-8 text-center text-slate-400">Belum ada akun.</td></tr>
                      ) : (
                        usersList.map((u) => (
                          <tr key={u.id} className="hover:bg-brand-400/[0.06]">
                            <td className="px-5 py-3.5 font-bold text-white">{u.name}</td>
                            <td className="px-4 py-3.5 font-mono text-slate-300">{u.email}</td>
                            <td className="px-5 py-3.5">
                              <span className="rounded-full border border-brand-400/30 bg-brand-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-brand-200">
                                {u.role}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {tab === 'overview' && (
            <OverviewPanel
              onlineCount={onlineCount}
              totalNodes={totalNodesCount}
              criticalCount={criticalCount}
              waves={waves}
              paidTotal={paidTotal}
              paidCount={paidOrders.length}
              vouchersAvailable={vouchersAvailable}
            />
          )}

          {(tab === 'overview' || tab === 'logs') && (
            <section className="slab-3d beam-border overflow-hidden rounded-3xl">
              <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-5 py-4">
                <h2 className="flex items-center gap-2 text-sm font-extrabold text-white">
                  <ShieldAlert className="h-4 w-4 text-brand-300" /> Log Serangan WIDS (Project 1 — AXEN)
                </h2>
                <span className="keycap-3d rounded-lg px-2.5 py-0.5 font-mono text-[11px] font-bold text-brand-200">{effectiveLogs.length}</span>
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
                    {effectiveLogs.length === 0 ? (
                      <tr><td colSpan={6} className="px-5 py-10 text-center text-slate-400">Belum ada log serangan.</td></tr>
                    ) : (
                      effectiveLogs.map((l) => (
                        <tr key={l.id} className="hover:bg-brand-400/[0.06]">
                          <td className="px-5 py-3.5 font-mono text-slate-300">{l.created_at ? new Date(l.created_at).toLocaleTimeString('id-ID') : '-'}</td>
                          <td className="px-4 py-3.5 text-slate-100">{'node_name' in l && l.node_name ? l.node_name : l.nodes?.name || '-'}</td>
                          <td className="px-4 py-3.5 font-bold text-white">{l.category || '-'}</td>
                          <td className="px-4 py-3.5">
                            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold ${l.severity === 'CRITICAL' ? 'border-rose-400/35 bg-rose-500/18 text-rose-300' : 'border-amber-400/35 bg-amber-500/15 text-amber-300'}`}>
                              {l.severity || 'INFO'}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 font-mono text-brand-200">{l.metric_value || '-'}</td>
                          <td className="px-5 py-3.5 font-mono text-slate-300">{'attacker_mac' in l && l.attacker_mac ? l.attacker_mac : l.source_mac || '-'}</td>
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
                  <ShoppingBag className="h-4 w-4 text-brand-300" /> Pesanan Toko Voucher
                </h2>
                <span className="keycap-3d rounded-lg px-2.5 py-0.5 font-mono text-[11px] font-bold text-brand-200">{orders.length}</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 bg-slate-950/35 text-[11px] uppercase tracking-wider text-slate-300/80">
                      <th className="px-5 py-3 font-bold">Order</th>
                      <th className="px-4 py-3 font-bold">Pelanggan</th>
                      <th className="px-4 py-3 font-bold">Nominal</th>
                      <th className="px-4 py-3 font-bold">Status / Voucher</th>
                      {!isViewer && <th className="px-5 py-3 text-right font-bold">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.07]">
                    {orders.length === 0 ? (
                      <tr><td colSpan={isViewer ? 4 : 5} className="px-5 py-10 text-center text-slate-400">Belum ada pesanan masuk.</td></tr>
                    ) : (
                      orders.map((o) => (
                        <tr key={o.id} className="hover:bg-brand-400/[0.06]">
                          <td className="px-5 py-3.5 font-mono font-bold text-brand-300">{o.order_code}</td>
                          <td className="px-4 py-3.5 text-slate-100">{o.customer_name} <span className="font-mono text-slate-400">({o.whatsapp})</span></td>
                          <td className="px-4 py-3.5 font-mono font-bold text-white">Rp{o.amount.toLocaleString('id-ID')}</td>
                          <td className="px-4 py-3.5">
                            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${o.status === 'paid' ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-300' : o.status === 'rejected' ? 'border-rose-400/30 bg-rose-500/15 text-rose-300' : 'border-amber-400/30 bg-amber-500/15 text-amber-300'}`}>
                              {o.status}
                            </span>
                            {o.voucher_code && <span className="input-3d ml-2 rounded-lg px-2 py-0.5 font-mono text-xs font-bold text-white">{o.voucher_code}</span>}
                          </td>
                          {!isViewer && (
                            <td className="space-x-2 px-5 py-3 text-right">
                              {o.status === 'pending' && (
                                <>
                                  <button onClick={() => updateOrder(o.id, 'pay')} className="inline-flex items-center gap-1 rounded-xl border border-emerald-300/40 bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white"><Check className="h-3 w-3" /> Lunas</button>
                                  <button onClick={() => updateOrder(o.id, 'reject')} className="inline-flex items-center gap-1 rounded-xl border border-rose-400/30 bg-rose-500/15 px-3 py-1.5 text-[11px] font-bold text-rose-300"><X className="h-3 w-3" /> Tolak</button>
                                </>
                              )}
                            </td>
                          )}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {tab === 'vouchers' && (
            <div className="space-y-6">
              {!isViewer && (
                <form onSubmit={handleGenerateVouchers} className="slab-3d rounded-3xl p-5">
                  <h2 className="mb-4 flex items-center gap-2 border-b border-white/10 pb-3 text-sm font-extrabold text-white">
                    <Wand2 className="h-4 w-4 text-brand-300" /> Generate Voucher Langsung
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-4">
                    <input type="number" min={1} max={200} required value={genQty} onChange={(e) => setGenQty(Number(e.target.value))} placeholder="Jumlah" className="input-3d rounded-xl px-3.5 py-2.5 font-mono text-xs text-white outline-none" />
                    <input type="number" min={15} required value={genDuration} onChange={(e) => setGenDuration(Number(e.target.value))} placeholder="Durasi (menit)" className="input-3d rounded-xl px-3.5 py-2.5 font-mono text-xs text-white outline-none" />
                    <input value={genPrefix} onChange={(e) => setGenPrefix(e.target.value)} placeholder="Prefix (mis: AXN)" className="input-3d rounded-xl px-3.5 py-2.5 font-mono text-xs uppercase text-white outline-none" />
                    <button type="submit" disabled={busyGen} className="btn-3d flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold text-white disabled:opacity-60">
                      <Wand2 className="h-4 w-4" /> {busyGen ? 'Membuat...' : 'Generate'}
                    </button>
                  </div>
                  {generatedCodes.length > 0 && (
                    <div className="mt-4 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-3">
                      <div className="mb-2 flex items-center justify-between text-[11px] font-bold text-emerald-200">
                        <span>Kode Baru ({generatedCodes.length})</span>
                        <button type="button" onClick={() => handleCopy(generatedCodes.join('\n'))} className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/[0.08] px-2 py-1 text-[10px] text-white">
                          <Copy className="h-3 w-3" /> {copiedToken ? 'Tersalin' : 'Salin Semua'}
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5 font-mono text-[11px] text-white">
                        {generatedCodes.map((c) => (
                          <span key={c} className="rounded-md border border-white/15 bg-slate-950/60 px-2 py-0.5">{c}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </form>
              )}

              <section className="slab-3d overflow-hidden rounded-3xl">
                <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-5 py-4">
                  <h2 className="flex items-center gap-2 text-sm font-extrabold text-white">
                    <Ticket className="h-4 w-4 text-brand-300" /> Daftar Voucher
                  </h2>
                  <span className="keycap-3d rounded-lg px-2.5 py-0.5 font-mono text-[11px] font-bold text-brand-200">{vouchers.length}</span>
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
                        <tr><td colSpan={4} className="px-5 py-10 text-center text-slate-400">Belum ada voucher.</td></tr>
                      ) : (
                        vouchers.map((v) => (
                          <tr key={v.id} className="hover:bg-brand-400/[0.06]">
                            <td className="px-5 py-3.5"><span className="input-3d rounded-lg px-2.5 py-1 font-mono font-bold text-white">{v.code}</span></td>
                            <td className="px-4 py-3.5 font-mono text-brand-200">{v.duration_minutes} mnt</td>
                            <td className="px-4 py-3.5 font-semibold text-slate-200">{v.status}</td>
                            <td className="px-5 py-3.5 font-mono text-slate-300">{v.mac_address || '-'}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}
        </div>
      </main>
    </SidebarShell>
  );
}