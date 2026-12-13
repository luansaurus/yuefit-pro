'use client'

import { useState } from 'react'
import {
  Building2,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  KeyRound,
  Loader2,
  Lock,
  MailCheck,
  Pencil,
  Phone,
  Search,
  Square,
  Users,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/contexts/ToastContext'
import type { GymRow, MembershipRow, UserRow } from './types'

type RoleFilter = 'all' | 'admin' | 'personal' | 'student' | 'unlinked'

export default function MemberPermissionsList({
  gymId,
  gymSlug,
  gymName,
  users,
  memberships,
  allGyms,
  onEditUser,
  onMembershipUpdated,
}: {
  gymId: string
  gymSlug?: string
  gymName: string
  users: UserRow[]
  memberships: MembershipRow[]
  allGyms?: GymRow[]
  onEditUser?: (userId: string) => void
  onMembershipUpdated: (updated: MembershipRow) => void
}) {
  const supabase = createClient()
  const { user: currentUser } = useAuth()
  const toast = useToast()

  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all')
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null)
  const [savingUserId, setSavingUserId] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const currentUserIsSuperAdmin = Boolean(
    users.find((u) => u.id === currentUser?.id)?.is_super_admin
  )

  const getMembership = (userId: string) =>
    memberships.find((item) => item.gym_id === gymId && item.user_id === userId)

  async function toggleFlag(
    userId: string,
    field: 'is_admin' | 'is_personal' | 'is_student'
  ) {
    if (!gymId) return
    setSavingUserId(userId)

    const existing = getMembership(userId)

    const nextValues = {
      is_admin: existing ? existing.is_admin : false,
      is_personal: existing ? existing.is_personal : false,
      is_student: existing ? existing.is_student : true,
      [field]: existing ? !existing[field] : true,
    }

    if (nextValues.is_admin) {
      nextValues.is_personal = true
      nextValues.is_student = true
    } else if (nextValues.is_personal) {
      nextValues.is_student = true
    } else {
      nextValues.is_student = true
    }

    const derivedRole = nextValues.is_admin
      ? 'admin'
      : nextValues.is_personal
        ? 'trainer'
        : 'student'

    const { data, error } = await supabase
      .from('gym_members')
      .upsert(
        {
          gym_id: gymId,
          user_id: userId,
          role: derivedRole,
          status: 'active',
          ...nextValues,
        },
        { onConflict: 'gym_id,user_id' }
      )
      .select('id, gym_id, user_id, is_admin, is_personal, is_student, status')
      .single()

    setSavingUserId(null)

    if (error || !data) {
      toast.error(`Erro ao atualizar permissão: ${error?.message || ''}`)
      return
    }

    onMembershipUpdated(data)
    toast.success('Permissões atualizadas.')
  }

  async function handleAccountAction(
    email: string | null,
    action: 'resend_confirmation' | 'reset_password'
  ) {
    if (!email) {
      toast.error('Usuário sem e-mail cadastrado.')
      return
    }

    const key = `${email}-${action}`
    setActionLoading(key)

    const res = await fetch('/api/super-admin/users/actions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, email, slug: gymSlug || 'demo' }),
    })

    const data = await res.json()
    setActionLoading(null)

    if (!res.ok) {
      toast.error(data.error || 'Não foi possível enviar o e-mail.')
      return
    }

    toast.success(data.message)
  }

  const counts = {
    all: users.length,
    admin: users.filter((u) => getMembership(u.id)?.is_admin).length,
    personal: users.filter((u) => getMembership(u.id)?.is_personal).length,
    student: users.filter((u) => !u.is_super_admin && getMembership(u.id)?.is_student).length,
    unlinked: users.filter((u) => !getMembership(u.id)).length,
  }

  const filteredUsers = users.filter((u) => {
    const m = getMembership(u.id)

    if (roleFilter === 'admin' && !m?.is_admin) return false
    if (roleFilter === 'personal' && !m?.is_personal) return false
    if (roleFilter === 'student' && (u.is_super_admin || !m?.is_student)) return false
    if (roleFilter === 'unlinked' && m) return false

    const q = search.toLowerCase().trim()
    if (!q) return true
    return (
      u.name.toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q)
    )
  })

  const filterButtons: { id: RoleFilter; label: string }[] = [
    { id: 'all', label: `Todos (${counts.all})` },
    { id: 'admin', label: `Admins (${counts.admin})` },
    { id: 'personal', label: `Personais (${counts.personal})` },
    { id: 'student', label: `Alunos (${counts.student})` },
    ...(counts.unlinked > 0
      ? [{ id: 'unlinked' as const, label: `Sem vínculo (${counts.unlinked})` }]
      : []),
  ]

  return (
    <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-heading font-bold text-text-primary flex items-center gap-2">
            <Users className="w-5 h-5 text-accent" />
            Usuários — {gymName}
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Clique em um usuário para ver detalhes e academias vinculadas
          </p>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar usuário..."
            className="pl-9 pr-3 py-2 rounded-xl border border-border bg-background text-xs outline-none focus:border-accent w-full sm:w-52"
          />
        </div>
      </div>

      {/* Filtros por perfil */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {filterButtons.map((btn) => (
          <button
            key={btn.id}
            type="button"
            onClick={() => setRoleFilter(btn.id)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
              roleFilter === btn.id
                ? 'bg-accent text-[#030407] border-accent'
                : 'bg-background text-text-secondary border-border hover:border-white/25'
            }`}
          >
            {btn.label}
          </button>
        ))}
      </div>

      {filteredUsers.length === 0 ? (
        <p className="text-xs text-text-secondary text-center py-6">
          Nenhum usuário encontrado com esse filtro.
        </p>
      ) : (
        <div className="space-y-3">
          {filteredUsers.map((u) => {
            const m = getMembership(u.id)
            const isSaving = savingUserId === u.id
            const isSelf = u.id === currentUser?.id
            const isExpanded = expandedUserId === u.id
            const userLinks = memberships.filter((item) => item.user_id === u.id)

            return (
              <div
                key={u.id}
                className={`p-4 rounded-2xl border transition space-y-3 ${
                  isExpanded
                    ? 'border-accent/50 bg-background/90'
                    : 'border-border bg-background/60'
                }`}
              >
                {/* Status de confirmação de e-mail (checkbox acima) */}
                {u.email_confirmed !== undefined && (
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-border/40">
                    <span
                      className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${
                        u.email_confirmed ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {u.email_confirmed ? (
                        <CheckSquare className="w-3.5 h-3.5" />
                      ) : (
                        <Square className="w-3.5 h-3.5" />
                      )}
                      {u.email_confirmed
                        ? 'E-mail confirmado'
                        : 'Aguardando confirmação de e-mail'}
                    </span>

                    <span className="text-[11px] text-text-secondary">
                      {userLinks.length} academia(s)
                    </span>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  {/* Área clicável para expandir detalhes */}
                  <button
                    type="button"
                    onClick={() => setExpandedUserId(isExpanded ? null : u.id)}
                    className="min-w-0 flex items-center gap-2 text-left group cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                      

                        <div className="flex flex-wrap items-center gap-1.5">
  <p className="font-semibold text-sm truncate group-hover:text-accent transition">
    {u.name}
  </p>

  {u.is_super_admin ? (
    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-accent/20 text-accent">
      Super Admin
    </span>
  ) : m?.is_admin ? (
    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400">
      Admin
    </span>
  ) : m?.is_personal ? (
    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-400">
      Personal
    </span>
  ) : m?.is_student ? (
    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-white/10 text-text-secondary">
      Aluno
    </span>
  ) : null}
</div>
                      </div>
                      <p className="text-xs text-text-secondary truncate mt-0.5">
                        {u.email || 'Sem e-mail'}
                      </p>
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-accent shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-text-secondary shrink-0" />
                    )}
                  </button>

                  {/* Ações de conta: Editar + Confirmar + Senha */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {onEditUser && (
                      <button
                        type="button"
                        onClick={() => onEditUser(u.id)}
                        className="px-2.5 py-1.5 rounded-lg border border-accent/40 bg-accent/15 text-[11px] font-bold text-accent hover:bg-accent/25 transition flex items-center gap-1 cursor-pointer"
                        title="Editar usuário e vínculos"
                      >
                        <Pencil className="w-3 h-3" />
                        Editar
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={actionLoading === `${u.email}-resend_confirmation`}
                      onClick={() => handleAccountAction(u.email, 'resend_confirmation')}
                      className="px-2.5 py-1.5 rounded-lg border border-border bg-surface text-[11px] font-semibold text-text-secondary hover:text-text-primary hover:border-accent/50 transition flex items-center gap-1 cursor-pointer"
                      title="Reenviar e-mail de confirmação"
                    >
                      {actionLoading === `${u.email}-resend_confirmation` ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <MailCheck className="w-3 h-3 text-accent" />
                      )}
                      Confirmar
                    </button>

                    <button
                      type="button"
                      disabled={actionLoading === `${u.email}-reset_password`}
                      onClick={() => handleAccountAction(u.email, 'reset_password')}
                      className="px-2.5 py-1.5 rounded-lg border border-border bg-surface text-[11px] font-semibold text-text-secondary hover:text-text-primary hover:border-accent/50 transition flex items-center gap-1 cursor-pointer"
                      title="Enviar e-mail de redefinição de senha"
                    >
                      {actionLoading === `${u.email}-reset_password` ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <KeyRound className="w-3 h-3 text-accent" />
                      )}
                      Senha
                    </button>
                  </div>
                </div>

                {/* Conteúdo expandido: informações do usuário + academias vinculadas */}
                {isExpanded && (
                  <div className="pt-3 border-t border-border/60 space-y-3 animate-fade-in-up">
                    <div className="flex flex-wrap items-center gap-4 text-xs text-text-secondary">
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-accent" />
                        {u.phone || 'Sem WhatsApp cadastrado'}
                      </span>
                    </div>

                    {allGyms && (
                      <div className="space-y-1.5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                          <Building2 className="w-3 h-3 text-accent" />
                          Academias Vinculadas ({userLinks.length})
                        </p>

                        {userLinks.length === 0 ? (
                          <p className="text-xs text-text-secondary">
                            Nenhuma academia vinculada.
                          </p>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            {userLinks.map((link) => {
                              const gymObj = allGyms.find((g) => g.id === link.gym_id)
                              const roles = u.is_super_admin
                                ? 'Super Admin'
                                : [
                                    link.is_admin && 'Admin',
                                    link.is_personal && 'Personal',
                                    link.is_student && 'Aluno',
                                  ]
                                    .filter(Boolean)
                                    .join(' • ')

                              return (
                                <div
                                  key={link.id}
                                  className="px-3 py-1.5 rounded-xl border border-border bg-surface text-xs flex items-center gap-2"
                                >
                                  <span
                                    className="w-2 h-2 rounded-full shrink-0"
                                    style={{
                                      backgroundColor: gymObj?.primary_color || '#10b981',
                                    }}
                                  />
                                  <span className="font-semibold text-text-primary">
                                    {gymObj?.name || 'Academia'}
                                  </span>
                                  <span className="text-[10px] text-text-secondary">
                                    ({roles})
                                  </span>
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Pílulas de permissão na academia selecionada */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/60">
                  {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin text-accent" />}
                  {(
                    [
                      ['is_admin', 'Admin'],
                      ['is_personal', 'Personal'],
                      ['is_student', 'Aluno'],
                    ] as const
                  ).map(([field, label]) => {
                    const active = Boolean(m?.[field])
                    const isLockedSelfAdmin =
                      field === 'is_admin' && isSelf && active && !currentUserIsSuperAdmin
                    const isLockedByHierarchy =
                      (field === 'is_personal' && Boolean(m?.is_admin)) ||
                      (field === 'is_student' &&
                        (Boolean(m?.is_admin) || Boolean(m?.is_personal)))

                    const disabled =
                      !gymId || isSaving || isLockedSelfAdmin || isLockedByHierarchy

                    return (
                      <button
                        key={field}
                        type="button"
                        disabled={disabled}
                        onClick={() => toggleFlag(u.id, field)}
                        title={
                          isLockedSelfAdmin
                            ? 'Apenas o Super Admin pode remover seu cargo de Admin'
                            : undefined
                        }
                        className={`px-3 py-1 rounded-full text-xs font-semibold border transition flex items-center gap-1 ${
                          disabled ? 'opacity-80 cursor-not-allowed' : 'cursor-pointer'
                        } ${
                          active
                            ? 'bg-accent text-[#030407] border-accent'
                            : 'bg-surface text-text-secondary border-border hover:border-white/25'
                        }`}
                      >
                        {isLockedSelfAdmin ? (
                          <Lock className="w-3 h-3" />
                        ) : active ? (
                          <Check className="w-3 h-3 stroke-[3]" />
                        ) : null}
                        {label}
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}