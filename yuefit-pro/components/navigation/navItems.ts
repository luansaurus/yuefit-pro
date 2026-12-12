import { History, Home, Library, User } from 'lucide-react'

export const NAV_ITEMS = [
  { href: '/', label: 'Início', icon: Home, exact: true },
  { href: '/routines', label: 'Rotinas', icon: Library, exact: false },
  { href: '/history', label: 'Histórico', icon: History, exact: false },
  { href: '/profile', label: 'Perfil', icon: User, exact: false },
] as const

export function isNavRouteActive(pathname: string, href: string, exact: boolean) {
  if (exact) return pathname === href
  return pathname === href || pathname.startsWith(`${href}/`)
}