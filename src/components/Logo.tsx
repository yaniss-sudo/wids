import { useId } from 'react';

/** Tanda logo AXEN: tiga busur Wi-Fi miring berujung bulat + titik, mengikuti foto logo WiFi oranye referensi. */
export function LogoMark({ className = 'h-9 w-9' }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label="Logo AXEN WiFi" fill="none">
      <defs>
        <linearGradient id={id} x1="12" y1="58" x2="52" y2="14" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ff8a1f" />
          <stop offset="1" stopColor="#ffc07a" />
        </linearGradient>
      </defs>
      <g transform="rotate(-18 32 48)" stroke={`url(#${id})`} strokeWidth="6.5" strokeLinecap="round">
        <path d="M23.5 45.5A12 12 0 0 1 40.5 45.5" />
        <path d="M16.4 38.4A22 22 0 0 1 47.6 38.4" />
        <path d="M9.4 31.4A32 32 0 0 1 54.6 31.4" />
      </g>
      <circle cx="31" cy="55" r="5.2" fill={`url(#${id})`} />
    </svg>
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
