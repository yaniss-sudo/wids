'use client';

import { useMemo } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Banknote, Ticket, ShieldAlert, Activity } from 'lucide-react';

export type WaveRow = { created_at: string; upload_kbps?: number | null; deauth_pps?: number | null; packet_loss?: number | null };

type Props = {
  onlineCount: number;
  totalNodes: number;
  criticalCount: number;
  waves: WaveRow[];
  paidTotal: number;
  paidCount: number;
  vouchersAvailable: number;
};

const SEGMENTS = 24;

/** Gauge segmen setengah lingkaran (mengikuti referensi dasbor "System Health"). */
function SegmentGauge({ value }: { value: number }) {
  const filled = Math.round((value / 100) * SEGMENTS);
  const tone = value >= 75 ? '#3ddc84' : value >= 45 ? '#ff9b3d' : '#ff5d5d';
  return (
    <div className="relative mx-auto h-[140px] w-[300px] sm:h-[160px] sm:w-[340px]" role="img" aria-label={`Kesehatan jaringan ${value} persen`}>
      {Array.from({ length: SEGMENTS }).map((_, i) => {
        const angle = -90 + (i / (SEGMENTS - 1)) * 180; // -90° … 90°
        const on = i < filled;
        return (
          <span
            key={i}
            className="absolute bottom-0 left-1/2 h-full w-[10px] origin-bottom"
            style={{ transform: `translateX(-50%) rotate(${angle}deg)` }}
          >
            <span
              className="block w-full rounded-full"
              style={{
                height: '34%',
                background: on ? `linear-gradient(180deg, ${tone}, ${tone}aa)` : 'rgba(170,255,215,0.07)',
                boxShadow: on ? `0 0 14px -2px ${tone}88` : 'none',
                transformOrigin: 'bottom',
                animation: `gaugeIn .5s ${i * 28}ms cubic-bezier(.22,1,.36,1) both`,
              }}
            />
          </span>
        );
      })}
      <div className="absolute inset-x-0 bottom-1 text-center">
        <div className="font-display text-4xl font-bold tabular-nums text-white">{value}<span className="text-xl text-slate-400">%</span></div>
        <div className="text-[11px] text-slate-400">skor kesehatan jaringan</div>
      </div>
    </div>
  );
}

export function OverviewPanel({ onlineCount, totalNodes, criticalCount, waves, paidTotal, paidCount, vouchersAvailable }: Props) {
  const lossAvg = useMemo(() => {
    const latest = waves.slice(0, 10);
    if (!latest.length) return 0;
    return latest.reduce((a, w) => a + (Number(w.packet_loss) || 0), 0) / latest.length;
  }, [waves]);

  const onlineRatio = totalNodes > 0 ? onlineCount / totalNodes : 0;
  const score = Math.max(0, Math.min(100, Math.round(onlineRatio * 100 * (1 - Math.min(lossAvg, 100) / 100) - criticalCount * 4)));

  const chart = useMemo(
    () =>
      [...waves].reverse().map((w) => ({
        t: new Date(w.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        upload: Number(w.upload_kbps) || 0,
        deauth: Number(w.deauth_pps) || 0,
      })),
    [waves]
  );

  const stats = [
    { icon: Banknote, label: 'Pendapatan voucher', value: `Rp${paidTotal.toLocaleString('id-ID')}`, hint: `${paidCount} pesanan lunas`, tone: 'text-brand-300' },
    { icon: Ticket, label: 'Voucher tersedia', value: vouchersAvailable.toLocaleString('id-ID'), hint: 'siap dijual atau dipakai', tone: 'text-ember-300' },
    { icon: ShieldAlert, label: 'Insiden kritis', value: criticalCount.toLocaleString('id-ID'), hint: criticalCount ? 'perlu ditinjau' : 'tidak ada ancaman aktif', tone: criticalCount ? 'text-rose-300' : 'text-brand-300' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="slab-3d rounded-2xl p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-400">
              {s.label} <s.icon className={`h-4 w-4 ${s.tone}`} />
            </div>
            <div className="mt-3 font-display text-2xl font-bold tabular-nums text-white">{s.value}</div>
            <div className="mt-1 text-[11px] text-slate-500">{s.hint}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="slab-3d rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-white">Kesehatan jaringan</h2>
            <span className="text-[11px] text-slate-500">dihitung dari node online, packet loss, dan insiden kritis</span>
          </div>
          <div className="mt-6"><SegmentGauge value={score} /></div>
          <div className="mt-5 grid grid-cols-3 gap-3 border-t border-white/10 pt-4 text-center">
            <div><div className="font-display text-lg font-bold tabular-nums text-white">{totalNodes ? Math.round(onlineRatio * 100) : 0}%</div><div className="text-[11px] text-slate-500">Node online</div></div>
            <div><div className="font-display text-lg font-bold tabular-nums text-white">{lossAvg.toFixed(1)}%</div><div className="text-[11px] text-slate-500">Packet loss</div></div>
            <div><div className="font-display text-lg font-bold tabular-nums text-white">{criticalCount}</div><div className="text-[11px] text-slate-500">Insiden kritis</div></div>
          </div>
        </section>

        <section className="slab-3d rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-sm font-bold text-white"><Activity className="h-4 w-4 text-brand-300" /> Tren upload & deauth</h2>
            <span className="flex items-center gap-3 text-[11px] text-slate-400">
              <i className="inline-block h-0.5 w-4 bg-brand-400" /> Upload (kbps)
              <i className="inline-block h-0.5 w-4 border-t-2 border-dashed border-ember-400" /> Deauth (pps)
            </span>
          </div>
          <div className="mt-4 h-[240px]">
            {chart.length < 2 ? (
              <div className="flex h-full items-center justify-center text-center text-xs text-slate-500">Menunggu data dari ESP-Router. Grafik muncul setelah node mengirim telemetri.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chart} margin={{ top: 6, right: 6, bottom: 0, left: -18 }}>
                  <CartesianGrid stroke="rgba(170,255,215,0.07)" vertical={false} />
                  <XAxis dataKey="t" tick={{ fill: '#657d74', fontSize: 10 }} tickLine={false} axisLine={false} minTickGap={36} />
                  <YAxis yAxisId="l" tick={{ fill: '#657d74', fontSize: 10 }} tickLine={false} axisLine={false} />
                  <YAxis yAxisId="r" orientation="right" hide />
                  <Tooltip contentStyle={{ background: 'var(--panel)', color: 'var(--fg)', border: '1px solid var(--line-strong)', borderRadius: 12, fontSize: 12 }} labelStyle={{ color: 'var(--fg)' }} />
                  <Line yAxisId="l" type="monotone" dataKey="upload" name="Upload" stroke="#3ddc84" strokeWidth={2} dot={false} isAnimationActive />
                  <Line yAxisId="r" type="monotone" dataKey="deauth" name="Deauth" stroke="#ff9b3d" strokeWidth={2} strokeDasharray="5 4" dot={false} isAnimationActive />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
