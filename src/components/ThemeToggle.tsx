'use client';

import { useSyncExternalStore } from 'react';
import { Sun, Moon } from 'lucide-react';

export type Theme = 'light' | 'dark';

const KEY = 'axen-theme';
const listeners = new Set<() => void>();

const getTheme = (): Theme => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
};

type VTDocument = Document & { startViewTransition?: (cb: () => void) => unknown };

/** Tema aktif + fungsi ganti. Default terang; pilihan disimpan di localStorage. */
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, getTheme, () => 'light' as Theme);

  const toggle = () => {
    const root = document.documentElement;
    const next: Theme = getTheme() === 'dark' ? 'light' : 'dark';
    const apply = () => {
      root.dataset.theme = next;
      try { window.localStorage.setItem(KEY, next); } catch { /* mode privat */ }
      listeners.forEach((l) => l());
    };

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const doc = document as VTDocument;
    if (!reduce && typeof doc.startViewTransition === 'function') {
      // swipe lembut: gaya animasinya ada di globals.css (::view-transition-new)
      doc.startViewTransition(apply);
    } else {
      // browser tanpa View Transitions: pudar warna pelan
      root.classList.add('theme-fade');
      apply();
      window.setTimeout(() => root.classList.remove('theme-fade'), 800);
    }
  };

  return { theme, toggle };
}

/** Matahari/bulan yang saling berputar dan memudar. */
function SunMoon({ className = 'h-[18px] w-[18px]' }: { className?: string }) {
  return (
    <span className={`relative inline-block ${className}`} aria-hidden>
      <Sun className="theme-icon theme-sun absolute inset-0 h-full w-full" strokeWidth={1.7} />
      <Moon className="theme-icon theme-moon absolute inset-0 h-full w-full" strokeWidth={1.7} />
    </span>
  );
}

/** Tombol ikon bulat (navbar atas HP). */
export function ThemeToggle({ className = '' }: { className?: string }) {
  const { theme, toggle } = useTheme();
  return (
    <button
      type="button"
      onClick={toggle}
      className={`icon-btn ${className}`}
      aria-label={theme === 'dark' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
      title={theme === 'dark' ? 'Mode terang' : 'Mode gelap'}
    >
      <SunMoon />
    </button>
  );
}

/** Baris menu untuk sidebar: ikon + label + saklar kecil. */
export function ThemeRow({ open }: { open: boolean }) {
  const { theme, toggle } = useTheme();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === 'dark' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
      className="btn-3d-ghost flex h-10 w-full items-center overflow-hidden rounded-2xl text-xs font-bold text-slate-100"
    >
      <span className="flex h-full w-[42px] shrink-0 items-center justify-center text-brand-300">
        <SunMoon className="h-4 w-4" />
      </span>
      <span
        className={`flex min-w-0 flex-1 items-center justify-between gap-2 whitespace-nowrap pr-3 transition-[opacity,transform] duration-[380ms] ease-out ${
          open ? 'translate-x-0 opacity-100 delay-[140ms]' : 'pointer-events-none -translate-x-1.5 opacity-0'
        }`}
      >
        <span>{theme === 'dark' ? 'Mode gelap' : 'Mode terang'}</span>
        <span className="theme-switch shrink-0" aria-hidden />
      </span>
    </button>
  );
}
