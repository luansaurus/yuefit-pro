'use client';

import { useEffect, useId, useMemo, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import {
  Building2,
  Check,
  ChevronDown,
  Dumbbell,
  LayoutGrid,
  Loader2,
  ShieldCheck,
  User,
  UserCog,
} from 'lucide-react';
import { switchProfile } from '@/lib/roles/actions';
import type { AvailableProfile, ProfileRole } from '@/lib/roles/types';

type ProfileSwitcherProps = {
  currentRole: ProfileRole;
  currentGymName: string | null;
  currentGymSlug: string | null;
  profiles: AvailableProfile[];
};

const ROLE_ICON: Record<ProfileRole, typeof User> = {
  super_admin: ShieldCheck,
  admin: UserCog,
  personal: Dumbbell,
  student: User,
};

const ROLE_SHORT_LABEL: Record<ProfileRole, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  personal: 'Personal',
  student: 'Aluno',
};

function formatCurrentLabel(
  role: ProfileRole,
  gymName: string | null
): string {
  if (role === 'super_admin') return 'Super Admin';
  const base = ROLE_SHORT_LABEL[role];
  return gymName ? `${base} · ${gymName}` : base;
}

type GymGroup = {
  gymId: string;
  gymName: string;
  gymSlug: string;
  profiles: AvailableProfile[];
};

export default function ProfileSwitcher({
  currentRole,
  currentGymName,
  currentGymSlug,
  profiles,
}: ProfileSwitcherProps) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  const CurrentIcon = ROLE_ICON[currentRole];
  const currentLabel = formatCurrentLabel(currentRole, currentGymName);

  const { superAdminProfile, gymGroups } = useMemo(() => {
    const superAdmin = profiles.find((p) => p.role === 'super_admin') ?? null;
    const map = new Map<string, GymGroup>();

    for (const profile of profiles) {
      if (
        profile.role === 'super_admin' ||
        !profile.gymId ||
        !profile.gymName ||
        !profile.gymSlug
      ) {
        continue;
      }

      const existing = map.get(profile.gymId);
      if (existing) {
        existing.profiles.push(profile);
      } else {
        map.set(profile.gymId, {
          gymId: profile.gymId,
          gymName: profile.gymName,
          gymSlug: profile.gymSlug,
          profiles: [profile],
        });
      }
    }

    return {
      superAdminProfile: superAdmin,
      gymGroups: Array.from(map.values()),
    };
  }, [profiles]);

  useEffect(() => {
    if (!open) return;

    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  if (profiles.length <= 1) {
    return (
      <div className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-surface border border-border text-text-secondary text-xs font-bold max-w-[170px] sm:max-w-[210px]">
        <CurrentIcon className="w-3.5 h-3.5 text-accent shrink-0" />
        <span className="truncate">{currentLabel}</span>
      </div>
    );
  }

  const isCurrent = (profile: AvailableProfile) =>
    profile.role === currentRole && profile.gymSlug === currentGymSlug;

  const handleSelect = (profile: AvailableProfile) => {
    setOpen(false);
    startTransition(() => {
      void switchProfile(profile.role, profile.gymSlug);
    });
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        ref={buttonRef}
        type="button"
        disabled={isPending}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={menuId}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-accent/15 border border-accent/30 text-accent text-xs font-bold hover:bg-accent/25 transition cursor-pointer max-w-[170px] sm:max-w-[220px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-70"
        title={currentLabel}
      >
        {isPending ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
        ) : (
          <CurrentIcon className="w-3.5 h-3.5 shrink-0" />
        )}
        <span className="truncate">{currentLabel}</span>
        <ChevronDown
          className={`w-3 h-3 shrink-0 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          className="absolute right-0 mt-2 w-72 max-h-[75vh] overflow-y-auto rounded-2xl border border-border bg-surface shadow-xl p-2 z-50 animate-fade-in-up space-y-2"
        >
          {superAdminProfile && (
            <div className="space-y-1">
              <p className="px-2.5 pt-1 text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                Plataforma
              </p>
              <button
                type="button"
                role="menuitem"
                onClick={() => handleSelect(superAdminProfile)}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left text-xs font-bold transition cursor-pointer ${
                  isCurrent(superAdminProfile)
                    ? 'bg-accent/15 text-accent border border-accent/30'
                    : 'text-text-primary hover:bg-surface-hover'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <ShieldCheck className="w-4 h-4 text-accent shrink-0" />
                  <span className="truncate">Super Admin</span>
                </span>
                {isCurrent(superAdminProfile) && (
                  <Check className="w-3.5 h-3.5 text-accent shrink-0" />
                )}
              </button>
            </div>
          )}

          {gymGroups.map((group) => (
            <div
              key={group.gymId}
              className="space-y-1 pt-1 border-t border-border first:border-t-0 first:pt-0"
            >
              <div className="flex items-center gap-1.5 px-2.5 pt-1 text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                <Building2 className="w-3 h-3 shrink-0" />
                <span className="truncate">{group.gymName}</span>
              </div>

              {group.profiles.map((profile) => {
                const Icon = ROLE_ICON[profile.role];
                const active = isCurrent(profile);

                return (
                  <button
                    key={`${group.gymId}-${profile.role}`}
                    type="button"
                    role="menuitem"
                    onClick={() => handleSelect(profile)}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left text-xs font-bold transition cursor-pointer ${
                      active
                        ? 'bg-accent/15 text-accent border border-accent/30'
                        : 'text-text-primary hover:bg-surface-hover'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active ? 'text-accent' : 'text-text-secondary'
                        }`}
                      />
                      <span className="truncate">
                        {ROLE_SHORT_LABEL[profile.role]}
                      </span>
                    </span>
                    {active && (
                      <Check className="w-3.5 h-3.5 text-accent shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          ))}

          <div className="pt-1.5 border-t border-border">
            <Link
              href="/hub"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-bold text-text-secondary hover:bg-surface-hover hover:text-text-primary transition"
            >
              <LayoutGrid className="w-4 h-4 shrink-0" />
              <span>Ver todas as academias</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}