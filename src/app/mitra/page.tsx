'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Ticket,
  Wallet,
  Send,
  ExternalLink,
  LogOut,
  Wifi,
} from 'lucide-react';
import { SidebarShell } from '../../components/SidebarShell';

type SessionUser = { id: number; name: string; email: string; role: string };
type PkgRow = { id: number; name: string; duration_minutes: number; price: number };
type RequestRow = { id: number; package_id?: number | null; duration_minutes: number; quantity: number; note?: string | null; status?: string; created_at?: string };
type PaymentRow = { id: number; amount: number; proof_url?: string | null; request_id?: number | null; note?: string | null; admin_note?: string | null; status: string; created_at?: string };

type TabId = 'requests' | 'payments';

export default function MitraPage() {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [tab, setTab] = useState<TabId>('requests');
  const [packages, setPackages] = useState<PkgRow[]>([]);
  const [requests, setRequests] = useState<RequestRow[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [totalConfirmed, setTotalConfirmed] = useState(0);
  const [totalPending, setTotalPending] = useState(0);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Form Request Voucher
  const [packageId, setPackageId] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [quantity, setQuantity] = useState(10);
  const [reqNote, setReqNote] = useState('');
  const [busyReq, setBusyReq] = useState(false);

  // Form Pembayaran
  const [amount, setAmount] = useState(0);
  const [proofUrl, setProofUrl] = useState('');
  const [requestId, setRequestId] = useState('');
  const [payNote, setPayNote] = useState('');
  const [busyPay, setBusyPay] = useState(false);

  useEffect(() => {
    fetch('/api/auth/me').then(async (res) => {
      if (!res.ok) return router.replace('/login');
      const { user: u } = await res.json();
      if (u.role !== 'mitra' && u.role !== 'master_admin') return router.replace('/');
      setUser(u);
    });
  }, [router]);

  const showNotice = (type: 'ok' | 'err', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => setNotice(null), 4000);
  };

  const loadAll = async () => {
    const [pkgRes, reqRes, payRes] = await Promise.all([
      fetch('/api/packages'),
      fetch('/api/mitra/requests'),
      fetch('/api/mitra/payments'),
    ]);
    if (pkgRes.ok) {
      const data = await pkgRes.json();
      setPackages(Array.isArray(data) ? data : data.packages || []);
    }
    if (reqRes.ok) {
      const data = await reqRes.json();
      setRequests(Array.isArray(data) ? data : data.requests || []);
    }
    if (payRes.ok) {
      const data = await payRes.json();
      setPayments(Array.isArray(data) ? data : data.payments || []);
      setTotalConfirmed(Number(data.total_confirmed ?? 0));
      setTotalPending(Number(data.total_pending ?? 0));
    }
  };

  useEffect(() => {
    if (!user) return;
    loadAll();
  }, [user]);

  async function handleRequest(e: React.FormEvent) {
    e.preventDefault();
    setBusyReq(true);
    try {
      const res = await fetch('/api/mitra/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          package_id: packageId ? Number(packageId) : null,
          duration_minutes: Number(durationMinutes),
          quantity: Number(quantity),
          note: reqNote.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) return showNotice('err', data.error || 'Gagal mengirim request voucher.');
      setReqNote('');
      await loadAll();
      showNotice('ok', 'Request voucher berhasil dikirim.');
    } finally {
      setBusyReq(false);
    }
  }

  async function handlePayment(e: React.FormEvent) {
    e.preventDefault();
    setBusyPay(true);
    try {
      const res = await fetch('/api/mitra/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: Number(amount),
          proof_url: proofUrl.trim(),
          request_id: requestId ? Number(requestId) : null,
          note: payNote.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) return showNotice('err', data.error || 'Gagal mengirim pembayaran.');
      setAmount(0);
      setProofUrl('');
      setPayNote('');
      await loadAll();
      showNotice('ok', 'Bukti pembayaran berhasil dikirim.');
    } finally {
      setBusyPay(false);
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
        <span>Memeriksa akses Mitra...</span>
      </div>
    );
  }

  return (
    <SidebarShell
      storageKey="axen-mitra-sidebar"
      brandSubtitle="Portal Mitra"
      brandHref="/mitra"
      activeId={tab}
      sectionLabel="MENU MITRA"
      items={[
        { id: 'requests', label: 'Request Voucher', icon: Ticket, badge: requests.length, onClick: () => setTab('requests') },
        { id: 'payments', label: 'Keuangan & Bayar', icon: Wallet, badge: payments.length, onClick: () => setTab('payments') },
      ]}
      profile={{
        name: user.name,
        avatarSrc: /yanis/i.test(user.name) ? '/img/yanissullah.jpg' : undefined,
        subtitle: 'MITRA AXEN',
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
            {tab === 'requests' ? 'Request Voucher' : 'Keuangan & Bayar ke Pengelola'}
          </h1>
        </div>

        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          <div className="slab-3d rounded-2xl p-5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">Total Terkonfirmasi</div>
            <div className="mt-1 font-mono text-2xl font-extrabold text-white">Rp{totalConfirmed.toLocaleString('id-ID')}</div>
          </div>
          <div className="slab-3d rounded-2xl p-5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">Total Pending</div>
            <div className="mt-1 font-mono text-2xl font-extrabold text-white">Rp{totalPending.toLocaleString('id-ID')}</div>
          </div>
        </div>

        {notice && (
          <div className={`mb-5 rounded-2xl border px-4 py-3 text-xs font-bold ${notice.type === 'ok' ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200' : 'border-rose-400/35 bg-rose-500/15 text-rose-200'}`}>
            {notice.text}
          </div>
        )}

        {tab === 'requests' && (
          <div className="grid gap-6 lg:grid-cols-12">
            <form onSubmit={handleRequest} className="slab-3d rounded-3xl p-5 space-y-4 lg:col-span-4">
              <h2 className="flex items-center gap-2 border-b border-white/10 pb-3 text-sm font-extrabold text-white">
                <Send className="h-4 w-4 text-brand-300" /> Kirim Request
              </h2>
              <select
                value={packageId}
                onChange={(e) => {
                  setPackageId(e.target.value);
                  const found = packages.find((p) => String(p.id) === e.target.value);
                  if (found) setDurationMinutes(found.duration_minutes);
                }}
                className="input-3d w-full rounded-xl bg-slate-950 px-3.5 py-2.5 text-xs text-white outline-none"
              >
                <option value="">Pilih paket (opsional)</option>
                {packages.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} · {p.duration_minutes} mnt</option>
                ))}
              </select>
              <input required type="number" min={15} placeholder="Durasi (menit)" value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))} className="input-3d w-full rounded-xl px-3.5 py-2.5 font-mono text-xs text-white outline-none" />
              <input required type="number" min={1} placeholder="Jumlah voucher" value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} className="input-3d w-full rounded-xl px-3.5 py-2.5 font-mono text-xs text-white outline-none" />
              <input placeholder="Catatan" value={reqNote} onChange={(e) => setReqNote(e.target.value)} className="input-3d w-full rounded-xl px-3.5 py-2.5 text-xs text-white outline-none" />
              <button type="submit" disabled={busyReq} className="btn-3d flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-extrabold text-white disabled:opacity-60">
                <Send className="h-4 w-4" /> {busyReq ? 'Mengirim...' : 'Kirim Request'}
              </button>
            </form>

            <section className="slab-3d overflow-hidden rounded-3xl lg:col-span-8">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 bg-slate-950/35 text-[11px] uppercase tracking-wider text-slate-300/80">
                      <th className="px-5 py-3 font-bold">ID</th>
                      <th className="px-4 py-3 font-bold">Durasi</th>
                      <th className="px-4 py-3 font-bold">Jumlah</th>
                      <th className="px-4 py-3 font-bold">Catatan</th>
                      <th className="px-5 py-3 font-bold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.07]">
                    {requests.length === 0 ? (
                      <tr><td colSpan={5} className="px-5 py-8 text-center text-slate-400">Belum ada riwayat request.</td></tr>
                    ) : (
                      requests.map((r) => (
                        <tr key={r.id} className="hover:bg-brand-400/[0.06]">
                          <td className="px-5 py-3.5 font-mono text-brand-300">#{r.id}</td>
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
          </div>
        )}

        {tab === 'payments' && (
          <div className="grid gap-6 lg:grid-cols-12">
            <form onSubmit={handlePayment} className="slab-3d rounded-3xl p-5 space-y-4 lg:col-span-4">
              <h2 className="flex items-center gap-2 border-b border-white/10 pb-3 text-sm font-extrabold text-white">
                <Send className="h-4 w-4 text-brand-300" /> Kirim Pembayaran
              </h2>
              <input required type="number" min={1000} placeholder="Nominal (Rp)" value={amount || ''} onChange={(e) => setAmount(Number(e.target.value))} className="input-3d w-full rounded-xl px-3.5 py-2.5 font-mono text-xs text-white outline-none" />
              <input required placeholder="Link bukti transfer (URL)" value={proofUrl} onChange={(e) => setProofUrl(e.target.value)} className="input-3d w-full rounded-xl px-3.5 py-2.5 text-xs text-white outline-none" />
              <select value={requestId} onChange={(e) => setRequestId(e.target.value)} className="input-3d w-full rounded-xl bg-slate-950 px-3.5 py-2.5 text-xs text-white outline-none">
                <option value="">Terkait Request # (opsional)</option>
                {requests.map((r) => (
                  <option key={r.id} value={r.id}>Request #{r.id} · {r.quantity} pcs</option>
                ))}
              </select>
              <input placeholder="Catatan" value={payNote} onChange={(e) => setPayNote(e.target.value)} className="input-3d w-full rounded-xl px-3.5 py-2.5 text-xs text-white outline-none" />
              <button type="submit" disabled={busyPay} className="btn-3d flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-extrabold text-white disabled:opacity-60">
                <Send className="h-4 w-4" /> {busyPay ? 'Mengirim...' : 'Kirim Bukti Bayar'}
              </button>
            </form>

            <section className="slab-3d overflow-hidden rounded-3xl lg:col-span-8">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 bg-slate-950/35 text-[11px] uppercase tracking-wider text-slate-300/80">
                      <th className="px-5 py-3 font-bold">Nominal</th>
                      <th className="px-4 py-3 font-bold">Bukti</th>
                      <th className="px-4 py-3 font-bold">Status</th>
                      <th className="px-5 py-3 font-bold">Catatan Admin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.07]">
                    {payments.length === 0 ? (
                      <tr><td colSpan={4} className="px-5 py-8 text-center text-slate-400">Belum ada riwayat pembayaran.</td></tr>
                    ) : (
                      payments.map((p) => (
                        <tr key={p.id} className="hover:bg-brand-400/[0.06]">
                          <td className="px-5 py-3.5 font-mono font-bold text-white">Rp{Number(p.amount).toLocaleString('id-ID')}</td>
                          <td className="px-4 py-3.5">
                            {p.proof_url ? (
                              <a href={p.proof_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-brand-300 hover:underline">
                                <ExternalLink className="h-3 w-3" /> Buka
                              </a>
                            ) : '-'}
                          </td>
                          <td className="px-4 py-3.5">
                            <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${p.status === 'confirmed' ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-300' : p.status === 'rejected' ? 'border-rose-400/30 bg-rose-500/15 text-rose-300' : 'border-amber-400/30 bg-amber-500/15 text-amber-300'}`}>
                              {p.status}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-slate-300">{p.admin_note || '-'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </main>
    </SidebarShell>
  );
}