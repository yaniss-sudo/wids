'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Wifi, ArrowLeft, Copy, Check, Clock, CheckCircle2, XCircle, Building2 } from 'lucide-react';
import { TiltCard } from '../../../components/TiltCard';

type Order = {
  id: number;
  order_code: string;
  customer_name: string;
  whatsapp: string;
  amount: number;
  status: string;
  voucher_code: string | null;
  packages?: { name: string; duration_minutes: number };
};

function OrderStatusContent() {
  const { code } = useParams<{ code: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [copied, setCopied] = useState<'voucher' | 'amount' | 'rek' | null>(null);

  const load = async () => {
    const res = await fetch(`/api/orders?code=${code}`);
    if (!res.ok) return;
    const list: Order[] = await res.json();
    setOrder(list[0] || null);
  };

  useEffect(() => {
    load();
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, [code]);

  const copyText = (text: string, type: 'voucher' | 'amount' | 'rek') => {
    navigator.clipboard.writeText(text);
    setCopied(type);
    setTimeout(() => setCopied(null), 1500);
  };

  return (
    <div className="scene-bg relative min-h-screen overflow-x-hidden pb-14 text-slate-100">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="perspective-grid absolute inset-x-[-20%] top-[28%] h-[78%]" />
        <div className="orb-drift-a absolute -left-24 top-12 h-96 w-96 rounded-full bg-sky-500/20 blur-[110px]" />
        <div className="orb-drift-b absolute -right-24 bottom-16 h-[420px] w-[420px] rounded-full bg-indigo-500/22 blur-[120px]" />
      </div>

      <header className="sticky top-0 z-30 px-4 py-3.5 sm:px-6 anim-up">
        <div className="glass-nav mx-auto flex max-w-3xl items-center justify-between rounded-2xl px-4 py-2.5 sm:px-5">
          <Link href="/" className="group flex items-center gap-2.5 font-bold tracking-tight text-white">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-600 shadow-[0_4px_0_rgba(21,52,145,0.9),0_8px_18px_rgba(56,189,248,0.35)] ring-1 ring-white/30 transition-transform duration-200 group-hover:-translate-y-0.5">
              <Wifi className="h-4 w-4 text-white stroke-[2.5]" />
            </span>
            <span className="text-sm tracking-wide">
              AXEN <span className="font-normal text-sky-300/80">WiFi</span>
            </span>
          </Link>
          <Link
            href="/"
            className="btn-3d-ghost group inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-100"
          >
            <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" /> Kembali
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-xl px-4 py-8 sm:py-10">
        {!order ? (
          <div className="slab-3d-hero beam-border flex flex-col items-center gap-4 overflow-hidden rounded-3xl p-10 text-center text-sm text-slate-300 anim-spring">
            <div className="relative flex items-center justify-center">
              <span className="anim-ripple absolute h-14 w-14 rounded-full border border-sky-400/50" />
              <span className="keycap-3d relative flex h-12 w-12 items-center justify-center rounded-2xl">
                <Wifi className="h-5 w-5 text-sky-200" />
              </span>
            </div>
            <div>
              Memuat data pesanan <span className="font-mono font-bold text-white">{code}</span>...
            </div>
          </div>
        ) : (
          <TiltCard
            intensity={4}
            glareColor="rgba(125, 211, 252, 0.14)"
            className="slab-3d-hero beam-border overflow-hidden rounded-3xl p-6 sm:p-8 anim-spring"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/12 pb-5">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-widest text-sky-300">Pesanan</div>
                <div className="mt-1 font-mono text-2xl font-extrabold tracking-tight text-white">
                  {order.order_code}
                </div>
                <div className="mt-1 text-xs text-slate-300">
                  {order.packages?.name || 'Paket WiFi'} ·{' '}
                  <span className="font-mono font-bold text-sky-300 tabular-nums">
                    Rp{order.amount.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>

              {order.status === 'pending' && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-300">
                  <Clock className="h-3.5 w-3.5 animate-pulse" /> Menunggu pembayaran
                </span>
              )}
              {order.status === 'paid' && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Lunas
                </span>
              )}
              {order.status === 'rejected' && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/35 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-300">
                  <XCircle className="h-3.5 w-3.5" /> Ditolak
                </span>
              )}
            </div>

            <div key={order.status} className="anim-spring">
              {order.status === 'pending' && (
                <div className="mt-6 space-y-4">
                  <div className="slab-3d rounded-2xl p-5">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                      <Building2 className="h-4 w-4 text-sky-300" />
                      Instruksi Pembayaran
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-300">
                      Transfer tepat sebesar{' '}
                      <span className="font-mono font-bold text-white tabular-nums">
                        Rp{order.amount.toLocaleString('id-ID')}
                      </span>{' '}
                      dan cantumkan kode <span className="font-mono font-bold text-sky-300">{order.order_code}</span>.
                    </p>

                    <div className="input-3d mt-4 flex items-center justify-between gap-3 rounded-xl px-4 py-3.5">
                      <div>
                        <div className="text-[11px] font-semibold text-slate-400">Bank / E-Wallet</div>
                        <div className="font-mono text-lg font-extrabold tracking-wide text-white tabular-nums">
                          1234567890
                        </div>
                        <div className="text-[11px] text-slate-400">a/n. AXEN WiFi</div>
                      </div>
                      <button
                        onClick={() => copyText('1234567890', 'rek')}
                        className="btn-3d-ghost inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-100"
                      >
                        {copied === 'rek' ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 text-sky-300" />
                        )}
                        {copied === 'rek' ? 'Disalin' : 'Salin'}
                      </button>
                    </div>

                    <button
                      onClick={() => copyText(String(order.amount), 'amount')}
                      className="btn-3d-ghost mt-3.5 w-full rounded-xl py-2.5 font-mono text-xs font-bold text-slate-100 tabular-nums"
                    >
                      {copied === 'amount'
                        ? 'Nominal disalin!'
                        : `Salin nominal (Rp${order.amount.toLocaleString('id-ID')})`}
                    </button>
                  </div>

                  <p className="flex items-center justify-center gap-2 text-center text-xs text-slate-300/80">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-300 opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-400" />
                    </span>
                    Halaman memeriksa status otomatis setiap 5 detik.
                  </p>
                </div>
              )}

              {order.status === 'paid' && order.voucher_code && (
                <div className="mt-6 space-y-5">
                  <div className="slab-3d-selected beam-border relative overflow-hidden rounded-2xl p-6 text-center">
                    <div className="relative mx-auto mb-3 flex h-12 w-12 items-center justify-center">
                      <span className="anim-ripple absolute h-12 w-12 rounded-full border border-sky-300/55" />
                      <span className="keycap-3d relative flex h-11 w-11 items-center justify-center rounded-2xl">
                        <Wifi className="h-5 w-5 text-sky-200" />
                      </span>
                    </div>
                    <div className="text-[11px] font-bold uppercase tracking-widest text-emerald-300">
                      Kode Voucher Kamu
                    </div>
                    <div className="input-3d mt-3 rounded-xl py-4 font-mono text-3xl font-extrabold tracking-[0.22em] text-white">
                      {order.voucher_code}
                    </div>
                    <button
                      onClick={() => copyText(order.voucher_code!, 'voucher')}
                      className="btn-3d mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-extrabold tracking-wide text-white"
                    >
                      {copied === 'voucher' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      {copied === 'voucher' ? 'KODE VOUCHER DISALIN' : 'SALIN KODE VOUCHER'}
                    </button>
                  </div>

                  <ol className="slab-3d space-y-2.5 rounded-2xl p-4 text-xs leading-relaxed text-slate-200">
                    <li className="flex items-start gap-3">
                      <span className="keycap-3d mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-mono text-[10px] font-bold text-sky-200">1</span>
                      <span>
                        Sambungkan perangkat ke Wi-Fi <strong className="font-mono text-sky-200">ESP-Router</strong>.
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="keycap-3d mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-mono text-[10px] font-bold text-sky-200">2</span>
                      <span>Buka halaman login yang muncul, lalu masukkan kode di atas.</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="keycap-3d mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-mono text-[10px] font-bold text-sky-200">3</span>
                      <span>Waktu mulai dihitung saat kode pertama kali dipakai.</span>
                    </li>
                  </ol>
                </div>
              )}

              {order.status === 'rejected' && (
                <div className="mt-6 rounded-2xl border border-rose-400/35 bg-rose-500/15 p-5 text-xs font-semibold leading-relaxed text-rose-300 anim-shake">
                  Pembayaran nggak bisa diverifikasi. Hubungi admin atau buat pesanan baru dari halaman toko.
                </div>
              )}
            </div>
          </TiltCard>
        )}
      </main>
    </div>
  );
}

export default function OrderStatusPage() {
  return (
    <Suspense
      fallback={
        <div className="scene-bg flex min-h-screen flex-col items-center justify-center gap-4 font-mono text-xs text-slate-300">
          <div className="relative flex items-center justify-center">
            <span className="anim-ripple absolute h-14 w-14 rounded-full border border-sky-400/50" />
            <span className="keycap-3d relative flex h-12 w-12 items-center justify-center rounded-2xl">
              <Wifi className="h-5 w-5 text-sky-200" />
            </span>
          </div>
          <span>Memuat halaman pesanan...</span>
        </div>
      }
    >
      <OrderStatusContent />
    </Suspense>
  );
}