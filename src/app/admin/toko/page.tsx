'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Package,
  CreditCard,
  Inbox,
  Plus,
  Check,
  X,
  ExternalLink,
  LogOut,
  Wifi,
} from 'lucide-react';
import { SidebarShell } from '../../../components/SidebarShell';

type SessionUser = { id: number; name: string; email: string; role: string };

type PkgRow = {
  id: number;
  name: string;
  duration_minutes: number;
  price: number;
  is_active: boolean;
};

type PaymentRow = {
  id: number;
  amount: number;
  proof_url?: string | null;
  request_id?: number | null;
  note?: string | null;
  admin_note?: string | null;
  status: string;
  created_at?: string;
  mitra?: { name: string; email?: string };
};

type RequestRow = {
  id: number;
  package_id?: number | null;
  duration_minutes: number;
  quantity: number;
  note?: string | null;
  status?: string;
  created_at?: string;
  mitra?: { name: string };
};

type TabId = 'packages' | 'payments' | 'requests';

export default function ShopAdminPage() {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [tab, setTab] = useState<TabId>('packages');

  const [packages, setPackages] = useState<PkgRow[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [requests, setRequests] = useState<RequestRow[]>([]);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Form tambah paket
  const [pName, setPName] = useState('');
  const [pDuration, setPDuration] = useState(60);
  const [pPrice, setPPrice] = useState(3000);
  const [pActive, setPActive] = useState(true);
  const [busyPkg, setBusyPkg] = useState(false);

  // Catatan admin per pembayaran
  const [adminNotes, setAdminNotes] = useState<Record<number, string>>({});
  const [busyPayId, setBusyPayId] = useState<number | null>(null);

  useEffect(() => {
    fetch('/api/auth/me').then(async (res) => {
      if (!res.ok) return router.replace('/login');
      const { user: u } = await res.json();
      if (u.role !== 'shop_admin' && u.role !== 'master_admin') return router.replace('/');
      setUser(u);
    });
  }, [router]);

  const showNotice = (type: 'ok' | 'err', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => setNotice(null), 4000);
  };

  const loadAll = async () => {
    const [pkgRes, payRes, reqRes] = await Promise.all([
      fetch('/api/packages'),
      fetch('/api/mitra/payments'),
      fetch('/api/mitra/requests'),
    ]);
    if (pkgRes.ok) {
      const data = await pkgRes.json();
      setPackages(Array.isArray(data) ? data : data.packages || []);
    }
    if (payRes.ok) {
      const data = await payRes.json();
      setPayments(Array.isArray(data) ? data : data.payments || []);
    }
    if (reqRes.ok) {
      const data = await reqRes.json();
      setRequests(Array.isArray(data) ? data : data.requests || []);
    }
  };

  useEffect(() => {
    if (!user) return;
    loadAll();
  }, [user]);

  async function handleCreatePackage(e: React.FormEvent) {
    e.preventDefault();
    setBusyPkg(true);
    try {
      const res = await fetch('/api/packages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: pName.trim(),
          duration_minutes: Number(pDuration),
          price: Number(pPrice),
          is_active: pActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) return showNotice('err', data.error || 'Gagal menambah paket.');
      setPName('');
      await loadAll();
      showNotice('ok', 'Paket voucher berhasil ditambahkan.');
    } finally {
      setBusyPkg(false);
    }
  }

  async function handlePaymentAction(id: number, status: 'confirmed' | 'rejected') {
    setBusyPayId(id);
    try {
      const res = await fetch(`/api/admin/payments/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          admin_note: adminNotes[id] || '',
        }),
      });
      const data = await res.json();
      if (!res.ok) return showNotice('err', data.error || 'Gagal memperbarui pembayaran.');
      await loadAll();
      showNotice('ok', `Pembayaran #${id} diubah menjadi ${status}.`);
    } finally {
      setBusyPayId(null);
    }
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
  }

  if (!user) {
    return (
      <div className="scene-bg flex min-h-screen flex-col items-center justify-center gap-4 font-mono text-xs text-slate-300">
        <Wifi className="h-6 w-6 animate-pulse text-brand-300" />
        <span>Memeriksa akses Admin Pengelola...</span>
      </div>
    );
  }

  const pendingPay = payments.filter((p) => p.status === 'pending').length;

  return (
    <SidebarShell
      storageKey="axen-shop-admin-sidebar"
      brandSubtitle="Admin Pengelola"
      brandHref="/admin/toko"
      activeId={tab}
      sectionLabel="KELOLA TOKO"
      items={[
        { id: 'packages', label: 'Paket Voucher', icon: Package, badge: packages.length, onClick: () => setTab('packages') },
        { id: 'payments', label: 'Pembayaran Mitra', icon: CreditCard, badge: pendingPay, badgeClassName: 'border-amber-400/35 bg-amber-500/20 text-amber-300', onClick: () => setTab('payments') },
        { id: 'requests', label: 'Request Voucher', icon: Inbox, badge: requests.length, onClick: () => setTab('requests') },
      ]}
      profile={{
        name: user.name,
        avatarSrc: /yanis/i.test(user.name) ? '/img/yanissullah.jpg' : undefined,
        subtitle: 'ADMIN PENGELOLA',
        initials: user.name.slice(0, 2).toUpperCase(),
        online: true,
        actions: [
          { id: 'shop', label: 'Buka Toko (Client)', href: '/', icon: ExternalLink },
          { id: 'logout', label: 'Keluar', onClick: handleLogout, icon: LogOut, variant: 'danger' },
        ],
      }}
    >
      <main className="flex-1 p-4 sm:p-6 lg:p-7">
        <div className="mb-5 border-b border-white/12 pb-4">
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            {tab === 'packages' ? 'Kelola Paket Voucher' : tab === 'payments' ? 'Konfirmasi Pembayaran Mitra' : 'Request Voucher dari Mitra'}
          </h1>
        </div>

        {notice && (
          <div className={`mb-5 rounded-2xl border px-4 py-3 text-xs font-bold ${notice.type === 'ok' ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200' : 'border-rose-400/35 bg-rose-500/15 text-rose-200'}`}>
            {notice.text}
          </div>
        )}

        {tab === 'packages' && (
          <div className="grid gap-6 lg:grid-cols-12">
            <form onSubmit={handleCreatePackage} className="slab-3d rounded-3xl p-5 space-y-4 lg:col-span-4">
              <h2 className="flex items-center gap-2 border-b border-white/10 pb-3 text-sm font-extrabold text-white">
                <Plus className="h-4 w-4 text-brand-300" /> Tambah Paket
              </h2>
              <input required placeholder="Nama Paket (mis: 3 Jam)" value={pName} onChange={(e) => setPName(e.target.value)} className="input-3d w-full rounded-xl px-3.5 py-2.5 text-xs text-white outline-none" />
              <input required type="number" min={1} placeholder="Durasi (menit)" value={pDuration} onChange={(e) => setPDuration(Number(e.target.value))} className="input-3d w-full rounded-xl px-3.5 py-2.5 font-mono text-xs text-white outline-none" />
              <input required type="number" min={0} placeholder="Harga (Rp)" value={pPrice} onChange={(e) => setPPrice(Number(e.target.value))} className="input-3d w-full rounded-xl px-3.5 py-2.5 font-mono text-xs text-white outline-none" />
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                <input type="checkbox" checked={pActive} onChange={(e) => setPActive(e.target.checked)} className="h-4 w-4 accent-brand-400" />
                Aktifkan paket
              </label>
              <button type="submit" disabled={busyPkg} className="btn-3d flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-extrabold text-white disabled:opacity-60">
                <Plus className="h-4 w-4" /> {busyPkg ? 'Menyimpan...' : 'Tambah Paket'}
              </button>
            </form>

            <section className="slab-3d overflow-hidden rounded-3xl lg:col-span-8">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 bg-slate-950/35 text-[11px] uppercase tracking-wider text-slate-300/80">
                      <th className="px-5 py-3 font-bold">Nama</th>
                      <th className="px-4 py-3 font-bold">Durasi</th>
                      <th className="px-4 py-3 font-bold">Harga</th>
                      <th className="px-5 py-3 font-bold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.07]">
                    {packages.length === 0 ? (
                      <tr><td colSpan={4} className="px-5 py-8 text-center text-slate-400">Belum ada paket.</td></tr>
                    ) : (
                      packages.map((p) => (
                        <tr key={p.id} className="hover:bg-brand-400/[0.06]">
                          <td className="px-5 py-3.5 font-bold text-white">{p.name}</td>
                          <td className="px-4 py-3.5 font-mono text-brand-200">{p.duration_minutes} mnt</td>
                          <td className="px-4 py-3.5 font-mono font-bold text-white">Rp{Number(p.price).toLocaleString('id-ID')}</td>
                          <td className="px-5 py-3.5">
                            <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${p.is_active ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-300' : 'border-white/15 bg-white/[0.05] text-slate-400'}`}>
                              {p.is_active ? 'Aktif' : 'Nonaktif'}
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

        {tab === 'payments' && (
          <section className="slab-3d overflow-hidden rounded-3xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 bg-slate-950/35 text-[11px] uppercase tracking-wider text-slate-300/80">
                    <th className="px-5 py-3 font-bold">Mitra / ID</th>
                    <th className="px-4 py-3 font-bold">Nominal</th>
                    <th className="px-4 py-3 font-bold">Bukti</th>
                    <th className="px-4 py-3 font-bold">Status</th>
                    <th className="px-5 py-3 font-bold">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.07]">
                  {payments.length === 0 ? (
                    <tr><td colSpan={5} className="px-5 py-8 text-center text-slate-400">Belum ada pembayaran mitra.</td></tr>
                  ) : (
                    payments.map((pay) => (
                      <tr key={pay.id} className="hover:bg-brand-400/[0.06]">
                        <td className="px-5 py-3.5">
                          <div className="font-bold text-white">{pay.mitra?.name || `Pembayaran #${pay.id}`}</div>
                          {pay.note && <div className="text-[11px] text-slate-400">{pay.note}</div>}
                        </td>
                        <td className="px-4 py-3.5 font-mono font-bold text-white">Rp{Number(pay.amount).toLocaleString('id-ID')}</td>
                        <td className="px-4 py-3.5">
                          {pay.proof_url ? (
                            <a href={pay.proof_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-brand-400/30 bg-brand-500/15 px-2.5 py-1 text-[11px] font-bold text-brand-200 hover:bg-brand-500/25">
                              <ExternalLink className="h-3 w-3" /> Lihat Bukti
                            </a>
                          ) : (
                            <span className="text-slate-500">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${pay.status === 'confirmed' ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-300' : pay.status === 'rejected' ? 'border-rose-400/30 bg-rose-500/15 text-rose-300' : 'border-amber-400/30 bg-amber-500/15 text-amber-300'}`}>
                            {pay.status}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          {pay.status === 'pending' ? (
                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                placeholder="Catatan admin..."
                                value={adminNotes[pay.id] || ''}
                                onChange={(e) => setAdminNotes((prev) => ({ ...prev, [pay.id]: e.target.value }))}
                                className="input-3d w-36 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none"
                              />
                              <button
                                disabled={busyPayId === pay.id}
                                onClick={() => handlePaymentAction(pay.id, 'confirmed')}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white"
                              >
                                <Check className="h-3 w-3" /> Terima
                              </button>
                              <button
                                disabled={busyPayId === pay.id}
                                onClick={() => handlePaymentAction(pay.id, 'rejected')}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-400/30 bg-rose-500/15 px-2.5 py-1.5 text-[11px] font-bold text-rose-300"
                              >
                                <X className="h-3 w-3" /> Tolak
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400">{pay.admin_note || '-'}</span>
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

        {tab === 'requests' && (
          <section className="slab-3d overflow-hidden rounded-3xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 bg-slate-950/35 text-[11px] uppercase tracking-wider text-slate-300/80">
                    <th className="px-5 py-3 font-bold">ID</th>
                    <th className="px-4 py-3 font-bold">Mitra</th>
                    <th className="px-4 py-3 font-bold">Durasi</th>
                    <th className="px-4 py-3 font-bold">Jumlah</th>
                    <th className="px-4 py-3 font-bold">Catatan</th>
                    <th className="px-5 py-3 font-bold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.07]">
                  {requests.length === 0 ? (
                    <tr><td colSpan={6} className="px-5 py-8 text-center text-slate-400">Belum ada request voucher.</td></tr>
                  ) : (
                    requests.map((r) => (
                      <tr key={r.id} className="hover:bg-brand-400/[0.06]">
                        <td className="px-5 py-3.5 font-mono text-brand-300">#{r.id}</td>
                        <td className="px-4 py-3.5 font-bold text-white">{r.mitra?.name || '-'}</td>
                        <td className="px-4 py-3.5 font-mono text-brand-200">{r.duration_minutes} mnt</td>
                        <td className="px-4 py-3.5 font-mono font-bold text-white">{r.quantity} pcs</td>
                        <td className="px-4 py-3.5 text-slate-300">{r.note || '-'}</td>
                        <td className="px-5 py-3.5 font-semibold uppercase text-slate-200">{r.status || 'pending'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </SidebarShell>
  );
}