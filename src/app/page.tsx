'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Wifi, ArrowRight, Clock, ShieldCheck } from 'lucide-react';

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
    <div className="min-h-screen bg-[#0a0f1c] text-slate-100">
      <header className="border-b border-slate-800/80 bg-[#0d1424]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2 font-bold tracking-wide text-white">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600">
              <Wifi className="h-4 w-4 text-white" />
            </span>
            AXEN <span className="font-normal text-slate-400">WiFi</span>
          </div>
          <nav className="flex items-center gap-5 text-sm">
            <a href="#paket" className="text-slate-300 hover:text-white">Paket</a>
            <Link
              href="/login"
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-slate-200 transition hover:border-blue-500 hover:text-white"
            >
              Login
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10">
        <section className="rounded-2xl border border-slate-800 bg-[#111827] p-8">
          <span className="inline-block rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-semibold tracking-wider text-blue-400">
            VOUCHER WI-FI INSTAN
          </span>
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-white">AXEN WiFi</h1>
          <p className="mt-2 max-w-xl text-slate-400">
            Internet cepat, bayar sesuai kebutuhan. Pilih durasi akses, selesaikan pembayaran, dan langsung gunakan kode voucher di jaringan ESP-Router.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href="#paket"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500"
            >
              Pilih paket <ArrowRight className="h-4 w-4" />
            </a>
            <span className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm text-slate-300">
              <ShieldCheck className="h-4 w-4 text-emerald-400" /> Terintegrasi ESP-Router
            </span>
          </div>
        </section>

        <section className="mt-10">
          <h2 className="text-lg font-bold text-white">Cara mendapatkan akses</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {[
              { n: '1', t: 'Pilih paket', d: 'Tentukan durasi akses internet yang kamu butuhkan.' },
              { n: '2', t: 'Bayar', d: 'Transfer atau scan QRIS, lalu admin mengonfirmasi pembayaran.' },
              { n: '3', t: 'Terima voucher', d: 'Kode muncul di halaman pesananmu. Masukkan di halaman login Wi-Fi.' },
            ].map((s) => (
              <div key={s.n} className="rounded-xl border border-slate-800 bg-[#111827] p-5">
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-800 text-xs font-bold text-blue-400">
                  {s.n}
                </div>
                <div className="mt-3 font-semibold text-white">{s.t}</div>
                <p className="mt-1 text-sm text-slate-400">{s.d}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="paket" className="mt-10">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <h2 className="text-lg font-bold text-white">Paket tersedia</h2>
            <input
              type="text"
              placeholder="Cari paket / durasi..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-[#111827] px-3.5 py-2 text-sm text-slate-200 placeholder-slate-500 outline-none focus:border-blue-500 sm:w-64"
            />
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {filtered.map((pkg) => {
              const active = selected?.id === pkg.id;
              return (
                <button
                  key={pkg.id}
                  onClick={() => setSelected(pkg)}
                  className={`rounded-xl border p-5 text-left transition ${
                    active
                      ? 'border-blue-500 bg-blue-600/10 ring-1 ring-blue-500'
                      : 'border-slate-800 bg-[#111827] hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-base font-bold text-white">{pkg.name}</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2.5 py-0.5 text-xs text-slate-300">
                      <Clock className="h-3 w-3" /> {pkg.duration_minutes} mnt
                    </span>
                  </div>
                  <div className="mt-4 text-3xl font-extrabold text-white">
                    Rp{pkg.price.toLocaleString('id-ID')}
                  </div>
                  <p className="mt-2 text-xs text-slate-400">{pkg.description}</p>
                </button>
              );
            })}
          </div>
        </section>

        {selected && (
          <form onSubmit={handleOrder} className="mt-8 rounded-2xl border border-slate-700 bg-[#111827] p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-blue-400">Paket dipilih</div>
                <div className="mt-0.5 text-xl font-bold text-white">
                  {selected.name} · Rp{selected.price.toLocaleString('id-ID')}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="text-xs text-slate-400 hover:text-white"
              >
                Ganti paket
              </button>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Nama pemesan</label>
                <input
                  required
                  placeholder="Nama panggilan kamu"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#0a0f1c] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Nomor WhatsApp</label>
                <input
                  required
                  placeholder="0812 3456 7890"
                  value={wa}
                  onChange={(e) => setWa(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#0a0f1c] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <button
              disabled={loading}
              type="submit"
              className="mt-5 w-full rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50"
            >
              {loading ? 'Membuat pesanan...' : 'Buat pesanan'}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}