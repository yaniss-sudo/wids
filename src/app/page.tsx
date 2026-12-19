'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Wifi,
  ArrowRight,
  Clock,
  ShieldCheck,
  Search,
  ShoppingBag,
  CreditCard,
  ChevronRight,
  Radio,
  Zap,
  Check,
  Home,
  ListOrdered,
  Package,
  LogIn,
} from 'lucide-react';
import { TiltCard } from '../components/TiltCard';

type Pkg = {
  id: number;
  name: string;
  duration_minutes: number;
  price: number;
  description: string;
};

type SectionId = 'beranda' | 'cara' | 'paket';

const DEFAULT_PACKAGES: Pkg[] = [
  { id: 1, name: '1 Jam', duration_minutes: 60, price: 3000, description: 'Cocok untuk cek email dan chat' },
  { id: 2, name: '3 Jam', duration_minutes: 180, price: 5000, description: 'Pas buat nugas atau streaming' },
  { id: 3, name: '1 Hari', duration_minutes: 1440, price: 10000, description: 'Akses penuh 24 jam tanpa putus' },
];

export default function ShopPage() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [selected, setSelected] = useState<Pkg | null>(null);
  const [activeSection, setActiveSection] = useState<SectionId>('beranda');
  const [name, setName] = useState('');
  const [wa, setWa] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  const filtered = DEFAULT_PACKAGES.filter((p) =>
    `${p.name} ${p.description}`.toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
    if (selected) {
      const t = setTimeout(() => {
        formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 120);
      return () => clearTimeout(t);
    }
  }, [selected]);

  useEffect(() => {
    const ids: SectionId[] = ['beranda', 'cara', 'paket'];
    const els = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (els.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveSection(visible[0].target.id as SectionId);
        }
      },
      { rootMargin: '-25% 0px -50% 0px', threshold: [0.1, 0.35, 0.6] }
    );

    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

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

  const navItems: { id: SectionId; label: string; shortLabel: string; icon: typeof Home; badge?: number }[] = [
    { id: 'beranda', label: 'Beranda', shortLabel: 'Beranda', icon: Home },
    { id: 'cara', label: 'Cara Order', shortLabel: 'Cara', icon: ListOrdered },
    { id: 'paket', label: 'Paket Wi-Fi', shortLabel: 'Paket', icon: Package, badge: DEFAULT_PACKAGES.length },
  ];

  return (
    <div className="scene-bg relative flex min-h-screen overflow-x-hidden text-slate-100">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="perspective-grid absolute inset-x-[-20%] top-[28%] h-[78%]" />
        <div className="orb-drift-a absolute -left-24 top-10 h-96 w-96 rounded-full bg-sky-500/20 blur-[110px]" />
        <div className="orb-drift-b absolute -right-24 top-36 h-[440px] w-[440px] rounded-full bg-indigo-500/22 blur-[120px]" />
        <div className="orb-drift-a absolute bottom-[-10%] left-[35%] h-80 w-80 rounded-full bg-cyan-500/12 blur-[110px]" />
      </div>

      {/* Floating Sidebar (Desktop) */}
      <aside className="sticky top-0 z-20 hidden h-screen w-64 shrink-0 flex-col p-4 md:flex anim-up">
        <div className="slab-3d-hero beam-border flex h-full flex-col overflow-hidden rounded-3xl p-4">
          <Link
            href="/"
            onClick={() => setActiveSection('beranda')}
            className="group flex items-center gap-3 border-b border-white/10 px-2 pb-4 pt-1"
          >
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-600 shadow-[0_4px_0_rgba(21,52,145,0.9),0_8px_18px_rgba(56,189,248,0.35)] ring-1 ring-white/30 transition-transform duration-200 group-hover:-translate-y-0.5">
              <Wifi className="h-4 w-4 text-white stroke-[2.5]" />
            </span>
            <div>
              <div className="text-sm font-extrabold leading-tight tracking-wide text-white">
                AXEN <span className="font-normal text-sky-300/80">WiFi</span>
              </div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-sky-300">
                Portal Voucher
              </div>
            </div>
          </Link>

          <nav className="mt-5 flex-1 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={() => setActiveSection(item.id)}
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
                    <span className="rounded-lg border border-sky-400/30 bg-sky-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-200 tabular-nums">
                      {item.badge}
                    </span>
                  ) : null}
                </a>
              );
            })}
          </nav>

          <div className="space-y-2.5 border-t border-white/10 pt-4 text-xs">
            <div className="input-3d rounded-xl px-3 py-2.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-sky-300">
                  ESP-Router
                </span>
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
              </div>
              <div className="mt-1 truncate text-[11px] font-semibold text-slate-200">
                {selected ? `Dipilih: ${selected.name}` : 'Voucher Instan Ready'}
              </div>
            </div>

            <Link
              href="/login"
              className="btn-3d-ghost flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-100"
            >
              <LogIn className="h-3.5 w-3.5 text-sky-300" />
              Login
            </Link>
          </div>
        </div>
      </aside>

      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* Compact Header (Mobile Only) */}
        <header className="sticky top-0 z-30 px-4 pt-3 md:hidden anim-up">
          <div className="glass-nav rounded-2xl p-3">
            <div className="flex items-center justify-between gap-2">
              <Link href="/" className="flex items-center gap-2.5 font-bold tracking-tight text-white">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-600 ring-1 ring-white/30">
                  <Wifi className="h-4 w-4 text-white stroke-[2.5]" />
                </span>
                <span className="text-sm tracking-wide">
                  AXEN <span className="font-normal text-sky-300/80">WiFi</span>
                </span>
              </Link>
              <Link
                href="/login"
                className="btn-3d-ghost inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold text-slate-100"
              >
                <LogIn className="h-3.5 w-3.5 text-sky-300" />
                Login
              </Link>
            </div>
            <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-0.5">
              {navItems.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={() => setActiveSection(item.id)}
                  className={`shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-bold transition ${
                    activeSection === item.id
                      ? 'slab-3d-selected text-white'
                      : 'border border-white/10 bg-white/[0.04] text-slate-300'
                  }`}
                >
                  {item.shortLabel}
                </a>
              ))}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-16 pt-5 sm:px-6 md:py-6">
          <section
            id="beranda"
            className="slab-3d-hero beam-border relative scroll-mt-28 overflow-hidden rounded-3xl p-6 sm:p-9 lg:p-11 md:scroll-mt-6 anim-up anim-d1"
          >
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <span className="inline-flex items-center gap-2 rounded-full border border-sky-300/30 bg-sky-400/12 px-3.5 py-1.5 text-[11px] font-bold tracking-wider text-sky-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-300 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-sky-400" />
                  </span>
                  VOUCHER WI-FI INSTAN · ESP-ROUTER
                </span>

                <h1 className="mt-5 text-3xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-4xl lg:text-[42px]">
                  Koneksi Cepat &amp;{' '}
                  <span className="bg-gradient-to-r from-sky-300 via-blue-400 to-indigo-300 bg-clip-text text-transparent">
                    Aman di Jaringan AXEN
                  </span>
                </h1>

                <p className="mt-3.5 max-w-lg text-sm leading-relaxed text-slate-300 sm:text-base">
                  Pilih durasi internet sesuai kebutuhanmu, selesaikan pembayaran, dan langsung gunakan kode voucher di jaringan{' '}
                  <span className="rounded-md border border-sky-400/25 bg-sky-500/10 px-1.5 py-0.5 font-mono text-xs text-sky-200">
                    ESP-Router
                  </span>
                  .
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3.5">
                  <a
                    href="#paket"
                    onClick={() => setActiveSection('paket')}
                    className="btn-3d group inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-white"
                  >
                    Pilih paket
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </a>
                  <span className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
                    <ShieldCheck className="h-4 w-4 text-emerald-400" />
                    Terintegrasi ESP-Router WIDS
                  </span>
                </div>
              </div>

              <div className="relative hidden h-64 items-center justify-center lg:col-span-5 lg:flex">
                <div className="anim-float-back absolute h-44 w-56 rounded-3xl border border-indigo-300/25 bg-gradient-to-br from-indigo-500/25 via-slate-900/70 to-sky-500/15 shadow-2xl backdrop-blur-xl xl:h-48 xl:w-64" />

                <div className="anim-float-3d slab-3d-selected beam-border relative flex h-48 w-60 flex-col justify-between overflow-hidden rounded-3xl p-5 xl:h-52 xl:w-72">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-sky-300/35 bg-sky-400/20">
                        <Radio className="h-4 w-4 text-sky-300" />
                      </span>
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-widest text-sky-300">
                          ESP-Router
                        </div>
                        <div className="font-mono text-xs font-semibold text-white">AXEN-NODE-01</div>
                      </div>
                    </div>
                    <span className="rounded-full border border-emerald-300/30 bg-emerald-500/20 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                      AKTIF
                    </span>
                  </div>

                  <div className="relative flex items-center justify-center py-2">
                    <span className="anim-ripple absolute h-16 w-16 rounded-full border border-sky-400/50" />
                    <span className="anim-ripple-delay absolute h-16 w-16 rounded-full border border-indigo-400/45" />
                    <div className="keycap-3d relative flex h-14 w-14 items-center justify-center rounded-2xl">
                      <Wifi className="h-7 w-7 text-sky-200 stroke-[2.2]" />
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-white/10 pt-3 font-mono text-[11px]">
                    <span className="inline-flex items-center gap-1.5 text-slate-300">
                      <Zap className="h-3.5 w-3.5 text-amber-300" /> Voucher Instan
                    </span>
                    <span className="tracking-[0.2em] text-sky-200">•••••</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section id="cara" className="relative mt-10 scroll-mt-28 md:scroll-mt-6 anim-up anim-d2">
            <div className="step-line-track pointer-events-none absolute left-[16%] right-[16%] top-9 hidden h-[2px] overflow-hidden rounded-full sm:block">
              <div className="step-line-pulse h-full w-1/3 rounded-full" />
            </div>

            <div className="relative grid gap-5 sm:grid-cols-3">
              {[
                { n: '1', t: 'Pilih Paket', d: 'Tentukan durasi akses internet yang kamu butuhkan.' },
                { n: '2', t: 'Selesaikan Pembayaran', d: 'Transfer atau scan QRIS, admin akan langsung memverifikasi.' },
                { n: '3', t: 'Gunakan Voucher', d: 'Kode voucher muncul seketika untuk masuk ke jaringan Wi-Fi.' },
              ].map((s) => (
                <TiltCard key={s.n} intensity={7} className="slab-3d rounded-2xl p-5">
                  <div className="keycap-3d inline-flex h-10 w-10 items-center justify-center rounded-xl font-mono text-sm font-extrabold text-sky-200">
                    {s.n}
                  </div>
                  <div className="mt-4 text-sm font-extrabold text-white sm:text-base">{s.t}</div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300/85">{s.d}</p>
                </TiltCard>
              ))}
            </div>
          </section>

          <section id="paket" className="mt-12 scroll-mt-28 md:scroll-mt-6 anim-up anim-d3">
            <div className="flex flex-col justify-between gap-4 border-b border-white/12 pb-4 sm:flex-row sm:items-end">
              <div>
                <h2 className="text-xl font-extrabold tracking-tight text-white">Paket Tersedia</h2>
                <p className="mt-0.5 text-xs text-slate-300/80">
                  Arahkan kursor dan klik salah satu kartu untuk memesan
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-sky-300/60" />
                <input
                  type="text"
                  placeholder="Cari paket / durasi..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="input-3d w-full rounded-xl py-2.5 pl-10 pr-3.5 text-sm text-white placeholder-slate-400 outline-none"
                />
              </div>
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-3">
              {filtered.map((pkg) => {
                const active = selected?.id === pkg.id;
                return (
                  <TiltCard
                    key={pkg.id}
                    asButton
                    intensity={12}
                    glareColor={active ? 'rgba(96, 165, 250, 0.34)' : 'rgba(125, 211, 252, 0.24)'}
                    onClick={() => setSelected(pkg)}
                    className={`group overflow-hidden rounded-2xl p-6 ${
                      active ? 'slab-3d-selected beam-border' : 'slab-3d hover:border-sky-300/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-base font-extrabold text-white">{pkg.name}</span>
                      <span className="inline-flex items-center gap-1 rounded-lg border border-sky-300/25 bg-sky-400/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-sky-200">
                        <Clock className="h-3 w-3 text-sky-300" /> {pkg.duration_minutes} mnt
                      </span>
                    </div>

                    <div className="mt-5 font-mono text-3xl font-extrabold tracking-tight text-white tabular-nums">
                      Rp{pkg.price.toLocaleString('id-ID')}
                    </div>

                    <p className="mt-2.5 text-xs leading-relaxed text-slate-300/85">
                      {pkg.description}
                    </p>

                    <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-3.5 text-[11px] font-bold tracking-wider">
                      <span
                        className={`inline-flex items-center gap-1.5 ${
                          active ? 'text-sky-300' : 'text-slate-300/75 group-hover:text-sky-200'
                        }`}
                      >
                        {active ? (
                          <>
                            <Check className="h-3.5 w-3.5" /> DIPILIH
                          </>
                        ) : (
                          'PILIH PAKET'
                        )}
                      </span>
                      <ChevronRight
                        className={`h-4 w-4 transition-transform duration-200 ${
                          active
                            ? 'translate-x-1 text-sky-300'
                            : 'text-slate-400 group-hover:translate-x-1 group-hover:text-sky-200'
                        }`}
                      />
                    </div>
                  </TiltCard>
                );
              })}
            </div>
          </section>

          {selected && (
            <form
              ref={formRef}
              key={selected.id}
              onSubmit={handleOrder}
              className="slab-3d-hero beam-border relative mt-9 overflow-hidden rounded-3xl p-6 sm:p-8 anim-spring"
            >
              <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-white/12 pb-5">
                <div className="flex items-center gap-3.5">
                  <span className="keycap-3d inline-flex h-11 w-11 items-center justify-center rounded-2xl">
                    <ShoppingBag className="h-5 w-5 text-sky-200" />
                  </span>
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-widest text-sky-300">
                      Paket yang dipilih
                    </div>
                    <div className="mt-0.5 text-lg font-extrabold text-white">
                      {selected.name} ·{' '}
                      <span className="font-mono text-sky-300 tabular-nums">
                        Rp{selected.price.toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="btn-3d-ghost rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-200"
                >
                  Ganti paket
                </button>
              </div>

              <div className="relative mt-6 grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-xs font-bold text-slate-200">Nama Pemesan</label>
                  <input
                    required
                    placeholder="Nama panggilan kamu"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="input-3d w-full rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 outline-none"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-xs font-bold text-slate-200">Nomor WhatsApp</label>
                  <input
                    required
                    placeholder="0812 3456 7890"
                    value={wa}
                    onChange={(e) => setWa(e.target.value)}
                    className="input-3d w-full rounded-xl px-4 py-3 font-mono text-sm text-white placeholder-slate-500 outline-none"
                  />
                </div>
              </div>

              <button
                disabled={loading}
                type="submit"
                className="btn-3d relative mt-6 flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-extrabold tracking-wide text-white disabled:opacity-60"
              >
                <CreditCard className="h-4 w-4" />
                {loading ? 'Membuat pesanan...' : 'BUAT PESANAN SEKARANG'}
              </button>
            </form>
          )}
        </main>
      </div>
    </div>
  );
}