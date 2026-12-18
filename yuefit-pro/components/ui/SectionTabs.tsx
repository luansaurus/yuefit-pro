'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Building2,
  CreditCard,
  Dumbbell,
  FileText,
  Info,
  Receipt,
  ShieldCheck,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

export type SectionTabIconName =
  | 'building'
  | 'users'
  | 'info'
  | 'credit-card'
  | 'file-text'
  | 'receipt'
  | 'wallet'
  | 'shield'
  | 'dumbbell';

const ICON_MAP: Record<SectionTabIconName, LucideIcon> = {
  building: Building2,
  users: Users,
  info: Info,
  'credit-card': CreditCard,
  'file-text': FileText,
  receipt: Receipt,
  wallet: Wallet,
  shield: ShieldCheck,
  dumbbell: Dumbbell,
};

export type SectionTabItem = {
  label: string;
  href: string;
  icon?: SectionTabIconName;
  exact?: boolean;
};

type SectionTabsProps = {
  tabs: SectionTabItem[];
  ariaLabel?: string;
};

export default function SectionTabs({
  tabs,
  ariaLabel = 'Seções',
}: SectionTabsProps) {
  const pathname = usePathname();

  return (
    <nav
      aria-label={ariaLabel}
      className="flex items-center gap-1.5 p-1.5 rounded-full bg-surface border border-border overflow-x-auto"
    >
      {tabs.map((tab) => {
        const Icon = tab.icon ? ICON_MAP[tab.icon] : null;
        const isActive = tab.exact
          ? pathname === tab.href
          : pathname === tab.href || pathname.startsWith(`${tab.href}/`);

        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={isActive ? 'page' : undefined}
            className={`flex-1 py-2.5 px-3 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              isActive
                ? 'bg-accent text-[#030407] shadow-neon'
                : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover/70'
            }`}
          >
            {Icon && (
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}