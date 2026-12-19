'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Wifi, ArrowRight, Clock, ShieldCheck, Search, ShoppingBag, CreditCard,
  Check, Zap, LogIn, Menu, X, ReceiptText, Smartphone, KeyRound,
} from 'lucide-react';

type Pkg = { id: number; name: string; duration_minutes: number; price: number; description?: string; is_active?: boolean };
type SectionId = 'beranda' | 'cara' | 'paket' | 'cek';

const DEFAULT_PACKAGES: Pkg[] = [
  { id: 1, name: '1 Jam', duration_minutes: 60, price: 3000, description: 'Cocok untuk cek email dan chat' },
  { id: 2, name: '3 Jam', duration_minutes: 180, price: 5000, description: 'Pas buat nugas atau streaming' },
  { id: 3, name: '1 Hari', duration_minutes: 1440, price: 10000, description: 'Akses penuh 24 jam tanpa putus' },
];

const NAV: { id: SectionId; label: string }[] = [
  { id: 'beranda', label: 'Beranda' },
  { id: 'cara', label: 'Cara order' },
  { id: 'paket', label: 'Paket Wi-Fi' },
  { id: 'cek', label: 'Cek pesanan' },
];

const rp = (n: number) => `Rp${n.toLocaleString('id-ID')}`;
const durasi = (m: number) => (m >= 1440 && m % 1440 === 0 ? `${m / 1440} hari` : m >= 60 && m % 60 === 0 ? `${m / 60} jam` : `${m} mnt`);

export default function ShopPage() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const stepsRef = useRef<HTMLDivElement>(null);
  const heroImgRef = useRef<HTMLDivElement>(null);

  const [packages, setPackages] = useState<Pkg[]>(DEFAULT_PACKAGES);
  const [selected, setSelected] = useState<Pkg | null>(null);
  const [active, setActive] = useState<SectionId>('beranda');
  const [name, setName] = useState('');
  const [wa, setWa] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [trackCode, setTrackCode] = useState('');

  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stepP, setStepP] = useState(0);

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

  // Efek scroll: navbar (kaca + sembunyi saat turun), progress bar, parallax hero, garis langkah
  useEffect(() => {
    let lastY = window.scrollY;
    let raf = 0;
    const tick = () => {
      raf = 0;
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setScrolled(y > 24);
      setHidden(y > lastY && y > 320 && !menuOpen);
      setProgress(max > 0 ? y / max : 0);
      lastY = y;
      if (heroImgRef.current) heroImgRef.current.style.transform = `translate3d(0, ${Math.min(y, 800) * 0.18}px, 0)`;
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
  }, [menuOpen]);

  // Section aktif + reveal
  useEffect(() => {
    const els = NAV.map((n) => document.getElementById(n.id)).filter((e): e is HTMLElement => !!e);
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

  return (
    <div className="relative min-h-screen bg-[#07110f]">
      {/* progress scroll */}
      <div aria-hidden className="fixed inset-x-0 top-0 z-[60] h-[2px]">
        <div className="h-full origin-left bg-gradient-to-r from-brand-400 to-ember-400" style={{ transform: `scaleX(${progress})` }} />
      </div>

      {/* NAVBAR */}
      <header data-scrolled={scrolled} data-hidden={hidden} className="site-nav fixed inset-x-0 top-0 z-50">
        <div className={`mx-auto flex max-w-6xl items-center justify-between px-5 transition-[padding] duration-300 sm:px-8 ${scrolled ? 'py-3' : 'py-5'}`}>
          <Link href="/" className="flex items-center gap-2.5 font-display text-[15px] font-bold tracking-tight text-white">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-400 text-[#04140c]">
              <Wifi className="h-[18px] w-[18px] stroke-[2.6]" />
            </span>
            AXEN <span className="font-medium text-brand-300/90">WiFi</span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Navigasi utama">
            {NAV.map((n) => (
              <a
                key={n.id}
                href={`#${n.id}`}
                className={`rounded-full px-4 py-2 text-[13px] font-semibold transition-colors duration-300 ${
                  active === n.id ? 'bg-brand-400 text-[#04140c]' : 'text-slate-300 hover:text-white'
                }`}
              >
                {n.label}
              </a>
            ))}
            <Link href="/login" className="btn-3d-ghost ml-3 inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-semibold text-white">
              <LogIn className="h-3.5 w-3.5 text-brand-300" /> Masuk
            </Link>
          </nav>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={menuOpen}
            className="btn-3d-ghost inline-flex h-10 w-10 items-center justify-center rounded-xl text-white md:hidden"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        <div className={`grid transition-[grid-template-rows] duration-300 sidebar-ease md:hidden ${menuOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
          <div className="overflow-hidden">
            <div className="space-y-1 border-t border-white/10 bg-[#07110f]/95 px-5 py-3 backdrop-blur-xl">
              {NAV.map((n) => (
                <a key={n.id} href={`#${n.id}`} onClick={() => setMenuOpen(false)}
                  className={`block rounded-xl px-4 py-3 text-sm font-semibold ${active === n.id ? 'bg-brand-400/15 text-brand-300' : 'text-slate-200'}`}>
                  {n.label}
                </a>
              ))}
              <Link href="/login" className="block rounded-xl px-4 py-3 text-sm font-semibold text-slate-200">Masuk</Link>
            </div>
          </div>
        </div>
      </header>

      <main>
        {/* HERO */}
        <section id="beranda" className="relative isolate flex min-h-[100svh] items-center overflow-hidden">
          <div ref={heroImgRef} className="absolute inset-x-0 -top-[10%] -z-20 h-[120%] will-change-transform">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/wifi-orange.jpg" alt="" className="anim-drift h-full w-full object-cover object-[62%_50%]" />
          </div>
          <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#07110f_8%,rgba(7,17,15,0.86)_38%,rgba(7,17,15,0.25)_72%,rgba(7,17,15,0.55)_100%)]" />
          <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-[#07110f] to-transparent" />

          <div className="mx-auto grid w-full max-w-6xl items-end gap-10 px-5 pb-16 pt-32 sm:px-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h1 className="anim-up text-[40px] font-extrabold leading-[1.04] text-white sm:text-6xl lg:text-[68px]">
                Voucher Wi-Fi
                <br />
                instan untuk
                <br />
                jaringan AXEN
              </h1>
              <p className="anim-up anim-d2 mt-6 max-w-md text-[15px] leading-relaxed text-slate-300">
                Pilih durasi, bayar, dan kode voucher langsung muncul di layar. Tinggal masukkan di halaman login
                <span className="font-mono text-brand-300"> ESP-Router</span>.
              </p>
              <div className="anim-up anim-d3 mt-9 flex flex-wrap items-center gap-3">
                <a href="#paket" className="btn-3d group inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-bold">
                  Pilih paket <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </a>
                <a href="#cek" className="btn-3d-ghost inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold text-white">
                  <ReceiptText className="h-4 w-4 text-brand-300" /> Cek pesanan
                </a>
              </div>
            </div>

            <aside className="anim-up anim-d4 lg:col-span-5 lg:justify-self-end">
              <div className="glass-card w-full max-w-xs rounded-3xl p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="relative flex h-11 w-11 items-center justify-center">
                      <span className="anim-ripple absolute h-11 w-11 rounded-full border border-brand-300/60" />
                      <span className="anim-ripple-delay absolute h-11 w-11 rounded-full border border-ember-300/50" />
                      <span className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-400/90 text-[#04140c]">
                        <Wifi className="h-5 w-5 stroke-[2.6]" />
                      </span>
                    </span>
                    <div>
                      <div className="font-display text-sm font-bold text-white">ESP-Router</div>
                      <div className="font-mono text-[11px] text-slate-300">AXEN-NODE-01</div>
                    </div>
                  </div>
                  <span className="rounded-full bg-brand-400/20 px-2.5 py-1 text-[11px] font-bold text-brand-200">Aktif</span>
                </div>
                <div className="mt-5 flex items-end justify-between border-t border-white/15 pt-4">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-200">
                    <ShieldCheck className="h-4 w-4 text-brand-300" /> Dipantau WIDS
                  </span>
                  <span className="flex items-end gap-1" aria-hidden>
                    <i className="anim-bar-1 h-2 w-1 rounded-full bg-brand-300" />
                    <i className="anim-bar-2 h-3 w-1 rounded-full bg-brand-300" />
                    <i className="anim-bar-3 h-4 w-1 rounded-full bg-brand-300" />
                    <i className="anim-bar-4 h-5 w-1 rounded-full bg-ember-300" />
                  </span>
                </div>
              </div>
            </aside>
          </div>
        </section>

        {/* CARA ORDER */}
        <section id="cara" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-24 sm:px-8">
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
                  <span className="relative z-10 inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-brand-400/30 bg-[#0c1a16] text-brand-300">
                    <s.icon className="h-6 w-6" />
                  </span>
                  <h3 className="mt-5 text-lg font-bold text-white">{i + 1}. {s.t}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{s.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* PAKET */}
        <section id="paket" className="mx-auto max-w-6xl scroll-mt-20 px-5 pb-24 sm:px-8">
          <div data-reveal className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-3xl font-bold text-white sm:text-4xl">Paket tersedia</h2>
              <p className="mt-3 text-sm text-slate-400">Klik salah satu paket untuk mulai memesan.</p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                aria-label="Cari paket"
                placeholder="Cari paket atau durasi"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input-3d w-full rounded-full py-3 pl-11 pr-4 text-sm text-white placeholder-slate-500 outline-none"
              />
            </div>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.length === 0 && (
              <div className="slab-3d col-span-full rounded-3xl p-10 text-center text-sm text-slate-400">
                Tidak ada paket yang cocok dengan “{search}”. Coba kata kunci lain.
              </div>
            )}
            {filtered.map((pkg, i) => {
              const on = selected?.id === pkg.id;
              return (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => setSelected(pkg)}
                  aria-pressed={on}
                  data-reveal
                  style={{ ['--d' as string]: `${i * 90}ms` }}
                  className={`group relative flex flex-col rounded-3xl p-6 text-left hover:-translate-y-1 ${on ? 'slab-3d-selected' : 'slab-3d hover:border-brand-400/40'}`}
                >
                  {bestId === pkg.id && (
                    <span className="absolute right-5 top-5 rounded-full bg-ember-400 px-2.5 py-1 text-[11px] font-bold text-[#1d0e02]">Paling hemat</span>
                  )}
                  <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-semibold text-slate-300">
                    <Clock className="h-3.5 w-3.5 text-brand-300" /> {durasi(pkg.duration_minutes)}
                  </span>
                  <h3 className="mt-5 text-xl font-bold text-white">{pkg.name}</h3>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="font-display text-4xl font-extrabold tracking-tight text-white tabular-nums">{rp(pkg.price)}</span>
                  </div>
                  <div className="mt-1 text-xs text-slate-500 tabular-nums">≈ {rp(Math.round(perHour(pkg)))} per jam</div>
                  <p className="mt-4 flex-1 text-sm leading-relaxed text-slate-400">{pkg.description || 'Akses internet cepat dan stabil lewat AXEN Wi-Fi.'}</p>
                  <span className={`mt-6 inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-bold transition-all duration-300 ${on ? 'bg-brand-400 text-[#04140c]' : 'btn-ember'}`}>
                    {on ? <><Check className="h-4 w-4" /> Dipilih</> : <><Zap className="h-4 w-4" /> Pilih paket</>}
                  </span>
                </button>
              );
            })}
          </div>

          {selected && (
            <form ref={formRef} key={selected.id} onSubmit={handleOrder} className="slab-3d-hero beam-border anim-spring relative mt-10 rounded-[28px] p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-5">
                <div className="flex items-center gap-3.5">
                  <span className="keycap-3d inline-flex h-12 w-12 items-center justify-center rounded-2xl">
                    <ShoppingBag className="h-5 w-5 text-brand-300" />
                  </span>
                  <div>
                    <div className="text-xs font-medium text-slate-400">Paket yang dipilih</div>
                    <div className="font-display text-lg font-bold text-white">
                      {selected.name} · <span className="text-brand-300 tabular-nums">{rp(selected.price)}</span>
                    </div>
                  </div>
                </div>
                <button type="button" onClick={() => setSelected(null)} className="btn-3d-ghost rounded-full px-4 py-2 text-xs font-semibold text-slate-200">Ganti paket</button>
              </div>

              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="o-name" className="mb-2 block text-xs font-semibold text-slate-300">Nama pemesan</label>
                  <input id="o-name" required placeholder="Nama panggilan kamu" value={name} onChange={(e) => setName(e.target.value)}
                    className="input-3d w-full rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 outline-none" />
                </div>
                <div>
                  <label htmlFor="o-wa" className="mb-2 block text-xs font-semibold text-slate-300">Nomor WhatsApp</label>
                  <input id="o-wa" required inputMode="tel" placeholder="0812 3456 7890" value={wa} onChange={(e) => setWa(e.target.value)}
                    className="input-3d w-full rounded-xl px-4 py-3 font-mono text-sm text-white placeholder-slate-500 outline-none" />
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
        <section id="cek" className="mx-auto max-w-6xl scroll-mt-20 px-5 pb-28 sm:px-8">
          <div data-reveal className="slab-3d-hero beam-border grid items-center gap-8 rounded-[32px] p-8 sm:p-12 lg:grid-cols-2">
            <div>
              <h2 className="text-3xl font-bold text-white">Sudah punya kode pesanan?</h2>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-400">
                Masukkan kode pesanan untuk melihat status pembayaran dan mengambil kode voucher kamu.
              </p>
            </div>
            <form onSubmit={handleTrack} className="flex flex-col gap-3 sm:flex-row">
              <input
                aria-label="Kode pesanan"
                value={trackCode}
                onChange={(e) => setTrackCode(e.target.value)}
                placeholder="Contoh: K7M2QX9TBR4A"
                className="input-3d min-w-0 flex-1 rounded-full px-5 py-3.5 font-mono text-sm uppercase tracking-wider text-white placeholder:normal-case placeholder:tracking-normal placeholder-slate-500 outline-none"
              />
              <button type="submit" className="btn-3d inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold">
                Lihat status <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/[0.07] py-8 text-center text-xs text-slate-500">
        AXEN WiFi · Voucher instan dan pemantauan keamanan jaringan
      </footer>
    </div>
  );
}
