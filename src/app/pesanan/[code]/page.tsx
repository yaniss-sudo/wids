'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Wifi, ArrowLeft, Copy, Check, Clock, CheckCircle2, XCircle } from 'lucide-react';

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
    <div className="min-h-screen bg-[#0a0f1c] text-slate-100">
      <header className="border-b border-slate-800/80 bg-[#0d1424]">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4">
          <Link href="/" className="flex items-center gap-2 font-bold tracking-wide text-white">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600">
              <Wifi className="h-4 w-4 text-white" />
            </span>
            AXEN <span className="font-normal text-slate-400">WiFi</span>
          </Link>
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Kembali
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-xl px-4 py-10">
        {!order ? (
          <div className="rounded-2xl border border-slate-800 bg-[#111827] p-8 text-center text-sm text-slate-400">
            Memuat data pesanan <span className="font-mono text-white">{code}</span>...
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-800 bg-[#111827] p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-5">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Pesanan</div>
                <div className="mt-1 font-mono text-2xl font-extrabold text-white">{order.order_code}</div>
                <div className="mt-1 text-sm text-slate-400">
                  {order.packages?.name || 'Paket WiFi'} ·{' '}
                  <span className="font-semibold text-white">Rp{order.amount.toLocaleString('id-ID')}</span>
                </div>
              </div>

              {order.status === 'pending' && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-400">
                  <Clock className="h-3.5 w-3.5" /> Menunggu pembayaran
                </span>
              )}
              {order.status === 'paid' && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Lunas
                </span>
              )}
              {order.status === 'rejected' && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-400">
                  <XCircle className="h-3.5 w-3.5" /> Ditolak
                </span>
              )}
            </div>

            {order.status === 'pending' && (
              <div className="mt-6 space-y-4">
                <div className="rounded-xl border border-slate-800 bg-[#0a0f1c] p-5">
                  <div className="text-sm font-bold text-white">Instruksi pembayaran</div>
                  <p className="mt-1.5 text-sm text-slate-400">
                    Transfer tepat sebesar{' '}
                    <span className="font-bold text-white">Rp{order.amount.toLocaleString('id-ID')}</span> dan cantumkan kode{' '}
                    <span className="font-mono text-blue-400">{order.order_code}</span>.
                  </p>
                  <div className="mt-4 flex items-center justify-between rounded-lg border border-slate-800 bg-[#111827] px-4 py-3">
                    <div>
                      <div className="text-xs text-slate-400">Bank / E-Wallet</div>
                      <div className="font-mono text-lg font-bold text-white">1234567890</div>
                      <div className="text-xs text-slate-500">a/n. AXEN WiFi</div>
                    </div>
                    <button
                      onClick={() => copyText('1234567890', 'rek')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-blue-500"
                    >
                      {copied === 'rek' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied === 'rek' ? 'Disalin' : 'Salin'}
                    </button>
                  </div>
                  <button
                    onClick={() => copyText(String(order.amount), 'amount')}
                    className="mt-3 w-full rounded-lg border border-slate-700 bg-slate-900 py-2 text-xs font-medium text-slate-300 hover:border-blue-500 hover:text-white"
                  >
                    {copied === 'amount' ? 'Nominal disalin!' : `Salin nominal (Rp${order.amount.toLocaleString('id-ID')})`}
                  </button>
                </div>
                <p className="text-center text-xs text-slate-500">
                  Halaman memeriksa status otomatis setiap 5 detik.
                </p>
              </div>
            )}

            {order.status === 'paid' && order.voucher_code && (
              <div className="mt-6 space-y-5">
                <div className="rounded-xl border border-slate-700 bg-[#0a0f1c] p-6 text-center">
                  <div className="text-xs font-semibold uppercase tracking-wider text-emerald-400">Kode voucher kamu</div>
                  <div className="mt-3 rounded-lg border border-slate-800 bg-[#111827] py-4 font-mono text-3xl font-black tracking-[0.25em] text-white">
                    {order.voucher_code}
                  </div>
                  <button
                    onClick={() => copyText(order.voucher_code!, 'voucher')}
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
                  >
                    {copied === 'voucher' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {copied === 'voucher' ? 'Kode voucher disalin' : 'Salin kode voucher'}
                  </button>
                </div>
                <ol className="space-y-1.5 rounded-xl border border-slate-800 bg-[#0a0f1c] p-4 text-xs text-slate-400">
                  <li>1. Sambungkan perangkat ke Wi-Fi <strong className="text-white">ESP-Router</strong>.</li>
                  <li>2. Buka halaman login yang muncul, lalu masukkan kode di atas.</li>
                  <li>3. Waktu mulai dihitung saat kode pertama kali dipakai.</li>
                </ol>
              </div>
            )}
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
        <div className="flex min-h-screen items-center justify-center bg-[#0a0f1c] text-sm text-slate-400">
          Memuat halaman pesanan...
        </div>
      }
    >
      <OrderStatusContent />
    </Suspense>
  );
}