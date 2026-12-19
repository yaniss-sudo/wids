'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  Wifi,
  ArrowLeft,
  Copy,
  Check,
  Clock,
  CheckCircle2,
  XCircle,
  CreditCard,
  ShieldCheck,
} from 'lucide-react';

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
    <div className="relative min-h-screen bg-[#07090e] text-slate-100 overflow-x-hidden">
      <div className="pointer-events-none fixed inset-0 axen-grid opacity-75" />
      <div className="pointer-events-none fixed inset-0 axen-radial-glow" />

      <header className="sticky top-0 z-20 border-b border-white/[0.07] bg-[#07090e]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 shadow-lg shadow-cyan-500/20">
              <Wifi className="h-4 w-4 text-slate-950 stroke-[2.5]" />
            </span>
            <div className="leading-none">
              <span className="text-sm font-extrabold tracking-wide text-white">AXEN</span>
              <span className="ml-1.5 text-sm font-medium text-slate-400">WiFi</span>
            </div>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-cyan-400/40 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Kembali
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-xl px-4 py-10 sm:py-12">
        {!order ? (
          <div className="flex flex-col items-center gap-3 rounded-3xl border border-white/[0.08] bg-[#0c1018]/90 p-10 text-center text-sm text-slate-400 shadow-2xl">
            <div className="h-7 w-7 animate-spin rounded-full border-2 border-white/10 border-t-cyan-400" />
            <div>
              Memuat data pesanan{' '}
              <span className="font-mono font-semibold text-white">{code}</span>...
            </div>
          </div>
        ) : (
          <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#0c1018]/95 shadow-2xl shadow-black/60">
            <div
              className={`pointer-events-none h-1 w-full ${
                order.status === 'paid'
                  ? 'bg-gradient-to-r from-emerald-500 via-cyan-400 to-emerald-500'
                  : order.status === 'rejected'
                  ? 'bg-gradient-to-r from-rose-600 via-rose-400 to-rose-600'
                  : 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500'
              }`}
            />

            <div className="relative px-6 pt-6 pb-6 sm:px-8 sm:pt-7">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                    Pesanan
                  </div>
                  <div className="mt-1 font-mono text-2xl font-extrabold tracking-tight text-white">
                    {order.order_code}
                  </div>
                  <div className="mt-1.5 text-sm text-slate-400">
                    {order.packages?.name || 'Paket WiFi'} ·{' '}
                    <span className="font-mono font-bold text-white tabular-nums">
                      Rp{order.amount.toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>

                {order.status === 'pending' && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300">
                    <Clock className="h-3.5 w-3.5" /> Menunggu pembayaran
                  </span>
                )}
                {order.status === 'paid' && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Lunas
                  </span>
                )}
                {order.status === 'rejected' && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-xs font-semibold text-rose-300">
                    <XCircle className="h-3.5 w-3.5" /> Ditolak
                  </span>
                )}
              </div>
            </div>

            <div className="relative flex items-center">
              <span className="absolute -left-2.5 h-5 w-5 rounded-full border border-white/[0.08] bg-[#07090e]" />
              <div className="mx-5 w-full border-t border-dashed border-white/[0.12]" />
              <span className="absolute -right-2.5 h-5 w-5 rounded-full border border-white/[0.08] bg-[#07090e]" />
            </div>

            <div className="p-6 sm:p-8">
              {order.status === 'pending' && (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-white/[0.07] bg-[#07090e]/90 p-5">
                    <div className="flex items-center gap-2 text-sm font-bold text-white">
                      <CreditCard className="h-4 w-4 text-cyan-400" />
                      Instruksi pembayaran
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-400">
                      Transfer tepat sebesar{' '}
                      <span className="font-mono font-bold text-white tabular-nums">
                        Rp{order.amount.toLocaleString('id-ID')}
                      </span>{' '}
                      dan cantumkan kode{' '}
                      <span className="rounded bg-cyan-500/10 px-1.5 py-0.5 font-mono font-semibold text-cyan-300">
                        {order.order_code}
                      </span>
                      .
                    </p>

                    <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#0c1018] px-4 py-3.5">
                      <div>
                        <div className="text-[11px] font-medium text-slate-400">
                          Bank / E-Wallet
                        </div>
                        <div className="mt-0.5 font-mono text-lg font-extrabold tracking-wider text-white tabular-nums">
                          1234567890
                        </div>
                        <div className="text-[11px] text-slate-500">a/n. AXEN WiFi</div>
                      </div>
                      <button
                        onClick={() => copyText('1234567890', 'rek')}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/50 hover:text-white"
                      >
                        {copied === 'rek' ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copied === 'rek' ? 'Disalin' : 'Salin'}
                      </button>
                    </div>

                    <button
                      onClick={() => copyText(String(order.amount), 'amount')}
                      className="mt-3 w-full rounded-xl border border-white/10 bg-white/[0.03] py-2.5 font-mono text-xs font-semibold text-slate-300 transition hover:border-cyan-400/40 hover:bg-cyan-500/5 hover:text-white tabular-nums"
                    >
                      {copied === 'amount'
                        ? 'Nominal disalin!'
                        : `Salin nominal (Rp${order.amount.toLocaleString('id-ID')})`}
                    </button>
                  </div>

                  <p className="flex items-center justify-center gap-2 text-center text-xs text-slate-500">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
                    Halaman memeriksa status otomatis setiap 5 detik.
                  </p>
                </div>
              )}

              {order.status === 'paid' && order.voucher_code && (
                <div className="space-y-5">
                  <div className="rounded-2xl border border-emerald-500/25 bg-gradient-to-b from-emerald-500/10 to-[#07090e] p-6 text-center">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-emerald-400">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Kode voucher kamu
                    </div>
                    <div className="mt-3.5 rounded-xl border border-white/10 bg-[#0c1018] py-4 font-mono text-3xl font-black tracking-[0.25em] text-white shadow-inner sm:text-4xl">
                      {order.voucher_code}
                    </div>
                    <button
                      onClick={() => copyText(order.voucher_code!, 'voucher')}
                      className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 active:scale-[0.99]"
                    >
                      {copied === 'voucher' ? (
                        <Check className="h-4 w-4 stroke-[2.5]" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                      {copied === 'voucher' ? 'Kode voucher disalin' : 'Salin kode voucher'}
                    </button>
                  </div>

                  <ol className="space-y-2.5 rounded-2xl border border-white/[0.07] bg-[#07090e]/80 p-5 text-xs text-slate-400">
                    <li className="flex items-start gap-2.5">
                      <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-cyan-400/15 font-mono text-[10px] font-bold text-cyan-300">
                        1
                      </span>
                      <span>
                        Sambungkan perangkat ke Wi-Fi{' '}
                        <strong className="font-mono text-white">ESP-Router</strong>.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-cyan-400/15 font-mono text-[10px] font-bold text-cyan-300">
                        2
                      </span>
                      <span>Buka halaman login yang muncul, lalu masukkan kode di atas.</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-cyan-400/15 font-mono text-[10px] font-bold text-cyan-300">
                        3
                      </span>
                      <span>Waktu mulai dihitung saat kode pertama kali dipakai.</span>
                    </li>
                  </ol>
                </div>
              )}

              {order.status === 'rejected' && (
                <div className="rounded-2xl border border-rose-500/25 bg-rose-500/10 p-5 text-center">
                  <XCircle className="mx-auto h-8 w-8 text-rose-400" />
                  <div className="mt-2.5 text-sm font-bold text-white">
                    Pesanan tidak dapat diverifikasi
                  </div>
                  <p className="mt-1 text-xs text-slate-300">
                    Silakan hubungi admin atau buat pesanan baru dari halaman toko.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function OrderStatusPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#07090e] text-sm text-slate-400">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-white/10 border-t-cyan-400" />
          <span className="font-mono text-xs">Memuat halaman pesanan...</span>
        </div>
      }
    >
      <OrderStatusContent />
    </Suspense>
  );
}