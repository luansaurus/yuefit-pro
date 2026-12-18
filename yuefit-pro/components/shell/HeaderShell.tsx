'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Loader2, LogOut, Plus } from 'lucide-react';
import Logo from '@/components/Logo';
import HelpButton from '@/components/HelpButton';
import QuickActionSheet from '@/components/navigation/QuickActionSheet';
import WeightModal from '@/components/measurements/WeightModal';
import { signOut } from '@/lib/auth/signOut';
import {
  isLeafActive,
  isNavGroup,
  ROLE_NAV_CONFIG,
} from '@/lib/navigation/roles.config';
import { getHomePath } from '@/lib/roles/homePath';
import type { AvailableProfile, ProfileRole } from '@/lib/roles/types';
import NavDropdown from './NavDropdown';
import ProfileSwitcher from './ProfileSwitcher';
import MobileTabBar from './MobileTabBar';
import SuperAdminQuickActions from '@/components/super-admin/SuperAdminQuickActions';

export type HeaderGym = {
  name: string;
  slug: string;
  logoUrl: string | null;
};

type HeaderShellProps = {
  role: ProfileRole;
  gym: HeaderGym | null;
  profiles: AvailableProfile[];
};

export default function HeaderShell({
  role,
  gym,
  profiles,
}: HeaderShellProps) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [weightModalOpen, setWeightModalOpen] = useState(false);
  const [isSigningOut, startSignOut] = useTransition();

  const slug = gym?.slug ?? '';
  const navEntries = ROLE_NAV_CONFIG[role];
  const showShortcuts = role === 'super_admin' || role === 'student';

  const homeHref = getHomePath({
    role,
    gymId: null,
    gymSlug: gym?.slug ?? null,
    gymName: gym?.name ?? null,
    gymLogoUrl: gym?.logoUrl ?? null,
  });

  const handleOpenWeightModal = () => {
    setMenuOpen(false);
    setWeightModalOpen(true);
  };

  const handleSignOut = () => {
    startSignOut(() => {
      void signOut(gym?.slug ?? null);
    });
  };

  return (
    <>
      <header className="h-18 border-b border-border bg-background/85 backdrop-blur-xl sticky top-0 z-30 transition-colors">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-full flex justify-between items-center gap-2 sm:gap-3">
          {/* Logo / Brand */}
          <Link
            href={homeHref}
            className="flex items-center gap-2 group shrink-0 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-lg"
          >
            {gym?.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={gym.logoUrl}
                alt={gym.name}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg object-cover border border-border group-hover:scale-105 transition-transform duration-300 shrink-0"
              />
            ) : (
              <Logo className="w-8 h-8 sm:w-9 sm:h-9 group-hover:scale-105 transition-transform duration-300 shrink-0" />
            )}

            {gym ? (
              <span className="font-heading font-bold text-base sm:text-xl tracking-tight text-text-primary truncate max-w-[120px] sm:max-w-[170px]">
                {gym.name}
              </span>
            ) : (
              <span className="font-heading font-bold text-xl sm:text-2xl tracking-[-0.05em] uppercase inline-flex items-baseline leading-none">
                <span className="text-text-primary">Yue</span>
                <span className="text-accent">Fit</span>
              </span>
            )}
          </Link>

          {/* Navegação central exclusiva do Desktop */}
          <nav
            aria-label="Navegação principal"
            className="hidden md:flex items-center gap-1 p-1 rounded-full bg-surface/85 border border-border"
          >
            {navEntries.map((entry) => {
              if (isNavGroup(entry)) {
                return (
                  <NavDropdown
                    key={entry.label}
                    group={entry}
                    slug={slug}
                  />
                );
              }

              const Icon = entry.icon;
              const href = entry.href(slug);
              const active = isLeafActive(pathname, entry, slug);

              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={`px-3 py-1.5 rounded-full flex items-center gap-1.5 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    active
                      ? 'bg-secondary text-white shadow-sm'
                      : 'text-text-secondary hover:bg-surface-hover hover:text-text-primary'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-accent' : ''}`} />
                  <span className="text-xs font-bold tracking-tight">
                    {entry.label}
                  </span>
                </Link>
              );
            })}
          </nav>

          {/* Ações utilitárias */}
          <div className="flex items-center gap-1.5 shrink-0">
            <ProfileSwitcher
              currentRole={role}
              currentGymName={gym?.name ?? null}
              currentGymSlug={gym?.slug ?? null}
              profiles={profiles}
            />

            {role === 'super_admin' && (
        <SuperAdminQuickActions
          isOpen={menuOpen}
          onClose={() => setMenuOpen(false)}
        />
      )}

      {role === 'student' && (
        <>
          <QuickActionSheet
            isOpen={menuOpen}
            onClose={() => setMenuOpen(false)}
            onOpenWeightModal={handleOpenWeightModal}
          />

          {weightModalOpen && (
            <WeightModal onClose={() => setWeightModalOpen(false)} />
          )}
        </>
      )}

            <HelpButton />

            <button
              type="button"
              onClick={handleSignOut}
              disabled={isSigningOut}
              className="p-2 rounded-full bg-surface/80 border border-border text-text-secondary hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400 transition-colors cursor-pointer disabled:opacity-60"
              title="Sair"
              aria-label="Sair"
            >
              {isSigningOut ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LogOut className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      {showShortcuts && (
        <>
          <QuickActionSheet
            isOpen={menuOpen}
            onClose={() => setMenuOpen(false)}
            onOpenWeightModal={handleOpenWeightModal}
          />

          {weightModalOpen && (
            <WeightModal onClose={() => setWeightModalOpen(false)} />
          )}
        </>
      )}

      <MobileTabBar
        role={role}
        slug={slug}
        studentQuickMenuOpen={menuOpen}
        onToggleStudentQuickMenu={() => setMenuOpen((prev) => !prev)}
        onCloseStudentQuickMenu={() => setMenuOpen(false)}
      />
    </>
  );
}