'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Wifi, ArrowRight, Clock, ShieldCheck, Search, ShoppingBag, CreditCard, Check, Zap, LogIn,
  ReceiptText, Smartphone, KeyRound, Home, ListOrdered, Package, Users, ChevronRight,
  Settings, Server, Database, Palette, LayoutDashboard, Sparkles, Lock, X,
} from 'lucide-react';
import { SidebarShell } from '../components/SidebarShell';
import { CatBrush } from '../components/CatBrush';

type Pkg = { id: number; name: string; duration_minutes: number; price: number; description?: string; is_active?: boolean };
type SectionId = 'beranda' | 'cara' | 'paket' | 'cek' | 'tentang';

const DEFAULT_PACKAGES: Pkg[] = [
  { id: 1, name: '1 Jam', duration_minutes: 60, price: 3000, description: 'Cocok untuk cek email dan chat' },
  { id: 2, name: '3 Jam', duration_minutes: 180, price: 5000, description: 'Pas buat nugas atau streaming' },
  { id: 3, name: '1 Hari', duration_minutes: 1440, price: 10000, description: 'Akses penuh 24 jam tanpa putus' },
];

const MOTTO = [
  'Langkah kecil yang dilakukan setiap hari akan sampai lebih jauh daripada lompatan yang berhenti di tengah jalan.',
  'Kami membangun jaringan yang rapi dan jujur, supaya orang sibuk dengan tujuannya dan bukan dengan sinyalnya.',
  'Pelan boleh, berhenti jangan. Sepatu boleh kotor, arahnya yang harus jelas.',
];

const TEAM = [
  {
    name: 'Yanissullah',
    initials: 'YS',
    photo: '/img/yanissullah.jpg',
    github: 'yaniss-sudo',
    role: 'Backend dan lainnya',
    points: [
      { icon: Database, t: 'Database Supabase dan API' },
      { icon: Server, t: 'Integrasi ESP-Router dan deteksi serangan WIDS' },
      { icon: Lock, t: 'Autentikasi, peran pengguna, dan alur voucher' },
    ],
  },
  {
    name: 'Hidayatus Salikin',
    initials: 'HS',
    photo: '/img/hidayatus.jpg',
    github: 'hidayat0906',
    role: 'Frontend dan lainnya',
    points: [
      { icon: Palette, t: 'Desain antarmuka dan identitas visual' },
      { icon: LayoutDashboard, t: 'Portal voucher dan dasbor monitoring' },
      { icon: Sparkles, t: 'Animasi, sidebar, dan pengalaman pengguna' },
    ],
  },
];

function GithubMark({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.16.08 1.76 1.19 1.76 1.19 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
    </svg>
  );
}

const rp = (n: number) => `Rp${n.toLocaleString('id-ID')}`;
const durasi = (m: number) => (m >= 1440 && m % 1440 === 0 ? `${m / 1440} hari` : m >= 60 && m % 60 === 0 ? `${m / 60} jam` : `${m} mnt`);

export default function ShopPage() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const stepsRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const railRef = useRef<HTMLDivElement>(null);

  const [packages, setPackages] = useState<Pkg[]>(DEFAULT_PACKAGES);
  const [selected, setSelected] = useState<Pkg | null>(null);
  const [active, setActive] = useState<SectionId>('beranda');
  const [name, setName] = useState('');
  const [wa, setWa] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [trackCode, setTrackCode] = useState('');
  const [progress, setProgress] = useState(0);
  const [stepP, setStepP] = useState(0);
  const [railIdx, setRailIdx] = useState(0);

  useEffect(() => {
    let alive = true;
    fetch('/api/packages', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!alive || !Array.isArray(d?.packages)) return;
        const aktif = d.packages.filter((p: Pkg) => p.is_active !== false);
        if (aktif.length > 0) setPackages(aktif);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  // Efek scroll: progress bar, parallax elemen hero (lewat CSS var --sy), garis langkah
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = 0;
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? y / max : 0);
      heroRef.current?.style.setProperty('--sy', String(Math.min(y, 900)));
      const s = stepsRef.current;
      if (s) {
        const r = s.getBoundingClientRect();
        setStepP(Math.max(0, Math.min(1, (window.innerHeight * 0.85 - r.top) / (r.height + window.innerHeight * 0.3))));
      }
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(tick); };
    tick();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); if (raf) cancelAnimationFrame(raf); };
  }, []);

  useEffect(() => {
    const ids: SectionId[] = ['beranda', 'cara', 'paket', 'cek', 'tentang'];
    const els = ids.map((id) => document.getElementById(id)).filter((e): e is HTMLElement => !!e);
    const spy = new IntersectionObserver(
      (es) => {
        const v = es.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (v?.target.id) setActive(v.target.id as SectionId);
      },
      { rootMargin: '-30% 0px -45% 0px', threshold: [0.1, 0.4, 0.7] }
    );
    els.forEach((e) => spy.observe(e));
    const rev = new IntersectionObserver(
      (es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); rev.unobserve(e.target); } }),
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
    );
    document.querySelectorAll('[data-reveal]').forEach((e) => rev.observe(e));
    return () => { spy.disconnect(); rev.disconnect(); };
  }, [packages.length]);

  useEffect(() => {
    if (!selected) return;
    const t = setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120);
    return () => clearTimeout(t);
  }, [selected]);

  // Pencarian di navbar atas (HP) memfilter paket; saat mulai mengetik, lompat ke daftar paket
  function handleSearch(v: string) {
    if (!search && v) document.getElementById('paket')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setSearch(v);
    setRailIdx(0);
    railRef.current?.scrollTo({ left: 0 });
  }

  // Indikator titik carousel: kartu yang paling dekat dengan tengah rail
  function onRailScroll() {
    const el = railRef.current;
    if (!el) return;
    const kids = Array.from(el.children) as HTMLElement[];
    const mid = el.scrollLeft + el.clientWidth / 2;
    let best = 0;
    let bestD = Infinity;
    kids.forEach((k, i) => {
      const d = Math.abs(k.offsetLeft + k.offsetWidth / 2 - mid);
      if (d < bestD) { bestD = d; best = i; }
    });
    setRailIdx(best);
  }

  function goToCard(i: number) {
    const el = railRef.current;
    const kid = el?.children[i] as HTMLElement | undefined;
    if (el && kid) el.scrollTo({ left: kid.offsetLeft - (el.clientWidth - kid.offsetWidth) / 2, behavior: 'smooth' });
  }

  const filtered = packages.filter((p) => `${p.name} ${p.description ?? ''}`.toLowerCase().includes(search.toLowerCase()));
  const perHour = (p: Pkg) => p.price / (p.duration_minutes / 60);
  const bestId = packages.length > 1 ? [...packages].sort((a, b) => perHour(a) - perHour(b))[0]?.id : null;

  async function handleOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ package_id: selected.id, customer_name: name, whatsapp: wa }),
      });
      const data = await res.json();
      if (res.ok && data.order_code) return router.push(`/pesanan/${data.order_code}`);
      setError(data.error || 'Pesanan belum bisa dibuat. Coba lagi sebentar.');
    } catch {
      setError('Koneksi terputus. Periksa internet kamu lalu coba lagi.');
    } finally {
      setLoading(false);
    }
  }

  function handleTrack(e: React.FormEvent) {
    e.preventDefault();
    const c = trackCode.trim().toUpperCase();
    if (c) router.push(`/pesanan/${c}`);
  }

  const par = (k: number) => ({ transform: `translate3d(0, calc(var(--sy, 0) * ${k}px), 0)` });

  return (
    <SidebarShell
      storageKey="axen-shop-sidebar"
      brandSubtitle="Portal Voucher"
      brandHref="/"
      activeId={active}
      sectionLabel="MENU"
      onBrandClick={() => setActive('beranda')}
      items={[
        { id: 'beranda', label: 'Beranda', href: '#beranda', icon: Home, onClick: () => setActive('beranda') },
        { id: 'cara', label: 'Cara order', href: '#cara', icon: ListOrdered, onClick: () => setActive('cara') },
        { id: 'paket', label: 'Paket Wi-Fi', href: '#paket', icon: Package, badge: packages.length, onClick: () => setActive('paket') },
        { id: 'cek', label: 'Cek pesanan', href: '#cek', icon: ReceiptText, onClick: () => setActive('cek') },
        { id: 'tentang', label: 'Tentang kami', href: '#tentang', icon: Users, onClick: () => setActive('tentang') },
      ]}
      statusCard={
        <div className="input-3d rounded-2xl px-3.5 py-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-brand-300">ESP-Router</span>
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
          </div>
          {selected ? (
            <button type="button" onClick={() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
              className="mt-1.5 flex w-full items-center justify-between text-left text-[11px] font-semibold text-white hover:text-brand-200">
              <span className="truncate">{selected.name} · {rp(selected.price)}</span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-brand-300" />
            </button>
          ) : (
            <div className="mt-1 truncate text-[11px] font-medium text-slate-300">Voucher instan siap</div>
          )}
        </div>
      }
      footerActions={[{ id: 'login', label: 'Masuk', href: '/login', icon: LogIn }]}
      mobileSearch={{ value: search, onChange: handleSearch, placeholder: 'Cari paket atau durasi' }}
      mobileRightSlot={
        <Link href="/login" aria-label="Masuk" title="Masuk" className="icon-btn text-brand-300">
          <LogIn className="h-[18px] w-[18px]" strokeWidth={1.7} />
        </Link>
      }
    >
      <div aria-hidden className="fixed inset-x-0 top-0 z-[60] h-[2px]">
        <div className="h-full origin-left bg-gradient-to-r from-brand-400 to-ember-400" style={{ transform: `scaleX(${progress})` }} />
      </div>

      <main className="min-w-0 flex-1">
        {/* HERO — teks di kiri, foto kucing di dalam lingkaran gelap di kanan.
            Di HP susunannya sama: teks di atas, lalu panel gelap berlingkaran yang sama. */}
        <section id="beranda" ref={heroRef} className="hero-surface relative isolate scroll-mt-0 overflow-hidden lg:min-h-[100svh]">
          {/* desktop: dua lingkaran besar di sisi kanan halaman */}
          <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 hidden w-[58%] lg:block">
            <div className="absolute -left-[8%] -top-[22%] aspect-square w-[122%] overflow-hidden rounded-full bg-[radial-gradient(circle_at_35%_30%,#1d3d33,#0c1a16_65%)]" style={par(-0.04)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/img/kucing-jahe.jpg" alt="Kucing jahe menatap ke atas" className="h-full w-full origin-[60%_35%] translate-x-[16%] scale-[1.22] object-cover object-[50%_30%]" />
              <div aria-hidden className="absolute inset-0 bg-[linear-gradient(110deg,rgba(7,22,16,0.82)_0%,rgba(7,22,16,0.25)_45%,rgba(255,140,40,0.14)_100%)]" />
              <div aria-hidden className="anim-shine absolute -right-10 -top-10 h-72 w-72 rounded-full bg-ember-400/30 blur-[90px]" />
            </div>
            <div className="absolute -bottom-[38%] left-[6%] aspect-square w-[74%] rounded-full bg-[radial-gradient(circle_at_40%_30%,#12241f,#050c0a_72%)]" style={par(-0.09)} />
          </div>

          <div className="relative mx-auto grid w-full max-w-6xl gap-8 px-5 pb-10 pt-4 sm:px-8 lg:min-h-[100svh] lg:grid-cols-12 lg:gap-10 lg:pt-8">
            {/* kolom teks */}
            <div className="flex flex-col lg:col-span-6">
              <nav className="anim-up hero-muted hidden items-center gap-7 text-[11px] font-semibold tracking-wide md:flex" aria-label="Pintasan">
                <a href="#tentang" className="transition-colors duration-300 hover:text-[color:var(--hero-ink)]">Tentang</a>
                <a href="#paket" className="transition-colors duration-300 hover:text-[color:var(--hero-ink)]">Paket</a>
                <a href="#cek" className="transition-colors duration-300 hover:text-[color:var(--hero-ink)]">Cek pesanan</a>
              </nav>

              <div className="my-auto py-8 lg:py-14">
                <h1 className="hero-ink anim-up anim-d1 text-[46px] leading-[1.02] sm:text-6xl lg:text-[72px]">
                  <span className="block font-extrabold">Voucher</span>
                  <span className="block font-extrabold">Wi-Fi</span>
                  <span className="block font-normal">Instan</span>
                </h1>
                <p className="hero-muted anim-up anim-d2 mt-6 max-w-sm text-[13px] leading-relaxed lg:mt-7">
                  Pilih durasi, bayar, dan kode voucher langsung muncul di layar. <strong className="hero-ink font-bold">Masukkan kodenya di halaman login ESP-Router</strong> dan kamu langsung online. Jaringannya dipantau sistem deteksi serangan.
                </p>
                <div className="anim-up anim-d3 mt-7 flex flex-wrap items-center gap-3 lg:mt-8">
                  <a href="#paket" className="btn-3d group inline-flex items-center gap-2 rounded-full px-7 py-3 text-[13px] font-bold">
                    Pilih paket <ArrowRight className="h-4 w-4 transition-transform duration-500 group-hover:translate-x-1" />
                  </a>
                  <a href="#cek" className="hero-outline inline-flex items-center gap-2 rounded-full px-6 py-3 text-[13px] font-semibold">
                    <ReceiptText className="h-4 w-4" /> Cek pesanan
                  </a>
                </div>
              </div>

              <a href="#tentang" className="anim-up anim-d4 hero-muted group inline-flex items-center gap-3 text-[11px] font-semibold">
                Dibuat oleh
                <span className="flex -space-x-2">
                  {TEAM.map((m) => (
                    <span key={m.initials} className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border-2 border-[var(--ink)] bg-[#0f2a22] font-display text-[10px] font-bold text-brand-300 transition-transform duration-700 group-hover:-translate-y-0.5">
                      {m.photo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={m.photo} alt={m.name} className="h-full w-full object-cover" />
                      ) : m.initials}
                    </span>
                  ))}
                </span>
              </a>
            </div>

            {/* kolom ilustrasi: selalu gelap (scope-dark) — di HP jadi panel bulat berisi foto, di desktop melayang di atas lingkaran */}
            <div className="scope-dark anim-up anim-d2 relative flex min-h-[430px] items-center justify-center overflow-hidden rounded-[36px] bg-[#0b1713] sm:min-h-[520px] lg:col-span-6 lg:overflow-visible lg:rounded-none lg:bg-transparent">
              {/* HP: lingkaran foto yang sama seperti desktop, dipotong di dalam panel */}
              <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden lg:hidden">
                <div className="absolute -left-[14%] -top-[16%] aspect-square w-[128%] overflow-hidden rounded-full bg-[radial-gradient(circle_at_35%_30%,#1d3d33,#0c1a16_65%)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/img/kucing-jahe.jpg" alt="" loading="lazy" className="h-full w-full origin-[60%_35%] scale-[1.12] object-cover object-[50%_28%]" />
                  <div className="absolute inset-0 bg-[linear-gradient(110deg,rgba(7,22,16,0.7)_0%,rgba(7,22,16,0.18)_50%,rgba(255,140,40,0.16)_100%)]" />
                  <div className="anim-shine absolute -right-8 -top-8 h-56 w-56 rounded-full bg-ember-400/30 blur-[70px]" />
                </div>
                <div className="absolute -bottom-[34%] left-[8%] aspect-square w-[80%] rounded-full bg-[radial-gradient(circle_at_40%_30%,#12241f,#050c0a_72%)]" />
              </div>

              {/* dekor melayang */}
              <div className="absolute left-[6%] top-[10%] h-24 w-28 rounded-2xl border border-dashed border-white/25" style={par(-0.05)} aria-hidden />
              <div className="absolute right-[8%] top-[9%] flex gap-1.5 rounded-full bg-ember-400 px-4 py-2" style={par(-0.1)} aria-hidden>
                {[0, 1, 2].map((i) => <i key={i} className="h-1.5 w-1.5 rounded-full bg-[#1d0e02]/70" />)}
              </div>
              <Settings className="absolute right-[4%] top-[26%] h-10 w-10 text-white/85" style={par(-0.14)} aria-hidden />
              <Settings className="absolute right-[10%] top-[38%] h-5 w-5 text-white/60" style={par(-0.07)} aria-hidden />
              <div className="absolute -left-1 top-[34%] hidden w-36 space-y-2 rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-md sm:block" style={par(-0.08)} aria-hidden>
                <i className="block h-1.5 w-full rounded-full bg-white/50" />
                <i className="block h-1.5 w-2/3 rounded-full bg-white/30" />
                <i className="block h-1.5 w-4/5 rounded-full bg-white/30" />
              </div>
              <div className="absolute bottom-[10%] left-[3%]" style={par(-0.12)} aria-hidden>
                <CatBrush src="/img/kucing-belang.jpg" className="w-28 drop-shadow-[0_18px_22px_rgba(0,0,0,0.55)]" position="xMidYMid" />
              </div>
              <div className="absolute bottom-[8%] right-[4%] flex h-20 w-32 items-center justify-center rounded-2xl border border-white/15 bg-white/10 backdrop-blur-md" style={par(-0.06)} aria-hidden>
                <ShieldCheck className="h-7 w-7 text-brand-300" />
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          {/* CARA ORDER */}
          <section id="cara" className="scroll-mt-6 pt-20 sm:pt-24">
            <div data-reveal className="max-w-xl">
              <h2 className="text-3xl font-bold text-white sm:text-4xl">Tiga langkah sampai online</h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-400">Semua selesai dari HP kamu. Tidak perlu akun.</p>
            </div>
            <div ref={stepsRef} className="relative mt-12">
              <div aria-hidden className="step-line-track absolute left-[8%] right-[8%] top-7 hidden h-[2px] overflow-hidden rounded-full sm:block">
                <div className="step-line-fill h-full w-full" style={{ ['--p' as string]: stepP }} />
              </div>
              <div className="relative grid gap-6 sm:grid-cols-3">
                {[
                  { icon: Smartphone, t: 'Pilih paket', d: 'Tentukan durasi akses sesuai kebutuhanmu, lalu isi nama dan nomor WhatsApp.' },
                  { icon: CreditCard, t: 'Bayar', d: 'Transfer sesuai nominal. Admin memverifikasi dan status pesanan berubah otomatis.' },
                  { icon: KeyRound, t: 'Pakai kode', d: 'Kode voucher muncul di halaman pesanan. Masukkan di login ESP-Router.' },
                ].map((s, i) => (
                  <div key={s.t} data-reveal style={{ ['--d' as string]: `${i * 110}ms` }} className="slab-3d rounded-3xl p-6">
                    <span className="relative z-10 inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-brand-400/30 bg-[var(--panel-2)] text-brand-300"><s.icon className="h-6 w-6" /></span>
                    <h3 className="mt-5 text-lg font-bold text-white">{i + 1}. {s.t}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-400">{s.d}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* PAKET */}
          <section id="paket" className="scroll-mt-6 pt-20 sm:pt-24">
            <div data-reveal className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div>
                <h2 className="text-3xl font-bold text-white sm:text-4xl">Paket tersedia</h2>
                <p className="mt-3 text-sm text-slate-400">
                  <span className="md:hidden">Geser ke samping, lalu pilih satu paket.</span>
                  <span className="hidden md:inline">Klik salah satu paket untuk mulai memesan.</span>
                </p>
              </div>
              {/* desktop: kolom cari di sini. HP: pencarian ada di navbar atas */}
              <div className="relative hidden w-full md:block md:w-72">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input type="text" aria-label="Cari paket" placeholder="Cari paket atau durasi" value={search} onChange={(e) => handleSearch(e.target.value)}
                  className="input-3d w-full rounded-full py-3 pl-11 pr-4 text-sm text-white placeholder-slate-500 outline-none" />
              </div>
            </div>

            {search && (
              <button type="button" onClick={() => handleSearch('')} className="btn-3d-ghost mt-4 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold text-slate-200 md:hidden">
                Hasil untuk “{search}” <X className="h-3 w-3" />
              </button>
            )}

            {filtered.length === 0 && (
              <div className="slab-3d mt-8 rounded-3xl p-10 text-center text-sm text-slate-400">Tidak ada paket yang cocok dengan “{search}”. Coba kata kunci lain.</div>
            )}

            {/* HP: rail yang bisa digeser (snap). Desktop: grid biasa. Kartu dibuat ringkas. */}
            <div
              ref={railRef}
              onScroll={onRailScroll}
              className="rail -mx-4 mt-8 flex snap-x snap-mandatory gap-3.5 overflow-x-auto scroll-px-4 px-4 pb-5 pt-1 sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0 md:pb-1"
            >
              {filtered.map((pkg, i) => {
                const on = selected?.id === pkg.id;
                return (
                  <button key={pkg.id} type="button" onClick={() => setSelected(pkg)} aria-pressed={on} data-reveal style={{ ['--d' as string]: `${i * 90}ms` }}
                    className="pkg-card group relative flex w-[66%] min-w-[206px] max-w-[236px] shrink-0 snap-center flex-col rounded-[26px] p-3 text-left md:w-auto md:min-w-0 md:max-w-none">
                    {/* panel visual lembut berisi durasi */}
                    <span className="pkg-visual relative flex h-[92px] items-end justify-between overflow-hidden rounded-[20px] p-3.5">
                      <Wifi aria-hidden className="absolute -right-3 -top-3 h-20 w-20 text-brand-400/25 transition-transform duration-[900ms] ease-out group-hover:scale-110" strokeWidth={1.4} />
                      <span className="relative inline-flex items-center gap-1.5 rounded-full bg-[var(--panel)]/80 px-2.5 py-1 text-[11px] font-semibold text-slate-300 backdrop-blur">
                        <Clock className="h-3 w-3 text-brand-300" /> {durasi(pkg.duration_minutes)}
                      </span>
                      {bestId === pkg.id && <span className="relative rounded-full bg-ember-400 px-2.5 py-1 text-[10px] font-bold text-[#1d0e02]">Paling hemat</span>}
                    </span>
                    <span className="flex flex-1 flex-col px-1.5 pb-1 pt-4">
                      <span className="text-[13px] font-semibold text-slate-300">{pkg.name}</span>
                      <span className="mt-1 font-display text-[28px] font-extrabold leading-none tracking-tight text-white tabular-nums">{rp(pkg.price)}</span>
                      <span className="mt-1.5 text-[11px] text-slate-500 tabular-nums">≈ {rp(Math.round(perHour(pkg)))} per jam</span>
                      <span className="mt-3 line-clamp-2 flex-1 text-[12.5px] leading-relaxed text-slate-400">{pkg.description || 'Akses internet cepat dan stabil lewat AXEN Wi-Fi.'}</span>
                      <span className={`mt-4 inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-[13px] font-bold transition-all duration-500 ${on ? 'bg-brand-400 text-[#04140c]' : 'btn-ember'}`}>
                        {on ? <><Check className="h-3.5 w-3.5" /> Dipilih</> : <><Zap className="h-3.5 w-3.5" /> Pilih paket</>}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* titik indikator geser (HP) */}
            {filtered.length > 1 && (
              <div className="mt-1 flex items-center justify-center gap-1.5 md:hidden" role="tablist" aria-label="Posisi kartu paket">
                {filtered.map((p, i) => (
                  <button key={p.id} type="button" role="tab" aria-selected={railIdx === i} aria-label={`Paket ${i + 1}`} onClick={() => goToCard(i)}
                    className={`pkg-dot h-1.5 rounded-full ${railIdx === i ? 'w-5 bg-brand-400' : 'w-1.5 bg-[var(--line-strong)]'}`} />
                ))}
              </div>
            )}

            {selected && (
              <form ref={formRef} key={selected.id} onSubmit={handleOrder} className="slab-3d-hero beam-border anim-spring relative mt-10 rounded-[28px] p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-5">
                  <div className="flex items-center gap-3.5">
                    <span className="keycap-3d inline-flex h-12 w-12 items-center justify-center rounded-2xl"><ShoppingBag className="h-5 w-5 text-brand-300" /></span>
                    <div>
                      <div className="text-xs font-medium text-slate-400">Paket yang dipilih</div>
                      <div className="font-display text-lg font-bold text-white">{selected.name} · <span className="text-brand-300 tabular-nums">{rp(selected.price)}</span></div>
                    </div>
                  </div>
                  <button type="button" onClick={() => setSelected(null)} className="btn-3d-ghost rounded-full px-4 py-2 text-xs font-semibold text-slate-200">Ganti paket</button>
                </div>
                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="o-name" className="mb-2 block text-xs font-semibold text-slate-300">Nama pemesan</label>
                    <input id="o-name" required placeholder="Nama panggilan kamu" value={name} onChange={(e) => setName(e.target.value)} className="input-3d w-full rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 outline-none" />
                  </div>
                  <div>
                    <label htmlFor="o-wa" className="mb-2 block text-xs font-semibold text-slate-300">Nomor WhatsApp</label>
                    <input id="o-wa" required inputMode="tel" placeholder="0812 3456 7890" value={wa} onChange={(e) => setWa(e.target.value)} className="input-3d w-full rounded-xl px-4 py-3 font-mono text-sm text-white placeholder-slate-500 outline-none" />
                  </div>
                </div>
                {error && <div role="alert" className="anim-shake mt-5 rounded-xl border border-rose-400/35 bg-rose-500/12 px-4 py-3 text-xs font-semibold text-rose-300">{error}</div>}
                <button disabled={loading} type="submit" className="btn-ember mt-6 flex w-full items-center justify-center gap-2 rounded-full px-5 py-4 text-sm font-bold disabled:opacity-60">
                  <CreditCard className="h-4 w-4" /> {loading ? 'Membuat pesanan…' : 'Buat pesanan'}
                </button>
              </form>
            )}
          </section>

          {/* CEK PESANAN */}
          <section id="cek" className="scroll-mt-6 pt-20 sm:pt-24">
            <div data-reveal className="slab-3d-hero beam-border grid items-center gap-8 rounded-[32px] p-8 sm:p-12 lg:grid-cols-2">
              <div className="flex items-center gap-5">
                <span className="hidden shrink-0 sm:block">
                  <CatBrush src="/img/kucing-belang.jpg" alt="Kucing belang tiga bersantai di teras kayu" className="w-32 drop-shadow-[0_18px_22px_rgba(0,0,0,0.5)]" position="xMidYMid" />
                </span>
                <div>
                <h2 className="text-3xl font-bold text-white">Sudah punya kode pesanan?</h2>
                <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-400">Masukkan kode pesanan untuk melihat status pembayaran dan mengambil kode voucher kamu.</p>
                </div>
              </div>
              <form onSubmit={handleTrack} className="flex flex-col gap-3 sm:flex-row">
                <input aria-label="Kode pesanan" value={trackCode} onChange={(e) => setTrackCode(e.target.value)} placeholder="Contoh: K7M2QX9TBR4A"
                  className="input-3d min-w-0 flex-1 rounded-full px-5 py-3.5 font-mono text-sm uppercase tracking-wider text-white placeholder:normal-case placeholder:tracking-normal placeholder-slate-500 outline-none" />
                <button type="submit" className="btn-3d inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold">Lihat status <ArrowRight className="h-4 w-4" /></button>
              </form>
            </div>
          </section>

          {/* TENTANG KAMI */}
          <section id="tentang" className="scroll-mt-6 pb-12 pt-20 sm:pb-24 sm:pt-24">
            <div data-reveal className="max-w-xl">
              <h2 className="text-3xl font-bold text-white sm:text-4xl">Tentang kami</h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-400">
                AXEN WiFi menggabungkan penjualan voucher internet dengan pemantauan keamanan jaringan. Dua orang membangunnya dari sisi sistem dan sisi tampilan.
              </p>
            </div>
            <figure data-reveal className="slab-3d mt-10 grid overflow-hidden rounded-[32px] md:grid-cols-5">
              <div className="relative min-h-[300px] md:col-span-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/img/sepatu.jpg" alt="Sepatu putih hijau di jalan setapak berakar" className="absolute inset-0 h-full w-full object-cover object-[50%_62%] transition-transform duration-[1200ms] ease-out hover:scale-105" />
                <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[var(--ink)]/70 via-transparent to-transparent md:bg-gradient-to-r md:from-transparent md:to-[var(--panel)]" />
              </div>
              <div className="flex flex-col justify-center p-8 sm:p-10 md:col-span-3">
                <span aria-hidden className="font-display text-6xl font-extrabold leading-none text-ember-400/80">“</span>
                <blockquote className="-mt-3 space-y-4 text-[15px] leading-relaxed text-slate-200">
                  {MOTTO.map((q, i) => (
                    <p key={i} className={i === 0 ? 'font-display text-xl font-semibold leading-snug text-white sm:text-2xl' : 'text-slate-300'}>{q}</p>
                  ))}
                </blockquote>
                <figcaption className="mt-6 flex items-center gap-3 text-xs font-semibold text-brand-300">
                  <span className="h-px w-10 bg-gradient-to-r from-ember-400 to-brand-400" /> Prinsip kami
                </figcaption>
              </div>
            </figure>

            <div className="mt-6 grid gap-6 md:grid-cols-2">
              {TEAM.map((m, i) => (
                <article key={m.name} data-reveal style={{ ['--d' as string]: `${i * 120}ms` }} className="slab-3d rounded-3xl p-7">
                  <div className="flex items-center gap-4">
                    <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-ember-400/60 bg-[#0f2a22] font-display text-xl font-extrabold text-brand-300 shadow-[0_10px_24px_-10px_rgba(255,155,61,0.6)]">
                      {m.photo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={m.photo} alt={`Foto ${m.name}`} className="h-full w-full object-cover" />
                      ) : m.initials}
                    </span>
                    <div>
                      <h3 className="font-display text-xl font-bold text-white">{m.name}</h3>
                      <p className="mt-0.5 text-sm font-semibold text-ember-300">{m.role}</p>
                    </div>
                  </div>
                  {m.github && (
                    <a href={`https://github.com/${m.github}`} target="_blank" rel="noopener noreferrer"
                      className="btn-3d-ghost mt-5 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-slate-200">
                      <GithubMark className="h-4 w-4" /> @{m.github}
                    </a>
                  )}
                  <ul className="mt-6 space-y-3 border-t border-white/10 pt-5">
                    {m.points.map((p) => (
                      <li key={p.t} className="flex items-start gap-3 text-sm leading-relaxed text-slate-300">
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.05] text-brand-300"><p.icon className="h-3.5 w-3.5" /></span>
                        {p.t}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </section>
        </div>

        <footer className="border-t border-white/[0.07] py-8 text-center text-xs text-slate-500">AXEN WiFi · Yanissullah dan Hidayatus Salikin</footer>
      </main>
    </SidebarShell>
  );
}
