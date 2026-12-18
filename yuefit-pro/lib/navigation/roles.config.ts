import {
  Building2,
  CreditCard,
  FileText,
  History,
  Home,
  Info,
  Library,
  Receipt,
  ShieldCheck,
  User,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import type { ProfileRole } from '@/lib/roles/types';

export type NavLeaf = {
  label: string;
  href: (slug: string) => string;
  icon: LucideIcon;
  match?: string;
  exact?: boolean;
};

export type NavGroup = {
  label: string;
  icon: LucideIcon;
  children: NavLeaf[];
};

export type NavEntry = NavLeaf | NavGroup;

export function isNavGroup(entry: NavEntry): entry is NavGroup {
  return 'children' in entry;
}

export const NAV_ITEMS = [
  { href: '/', label: 'Início', icon: Home, exact: true },
  { href: '/routines', label: 'Rotinas', icon: Library, exact: false },
  { href: '/history', label: 'Histórico', icon: History, exact: false },
  { href: '/profile', label: 'Perfil', icon: User, exact: false },
] as const;

export function isNavRouteActive(
  pathname: string,
  href: string,
  exact = false
): boolean {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function isLeafActive(
  pathname: string,
  leaf: NavLeaf,
  slug: string
): boolean {
  const target = leaf.href(slug);
  if (leaf.match) {
    const resolvedMatch = leaf.match.replace('{slug}', slug);
    return isNavRouteActive(pathname, resolvedMatch, Boolean(leaf.exact));
  }
  return isNavRouteActive(pathname, target, Boolean(leaf.exact));
}

export const ROLE_NAV_CONFIG: Record<ProfileRole, NavEntry[]> = {
  super_admin: [
    {
      label: 'Academias e Usuários',
      icon: ShieldCheck,
      children: [
        {
          label: 'Academias',
          href: () => '/super-admin/academias',
          icon: Building2,
        },
        {
          label: 'Usuários',
          href: () => '/super-admin/usuarios',
          icon: Users,
        },
      ],
    },
  ],
  admin: [
    {
      label: 'Academia',
      icon: Building2,
      children: [
        {
          label: 'Membros',
          href: (slug) => `/${slug}/admin/academia/membros`,
          icon: Users,
        },
        {
          label: 'Informações',
          href: (slug) => `/${slug}/admin/academia/informacoes`,
          icon: Info,
        },
      ],
    },
    {
      label: 'Financeiro',
      icon: Wallet,
      children: [
        {
          label: 'Planos',
          href: (slug) => `/${slug}/admin/financeiro/planos`,
          icon: CreditCard,
        },
        {
          label: 'Contratos',
          href: (slug) => `/${slug}/admin/financeiro/contratos`,
          icon: FileText,
        },
        {
          label: 'Mensalidades',
          href: (slug) => `/${slug}/admin/financeiro/mensalidades`,
          icon: Receipt,
        },
      ],
    },
  ],
  personal: [
    {
      label: 'Alunos',
      href: (slug) => `/${slug}/trainer/alunos`,
      icon: Users,
    },
    {
      label: 'Financeiro',
      icon: Wallet,
      children: [
        {
          label: 'Planos',
          href: (slug) => `/${slug}/trainer/financeiro/planos`,
          icon: CreditCard,
        },
        {
          label: 'Contratos',
          href: (slug) => `/${slug}/trainer/financeiro/contratos`,
          icon: FileText,
        },
        {
          label: 'Mensalidades',
          href: (slug) => `/${slug}/trainer/financeiro/mensalidades`,
          icon: Receipt,
        },
      ],
    },
  ],
  student: [
    ...NAV_ITEMS.slice(0, 3).map((item) => ({
      label: item.label,
      href: (slug: string) =>
        `/${slug}/student${item.href === '/' ? '' : item.href}`,
      icon: item.icon,
      exact: item.exact,
    })),
    {
      label: 'Financeiro',
      href: (slug) => `/${slug}/student/financial`,
      icon: Wallet,
      exact: false,
    },
    {
      label: NAV_ITEMS[3].label,
      href: (slug) => `/${slug}/student${NAV_ITEMS[3].href}`,
      icon: NAV_ITEMS[3].icon,
      exact: NAV_ITEMS[3].exact,
    },
  ],
};