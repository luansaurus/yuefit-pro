'use client'

import { useState, useRef, useEffect, useMemo } from 'react'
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

type FallbackContext = {
  isSuperAdmin: boolean
  isAdmin: boolean
  isPersonal: boolean
  gymSlug: string | null
  gymName: string | null
}

export default function Header() {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])
  const gymCtx = useOptionalGym()

  const [menuOpen, setMenuOpen] = useState(false)
  const [weightModalOpen, setWeightModalOpen] = useState(false)
  const [roleMenuOpen, setRoleMenuOpen] = useState(false)
  const [fallbackCtx, setFallbackCtx] = useState<FallbackContext | null>(null)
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

  // Fallback para rotas fora de /[slug]/... (ex.: /super-admin)
  useEffect(() => {
    if (gymCtx) return
    let active = true

    async function loadFallbackContext() {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user || !active) return

      const { data: userRow } = await supabase
        .from('users')
        .select('is_super_admin, last_gym_id')
        .eq('id', user.id)
        .maybeSingle()

      if (!active || !userRow) return

      const isSuperAdmin = Boolean(userRow.is_super_admin)
      let gymId = userRow.last_gym_id
      let gymSlug: string | null = null
      let gymName: string | null = null
      let isAdmin = isSuperAdmin
      let isPersonal = isSuperAdmin

      if (gymId) {
        const { data: gymRow } = await supabase
          .from('gyms')
          .select('id, slug, name')
          .eq('id', gymId)
          .maybeSingle()

        if (gymRow) {
          gymSlug = gymRow.slug
          gymName = gymRow.name
        } else {
          gymId = null
        }
      }

      if (!gymId) {
        const { data: membership } = await supabase
          .from('gym_members')
          .select('gym_id, is_admin, is_personal')
          .eq('user_id', user.id)
          .eq('status', 'active')
          .limit(1)
          .maybeSingle()

        if (membership) {
          gymId = membership.gym_id
          isAdmin = isSuperAdmin || membership.is_admin
          isPersonal = isSuperAdmin || membership.is_personal

          const { data: gymRow } = await supabase
            .from('gyms')
            .select('slug, name')
            .eq('id', gymId)
            .maybeSingle()

          if (gymRow) {
            gymSlug = gymRow.slug
            gymName = gymRow.name
          }
        } else if (isSuperAdmin) {
          const { data: firstGym } = await supabase
            .from('gyms')
            .select('slug, name')
            .eq('is_active', true)
            .order('created_at', { ascending: true })
            .limit(1)
            .maybeSingle()

          if (firstGym) {
            gymSlug = firstGym.slug
            gymName = firstGym.name
          }
        }
      } else if (!isSuperAdmin) {
        const { data: membership } = await supabase
          .from('gym_members')
          .select('is_admin, is_personal')
          .eq('user_id', user.id)
          .eq('gym_id', gymId)
          .eq('status', 'active')
          .maybeSingle()

        if (membership) {
          isAdmin = membership.is_admin
          isPersonal = membership.is_personal
        }
      }

      if (!active) return
      setFallbackCtx({
        isSuperAdmin,
        isAdmin,
        isPersonal,
        gymSlug,
        gymName,
      })
    }

    loadFallbackContext()
    return () => {
      active = false
    }
  }, [gymCtx, supabase])

  const effectiveSlug = gymCtx?.gym.slug ?? fallbackCtx?.gymSlug ?? null
  const effectiveGymName = gymCtx?.gym.name ?? fallbackCtx?.gymName ?? null

  const permissions = gymCtx
    ? gymCtx.permissions
    : {
        isSuperAdmin: fallbackCtx?.isSuperAdmin ?? false,
        isAdmin: fallbackCtx?.isAdmin ?? false,
        isPersonal: fallbackCtx?.isPersonal ?? false,
      }

  const buildGymPath = (subPath: string) => {
    const clean = subPath.startsWith('/') ? subPath : `/${subPath}`
    if (gymCtx) return gymCtx.gymPath(clean)
    return effectiveSlug ? `/${effectiveSlug}${clean}` : clean
  }

  const resolveStudentHref = (href: string) => {
    const target = `/student${href === '/' ? '' : href}`
    if (gymCtx) return gymCtx.gymPath(target)
    return effectiveSlug ? `/${effectiveSlug}${target}` : '/super-admin'
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push(effectiveSlug ? `/${effectiveSlug}/login` : '/demo/login')
    router.refresh()
  }

  const handleOpenWeightModal = () => {
    setMenuOpen(false)
    setWeightModalOpen(true)
  }

  // Monta lista de painéis disponíveis conforme as permissões (funciona com ou sem GymContext)
  const managementLinks = [
    ...(permissions.isSuperAdmin
      ? [
          {
            href: '/super-admin',
            label: 'Super Admin',
            desc: 'Controle global do SaaS',
            icon: ShieldCheck,
          },
        ]
      : []),
    ...(permissions.isAdmin && effectiveSlug
      ? [
          {
            href: buildGymPath('/admin'),
            label: 'Painel Admin',
            desc: effectiveGymName ? `Gestão — ${effectiveGymName}` : 'Gestão da academia',
            icon: Shield,
          },
        ]
      : []),
    ...(permissions.isPersonal && effectiveSlug
      ? [
          {
            href: buildGymPath('/trainer'),
            label: 'Área do Personal',
            desc: 'Meus alunos e fichas',
            icon: ClipboardList,
          },
        ]
      : []),
  ]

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
                  <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-border bg-surface shadow-xl p-1.5 z-50 animate-fade-in-up">
                    {managementLinks.map((item) => {
                      const Icon = item.icon
                      const isCurrent =
                        pathname === item.href ||
                        (item.href !== '/super-admin' && pathname.startsWith(`${item.href}/`))

                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setRoleMenuOpen(false)}
                          className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition ${
                            isCurrent
                              ? 'bg-accent/15 border border-accent/30'
                              : 'hover:bg-background/80'
                          }`}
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