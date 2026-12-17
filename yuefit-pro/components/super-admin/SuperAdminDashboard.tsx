'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  Building2,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Loader2,
  Pencil,
  Plus,
  Power,
  Search,
  Shield,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import type { GymRow, MembershipRow, UserRow } from '@/components/admin/types'
import CreateUserForm from '@/components/admin/CreateUserForm'
import CrudFormModal from '@/components/ui/CrudFormModal'
import CreateGymForm from './CreateGymForm'
import EditGymForm from './EditGymForm'
import EditUserPanel from './EditUserPanel'
import Header from '../Header'

type TabId = 'gyms' | 'users'

const TABS: { id: TabId; label: string; icon: typeof Building2 }[] = [
  { id: 'gyms', label: 'Academias', icon: Building2 },
  { id: 'users', label: 'Usuários', icon: Users },
]

export default function SuperAdminDashboard({
  initialGyms,
  initialUsers,
  initialMemberships,
}: {
  initialGyms: GymRow[]
  initialUsers: UserRow[]
  initialMemberships: MembershipRow[]
  initialLogs?: unknown[]
}) {
  const supabase = createClient()
  const toast = useToast()

  const [activeTab, setActiveTab] = useState<TabId>('gyms')
  const [gymSearch, setGymSearch] = useState('')
  const [userSearch, setUserSearch] = useState('')

  const [gyms, setGyms] = useState<GymRow[]>(initialGyms)
  const [users, setUsers] = useState<UserRow[]>(initialUsers)
  const [memberships, setMemberships] =
    useState<MembershipRow[]>(initialMemberships)

  // Expansão de cards
  const [expandedGymId, setExpandedGymId] = useState<string | null>(null)
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null)

  // Modais
  const [isCreateGymModalOpen, setIsCreateGymModalOpen] = useState(false)
  const [editingGym, setEditingGym] = useState<GymRow | null>(null)
  const [isCreateUserModalOpen, setIsCreateUserModalOpen] = useState(false)
  const [editingUserId, setEditingUserId] = useState<string | null>(null)

  const [busyGymId, setBusyGymId] = useState<string | null>(null)

  const editingUser = users.find((u) => u.id === editingUserId) || null
  const activeGymsCount = gyms.filter((g) => g.is_active).length

  const filteredGyms = useMemo(() => {
    const q = gymSearch.toLowerCase().trim()
    if (!q) return gyms
    return gyms.filter(
      (g) =>
        g.name.toLowerCase().includes(q) || g.slug.toLowerCase().includes(q)
    )
  }, [gyms, gymSearch])

  const filteredUsers = useMemo(() => {
    const q = userSearch.toLowerCase().trim()
    if (!q) return users
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q)
    )
  }, [users, userSearch])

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

  async function handleToggleGymActive(gym: GymRow) {
    setBusyGymId(gym.id)
    const nextActive = !gym.is_active
    const { error } = await supabase
      .from('gyms')
      .update({ is_active: nextActive })
      .eq('id', gym.id)
    setBusyGymId(null)

    if (error) {
      toast.error('Erro ao atualizar status da academia.')
      return
    }

    setGyms((prev) =>
      prev.map((g) => (g.id === gym.id ? { ...g, is_active: nextActive } : g))
    )
    toast.success(nextActive ? 'Academia ativada!' : 'Academia inativada!')
  }

  return (
    <div className="min-h-screen pb-16 bg-background text-text-primary">
      <Header />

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

              {gyms[0] && (
                <Link
                  href={`/${gyms[0].slug}`}
                  className="shrink-0 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 transition"
                >
                  <span className="hidden sm:inline">Abrir</span>
                  {gyms[0].name}
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 divide-x divide-border bg-surface">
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
          </div>
        </section>

        {/* Abas principais */}
        <div
          role="tablist"
          className="grid grid-cols-2 gap-1.5 p-1.5 rounded-full bg-surface border border-border"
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

        {/* ABA 1: ACADEMIAS (Lista com busca + atalhos + expandir) */}
        {activeTab === 'gyms' && (
          <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4 animate-fade-in-up">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={gymSearch}
                  onChange={(e) => setGymSearch(e.target.value)}
                  placeholder="Pesquisar academia por nome ou slug..."
                  className="w-full pl-9 pr-3 py-2.5 rounded-full border border-border bg-background text-xs outline-none focus:border-accent"
                />
              </div>

              <button
                type="button"
                onClick={() => setIsCreateGymModalOpen(true)}
                className="shrink-0 px-4 py-2.5 rounded-full text-xs font-black bg-accent text-[#030407] shadow-neon hover:brightness-110 flex items-center gap-1.5 transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Nova
              </button>
            </div>

            {filteredGyms.length === 0 ? (
              <p className="text-xs text-text-secondary text-center py-8">
                Nenhuma academia encontrada.
              </p>
            ) : (
              <div className="space-y-2.5">
                {filteredGyms.map((gym) => {
                  const isExpanded = expandedGymId === gym.id
                  const isBusy = busyGymId === gym.id
                  const gymMembersCount = memberships.filter(
                    (m) => m.gym_id === gym.id
                  ).length
                  const settings = (gym.settings || {}) as Record<
                    string,
                    boolean
                  >

                  return (
                    <div
                      key={gym.id}
                      className={`rounded-2xl border bg-background/60 transition ${
                        gym.is_active
                          ? 'border-border'
                          : 'border-border/50 opacity-75'
                      }`}
                    >
                      <div className="p-4 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {gym.logo_url ? (
                            <img
                              src={gym.logo_url}
                              alt={gym.name}
                              className="w-10 h-10 rounded-xl object-cover border border-border shrink-0"
                            />
                          ) : (
                            <div
                              className="w-10 h-10 rounded-xl flex items-center justify-center text-xs font-black text-[#030407] shrink-0"
                              style={{
                                backgroundColor:
                                  gym.primary_color || '#10b981',
                              }}
                            >
                              {gym.name.slice(0, 2).toUpperCase()}
                            </div>
                          )}

                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="text-sm font-bold text-text-primary truncate">
                                {gym.name}
                              </p>
                              <span
                                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                                  gym.is_active
                                    ? 'bg-emerald-500/15 text-emerald-400'
                                    : 'bg-surface border border-border text-text-secondary'
                                }`}
                              >
                                {gym.is_active ? 'Ativa' : 'Inativa'}
                              </span>
                            </div>
                            <p className="text-[11px] text-text-secondary truncate mt-0.5">
                              /{gym.slug} • {gymMembersCount} membro(s)
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setEditingGym(gym)}
                            title="Editar academia"
                            className="p-2 rounded-xl border border-border bg-surface text-text-secondary hover:text-accent hover:border-accent/50 transition cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleGymActive(gym)}
                            title={
                              gym.is_active
                                ? 'Inativar academia'
                                : 'Ativar academia'
                            }
                            className={`p-2 rounded-xl border transition cursor-pointer disabled:opacity-50 ${
                              gym.is_active
                                ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
                                : 'border-border bg-surface text-text-secondary hover:text-text-primary'
                            }`}
                          >
                            {isBusy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Power className="w-3.5 h-3.5" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setExpandedGymId(isExpanded ? null : gym.id)
                            }
                            title="Ver detalhes"
                            className="p-2 rounded-xl border border-border bg-surface text-text-secondary hover:text-text-primary transition cursor-pointer"
                          >
                            <ChevronDown
                              className={`w-3.5 h-3.5 transition-transform ${
                                isExpanded ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="px-4 pb-4 pt-3 border-t border-border/50 space-y-2.5 text-xs">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface border border-border text-[11px]">
                              <span
                                className="w-2.5 h-2.5 rounded-full"
                                style={{
                                  backgroundColor:
                                    gym.primary_color || '#10b981',
                                }}
                              />
                              Cor primária: {gym.primary_color || 'Padrão'}
                            </span>

                            <span
                              className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                                settings.enable_financial !== false
                                  ? 'bg-emerald-500/15 text-emerald-400'
                                  : 'bg-surface border border-border text-text-secondary'
                              }`}
                            >
                              Financeiro:{' '}
                              {settings.enable_financial !== false
                                ? 'Ativo'
                                : 'Off'}
                            </span>

                            <span
                              className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                                settings.enable_ai_import
                                  ? 'bg-emerald-500/15 text-emerald-400'
                                  : 'bg-surface border border-border text-text-secondary'
                              }`}
                            >
                              IA Treinos:{' '}
                              {settings.enable_ai_import ? 'Ativo' : 'Off'}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 pt-1">
                            <Link
                              href={`/${gym.slug}/admin`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface border border-border hover:border-accent/50 text-[11px] font-bold text-text-primary transition"
                            >
                              Abrir Painel Admin
                              <ExternalLink className="w-3 h-3 text-accent" />
                            </Link>
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        )}

        {/* ABA 2: USUÁRIOS (Lista com busca + atalhos + expandir) */}
        {activeTab === 'users' && (
          <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4 animate-fade-in-up">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Pesquisar usuário por nome, e-mail ou telefone..."
                  className="w-full pl-9 pr-3 py-2.5 rounded-full border border-border bg-background text-xs outline-none focus:border-accent"
                />
              </div>

              <button
                type="button"
                onClick={() => setIsCreateUserModalOpen(true)}
                className="shrink-0 px-4 py-2.5 rounded-full text-xs font-black bg-accent text-[#030407] shadow-neon hover:brightness-110 flex items-center gap-1.5 transition cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Novo
              </button>
            </div>

            {filteredUsers.length === 0 ? (
              <p className="text-xs text-text-secondary text-center py-8">
                Nenhum usuário encontrado.
              </p>
            ) : (
              <div className="space-y-2.5">
                {filteredUsers.map((u) => {
                  const isExpanded = expandedUserId === u.id
                  const userMemberships = memberships.filter(
                    (m) => m.user_id === u.id
                  )

                  return (
                    <div
                      key={u.id}
                      className="rounded-2xl border border-border bg-background/60 transition"
                    >
                      <div className="p-4 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-bold text-text-primary truncate">
                              {u.name}
                            </p>
                            {u.is_super_admin && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-accent/15 text-accent">
                                <Shield className="w-3 h-3" />
                                Super Admin
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-text-secondary truncate mt-0.5">
                            {u.email || 'Sem e-mail'}
                            {u.phone ? ` • ${u.phone}` : ''}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setEditingUserId(u.id)}
                            title="Editar usuário e permissões"
                            className="p-2 rounded-xl border border-border bg-surface text-text-secondary hover:text-accent hover:border-accent/50 transition cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setExpandedUserId(isExpanded ? null : u.id)
                            }
                            title="Ver vínculos"
                            className="p-2 rounded-xl border border-border bg-surface text-text-secondary hover:text-text-primary transition cursor-pointer"
                          >
                            <ChevronDown
                              className={`w-3.5 h-3.5 transition-transform ${
                                isExpanded ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="px-4 pb-4 pt-3 border-t border-border/50 space-y-2 text-xs">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-text-secondary">
                            Academias vinculadas ({userMemberships.length})
                          </p>

                          {userMemberships.length === 0 ? (
                            <p className="text-text-secondary">
                              Sem vínculo com academias.
                            </p>
                          ) : (
                            <div className="space-y-1.5">
                              {userMemberships.map((m) => {
                                const gym = gyms.find((g) => g.id === m.gym_id)
                                const roles = [
                                  m.is_admin && 'Admin',
                                  m.is_personal && 'Personal',
                                  m.is_student && 'Aluno',
                                ].filter(Boolean)

                                return (
                                  <div
                                    key={m.id}
                                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-surface border border-border"
                                  >
                                    <span className="font-semibold text-text-primary truncate">
                                      {gym?.name || 'Academia'}
                                    </span>
                                    <span className="text-[11px] text-accent font-bold shrink-0">
                                      {roles.join(' • ') || 'Sem papel'}
                                    </span>
                                  </div>
                                )
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Modal: Nova Academia */}
      <CrudFormModal
        isOpen={isCreateGymModalOpen}
        title="Nova Academia"
        subtitle="Cadastre uma nova unidade e vincule o responsável"
        onClose={() => setIsCreateGymModalOpen(false)}
        maxWidthClass="max-w-xl"
      >
        <CreateGymForm
          users={users}
          onCreated={(newGym, ownerMembership) => {
            setGyms((prev) => [newGym, ...prev])
            if (ownerMembership) upsertMembershipState(ownerMembership)
            setIsCreateGymModalOpen(false)
          }}
        />
      </CrudFormModal>

      {/* Modal: Editar Academia */}
      <CrudFormModal
        isOpen={Boolean(editingGym)}
        title={editingGym ? `Editar • ${editingGym.name}` : 'Editar Academia'}
        subtitle="Atualize dados, logo, cores e módulos da unidade"
        onClose={() => setEditingGym(null)}
        maxWidthClass="max-w-xl"
      >
        {editingGym && (
          <EditGymForm
            gym={editingGym}
            users={users}
            onUpdated={(updated) => {
              setGyms((prev) =>
                prev.map((g) => (g.id === updated.id ? updated : g))
              )
              setEditingGym(null)
            }}
            onOwnerMembershipUpdated={upsertMembershipState}
          />
        )}
      </CrudFormModal>

      {/* Modal: Novo Usuário */}
      <CrudFormModal
        isOpen={isCreateUserModalOpen}
        title="Novo Usuário"
        subtitle="Cadastre nome, e-mail e acesso sem vincular planos ou valores"
        onClose={() => setIsCreateUserModalOpen(false)}
        maxWidthClass="max-w-xl"
      >
        <CreateUserForm
          gymId={null}
          gyms={gyms}
          onCreated={(newUser, newMembership) => {
            setUsers((prev) =>
              prev.some((u) => u.id === newUser.id)
                ? prev
                : [{ ...newUser, email_confirmed: true }, ...prev]
            )
            if (newMembership) upsertMembershipState(newMembership)
            setIsCreateUserModalOpen(false)
          }}
        />
      </CrudFormModal>

      {/* Modal: Editar Usuário */}
      <CrudFormModal
        isOpen={Boolean(editingUser)}
        title={editingUser ? `Editar • ${editingUser.name}` : 'Editar Usuário'}
        subtitle="Gerencie dados cadastrais e vínculos com academias"
        onClose={() => setEditingUserId(null)}
        maxWidthClass="max-w-xl"
      >
        {editingUser && (
          <EditUserPanel
            user={editingUser}
            gyms={gyms}
            memberships={memberships}
            onClose={() => setEditingUserId(null)}
            onUserUpdated={(updated) =>
              setUsers((prev) =>
                prev.map((u) =>
                  u.id === updated.id
                    ? { ...updated, email_confirmed: u.email_confirmed }
                    : u
                )
              )
            }
            onMembershipUpserted={upsertMembershipState}
            onMembershipDeleted={(membershipId) =>
              setMemberships((prev) =>
                prev.filter((m) => m.id !== membershipId)
              )
            }
          />
        )}
      </CrudFormModal>
    </div>
  )
}