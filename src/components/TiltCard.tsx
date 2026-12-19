'use client';

import { useRef, useState } from 'react';
import type { CSSProperties, MouseEvent, ReactNode } from 'react';

type TiltCardProps = {
  children: ReactNode;
  className?: string;
  intensity?: number;
  glareColor?: string;
  onClick?: () => void;
  asButton?: boolean;
};

export function TiltCard({
  children,
  className = '',
  intensity = 10,
  glareColor = 'rgba(125, 211, 252, 0.22)',
  onClick,
  asButton = false,
}: TiltCardProps) {
  const ref = useRef<HTMLDivElement & HTMLButtonElement>(null);
  const [hovered, setHovered] = useState(false);
  const [style, setStyle] = useState<CSSProperties>({
    transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)',
    ['--gx' as string]: '50%',
    ['--gy' as string]: '20%',
    ['--glare-color' as string]: glareColor,
  });

  function handleMove(e: MouseEvent<HTMLElement>) {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * intensity;
    const ry = (px - 0.5) * intensity;

    setStyle({
      transform: `perspective(1000px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-6px)`,
      ['--gx' as string]: `${(px * 100).toFixed(1)}%`,
      ['--gy' as string]: `${(py * 100).toFixed(1)}%`,
      ['--glare-color' as string]: glareColor,
    });
  }

  function handleEnter() {
    setHovered(true);
  }

  function handleLeave() {
    setHovered(false);
    setStyle({
      transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)',
      ['--gx' as string]: '50%',
      ['--gy' as string]: '20%',
      ['--glare-color' as string]: glareColor,
    });
  }

  const inner = (
    <>
      <span
        aria-hidden="true"
        className={`tilt-glare pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300 ${
          hovered ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <div className="relative z-10 h-full w-full">{children}</div>
    </>
  );

  const sharedClass = `relative will-change-transform transition-[transform,box-shadow,border-color] duration-200 ease-out ${className}`;

  if (asButton) {
    return (
      <button
        ref={ref}
        type="button"
        onClick={onClick}
        onMouseEnter={handleEnter}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        style={style}
        className={`${sharedClass} text-left`}
      >
        {inner}
      </button>
    );
  }

  return (
    <div
      ref={ref}
      onClick={onClick}
      onMouseEnter={handleEnter}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={style}
      className={sharedClass}
    >
      {inner}
    </div>
  );
}