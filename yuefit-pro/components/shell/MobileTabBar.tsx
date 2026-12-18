'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { X } from 'lucide-react';
import FloatingQuickBar from '@/components/navigation/FloatingQuickBar';
import {
  isLeafActive,
  isNavGroup,
  ROLE_NAV_CONFIG,
  type NavGroup,
} from '@/lib/navigation/roles.config';
import type { ProfileRole } from '@/lib/roles/types';

type MobileTabBarProps = {
  role: ProfileRole;
  slug: string;
  studentQuickMenuOpen: boolean;
  onToggleStudentQuickMenu: () => void;
  onCloseStudentQuickMenu: () => void;
};

export default function MobileTabBar({
  role,
  slug,
  studentQuickMenuOpen,
  onToggleStudentQuickMenu,
  onCloseStudentQuickMenu,
}: MobileTabBarProps) {
  const pathname = usePathname();
  const [activeGroup, setActiveGroup] = useState<NavGroup | null>(null);

  useEffect(() => {
    if (!activeGroup) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setActiveGroup(null);
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [activeGroup]);

  if (role === 'student') {
    return (
      <FloatingQuickBar
        menuOpen={studentQuickMenuOpen}
        onToggleMenu={onToggleStudentQuickMenu}
        onCloseMenu={onCloseStudentQuickMenu}
      />
    );
  }

  const entries = ROLE_NAV_CONFIG[role].slice(0, 5);

  return (
    <>
      {activeGroup && (
        <div
          className="md:hidden fixed inset-0 z-40 flex items-end bg-black/60 backdrop-blur-xs"
          onClick={() => setActiveGroup(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeGroup.label}
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-t-3xl border-t border-border bg-surface p-4 pb-8 shadow-2xl animate-fade-in-up space-y-3"
          >
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <activeGroup.icon className="w-4 h-4 text-accent" />
                <h2 className="text-sm font-bold text-text-primary">
                  {activeGroup.label}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveGroup(null)}
                aria-label="Fechar menu"
                className="p-1.5 rounded-full text-text-secondary hover:bg-surface-hover hover:text-text-primary cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid gap-1.5">
              {activeGroup.children.map((child) => {
                const ChildIcon = child.icon;
                const href = child.href(slug);
                const active = isLeafActive(pathname, child, slug);

                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setActiveGroup(null)}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center gap-3 px-3.5 py-3 rounded-2xl text-sm font-bold transition ${
                      active
                        ? 'bg-accent/15 text-accent border border-accent/30'
                        : 'bg-background/60 text-text-primary hover:bg-surface-hover border border-border'
                    }`}
                  >
                    <ChildIcon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-accent' : 'text-text-secondary'
                      }`}
                    />
                    <span>{child.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <nav
        aria-label="Navegação mobile"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-border bg-background/90 backdrop-blur-xl px-2 py-2"
      >
        <div className="mx-auto flex max-w-md items-center justify-around gap-1">
          {entries.map((entry) => {
            const Icon = entry.icon;

            if (isNavGroup(entry)) {
              const active = entry.children.some((child) =>
                isLeafActive(pathname, child, slug)
              );
              const isOpen = activeGroup?.label === entry.label;

              return (
                <button
                  key={entry.label}
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() =>
                    setActiveGroup((prev) =>
                      prev?.label === entry.label ? null : entry
                    )
                  }
                  className={`flex flex-1 flex-col items-center justify-center gap-1 rounded-xl py-1.5 px-2 text-[11px] font-bold transition cursor-pointer ${
                    active || isOpen
                      ? 'text-accent'
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="truncate">{entry.label}</span>
                </button>
              );
            }

            const href = entry.href(slug);
            const active = isLeafActive(pathname, entry, slug);

            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-1 flex-col items-center justify-center gap-1 rounded-xl py-1.5 px-2 text-[11px] font-bold transition ${
                  active
                    ? 'text-accent'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="truncate">{entry.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}