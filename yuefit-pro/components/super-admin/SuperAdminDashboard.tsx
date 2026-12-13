'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Activity,
  BarChart3,
  Building2,
  CheckCircle2,
  ExternalLink,
  Pencil,
  Plus,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react'
import type { GymRow, MembershipRow, UserRow } from '@/components/admin/types'
import CreateUserForm from '@/components/admin/CreateUserForm'
import MemberPermissionsList from '@/components/admin/MemberPermissionsList'
import CreateGymForm from './CreateGymForm'
import EditGymForm from './EditGymForm'
import EditUserPanel from './EditUserPanel'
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
  const [activeTab, setActiveTab] = useState<TabId>('gyms')
  const [gymMode, setGymMode] = useState<'edit' | 'create'>('edit')
  const [userMode, setUserMode] = useState<'manage' | 'create'>('manage')

  const [gyms, setGyms] = useState<GymRow[]>(initialGyms)
  const [users, setUsers] = useState<UserRow[]>(initialUsers)
  const [memberships, setMemberships] = useState<MembershipRow[]>(initialMemberships)
  const [selectedGymId, setSelectedGymId] = useState<string>(initialGyms[0]?.id || '')
  const [editingUserId, setEditingUserId] = useState<string | null>(null)

  const selectedGym = gyms.find((g) => g.id === selectedGymId)
  const editingUser = users.find((u) => u.id === editingUserId) || null
  const activeGymsCount = gyms.filter((g) => g.is_active).length

  function upsertMembershipState(updated: MembershipRow) {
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

  return (
    <div className="min-h-screen pb-16 bg-background text-text-primary">
      <main className="max-w-2xl mx-auto px-5 pt-6 space-y-5">
        {/* Hero Card */}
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

          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 divide-x divide-border bg-surface">
            <div className="p-4 flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-accent" />
                Academias
              </span>
              <span className="metric-numeral text-2xl text-text-primary">{gyms.length}</span>
            </div>

            <div className="p-4 flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-accent" />
                Ativas
              </span>
              <span className="metric-numeral text-2xl text-text-primary">{activeGymsCount}</span>
            </div>

            <div className="p-4 flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-accent" />
                Usuários
              </span>
              <span className="metric-numeral text-2xl text-text-primary">{users.length}</span>
            </div>

            <div className="p-4 flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-accent" />
                Acessos
              </span>
              <span className="metric-numeral text-2xl text-text-primary">{initialLogs.length}</span>
            </div>
          </div>
        </section>

        {/* Abas principais */}
        <div
          role="tablist"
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

        {/* ABA 1: ACADEMIAS (Editar vs Criar Nova) */}
        {activeTab === 'gyms' && (
          <div className="space-y-5 animate-fade-in-up">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {gyms.map((gym) => (
                  <button
                    key={gym.id}
                    type="button"
                    onClick={() => {
                      setSelectedGymId(gym.id)
                      setGymMode('edit')
                    }}
                    className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-semibold border transition flex items-center gap-2 cursor-pointer ${
                      gym.id === selectedGymId && gymMode === 'edit'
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

              <button
                type="button"
                onClick={() => setGymMode(gymMode === 'create' ? 'edit' : 'create')}
                className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-bold border flex items-center gap-1.5 transition cursor-pointer ${
                  gymMode === 'create'
                    ? 'bg-accent text-[#030407] border-accent'
                    : 'bg-surface border-border text-text-primary hover:border-accent'
                }`}
              >
                {gymMode === 'create' ? (
                  <>
                    <Pencil className="w-3.5 h-3.5" />
                    Editar
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" />
                    Nova
                  </>
                )}
              </button>
            </div>

            {gymMode === 'create' ? (
              <CreateGymForm
                users={users}
                onCreated={(newGym, ownerMembership) => {
                  setGyms((prev) => [newGym, ...prev])
                  if (ownerMembership) upsertMembershipState(ownerMembership)
                  setSelectedGymId(newGym.id)
                  setGymMode('edit')
                }}
              />
            ) : selectedGym ? (
              <EditGymForm
                gym={selectedGym}
                users={users}
                onUpdated={(updated) =>
                  setGyms((prev) => prev.map((g) => (g.id === updated.id ? updated : g)))
                }
                onOwnerMembershipUpdated={upsertMembershipState}
              />
            ) : null}
          </div>
        )}

        {/* ABA 2: USUÁRIOS (Gerenciar/Editar vs Criar Novo) */}
        {activeTab === 'users' && (
          <div className="space-y-5 animate-fade-in-up">
            <div className="flex items-center justify-between gap-2">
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

              <button
                type="button"
                onClick={() => {
                  setEditingUserId(null)
                  setUserMode(userMode === 'create' ? 'manage' : 'create')
                }}
                className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-bold border flex items-center gap-1.5 transition cursor-pointer ${
                  userMode === 'create'
                    ? 'bg-accent text-[#030407] border-accent'
                    : 'bg-surface border-border text-text-primary hover:border-accent'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                {userMode === 'create' ? 'Voltar' : 'Novo'}
              </button>
            </div>

            {userMode === 'create' ? (
              <CreateUserForm
                gymId={selectedGymId || null}
                gymName={selectedGym?.name}
                onCreated={(newUser, newMembership) => {
                  setUsers((prev) =>
                    prev.some((u) => u.id === newUser.id) ? prev : [newUser, ...prev]
                  )
                  if (newMembership) upsertMembershipState(newMembership)
                  setUserMode('manage')
                }}
              />
            ) : (
              <>
                {editingUser && (
                  <EditUserPanel
                    user={editingUser}
                    gyms={gyms}
                    memberships={memberships}
                    onClose={() => setEditingUserId(null)}
                    onUserUpdated={(updated) =>
                      setUsers((prev) =>
                        prev.map((u) => (u.id === updated.id ? updated : u))
                      )
                    }
                    onMembershipUpserted={upsertMembershipState}
                    onMembershipDeleted={(membershipId) =>
                      setMemberships((prev) => prev.filter((m) => m.id !== membershipId))
                    }
                  />
                )}

                {/* Seletor rápido para editar qualquer usuário */}
                <section className="rounded-[2rem] bg-surface border border-border p-4 flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-text-secondary">
                    Editar dados e vínculos de um usuário:
                  </span>
                  <select
                    value={editingUserId || ''}
                    onChange={(e) => setEditingUserId(e.target.value || null)}
                    className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs outline-none focus:border-accent max-w-[220px]"
                  >
                    <option value="">Selecionar usuário...</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </section>

                {selectedGym && (
                  <MemberPermissionsList
                    gymId={selectedGym.id}
                    gymSlug={selectedGym.slug}
                    gymName={selectedGym.name}
                    users={users}
                    memberships={memberships}
                    onMembershipUpdated={upsertMembershipState}
                  />
                )}
              </>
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