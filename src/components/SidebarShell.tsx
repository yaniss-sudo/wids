'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { FocusEvent, ReactNode } from 'react';
import Link from 'next/link';
import { LogoMark } from './Logo';
import {
  Search,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Pin,
  PinOff,
  Menu,
  X,
  Plus,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type SidebarSubItem = {
  id: string;
  label: string;
  badge?: number;
  badgeClassName?: string;
  href?: string;
  onClick?: () => void;
};

export type SidebarNavItem = {
  id: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
  badgeClassName?: string;
  href?: string;
  onClick?: () => void;
  children?: SidebarSubItem[];
};

export type SidebarSecondaryItem = {
  id: string;
  label: string;
  subtitle?: string;
  initials: string;
  online?: boolean;
  onClick?: () => void;
};

export type SidebarProfileAction = {
  id: string;
  label: string;
  icon: LucideIcon;
  href?: string;
  onClick?: () => void;
  variant?: 'default' | 'danger';
};

export type SidebarProfileConfig = {
  name: string;
  subtitle: string;
  initials?: string;
  avatarSrc?: string;
  icon?: LucideIcon;
  online?: boolean;
  href?: string;
  actions?: SidebarProfileAction[];
};

export type SidebarFooterAction = {
  id: string;
  label: string;
  icon: LucideIcon;
  href?: string;
  onClick?: () => void;
  variant?: 'default' | 'danger';
};

type SidebarShellProps = {
  storageKey: string;
  brandSubtitle: string;
  brandHref?: string;
  items: SidebarNavItem[];
  activeId: string;
  sectionLabel?: string;
  searchPlaceholder?: string;
  secondaryLabel?: string;
  secondaryItems?: SidebarSecondaryItem[];
  secondaryAction?: { label: string; onClick: () => void };
  profile?: SidebarProfileConfig;
  statusCard?: ReactNode;
  miniStatusLabel?: string;
  footerActions?: SidebarFooterAction[];
  mobileRightSlot?: ReactNode;
  onBrandClick?: () => void;
  children: ReactNode;
};

export function SidebarShell({
  storageKey,
  brandSubtitle,
  brandHref = '/',
  items,
  activeId,
  sectionLabel = 'MAIN',
  searchPlaceholder = 'Cari menu...',
  secondaryLabel,
  secondaryItems = [],
  secondaryAction,
  profile,
  statusCard,
  footerActions = [],
  mobileRightSlot,
  onBrandClick,
  children,
}: SidebarShellProps) {
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const item of items) {
      if (item.children?.length) {
        const hasActiveChild = item.children.some((c) => c.id === activeId);
        if (hasActiveChild || activeId === item.id || Object.keys(initial).length === 0) {
          initial[item.id] = true;
        }
      }
    }
    return initial;
  });
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const closeTimerRef = useRef<number | null>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const isOpen = hovered || pinned || searchFocused;

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved === 'pinned') setPinned(true);
    } catch {
      // Abaikan error storage di mode privat
    }
  }, [storageKey]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen) setProfileMenuOpen(false);
  }, [isOpen]);

  useEffect(() => {
    for (const item of items) {
      if (item.children?.some((c) => c.id === activeId)) {
        setOpenGroups((prev) => (prev[item.id] ? prev : { ...prev, [item.id]: true }));
      }
    }
  }, [activeId, items]);

  const clearCloseTimer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const handleMouseEnter = () => {
    clearCloseTimer();
    setHovered(true);
  };

  const handleMouseLeave = () => {
    if (pinned || searchFocused) return;
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setHovered(false);
    }, 360);
  };

  const handleBlurCapture = (e: FocusEvent<HTMLElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setSearchFocused(false);
      if (!pinned) {
        clearCloseTimer();
        closeTimerRef.current = window.setTimeout(() => {
          setHovered(false);
        }, 360);
      }
    }
  };

  const togglePin = () => {
    const next = !pinned;
    setPinned(next);
    if (!next) {
      clearCloseTimer();
    }
    try {
      window.localStorage.setItem(storageKey, next ? 'pinned' : 'hover');
    } catch {
      // Abaikan error storage
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        clearCloseTimer();
        setHovered(true);
        setSearchFocused(true);
        window.setTimeout(() => {
          searchInputRef.current?.focus();
        }, 120);
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
        const target = e.target as HTMLElement | null;
        const isEditable =
          target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable);
        if (isEditable) return;
        e.preventDefault();
        setPinned((prev) => {
          const next = !prev;
          try {
            window.localStorage.setItem(storageKey, next ? 'pinned' : 'hover');
          } catch {
            // Abaikan error storage
          }
          if (!next) setHovered(false);
          return next;
        });
        return;
      }

      if (e.key === 'Escape') {
        searchInputRef.current?.blur();
        setSearchFocused(false);
        setProfileMenuOpen(false);
        if (!pinned) setHovered(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pinned, storageKey]);

  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, []);

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const q = query.trim().toLowerCase();

  const filteredItems = useMemo(() => {
    if (!q) return items;
    return items
      .map((item) => {
        const selfMatch = item.label.toLowerCase().includes(q);
        const matchingChildren = item.children?.filter((c) => c.label.toLowerCase().includes(q));
        if (selfMatch) return item;
        if (matchingChildren && matchingChildren.length > 0) {
          return { ...item, children: matchingChildren };
        }
        return null;
      })
      .filter((x): x is SidebarNavItem => x !== null);
  }, [items, q]);

  const filteredSecondary = useMemo(() => {
    if (!q) return secondaryItems;
    return secondaryItems.filter((s) =>
      `${s.label} ${s.subtitle ?? ''}`.toLowerCase().includes(q)
    );
  }, [secondaryItems, q]);

  const isParentActive = (item: SidebarNavItem) =>
    activeId === item.id || Boolean(item.children?.some((c) => c.id === activeId));

  const renderTreeChildren = (childrenList: SidebarSubItem[], closeDrawer = false) => (
    <ul className="mt-0.5">
      {childrenList.map((child, idx) => {
        const isLast = idx === childrenList.length - 1;
        const childActive = activeId === child.id;
        const itemCls = `flex w-full items-center justify-between gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-left text-xs font-semibold transition-all duration-300 ${
          childActive
            ? 'border border-white/15 bg-white/[0.1] text-white shadow-[0_6px_16px_-6px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.2)]'
            : 'border border-transparent text-slate-300/75 hover:bg-white/[0.06] hover:text-white'
        }`;

        const inner = (
          <>
            <span className="truncate">{child.label}</span>
            {child.badge ? (
              <span
                className={`shrink-0 rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                  child.badgeClassName ?? 'border-brand-400/30 bg-brand-500/15 text-brand-200'
                }`}
              >
                {child.badge}
              </span>
            ) : null}
          </>
        );

        const onSelect = () => {
          child.onClick?.();
          if (closeDrawer) setMobileOpen(false);
        };

        return (
          <li key={child.id} className="relative py-0.5 pl-10">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-[21px] top-0 h-[calc(50%+1px)] w-4 rounded-bl-[10px] border-b border-l border-slate-400/35"
            />
            {!isLast && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-[21px] top-0 w-px bg-slate-400/35"
              />
            )}
            {child.href ? (
              <a href={child.href} onClick={onSelect} className={itemCls}>
                {inner}
              </a>
            ) : (
              <button type="button" onClick={onSelect} className={itemCls}>
                {inner}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );

  const renderDesktopItems = () => (
    <nav className="space-y-1.5">
      {filteredItems.length === 0 && isOpen ? (
        <div className="px-3 py-4 text-center text-[11px] text-slate-400">
          Menu nggak ketemu.
        </div>
      ) : (
        filteredItems.map((item) => {
          const Icon = item.icon;
          const hasChildren = Boolean(item.children?.length);
          const groupOpen = isOpen && hasChildren && (Boolean(q) || Boolean(openGroups[item.id]));
          const activeSelf = activeId === item.id;
          const activeGroup = isParentActive(item);
          const hasAnyBadge =
            Boolean(item.badge) || Boolean(item.children?.some((c) => Boolean(c.badge)));

          const rowClass = `group relative flex h-11 w-full items-center overflow-hidden rounded-2xl text-left text-xs font-bold transition-all duration-[350ms] ${
            activeSelf && !hasChildren
              ? 'nav-pill-active text-white'
              : activeGroup
              ? isOpen
                ? 'border border-brand-300/25 bg-white/[0.08] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]'
                : 'nav-pill-active text-white'
              : 'border border-transparent text-slate-300/80 hover:bg-white/[0.06] hover:text-white'
          }`;

          const iconSlot = (
            <span className="relative flex h-full w-[42px] shrink-0 items-center justify-center">
              <Icon
                strokeWidth={1.5}
                className={`h-[20px] w-[20px] transition-transform duration-300 group-hover:scale-105 ${
                  activeGroup ? 'text-white' : 'text-slate-400 group-hover:text-white'
                }`}
              />
              {!isOpen && hasAnyBadge && (
                <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-brand-400 ring-2 ring-[#0d1a16]" />
              )}
            </span>
          );

          const labelFade = `flex min-w-0 flex-1 items-center justify-between gap-2 whitespace-nowrap pr-2.5 transition-[opacity,transform] duration-[380ms] ease-out ${
                    isOpen ? 'translate-x-0 opacity-100 delay-[140ms]' : 'pointer-events-none -translate-x-1.5 opacity-0'
          }`;

          if (hasChildren) {
            return (
              <div key={item.id}>
                <div className={rowClass}>
                  {item.href ? (
                    <a
                      href={item.href}
                      onClick={() => {
                        item.onClick?.();
                        setOpenGroups((prev) => ({ ...prev, [item.id]: true }));
                      }}
                      className="flex h-full min-w-0 flex-1 items-center"
                    >
                      {iconSlot}
                      <span className={`${labelFade} pr-1`}>
                        <span className="truncate">{item.label}</span>
                      </span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        if (item.onClick) {
                          item.onClick();
                          setOpenGroups((prev) => ({ ...prev, [item.id]: true }));
                        } else {
                          toggleGroup(item.id);
                        }
                      }}
                      className="flex h-full min-w-0 flex-1 items-center text-left"
                    >
                      {iconSlot}
                      <span className={`${labelFade} pr-1`}>
                        <span className="truncate">{item.label}</span>
                      </span>
                    </button>
                  )}

                  {isOpen && (
                    <button
                      type="button"
                      onClick={() => toggleGroup(item.id)}
                      aria-label={groupOpen ? `Tutup ${item.label}` : `Buka ${item.label}`}
                      className="mr-2 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/[0.08] hover:text-white"
                    >
                      <ChevronUp
                        className={`h-3.5 w-3.5 transition-transform duration-200 ${
                          groupOpen ? 'rotate-0' : 'rotate-180'
                        }`}
                      />
                    </button>
                  )}
                </div>

                <div
                  className={`grid transition-[grid-template-rows,opacity] duration-[480ms] sidebar-ease ${
                    groupOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                  }`}
                >
                  <div className="overflow-hidden">{renderTreeChildren(item.children!)}</div>
                </div>
              </div>
            );
          }

          const badgeNode = item.badge ? (
            <span
              className={`shrink-0 rounded-lg border px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                item.badgeClassName ?? 'border-brand-400/30 bg-brand-500/15 text-brand-200'
              }`}
            >
              {item.badge}
            </span>
          ) : null;

          return item.href ? (
            <a
              key={item.id}
              href={item.href}
              onClick={item.onClick}
              aria-label={item.label}
              className={rowClass}
            >
              {iconSlot}
              <span className={labelFade}>
                <span className="truncate">{item.label}</span>
                {badgeNode}
              </span>
            </a>
          ) : (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              aria-label={item.label}
              className={rowClass}
            >
              {iconSlot}
              <span className={labelFade}>
                <span className="truncate">{item.label}</span>
                {badgeNode}
              </span>
            </button>
          );
        })
      )}
    </nav>
  );

  const renderMobileItems = () => (
    <nav className="space-y-1">
      {filteredItems.length === 0 ? (
        <div className="px-3 py-4 text-center text-[11px] text-slate-400">
          Menu nggak ketemu.
        </div>
      ) : (
        filteredItems.map((item) => {
          const Icon = item.icon;
          const hasChildren = Boolean(item.children?.length);
          const groupOpen = hasChildren && (Boolean(q) || Boolean(openGroups[item.id]));
          const activeSelf = activeId === item.id;
          const activeGroup = isParentActive(item);

          const rowClass = `group flex w-full items-center justify-between gap-2 rounded-2xl px-3 py-2.5 text-left text-xs font-bold transition-all duration-[350ms] ${
            activeSelf && !hasChildren
              ? 'nav-pill-active text-white'
              : activeGroup
              ? 'border border-white/15 bg-white/[0.06] text-white'
              : 'border border-transparent text-slate-300/80 hover:bg-white/[0.06] hover:text-white'
          }`;

          if (hasChildren) {
            return (
              <div key={item.id}>
                <div className={rowClass}>
                  <button
                    type="button"
                    onClick={() => {
                      item.onClick?.();
                      setOpenGroups((prev) => ({ ...prev, [item.id]: !prev[item.id] }));
                    }}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <Icon className={`h-[18px] w-[18px] shrink-0 ${activeGroup ? 'text-brand-300' : 'text-slate-400'}`} />
                    <span className="truncate">{item.label}</span>
                  </button>
                  <ChevronUp
                    className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform ${
                      groupOpen ? 'rotate-0' : 'rotate-180'
                    }`}
                  />
                </div>
                <div
                  className={`grid transition-[grid-template-rows,opacity] duration-[480ms] sidebar-ease ${
                    groupOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                  }`}
                >
                  <div className="overflow-hidden">{renderTreeChildren(item.children!, true)}</div>
                </div>
              </div>
            );
          }

          const handleSelect = () => {
            item.onClick?.();
            setMobileOpen(false);
          };

          const content = (
            <>
              <span className="flex min-w-0 items-center gap-2.5">
                <Icon className={`h-[18px] w-[18px] shrink-0 ${activeGroup ? 'text-brand-300' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge ? (
                <span
                  className={`shrink-0 rounded-lg border px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                    item.badgeClassName ?? 'border-brand-400/30 bg-brand-500/15 text-brand-200'
                  }`}
                >
                  {item.badge}
                </span>
              ) : null}
            </>
          );

          return item.href ? (
            <a key={item.id} href={item.href} onClick={handleSelect} className={rowClass}>
              {content}
            </a>
          ) : (
            <button key={item.id} type="button" onClick={handleSelect} className={rowClass}>
              {content}
            </button>
          );
        })
      )}
    </nav>
  );

  const renderDesktopFooter = () => {
    if (!profile) {
      return (
        <div className="space-y-2.5">
          {statusCard && (
            <>
              <div
                className={`grid transition-[grid-template-rows,opacity] duration-[480ms] sidebar-ease ${
                  isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                }`}
              >
                <div className="overflow-hidden">{statusCard}</div>
              </div>
              {!isOpen && (
                <div className="flex h-8 w-full items-center justify-center">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  </span>
                </div>
              )}
            </>
          )}

          {footerActions.map((action) => {
            const Icon = action.icon;
            const isDanger = action.variant === 'danger';
            const cls = `flex h-10 w-full items-center overflow-hidden rounded-2xl text-xs font-bold transition-all duration-[350ms] ${
              isDanger
                ? 'border border-rose-400/25 bg-rose-500/12 text-rose-300 hover:bg-rose-500/22'
                : 'btn-3d-ghost text-slate-100'
            }`;
            const inner = (
              <>
                <span className="flex h-full w-[42px] shrink-0 items-center justify-center">
                  <Icon className={`h-4 w-4 ${isDanger ? 'text-rose-300' : 'text-brand-300'}`} />
                </span>
                <span
                  className={`whitespace-nowrap pr-3 transition-[opacity,transform] duration-[380ms] ease-out ${
                    isOpen ? 'translate-x-0 opacity-100 delay-[140ms]' : 'pointer-events-none -translate-x-1.5 opacity-0'
                  }`}
                >
                  {action.label}
                </span>
              </>
            );
            return action.href ? (
              <Link key={action.id} href={action.href} aria-label={action.label} className={cls}>
                {inner}
              </Link>
            ) : (
              <button
                key={action.id}
                type="button"
                onClick={action.onClick}
                aria-label={action.label}
                className={cls}
              >
                {inner}
              </button>
            );
          })}
        </div>
      );
    }

    const ProfileIcon = profile.icon;
    const hasActions = Boolean(profile.actions?.length);

    const actionMenu =
      hasActions && profileMenuOpen && isOpen ? (
        <div className="glass-dock absolute bottom-full left-0 right-0 z-50 mb-2 space-y-1 rounded-2xl p-2 anim-spring">
          {profile.actions!.map((act) => {
            const ActIcon = act.icon;
            const isDanger = act.variant === 'danger';
            const cls = `flex w-full items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-bold transition ${
              isDanger
                ? 'text-rose-300 hover:bg-rose-500/18'
                : 'text-slate-200 hover:bg-white/[0.08] hover:text-white'
            }`;
            const onPick = () => {
              act.onClick?.();
              setProfileMenuOpen(false);
            };
            return act.href ? (
              <Link key={act.id} href={act.href} onClick={onPick} className={cls}>
                <ActIcon className="h-3.5 w-3.5 shrink-0" />
                <span>{act.label}</span>
              </Link>
            ) : (
              <button key={act.id} type="button" onClick={onPick} className={cls}>
                <ActIcon className="h-3.5 w-3.5 shrink-0" />
                <span>{act.label}</span>
              </button>
            );
          })}
        </div>
      ) : null;

    const cardCls = `group flex h-12 w-full items-center overflow-hidden rounded-2xl border transition-all duration-[350ms] ${
      isOpen
        ? 'border-white/10 bg-white/[0.04] hover:border-brand-300/30 hover:bg-white/[0.07]'
        : 'border-transparent bg-transparent hover:bg-white/[0.08]'
    }`;

    const inner = (
      <>
        <span className="flex h-full w-[42px] shrink-0 items-center justify-center">
          <span className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-brand-400/20 font-mono text-xs font-extrabold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]">
            {profile.avatarSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.avatarSrc} alt={profile.name} className="h-full w-full rounded-full object-cover" />
            ) : ProfileIcon ? <ProfileIcon className="h-4 w-4 text-brand-200" /> : profile.initials ?? 'AX'}
            {profile.online !== undefined && (
              <span
                className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-[#0d1a16] ${
                  profile.online ? 'bg-emerald-400' : 'bg-slate-500'
                }`}
              />
            )}
          </span>
        </span>
        <span
          className={`flex min-w-0 flex-1 items-center justify-between gap-2 whitespace-nowrap pr-2.5 pl-1 transition-[opacity,transform] duration-[380ms] ease-out ${
                    isOpen ? 'translate-x-0 opacity-100 delay-[140ms]' : 'pointer-events-none -translate-x-1.5 opacity-0'
          }`}
        >
          <span className="min-w-0 text-left">
            <span className="block truncate text-xs font-extrabold leading-tight text-white">
              {profile.name}
            </span>
            <span className="mt-0.5 block truncate text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              {profile.subtitle}
            </span>
          </span>
          {hasActions ? (
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                profileMenuOpen ? 'rotate-180 text-brand-300' : ''
              }`}
            />
          ) : (
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-300" />
          )}
        </span>
      </>
    );

    return (
      <div ref={profileRef} className="relative">
        {actionMenu}
        {profile.href && !hasActions ? (
          <Link href={profile.href} aria-label={profile.name} className={cardCls}>
            {inner}
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => setProfileMenuOpen((v) => !v)}
            aria-label={profile.name}
            className={cardCls}
          >
            {inner}
          </button>
        )}
      </div>
    );
  };

  const renderMobileFooter = () => {
    if (!profile) {
      return (
        <div className="space-y-2">
          {statusCard}
          {footerActions.map((action) => {
            const Icon = action.icon;
            const isDanger = action.variant === 'danger';
            const cls = `flex w-full items-center justify-center gap-2 rounded-2xl px-3 py-2.5 text-xs font-bold transition ${
              isDanger
                ? 'border border-rose-400/25 bg-rose-500/12 text-rose-300 hover:bg-rose-500/22'
                : 'btn-3d-ghost text-slate-100'
            }`;
            const onPick = () => {
              action.onClick?.();
              setMobileOpen(false);
            };
            return action.href ? (
              <Link key={action.id} href={action.href} onClick={onPick} className={cls}>
                <Icon className="h-4 w-4" />
                <span>{action.label}</span>
              </Link>
            ) : (
              <button key={action.id} type="button" onClick={onPick} className={cls}>
                <Icon className="h-4 w-4" />
                <span>{action.label}</span>
              </button>
            );
          })}
        </div>
      );
    }

    const ProfileIcon = profile.icon;
    return (
      <div className="space-y-2">
        {profile.href && !profile.actions?.length ? (
          <Link
            href={profile.href}
            onClick={() => setMobileOpen(false)}
            className="flex w-full items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-2.5"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 bg-brand-400/20 font-mono text-xs font-extrabold text-white">
                {profile.avatarSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.avatarSrc} alt={profile.name} className="h-full w-full rounded-full object-cover" />
            ) : ProfileIcon ? <ProfileIcon className="h-4 w-4 text-brand-200" /> : profile.initials ?? 'AX'}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-xs font-extrabold text-white">{profile.name}</span>
                <span className="block truncate text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {profile.subtitle}
                </span>
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
          </Link>
        ) : (
          <>
            <div className="flex items-center gap-2.5 px-1">
              <span className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 bg-brand-400/20 font-mono text-xs font-extrabold text-white">
                {profile.avatarSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.avatarSrc} alt={profile.name} className="h-full w-full rounded-full object-cover" />
            ) : ProfileIcon ? <ProfileIcon className="h-4 w-4 text-brand-200" /> : profile.initials ?? 'AX'}
                {profile.online && (
                  <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[#0d1a16]" />
                )}
              </span>
              <div className="min-w-0">
                <div className="truncate text-xs font-extrabold text-white">{profile.name}</div>
                <div className="truncate text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {profile.subtitle}
                </div>
              </div>
            </div>
            {profile.actions?.map((act) => {
              const ActIcon = act.icon;
              const isDanger = act.variant === 'danger';
              const cls = `flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold ${
                isDanger
                  ? 'border border-rose-400/25 bg-rose-500/12 text-rose-300'
                  : 'border border-white/10 bg-white/[0.05] text-slate-200'
              }`;
              const onPick = () => {
                act.onClick?.();
                setMobileOpen(false);
              };
              return act.href ? (
                <Link key={act.id} href={act.href} onClick={onPick} className={cls}>
                  <ActIcon className="h-3.5 w-3.5" />
                  <span>{act.label}</span>
                </Link>
              ) : (
                <button key={act.id} type="button" onClick={onPick} className={cls}>
                  <ActIcon className="h-3.5 w-3.5" />
                  <span>{act.label}</span>
                </button>
              );
            })}
          </>
        )}
      </div>
    );
  };

  return (
    <div className="scene-bg relative flex min-h-screen overflow-x-clip text-slate-100">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="perspective-grid absolute inset-x-[-20%] top-[28%] h-[78%]" />
        <div className="orb-drift-a absolute -left-24 top-10 h-96 w-96 rounded-full bg-brand-500/18 blur-[115px]" />
        <div className="orb-drift-b absolute -right-24 top-36 h-[440px] w-[440px] rounded-full bg-ember-500/20 blur-[125px]" />
        <div className="orb-drift-a absolute bottom-[-12%] left-[35%] h-80 w-80 rounded-full bg-brand-500/10 blur-[115px]" />
      </div>

      {/* Spacer desktop: cuma melebar permanen kalau sidebar dikunci (pin) */}
      <aside
        className={`relative z-30 hidden shrink-0 transition-[width] duration-[560ms] sidebar-ease md:block ${
          pinned ? 'w-[274px]' : 'w-[94px]'
        }`}
      >
        <div
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          onFocusCapture={handleMouseEnter}
          onBlurCapture={handleBlurCapture}
          aria-label="Navigasi samping"
          className={`fixed bottom-4 left-4 top-4 z-40 transition-[width] duration-[560ms] sidebar-ease ${
            isOpen ? 'w-[258px]' : 'w-[78px]'
          }`}
        >
          {/* Tombol pin / indikator di tepi kanan */}
          <button
            type="button"
            onClick={togglePin}
            title={
              pinned
                ? 'Lepas kunci biar otomatis nutup pas kursor keluar'
                : 'Kunci sidebar biar kebuka terus (Ctrl+B)'
            }
            aria-label={pinned ? 'Lepas kunci sidebar' : 'Kunci sidebar'}
            className={`glass-dock absolute -right-3 top-6 z-50 inline-flex h-6 w-6 items-center justify-center rounded-full border shadow-[0_6px_16px_-4px_rgba(0,0,0,0.85)] transition hover:scale-110 active:scale-95 ${
              pinned
                ? 'border-brand-300/60 text-brand-200 hover:border-brand-200'
                : 'border-white/25 text-slate-200 hover:border-brand-300/60 hover:text-white'
            }`}
          >
            {pinned ? (
              <PinOff className="h-3 w-3" />
            ) : isOpen ? (
              <Pin className="h-3 w-3" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
          </button>

          {/* Kontainer glass yang melebar mulus saat hover */}
          <div
            className={`glass-dock flex h-full w-full flex-col overflow-hidden rounded-[30px] transition-[box-shadow,border-color] duration-[560ms] sidebar-ease ${
              isOpen && !pinned
                ? 'border-brand-200/24 shadow-[0_32px_70px_-14px_rgba(0,0,0,0.94),0_0_0_1px_rgba(61,220,132,0.14),inset_0_1px_0_rgba(255,255,255,0.26)]'
                : ''
            }`}
          >
            {/* Header Logo */}
            <div className="border-b border-white/10 px-4 pb-3.5 pt-4">
              <Link
                href={brandHref}
                onClick={onBrandClick}
                className="group flex h-10 w-full items-center overflow-hidden"
              >
                <span className="flex h-full w-11 shrink-0 items-center justify-center">
                  <LogoMark className="h-9 w-9 shrink-0 transition-transform duration-300 group-hover:-rotate-6" />
                </span>
                <span
                  className={`min-w-0 whitespace-nowrap pl-1.5 transition-[opacity,transform] duration-[380ms] ease-out ${
                    isOpen ? 'translate-x-0 opacity-100 delay-[140ms]' : 'pointer-events-none -translate-x-1.5 opacity-0'
                  }`}
                >
                  <span className="block truncate text-sm font-extrabold leading-tight tracking-wide text-white">
                    AXEN <span className="font-bold italic text-slate-200">WiFi</span>
                  </span>
                  <span className="block truncate text-[10px] font-bold uppercase tracking-[0.14em] text-brand-300/90">
                    {brandSubtitle}
                  </span>
                </span>
              </Link>
            </div>

            {/* Search */}
            <div className="px-4 pt-3.5">
              <div
                onClick={() => {
                  if (!isOpen) {
                    setHovered(true);
                    setSearchFocused(true);
                    window.setTimeout(() => searchInputRef.current?.focus(), 120);
                  }
                }}
                className={`input-3d flex h-10 w-full items-center overflow-hidden rounded-xl ${
                  !isOpen ? 'cursor-pointer' : ''
                }`}
              >
                <span className="flex h-full w-[42px] shrink-0 items-center justify-center text-slate-400">
                  <Search className="h-3.5 w-3.5" />
                </span>
                <div
                  className={`flex min-w-0 flex-1 items-center gap-1.5 whitespace-nowrap pr-2.5 transition-[opacity,transform] duration-[380ms] ease-out ${
                    isOpen ? 'translate-x-0 opacity-100 delay-[140ms]' : 'pointer-events-none -translate-x-1.5 opacity-0'
                  }`}
                >
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={query}
                    onFocus={() => setSearchFocused(true)}
                    onBlur={() => setSearchFocused(false)}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={searchPlaceholder}
                    className="w-full min-w-0 bg-transparent text-xs text-white placeholder-slate-400 outline-none"
                  />
                  {query ? (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label="Hapus pencarian"
                      className="shrink-0 text-slate-400 hover:text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  ) : (
                    <div className="flex shrink-0 items-center gap-0.5 font-mono text-[9px] font-bold text-slate-400">
                      <kbd className="rounded border border-white/15 bg-white/[0.06] px-1 py-0.5 leading-none">
                        ⌘
                      </kbd>
                      <kbd className="rounded border border-white/15 bg-white/[0.06] px-1 py-0.5 leading-none">
                        K
                      </kbd>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Menu Utama & Sekunder */}
            <div className="mt-4 min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-4 pb-2">
              <div
                className={`whitespace-nowrap pb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400/75 transition-all duration-[350ms] ${
                  isOpen ? 'pl-2 text-left' : 'w-11 text-center'
                }`}
              >
                {sectionLabel}
              </div>

              {renderDesktopItems()}

              {secondaryLabel && (
                <div className="mt-5 border-t border-white/10 pt-4">
                  <div className="flex items-center justify-between pb-2">
                    <span
                      className={`truncate whitespace-nowrap text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400/75 transition-all duration-[350ms] ${
                        isOpen ? 'pl-2 opacity-100' : 'w-11 text-center opacity-0'
                      }`}
                    >
                      {secondaryLabel}
                    </span>
                    {isOpen && secondaryAction && (
                      <button
                        type="button"
                        onClick={secondaryAction.onClick}
                        aria-label={secondaryAction.label}
                        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-slate-400 transition hover:bg-white/[0.08] hover:text-white"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    {filteredSecondary.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={s.onClick}
                        className="group flex h-10 w-full items-center overflow-hidden rounded-xl text-left transition hover:bg-white/[0.06]"
                      >
                        <span className="flex h-full w-11 shrink-0 items-center justify-center">
                          <span className="relative inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-gradient-to-br from-slate-700/80 to-slate-900 font-mono text-[10px] font-bold text-brand-200">
                            {s.initials}
                            <span
                              className={`absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full ring-2 ring-[#0d1a16] ${
                                s.online === false ? 'bg-slate-500' : 'bg-emerald-400'
                              }`}
                            />
                          </span>
                        </span>
                        <span
                          className={`min-w-0 whitespace-nowrap pl-1 pr-2 transition-[opacity,transform] duration-[380ms] ease-out ${
                    isOpen ? 'translate-x-0 opacity-100 delay-[140ms]' : 'pointer-events-none -translate-x-1.5 opacity-0'
                          }`}
                        >
                          <span className="block truncate text-xs font-semibold text-slate-200 group-hover:text-white">
                            {s.label}
                          </span>
                          {s.subtitle && (
                            <span className="block truncate font-mono text-[10px] text-slate-400">
                              {s.subtitle}
                            </span>
                          )}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Profil / Footer Bawah */}
            <div className="border-t border-white/10 px-4 pb-3.5 pt-3">{renderDesktopFooter()}</div>
          </div>
        </div>
      </aside>

      {/* Drawer Mobile */}
      <div
        onClick={() => setMobileOpen(false)}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-slate-950/65 backdrop-blur-sm transition-opacity duration-500 md:hidden ${
          mobileOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />
      <aside
        aria-hidden={!mobileOpen}
        className={`glass-dock fixed inset-y-3 left-3 z-50 flex w-[272px] max-w-[84vw] flex-col rounded-[26px] p-4 transition-[transform,opacity] duration-[520ms] sidebar-ease md:hidden ${
          mobileOpen
            ? 'pointer-events-auto translate-x-0 opacity-100'
            : 'pointer-events-none -translate-x-[112%] opacity-0'
        }`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3.5">
          <Link href={brandHref} onClick={() => setMobileOpen(false)} className="flex items-center gap-2.5">
            <LogoMark className="h-9 w-9 shrink-0 transition-transform duration-300 group-hover:-rotate-6" />
            <div>
              <div className="text-sm font-extrabold leading-tight text-white">
                AXEN <span className="font-bold italic text-slate-200">WiFi</span>
              </div>
              <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-brand-300">
                {brandSubtitle}
              </div>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Tutup menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="input-3d mt-3.5 flex items-center gap-2 rounded-xl px-3 py-2">
          <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full min-w-0 bg-transparent text-xs text-white placeholder-slate-400 outline-none"
          />
        </div>

        <div className="mt-4 flex-1 overflow-y-auto">
          <div className="px-2 pb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400/75">
            {sectionLabel}
          </div>
          {renderMobileItems()}

          {secondaryLabel && filteredSecondary.length > 0 && (
            <div className="mt-5 border-t border-white/10 pt-4">
              <div className="px-2 pb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400/75">
                {secondaryLabel}
              </div>
              <div className="space-y-1">
                {filteredSecondary.map((s) => (
                  <div key={s.id} className="flex items-center gap-2.5 px-2 py-1.5">
                    <span className="relative inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/15 bg-gradient-to-br from-slate-700/80 to-slate-900 font-mono text-[10px] font-bold text-brand-200">
                      {s.initials}
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full ring-2 ring-[#0d1a16] ${
                          s.online === false ? 'bg-slate-500' : 'bg-emerald-400'
                        }`}
                      />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-slate-200">{s.label}</div>
                      {s.subtitle && (
                        <div className="truncate font-mono text-[10px] text-slate-400">{s.subtitle}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="mt-3 border-t border-white/10 pt-3">{renderMobileFooter()}</div>
      </aside>

      {/* Kolom Konten Utama */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 px-4 pt-3 md:hidden anim-up">
          <div className="glass-nav flex items-center justify-between gap-2 rounded-2xl px-3 py-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Buka menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-brand-200 hover:bg-white/[0.1]"
              >
                <Menu className="h-4 w-4" />
              </button>
              <Link href={brandHref} className="flex items-center gap-2 font-bold tracking-tight text-white">
                <LogoMark className="h-8 w-8 shrink-0 transition-transform duration-300 group-hover:-rotate-6" />
                <span className="text-sm tracking-wide">
                  AXEN <span className="font-bold italic text-slate-200">WiFi</span>
                </span>
              </Link>
            </div>
            <div className="flex items-center gap-2">{mobileRightSlot}</div>
          </div>
        </header>

        {children}
      </div>
    </div>
  );
}