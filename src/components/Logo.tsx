/** Tanda logo AXEN: naga tiga kepala (aset /img/naga.png, transparan, gradasi oranye). */
export function LogoMark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/img/naga.png" alt="Logo AXEN WiFi" draggable={false} className={`select-none object-contain ${className}`} />
  );
}

export function Logo({ tone = 'dark', className = '' }: { tone?: 'dark' | 'light'; className?: string }) {
  const ink = tone === 'dark' ? 'text-white' : 'text-[#0b1a15]';
  const sub = tone === 'dark' ? 'text-slate-200' : 'text-[#2c4a3f]';
  return (
    <span className={`inline-flex items-center gap-2.5 font-display text-[15px] font-extrabold tracking-tight ${ink} ${className}`}>
      <LogoMark className="h-9 w-9" />
      <span>
        AXEN <span className={`font-bold italic ${sub}`}>WiFi</span>
      </span>
    </span>
  );
}
