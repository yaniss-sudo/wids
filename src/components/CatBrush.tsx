import { useId } from 'react';

/**
 * Foto dengan bingkai organik ala sapuan kuas kaligrafi: tepi tidak kotak,
 * ditambah goresan oranye/hijau yang menebal-menipis dan percikan tinta.
 */
export function CatBrush({
  src,
  alt = '',
  className = 'w-28',
  position = 'xMidYMin',
}: {
  src: string;
  alt?: string;
  className?: string;
  position?: string;
}) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const blob =
    'M30 40C48 12 96 2 138 14C176 24 196 56 190 100C186 132 196 160 184 194C172 226 128 238 92 232C52 226 14 214 10 170C7 140 20 120 14 92C10 70 18 56 30 40Z';
  return (
    <svg viewBox="-14 -10 228 268" className={`block overflow-visible ${className}`} role={alt ? 'img' : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}>
      <defs>
        <clipPath id={`${id}c`}><path d={blob} /></clipPath>
        <linearGradient id={`${id}o`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffd9a8" /><stop offset="1" stopColor="#ff8a1f" />
        </linearGradient>
        <linearGradient id={`${id}g`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#3ddc84" /><stop offset="1" stopColor="#aef5cb" />
        </linearGradient>
      </defs>
      {/* bayangan tinta di belakang foto */}
      <path d={blob} transform="translate(7 8)" fill="#ff9b3d" opacity=".35" />
      <path d={blob} transform="translate(-5 4) rotate(-2 100 120)" fill="none" stroke={`url(#${id}g)`} strokeWidth="2.2" strokeLinecap="round" opacity=".9" />
      <g clipPath={`url(#${id}c)`}>
        <image href={src} x="0" y="0" width="200" height="240" preserveAspectRatio={`${position} slice`} />
      </g>
      <path d={blob} fill="none" stroke="#fff" strokeWidth="3" opacity=".9" />
      {/* goresan kuas menebal-menipis */}
      <path d="M-10 168C-6 224 70 254 160 238C96 244 30 226 -10 168Z" fill={`url(#${id}o)`} />
      <path d="M176 -6C206 8 214 58 204 98C208 56 198 24 176 -6Z" fill={`url(#${id}g)`} />
      <path d="M-6 30C-14 52 -12 86 2 108" fill="none" stroke={`url(#${id}o)`} strokeWidth="3.2" strokeLinecap="round" />
      {/* percikan tinta */}
      <circle cx="204" cy="206" r="5" fill="#ff9b3d" />
      <circle cx="194" cy="224" r="2.6" fill="#3ddc84" />
      <circle cx="-2" cy="12" r="3.4" fill="#3ddc84" />
    </svg>
  );
}
