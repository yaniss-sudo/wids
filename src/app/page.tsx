'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Wifi,
  ArrowRight,
  Clock,
  ShieldCheck,
  Search,
  Zap,
  Radio,
  User,
  Phone,
  Check,
} from 'lucide-react';

type Pkg = {
  id: number;
  name: string;
  duration_minutes: number;
  price: number;
  description: string;
};

const DEFAULT_PACKAGES: Pkg[] = [
  { id: 1, name: '1 Jam', duration_minutes: 60, price: 3000, description: 'Cocok untuk cek email dan chat' },
  { id: 2, name: '3 Jam', duration_minutes: 180, price: 5000, description: 'Pas buat nugas atau streaming' },
  { id: 3, name: '1 Hari', duration_minutes: 1440, price: 10000, description: 'Akses penuh 24 jam tanpa putus' },
];

export default function ShopPage() {
  const router = useRouter();
  const [selected, setSelected] = useState<Pkg | null>(null);
  const [name, setName] = useState('');
  const [wa, setWa] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  const filtered = DEFAULT_PACKAGES.filter((p) =>
    `${p.name} ${p.description}`.toLowerCase().includes(search.toLowerCase())
  );

  async function handleOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setLoading(true);
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ package_id: selected.id, customer_name: name, whatsapp: wa }),
    });
    const data = await res.json();
    setLoading(false);
    if (res.ok && data.order_code) {
      router.push(`/pesanan/${data.order_code}`);
    }
  }

  return (
    <div className="relative min-h-screen bg-[#07090e] text-slate-100 overflow-x-hidden">
      <div className="pointer-events-none fixed inset-0 axen-grid opacity-80" />
      <div className="pointer-events-none fixed inset-0 axen-radial-glow" />

      <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#07090e]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 shadow-lg shadow-cyan-500/20 ring-1 ring-white/15">
              <Wifi className="h-4 w-4 text-slate-950 stroke-[2.5]" />
            </span>
            <div className="leading-none">
              <span className="text-sm font-extrabold tracking-wide text-white">AXEN</span>
              <span className="ml-1.5 text-sm font-medium text-slate-400">WiFi</span>
            </div>
          </div>

          <nav className="flex items-center gap-3 sm:gap-5 text-sm">
            <a
              href="#paket"
              className="text-slate-300 transition hover:text-cyan-300"
            >
              Paket
            </a>
            <Link
              href="/login"
              className="inline-flex items-center rounded-lg border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/40 hover:bg-cyan-500/10 hover:text-white"
            >
              Login
            </Link>
          </nav>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
        <section className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#0c1018]/90 p-7 shadow-2xl shadow-black/50 sm:p-11">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-cyan-500/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-blue-600/10 blur-3xl" />

          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3 py-1 text-[11px] font-semibold tracking-widest text-cyan-300 uppercase">
                <Zap className="h-3 w-3" />
                Voucher Wi-Fi Instan
              </div>

              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                AXEN{' '}
                <span className="bg-gradient-to-r from-cyan-300 via-sky-400 to-blue-500 bg-clip-text text-transparent">
                  WiFi
                </span>
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-400 sm:text-base">
                Internet cepat, bayar sesuai kebutuhan. Pilih durasi akses, selesaikan pembayaran, dan langsung gunakan kode voucher di jaringan{' '}
                <span className="font-mono text-slate-200">ESP-Router</span>.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <a
                  href="#paket"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 active:scale-[0.98]"
                >
                  Pilih paket <ArrowRight className="h-4 w-4" />
                </a>
                <span className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-xs font-medium text-slate-300">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  Terintegrasi ESP-Router
                </span>
              </div>
            </div>

            <div className="hidden lg:flex lg:flex-col lg:items-end lg:gap-2">
              <div className="rounded-2xl border border-white/[0.08] bg-[#090c13]/90 px-4 py-3 text-right">
                <div className="flex items-center justify-end gap-2 text-[11px] font-mono text-emerald-400">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
                  HOTSPOT ONLINE
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                  <Radio className="h-3.5 w-3.5 text-cyan-400" />
                  Proteksi WIDS aktif
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-12">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold tracking-tight text-white sm:text-lg">
              Cara mendapatkan akses
            </h2>
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
              03 Langkah
            </span>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {[
              { n: '01', t: 'Pilih paket', d: 'Tentukan durasi akses internet yang kamu butuhkan.' },
              { n: '02', t: 'Bayar', d: 'Transfer atau scan QRIS, lalu admin mengonfirmasi pembayaran.' },
              { n: '03', t: 'Terima voucher', d: 'Kode muncul di halaman pesananmu. Masukkan di halaman login Wi-Fi.' },
            ].map((s) => (
              <div
                key={s.n}
                className="group relative rounded-2xl border border-white/[0.07] bg-[#0c1018]/80 p-5 transition hover:border-white/[0.15] hover:bg-[#101623]"
              >
                <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-400/20 bg-cyan-400/10 font-mono text-xs font-bold text-cyan-300">
                  {s.n}
                </div>
                <div className="mt-4 text-sm font-bold text-white">{s.t}</div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{s.d}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="paket" className="mt-12 scroll-mt-24">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-bold tracking-tight text-white sm:text-lg">
                Paket tersedia
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Klik salah satu kartu untuk melanjutkan pemesanan.
              </p>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                placeholder="Cari paket / durasi..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-white/[0.09] bg-[#0c1018] py-2 pl-9 pr-3.5 text-sm text-slate-200 placeholder-slate-500 outline-none transition focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-500/15"
              />
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            {filtered.map((pkg) => {
              const active = selected?.id === pkg.id;
              return (
                <button
                  type="button"
                  key={pkg.id}
                  onClick={() => setSelected(pkg)}
                  className={`group relative flex flex-col rounded-2xl border p-6 text-left transition-all duration-200 ${
                    active
                      ? 'border-cyan-400/70 bg-gradient-to-b from-cyan-500/12 to-[#0c1018] shadow-[0_0_30px_-10px_rgba(34,211,238,0.4)] ring-1 ring-cyan-400/40'
                      : 'border-white/[0.07] bg-[#0c1018]/85 hover:border-white/[0.18] hover:bg-[#101623]'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-base font-bold text-white">{pkg.name}</span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-mono tabular-nums ${
                        active
                          ? 'border-cyan-400/30 bg-cyan-400/15 text-cyan-300'
                          : 'border-white/[0.08] bg-white/[0.04] text-slate-400'
                      }`}
                    >
                      <Clock className="h-3 w-3" /> {pkg.duration_minutes} mnt
                    </span>
                  </div>

                  <div className="mt-5 flex items-baseline gap-1 font-mono text-3xl font-extrabold tracking-tight text-white tabular-nums">
                    <span className="text-sm font-semibold text-slate-400">Rp</span>
                    {pkg.price.toLocaleString('id-ID')}
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-slate-400">
                    {pkg.description}
                  </p>

                  <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-3.5 text-xs">
                    <span className={active ? 'font-semibold text-cyan-300' : 'text-slate-500 group-hover:text-slate-300'}>
                      {active ? 'Dipilih' : 'Pilih paket ini'}
                    </span>
                    <span
                      className={`inline-flex h-5 w-5 items-center justify-center rounded-full border transition ${
                        active
                          ? 'border-cyan-400 bg-cyan-400 text-slate-950'
                          : 'border-white/15 bg-transparent text-transparent group-hover:border-white/30'
                      }`}
                    >
                      <Check className="h-3 w-3 stroke-[3]" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {selected && (
          <form
            onSubmit={handleOrder}
            className="mt-8 overflow-hidden rounded-3xl border border-cyan-400/30 bg-[#0c1018]/95 p-6 shadow-2xl shadow-cyan-950/20 sm:p-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] pb-4">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-widest text-cyan-400">
                  Paket dipilih
                </div>
                <div className="mt-1 flex flex-wrap items-baseline gap-2 text-xl font-extrabold text-white">
                  <span>{selected.name}</span>
                  <span className="text-slate-600">·</span>
                  <span className="font-mono text-cyan-300 tabular-nums">
                    Rp{selected.price.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-400 transition hover:border-white/20 hover:text-white"
              >
                Ganti paket
              </button>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Nama pemesan
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    required
                    placeholder="Nama panggilan kamu"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#07090e] py-2.5 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-500/15"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Nomor WhatsApp
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    required
                    placeholder="0812 3456 7890"
                    value={wa}
                    onChange={(e) => setWa(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#07090e] py-2.5 pl-10 pr-3.5 font-mono text-sm text-white placeholder-slate-500 outline-none transition focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-500/15"
                  />
                </div>
              </div>
            </div>

            <button
              disabled={loading}
              type="submit"
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Membuat pesanan...' : 'Buat pesanan'}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>
        )}
      </main>

      <footer className="relative z-10 mt-10 border-t border-white/[0.06] py-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:px-6">
          <div className="flex items-center gap-2">
            <Wifi className="h-3.5 w-3.5 text-cyan-400" />
            <span>AXEN WiFi · ESP-Router Hotspot</span>
          </div>
          <span className="font-mono text-[11px]">Protected by WIDS</span>
        </div>
      </footer>
    </div>
  );
}