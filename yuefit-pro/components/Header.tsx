'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { LogOut, Plus, Shield, ShieldCheck } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useOptionalGym } from '@/contexts/GymContext'
import Logo from './Logo'
import HelpButton from './HelpButton'
import FloatingQuickBar from './navigation/FloatingQuickBar'
import QuickActionSheet from './navigation/QuickActionSheet'
import WeightModal from './measurements/WeightModal'
import { NAV_ITEMS, isNavRouteActive } from './navigation/navItems'

export default function Header() {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const gymCtx = useOptionalGym()

  const [menuOpen, setMenuOpen] = useState(false)
  const [weightModalOpen, setWeightModalOpen] = useState(false)

  const resolveStudentHref = (href: string) => {
    if (!gymCtx) return href
    return gymCtx.gymPath(`/student${href === '/' ? '' : href}`)
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push(gymCtx ? gymCtx.gymPath('/login') : '/demo/login')
    router.refresh()
  }

  const handleOpenWeightModal = () => {
    setMenuOpen(false)
    setWeightModalOpen(true)
  }

  return (
    <>
      <header className="h-18 border-b border-border bg-background/85 backdrop-blur-xl sticky top-0 z-30 transition-colors">
        <div className="max-w-3xl mx-auto px-5 sm:px-6 h-full flex justify-between items-center gap-3">
          {/* Logo / Brand da Academia */}
          <Link
            href={resolveStudentHref('/')}
            className="flex items-center gap-2.5 group shrink-0 min-w-0"
          >
            {gymCtx?.gym.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={gymCtx.gym.logo_url}
                alt={gymCtx.gym.name}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg object-cover border border-border group-hover:scale-105 transition-transform duration-300 shrink-0"
              />
            ) : (
              <Logo className="w-8 h-8 sm:w-9 sm:h-9 group-hover:scale-105 transition-transform duration-300 shrink-0" />
            )}

            {gymCtx ? (
              <span className="font-heading font-bold text-lg sm:text-xl tracking-tight text-text-primary truncate max-w-[140px] sm:max-w-[200px]">
                {gymCtx.gym.name}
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
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              const targetHref = resolveStudentHref(item.href)
              const active = isNavRouteActive(pathname, targetHref, item.exact)

              return (
                <Link
                  key={item.href}
                  href={targetHref}
                  aria-current={active ? 'page' : undefined}
                  className={`px-3.5 py-1.5 rounded-full flex items-center gap-2 transition-all duration-200 ${
                    active
                      ? 'bg-secondary text-white shadow-sm'
                      : 'text-text-secondary hover:bg-surface-hover hover:text-text-primary'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-accent' : ''}`} />
                  <span className="text-xs font-bold tracking-tight">
                    {item.label}
                  </span>
                </Link>
              )
            })}
          </nav>

          {/* Ações utilitárias */}
          <div className="flex items-center gap-1.5 shrink-0">
            {gymCtx?.permissions.isSuperAdmin && (
              <Link
                href="/super-admin"
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-accent/15 border border-accent/30 text-accent text-xs font-bold hover:bg-accent/25 transition"
                title="Voltar ao painel Super Admin"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Super Admin</span>
              </Link>
            )}
            {gymCtx?.permissions.isAdmin && (
  <Link
    href={gymCtx.gymPath('/admin')}
    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-surface border border-border text-text-primary text-xs font-bold hover:border-accent transition"
    title="Painel Administrativo da Academia"
  >
    <Shield className="w-3.5 h-3.5 text-accent" />
    <span className="hidden sm:inline">Admin</span>
  </Link>
)}

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-accent text-[#030407] font-black text-xs shadow-neon hover:brightness-110 active:scale-95 transition-all cursor-pointer mr-1"
              aria-expanded={menuOpen}
              aria-label="Abrir ações rápidas"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.8]" />
              Atalhos
            </button>

            <HelpButton />

            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded-full bg-surface/80 border border-border text-text-secondary hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400 transition-colors cursor-pointer"
              title="Sair"
              aria-label="Sair"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <QuickActionSheet
        isOpen={menuOpen}
        onClose={() => setMenuOpen(false)}
        onOpenWeightModal={handleOpenWeightModal}
      />

      {weightModalOpen && (
        <WeightModal onClose={() => setWeightModalOpen(false)} />
      )}

      <FloatingQuickBar
        menuOpen={menuOpen}
        onToggleMenu={() => setMenuOpen((prev) => !prev)}
        onCloseMenu={() => setMenuOpen(false)}
      />
    </>
  )
}