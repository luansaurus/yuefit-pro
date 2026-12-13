'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Activity,
  BarChart3,
  Building2,
  CheckCircle2,
  ExternalLink,
  Power,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import type { GymRow, MembershipRow, UserRow } from '@/components/admin/types'
import GymIdentityForm from '@/components/admin/GymIdentityForm'
import CreateUserForm from '@/components/admin/CreateUserForm'
import MemberPermissionsList from '@/components/admin/MemberPermissionsList'
import CreateGymForm from './CreateGymForm'
import AnalyticsTab, { type AccessLogRow } from './AnalyticsTab'

type TabId = 'gyms' | 'users' | 'analytics'

const TABS: { id: TabId; label: string; icon: typeof Building2 }[] = [
  { id: 'gyms', label: 'Academias', icon: Building2 },
  { id: 'users', label: 'Usuários', icon: Users },
  { id: 'analytics', label: 'Analítico', icon: BarChart3 },
]

export default function SuperAdminDashboard({
  initialGyms,
  initialUsers,
  initialMemberships,
  initialLogs,
}: {
  initialGyms: GymRow[]
  initialUsers: UserRow[]
  initialMemberships: MembershipRow[]
  initialLogs: AccessLogRow[]
}) {
  const supabase = createClient()
  const toast = useToast()

  const [activeTab, setActiveTab] = useState<TabId>('gyms')
  const [gyms, setGyms] = useState<GymRow[]>(initialGyms)
  const [users, setUsers] = useState<UserRow[]>(initialUsers)
  const [memberships, setMemberships] = useState<MembershipRow[]>(initialMemberships)
  const [selectedGymId, setSelectedGymId] = useState<string>(initialGyms[0]?.id || '')

  const selectedGym = gyms.find((g) => g.id === selectedGymId)
  const activeGymsCount = gyms.filter((g) => g.is_active).length

  async function toggleGymActive(gym: GymRow) {
    const nextActive = !gym.is_active
    const { error } = await supabase
      .from('gyms')
      .update({ is_active: nextActive })
      .eq('id', gym.id)

    if (error) {
      toast.error('Erro ao atualizar status da academia.')
      return
    }

    setGyms((prev) =>
      prev.map((g) => (g.id === gym.id ? { ...g, is_active: nextActive } : g))
    )
    toast.success(nextActive ? 'Academia ativada.' : 'Academia desativada.')
  }

  return (
    <div className="min-h-screen pb-16 bg-background text-text-primary">
      <main className="max-w-2xl mx-auto px-5 pt-6 space-y-5">
        {/* Hero Card (mesma estética do ProfileHero) */}
        <section className="rounded-[2rem] bg-surface border border-border overflow-hidden animate-fade-in-up">
          <div className="relative bg-secondary/90 px-6 pt-6 pb-7 overflow-hidden">
            <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-accent/20 blur-3xl pointer-events-none" />

            <div className="relative z-10 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-white/75 mb-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-accent" />
                  YueFit Pro • Controle Global
                </span>
                <h1 className="font-display-dramatic text-3xl sm:text-4xl text-white truncate">
                  Super Admin
                </h1>
              </div>

              <Link
                href={`/${selectedGym?.slug || 'demo'}`}
                className="shrink-0 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 transition"
              >
                <span className="hidden sm:inline">Abrir</span>
                {selectedGym?.name || 'Demo'}
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* KPIs integrados */}
          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 divide-x divide-border bg-surface">
            <div className="p-4 flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-accent" />
                Academias
              </span>
              <span className="metric-numeral text-2xl text-text-primary">
                {gyms.length}
              </span>
            </div>

            <div className="p-4 flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-accent" />
                Ativas
              </span>
              <span className="metric-numeral text-2xl text-text-primary">
                {activeGymsCount}
              </span>
            </div>

            <div className="p-4 flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-accent" />
                Usuários
              </span>
              <span className="metric-numeral text-2xl text-text-primary">
                {users.length}
              </span>
            </div>

            <div className="p-4 flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-accent" />
                Acessos
              </span>
              <span className="metric-numeral text-2xl text-text-primary">
                {initialLogs.length}
              </span>
            </div>
          </div>
        </section>

        {/* Seletor de Abas em Pílulas (igual ProfileTabs) */}
        <div
          role="tablist"
          aria-label="Seções do Super Admin"
          className="grid grid-cols-3 gap-1.5 p-1.5 rounded-full bg-surface border border-border"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id

            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2.5 px-3 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  isActive
                    ? 'bg-accent text-[#030407] shadow-neon'
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover/70'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            )
          })}
        </div>

        {/* Seletor rápido de academia ativa (visível em Academias e Usuários) */}
        {activeTab !== 'analytics' && gyms.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {gyms.map((gym) => (
              <button
                key={gym.id}
                type="button"
                onClick={() => setSelectedGymId(gym.id)}
                className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-semibold border transition flex items-center gap-2 cursor-pointer ${
                  gym.id === selectedGymId
                    ? 'border-accent bg-accent/15 text-text-primary'
                    : 'border-border bg-surface text-text-secondary hover:border-white/20'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: gym.primary_color || '#10b981' }}
                />
                {gym.name}
              </button>
            ))}
          </div>
        )}

        {/* ABA 1: ACADEMIAS */}
        {activeTab === 'gyms' && (
          <div className="space-y-5 animate-fade-in-up">
            {selectedGym && (
              <GymIdentityForm
                gym={selectedGym}
                onUpdated={(updated) =>
                  setGyms((prev) => prev.map((g) => (g.id === updated.id ? updated : g)))
                }
              />
            )}

            <CreateGymForm
              onCreated={(newGym) => {
                setGyms((prev) => [newGym, ...prev])
                setSelectedGymId(newGym.id)
              }}
            />

            <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-3">
              <h2 className="text-lg font-heading font-bold text-text-primary flex items-center gap-2">
                <Building2 className="w-5 h-5 text-accent" />
                Todas as Academias
              </h2>

              <div className="space-y-2">
                {gyms.map((gym) => (
                  <div
                    key={gym.id}
                    onClick={() => setSelectedGymId(gym.id)}
                    className={`p-3.5 rounded-2xl border transition cursor-pointer flex items-center justify-between gap-3 ${
                      gym.id === selectedGymId
                        ? 'border-accent bg-accent/10'
                        : 'border-border bg-background/60'
                    }`}
                  >
                    <div className="min-w-0 flex items-center gap-3">
                      {gym.logo_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={gym.logo_url}
                          alt={gym.name}
                          className="w-9 h-9 rounded-xl object-cover shrink-0 border border-border"
                        />
                      ) : (
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0"
                          style={{ backgroundColor: gym.primary_color || '#10b981' }}
                        />
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold text-sm truncate">{gym.name}</p>
                        <p className="text-xs text-text-secondary truncate">/{gym.slug}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <Link
                        href={`/${gym.slug}`}
                        onClick={(e) => e.stopPropagation()}
                        className="p-2 rounded-lg hover:bg-white/10 text-text-secondary hover:text-text-primary"
                        title="Abrir academia"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          toggleGymActive(gym)
                        }}
                        className={`p-2 rounded-lg transition cursor-pointer ${
                          gym.is_active
                            ? 'text-emerald-400 hover:bg-emerald-500/10'
                            : 'text-red-400 hover:bg-red-500/10'
                        }`}
                        title={gym.is_active ? 'Desativar' : 'Ativar'}
                      >
                        <Power className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* ABA 2: USUÁRIOS */}
        {activeTab === 'users' && (
          <div className="space-y-5 animate-fade-in-up">
            <CreateUserForm
              gymId={selectedGymId || null}
              gymName={selectedGym?.name}
              onCreated={(newUser, newMembership) => {
                setUsers((prev) => [newUser, ...prev])
                if (newMembership) setMemberships((prev) => [...prev, newMembership])
              }}
            />

            {selectedGym && (
              <MemberPermissionsList
                gymId={selectedGym.id}
                gymSlug={selectedGym.slug}
                gymName={selectedGym.name}
                users={users}
                memberships={memberships}
                onMembershipUpdated={(updated) =>
                  setMemberships((prev) => {
                    const idx = prev.findIndex(
                      (m) => m.gym_id === updated.gym_id && m.user_id === updated.user_id
                    )
                    if (idx >= 0) {
                      const copy = [...prev]
                      copy[idx] = updated
                      return copy
                    }
                    return [...prev, updated]
                  })
                }
              />
            )}
          </div>
        )}

        {/* ABA 3: ANALÍTICO */}
        {activeTab === 'analytics' && (
          <div className="animate-fade-in-up">
            <AnalyticsTab logs={initialLogs} />
          </div>
        )}
      </main>
    </div>
  )
}