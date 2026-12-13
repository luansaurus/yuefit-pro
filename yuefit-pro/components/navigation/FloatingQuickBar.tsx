'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Plus } from 'lucide-react'
import { NAV_ITEMS, isNavRouteActive } from '@/components/navigation/navItems'

type FloatingQuickBarProps = {
  menuOpen: boolean
  onToggleMenu: () => void
  onCloseMenu: () => void
}

export default function FloatingQuickBar({
  menuOpen,
  onToggleMenu,
  onCloseMenu,
}: FloatingQuickBarProps) {
  const pathname = usePathname()

  const shouldHide =
    pathname.startsWith('/login') ||
    (pathname.startsWith('/workout/') && pathname !== '/workout/start') ||
    pathname.endsWith('/routines/new') ||
    pathname.endsWith('/edit')

  if (shouldHide) return null

  const [homeItem, routinesItem, historyItem, profileItem] = NAV_ITEMS

  const renderNavItem = (item: (typeof NAV_ITEMS)[number]) => {
    const Icon = item.icon
    const active = isNavRouteActive(pathname, item.href, item.exact)

    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={onCloseMenu}
        aria-label={item.label}
        aria-current={active ? 'page' : undefined}
        title={item.label}
        className={`relative flex flex-col items-center justify-center w-11 h-11 rounded-full transition-all ${
          active
            ? 'text-accent bg-secondary/25'
            : 'text-text-secondary hover:text-text-primary hover:bg-white/5'
        }`}
      >
        <Icon className="w-5 h-5" />
        <span
          className={`w-1 h-1 rounded-full mt-1 transition-opacity ${
            active ? 'bg-accent opacity-100' : 'opacity-0'
          }`}
        />
      </Link>
    )
  }

  return (
    <nav
      aria-label="Navegação inferior"
      className="md:hidden fixed bottom-4 inset-x-0 z-50 px-5 pb-[env(safe-area-inset-bottom)] pointer-events-none flex justify-center"
    >
      <div className="pointer-events-auto w-full max-w-[320px] rounded-full bg-surface/95 border border-white/10 backdrop-blur-xl px-2 py-2 grid grid-cols-5 items-center justify-items-center shadow-[0_12px_40px_-10px_rgba(0,0,0,0.85)]">
        {renderNavItem(homeItem)}
        {renderNavItem(routinesItem)}

        <button
          type="button"
          onClick={onToggleMenu}
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Fechar ações rápidas' : 'Abrir ações rápidas'}
          className="w-12 h-12 -my-2 rounded-full bg-accent text-[#030407] flex items-center justify-center shadow-neon hover:brightness-110 active:scale-95 transition-all cursor-pointer ring-4 ring-background"
        >
          <Plus
            className={`w-6 h-6 stroke-[2.6] transition-transform duration-200 ${
              menuOpen ? 'rotate-45' : 'rotate-0'
            }`}
          />
        </button>

        {renderNavItem(historyItem)}
        {renderNavItem(profileItem)}
      </div>
    </nav>
  )
}