'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  ChevronDown,
  ClipboardList,
  LayoutGrid,
  LogOut,
  Plus,
  Shield,
  ShieldCheck,
} from 'lucide-react'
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
  const [roleMenuOpen, setRoleMenuOpen] = useState(false)
  const roleMenuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (roleMenuRef.current && !roleMenuRef.current.contains(e.target as Node)) {
        setRoleMenuOpen(false)
      }
    }
    if (roleMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [roleMenuOpen])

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

  // Monta lista de painéis disponíveis conforme as permissões
  const managementLinks = gymCtx
    ? [
        ...(gymCtx.permissions.isSuperAdmin
          ? [
              {
                href: '/super-admin',
                label: 'Super Admin',
                desc: 'Controle global do SaaS',
                icon: ShieldCheck,
              },
            ]
          : []),
        ...(gymCtx.permissions.isAdmin
          ? [
              {
                href: gymCtx.gymPath('/admin'),
                label: 'Painel Admin',
                desc: 'Gestão da academia',
                icon: Shield,
              },
            ]
          : []),
        ...(gymCtx.permissions.isPersonal
          ? [
              {
                href: gymCtx.gymPath('/trainer'),
                label: 'Área do Personal',
                desc: 'Meus alunos e fichas',
                icon: ClipboardList,
              },
            ]
          : []),
      ]
    : []

  return (
    <>
      <header className="h-18 border-b border-border bg-background/85 backdrop-blur-xl sticky top-0 z-30 transition-colors">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-full flex justify-between items-center gap-2 sm:gap-3">
          {/* Logo / Brand da Academia */}
          <Link
            href={resolveStudentHref('/')}
            className="flex items-center gap-2 group shrink-0 min-w-0"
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
              <span className="font-heading font-bold text-base sm:text-xl tracking-tight text-text-primary truncate max-w-[120px] sm:max-w-[170px]">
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
                  className={`px-3 py-1.5 rounded-full flex items-center gap-1.5 transition-all duration-200 ${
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
            {/* Menu único de gestão (Super Admin / Admin / Personal) */}
            {managementLinks.length > 0 && (
              <div className="relative" ref={roleMenuRef}>
                <button
                  type="button"
                  onClick={() => setRoleMenuOpen((prev) => !prev)}
                  aria-expanded={roleMenuOpen}
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-accent/15 border border-accent/30 text-accent text-xs font-bold hover:bg-accent/25 transition cursor-pointer"
                  title="Alternar painel de gestão"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Painéis</span>
                  <ChevronDown
                    className={`w-3 h-3 transition-transform ${
                      roleMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {roleMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-border bg-surface shadow-xl p-1.5 z-50 animate-fade-in-up">
                    {managementLinks.map((item) => {
                      const Icon = item.icon
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setRoleMenuOpen(false)}
                          className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-background/80 transition"
                        >
                          <div className="w-8 h-8 rounded-lg bg-accent/15 text-accent flex items-center justify-center shrink-0">
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-text-primary truncate">
                              {item.label}
                            </p>
                            <p className="text-[11px] text-text-secondary truncate">
                              {item.desc}
                            </p>
                          </div>
                        </Link>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-accent text-[#030407] font-black text-xs shadow-neon hover:brightness-110 active:scale-95 transition-all cursor-pointer"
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