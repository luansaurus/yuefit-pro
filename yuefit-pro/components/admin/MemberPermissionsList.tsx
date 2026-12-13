'use client'

import { useState } from 'react'
import { Check, KeyRound, Loader2, Lock, MailCheck, Search, Users } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/contexts/ToastContext'
import type { MembershipRow, UserRow } from './types'

export default function MemberPermissionsList({
  gymId,
  gymSlug,
  gymName,
  users,
  memberships,
  onMembershipUpdated,
}: {
  gymId: string
  gymSlug?: string
  gymName: string
  users: UserRow[]
  memberships: MembershipRow[]
  onMembershipUpdated: (updated: MembershipRow) => void
}) {
  const supabase = createClient()
  const { user: currentUser } = useAuth()
  const toast = useToast()

  const [search, setSearch] = useState('')
  const [savingUserId, setSavingUserId] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const currentUserIsSuperAdmin = Boolean(
    users.find((u) => u.id === currentUser?.id)?.is_super_admin
  )

  async function toggleFlag(
    userId: string,
    field: 'is_admin' | 'is_personal' | 'is_student'
  ) {
    if (!gymId) return
    setSavingUserId(userId)

    const existing = memberships.find(
      (m) => m.gym_id === gymId && m.user_id === userId
    )

    const nextValues = {
      is_admin: existing ? existing.is_admin : false,
      is_personal: existing ? existing.is_personal : false,
      is_student: existing ? existing.is_student : true,
      [field]: existing ? !existing[field] : true,
    }

    // Hierarquia automática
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

  const filteredUsers = users.filter((u) => {
    const q = search.toLowerCase().trim()
    if (!q) return true
    return u.name.toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q)
  })

  return (
    <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-heading font-bold text-text-primary flex items-center gap-2">
            <Users className="w-5 h-5 text-accent" />
            Usuários — {gymName}
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Permissões na academia, confirmação de conta e senha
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

      <div className="space-y-3">
        {filteredUsers.map((u) => {
          const m = memberships.find(
            (item) => item.gym_id === gymId && item.user_id === u.id
          )
          const isSaving = savingUserId === u.id
          const isSelf = u.id === currentUser?.id

          return (
            <div
              key={u.id}
              className="p-4 rounded-2xl border border-border bg-background/60 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-sm truncate">{u.name}</p>
                    {u.is_super_admin && (
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-accent/20 text-accent">
                        Super Admin
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-text-secondary truncate">
                    {u.email || 'Sem e-mail'}
                  </p>
                </div>

                {/* Ações de conta */}
                <div className="flex items-center gap-1.5 shrink-0">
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

              {/* Pílulas de permissão */}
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
                    (field === 'is_student' && (Boolean(m?.is_admin) || Boolean(m?.is_personal)))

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
    </section>
  )
}