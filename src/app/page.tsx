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
import { SidebarShell } from '../components/SidebarShell';

type Pkg = {
  id: number;
  name: string;
  duration_minutes: number;
  price: number;
  description?: string;
  is_active?: boolean;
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
  const [packages, setPackages] = useState<Pkg[]>(DEFAULT_PACKAGES);
  const [selected, setSelected] = useState<Pkg | null>(null);
  const [activeSection, setActiveSection] = useState<SectionId>('beranda');
  const [name, setName] = useState('');
  const [wa, setWa] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/packages', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !Array.isArray(data?.packages)) return;
        const aktif = data.packages.filter((p: Pkg) => p.is_active !== false);
        if (aktif.length > 0) {
          setPackages(aktif);
        }
      })
      .catch(() => {
        // biarkan fallback DEFAULT_PACKAGES jika API gagal
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = packages.filter((p) =>
    `${p.name} ${p.description ?? ''}`.toLowerCase().includes(search.toLowerCase())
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
      { rootMargin: '-22% 0px -50% 0px', threshold: [0.1, 0.35, 0.6] }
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

  const stepTone = [
    'from-sky-400/30 to-blue-600/20 border-sky-300/35 text-sky-200',
    'from-indigo-400/30 to-blue-600/20 border-indigo-300/35 text-indigo-200',
    'from-emerald-400/28 to-teal-600/20 border-emerald-300/35 text-emerald-200',
  ];

  return (
    <SidebarShell
      storageKey="axen-shop-sidebar"
      brandSubtitle="Portal Voucher"
      brandHref="/"
      activeId={activeSection}
      onBrandClick={() => setActiveSection('beranda')}
      items={[
        { id: 'beranda', label: 'Beranda', href: '#beranda', icon: Home, onClick: () => setActiveSection('beranda') },
        { id: 'cara', label: 'Cara Order', href: '#cara', icon: ListOrdered, onClick: () => setActiveSection('cara') },
        {
          id: 'paket',
          label: 'Paket Wi-Fi',
          href: '#paket',
          icon: Package,
          badge: packages.length,
          onClick: () => setActiveSection('paket'),
        },
      ]}
      miniStatusLabel={selected ? `Dipilih: ${selected.name}` : 'ESP-Router Aktif'}
      statusCard={
        <div className="input-3d rounded-2xl px-3.5 py-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-sky-300">
              ESP-Router
            </span>
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
          </div>
          {selected ? (
            <button
              type="button"
              onClick={() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
              className="mt-1.5 flex w-full items-center justify-between text-left text-[11px] font-semibold text-white hover:text-sky-200"
            >
              <span className="truncate">{selected.name} · Rp{selected.price.toLocaleString('id-ID')}</span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-sky-300" />
            </button>
          ) : (
            <div className="mt-1 truncate text-[11px] font-semibold text-slate-300">
              Voucher Instan Ready
            </div>
          )}
        </div>
      }
      footerActions={[
        { id: 'login', label: 'Login', href: '/login', icon: LogIn },
      ]}
      mobileRightSlot={
        <Link
          href="/login"
          className="btn-3d-ghost inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-100"
        >
          <LogIn className="h-3.5 w-3.5 text-sky-300" />
          Login
        </Link>
      }
    >
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-16 pt-4 sm:px-6 md:py-5">
        <section
          id="beranda"
          className="slab-3d-hero beam-border relative scroll-mt-24 overflow-hidden rounded-[28px] p-6 sm:p-9 lg:p-11 md:scroll-mt-5 anim-up anim-d1"
        >
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full border border-sky-300/28 bg-sky-400/10 px-3.5 py-1.5 text-[11px] font-bold tracking-wider text-sky-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-300 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-sky-400" />
                </span>
                VOUCHER WI-FI INSTAN · ESP-ROUTER
              </span>

              <h1 className="mt-5 text-3xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-4xl lg:text-[42px]">
                Koneksi Cepat &amp;{' '}
                <br className="hidden sm:block" />
                <span className="bg-gradient-to-r from-sky-300 via-blue-400 to-indigo-300 bg-clip-text text-transparent">
                  Aman di AXEN
                </span>
              </h1>

              <p className="mt-3.5 max-w-lg text-sm leading-relaxed text-slate-300/90 sm:text-base">
                Pilih durasi internet sesuai kebutuhanmu, selesaikan pembayaran, dan langsung pakai kode voucher di jaringan{' '}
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
                <span className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  Terintegrasi ESP-Router WIDS
                </span>
              </div>
            </div>

            <div className="relative hidden h-64 items-center justify-center lg:col-span-5 lg:flex">
              <div className="anim-float-back absolute h-44 w-56 rounded-[26px] border border-indigo-300/22 bg-gradient-to-br from-indigo-500/22 via-slate-900/70 to-sky-500/14 shadow-2xl backdrop-blur-xl xl:h-48 xl:w-64" />

              <TiltCard
                intensity={11}
                glareColor="rgba(125, 211, 252, 0.28)"
                className="anim-float-3d slab-3d-selected beam-border relative flex h-48 w-64 flex-col justify-between overflow-hidden rounded-[26px] p-5 xl:h-52 xl:w-72"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-sky-300/35 bg-sky-400/20">
                      <Radio className="h-4 w-4 text-sky-300" />
                    </span>
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-widest text-sky-300">
                        ESP-Router
                      </div>
                      <div className="font-mono text-xs font-bold text-white">AXEN-NODE-01</div>
                    </div>
                  </div>
                  <span className="rounded-full border border-emerald-300/30 bg-emerald-500/20 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                    AKTIF
                  </span>
                </div>

                <div className="relative flex items-center justify-center py-2">
                  <span className="anim-ripple absolute h-16 w-16 rounded-full border border-sky-400/45" />
                  <span className="anim-ripple-delay absolute h-16 w-16 rounded-full border border-indigo-400/40" />
                  <div className="keycap-3d relative flex h-14 w-14 items-center justify-center rounded-2xl">
                    <Wifi className="h-7 w-7 text-sky-200 stroke-[2.2]" />
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-white/10 pt-3 font-mono text-[11px]">
                  <span className="inline-flex items-center gap-1.5 text-slate-200">
                    <Zap className="h-3.5 w-3.5 text-amber-300" /> Voucher Instan
                  </span>
                  <div className="flex items-end gap-1" aria-hidden="true">
                    <span className="anim-bar-1 h-1.5 w-1 rounded-full bg-sky-300" />
                    <span className="anim-bar-2 h-2.5 w-1 rounded-full bg-sky-300" />
                    <span className="anim-bar-3 h-3 w-1 rounded-full bg-cyan-200" />
                    <span className="anim-bar-4 h-3.5 w-1 rounded-full bg-emerald-300" />
                  </div>
                </div>
              </TiltCard>
            </div>
          </div>
        </section>

        <section id="cara" className="relative mt-8 scroll-mt-24 md:scroll-mt-5 anim-up anim-d2">
          <div
            aria-hidden="true"
            className="step-line-track pointer-events-none absolute left-[12%] right-[12%] top-1/2 hidden h-[2px] -translate-y-1/2 overflow-hidden rounded-full sm:block"
          >
            <div className="step-line-pulse h-full w-1/3 rounded-full" />
          </div>

          <div className="relative grid gap-5 sm:grid-cols-3">
            {[
              { n: '1', t: 'Pilih Paket', d: 'Tentukan durasi akses internet sesuai kebutuhan kamu.' },
              { n: '2', t: 'Selesaikan Pembayaran', d: 'Transfer atau scan QRIS, lalu admin langsung verifikasi.' },
              { n: '3', t: 'Gunakan Voucher', d: 'Kode voucher muncul di layar buat masuk ke jaringan Wi-Fi.' },
            ].map((s, idx) => (
              <TiltCard key={s.n} intensity={7} className="slab-3d rounded-2xl p-5">
                <div
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border bg-gradient-to-br font-mono text-sm font-extrabold shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] ${stepTone[idx]}`}
                >
                  {s.n}
                </div>
                <div className="mt-4 text-sm font-extrabold text-white sm:text-base">{s.t}</div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300/85">{s.d}</p>
              </TiltCard>
            ))}
          </div>
        </section>

        <section id="paket" className="mt-11 scroll-mt-24 md:scroll-mt-5 anim-up anim-d3">
          <div className="flex flex-col justify-between gap-4 border-b border-white/12 pb-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-white">Paket Tersedia</h2>
              <p className="mt-0.5 text-xs text-slate-300/80">
                Arahkan kursor dan klik salah satu kartu buat mulai pesan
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
              const perHour = Math.round(pkg.price / (pkg.duration_minutes / 60));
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
                    <span className="inline-flex items-center gap-1 rounded-lg border border-sky-300/25 bg-sky-400/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-sky-200 tabular-nums">
                      <Clock className="h-3 w-3 text-sky-300" /> {pkg.duration_minutes} mnt
                    </span>
                  </div>

                  <div className="mt-5 flex items-baseline gap-2">
                    <span className="font-mono text-3xl font-extrabold tracking-tight text-white tabular-nums">
                      Rp{pkg.price.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-sky-300/80 tabular-nums">
                    Rp{perHour.toLocaleString('id-ID')}/jam
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-slate-300/85">
                    {pkg.description || 'Akses internet cepat dan stabil via AXEN Wi-Fi'}
                  </p>

                  <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3.5 text-[11px] font-bold tracking-wider">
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
            className="slab-3d-hero beam-border relative mt-9 overflow-hidden rounded-[28px] p-6 sm:p-8 anim-spring"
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
    </SidebarShell>
  );
}