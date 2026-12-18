'use client'

import { useState, useEffect } from 'react'
import {
  Building2,
  Check,
  Loader2,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  UserCog,
  UserX,
  UserCheck,
  X,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import ConfirmDeleteModal from '@/components/ui/ConfirmDeleteModal'
import {
  deleteSuperAdminUser,
  setSuperAdminUserActive,
} from '@/lib/super-admin/actions'
import type { GymRow, MembershipRow, UserRow } from '@/components/admin/types'

export default function EditUserPanel({
  user,
  gyms,
  memberships,
  onClose,
  onUserUpdated,
  onMembershipUpserted,
  onMembershipDeleted,
  onUserDeleted,
}: {
  user: UserRow
  gyms: GymRow[]
  memberships: MembershipRow[]
  onClose: () => void
  onUserUpdated: (updated: UserRow) => void
  onMembershipUpserted: (updated: MembershipRow) => void
  onMembershipDeleted: (membershipId: string) => void
  onUserDeleted: (userId: string) => void
}) {
  const supabase = createClient()
  const toast = useToast()

  const [name, setName] = useState(user.name)
  const [email, setEmail] = useState(user.email || '')
  const [phone, setPhone] = useState(user.phone || '')
  const [isSuperAdmin, setIsSuperAdmin] = useState(user.is_super_admin)
  const [savingUser, setSavingUser] = useState(false)

  const [gymToAdd, setGymToAdd] = useState('')
  const [busyGymId, setBusyGymId] = useState<string | null>(null)
  const [togglingActive, setTogglingActive] = useState(false)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const isInactive = user.status === false

  useEffect(() => {
    setName(user.name)
    setEmail(user.email || '')
    setPhone(user.phone || '')
    setIsSuperAdmin(user.is_super_admin)
  }, [user])

  const userMemberships = memberships.filter((m) => m.user_id === user.id)
  const linkedGymIds = new Set(userMemberships.map((m) => m.gym_id))
  const availableGyms = gyms.filter((g) => !linkedGymIds.has(g.id))

  async function handleSaveUser(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return

    setSavingUser(true)
    const res = await fetch('/api/super-admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: user.id,
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        isSuperAdmin,
      }),
    })

    const data = await res.json()
    setSavingUser(false)

    if (!res.ok) {
      toast.error(data.error || 'Erro ao atualizar usuário.')
      return
    }

    onUserUpdated(data.user)
    toast.success('Dados do usuário atualizados!')
  }

  async function handleAddGymLink() {
    if (!gymToAdd) return
    setBusyGymId(gymToAdd)

    const { data, error } = await supabase
      .from('gym_members')
      .upsert(
        {
          gym_id: gymToAdd,
          user_id: user.id,
          role: 'student',
          is_admin: false,
          is_personal: false,
          is_student: true,
          status: 'active',
        },
        { onConflict: 'gym_id,user_id' }
      )
      .select('id, gym_id, user_id, is_admin, is_personal, is_student, status')
      .single()

    setBusyGymId(null)

    if (error || !data) {
      toast.error('Erro ao vincular academia.')
      return
    }

    onMembershipUpserted(data)
    setGymToAdd('')
    toast.success('Vínculo adicionado!')
  }

  async function handleToggleRole(
    m: MembershipRow,
    field: 'is_admin' | 'is_personal' | 'is_student'
  ) {
    setBusyGymId(m.gym_id)

    const next = {
      is_admin: m.is_admin,
      is_personal: m.is_personal,
      is_student: m.is_student,
      [field]: !m[field],
    }

    if (next.is_admin) {
      next.is_personal = true
      next.is_student = true
    } else if (next.is_personal) {
      next.is_student = true
    } else {
      next.is_student = true
    }

    const derivedRole = next.is_admin ? 'admin' : next.is_personal ? 'trainer' : 'student'

    const { data, error } = await supabase
      .from('gym_members')
      .update({ ...next, role: derivedRole })
      .eq('id', m.id)
      .select('id, gym_id, user_id, is_admin, is_personal, is_student, status')
      .single()

    setBusyGymId(null)

    if (error || !data) {
      toast.error(`Erro ao atualizar cargo: ${error?.message || ''}`)
      return
    }

    onMembershipUpserted(data)
    toast.success('Vínculo atualizado.')
  }

  async function handleRemoveLink(m: MembershipRow) {
    setBusyGymId(m.gym_id)
    const { error } = await supabase.from('gym_members').delete().eq('id', m.id)
    setBusyGymId(null)

    if (error) {
      toast.error(`Erro ao remover vínculo: ${error.message}`)
      return
    }

    onMembershipDeleted(m.id)
    toast.success('Vínculo removido.')
  }

  async function handleToggleActive() {
    setTogglingActive(true)
    const res = await setSuperAdminUserActive(user.id, isInactive)
    setTogglingActive(false)

    if (!res.ok) {
      toast.error(res.error)
      return
    }

    onUserUpdated({ ...user, status: isInactive })
    toast.success(isInactive ? 'Usuário reativado.' : 'Usuário inativado: não consegue mais entrar.')
  }

  async function handleDeleteUser() {
    setDeleting(true)
    const res = await deleteSuperAdminUser(user.id)
    setDeleting(false)

    if (!res.ok) {
      toast.error(res.error)
      return
    }

    setConfirmDeleteOpen(false)
    onUserDeleted(user.id)
    toast.success('Usuário excluído.')
  }

  return (
    <section className="rounded-[2rem] bg-surface border border-accent/40 p-5 sm:p-6 space-y-6 animate-fade-in-up">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-heading font-bold text-text-primary flex items-center gap-2">
            <UserCog className="w-5 h-5 text-accent" />
            Editar Usuário
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Dados cadastrais e vínculos em todas as academias
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="p-2 rounded-full border border-border hover:border-white/25 text-text-secondary hover:text-text-primary cursor-pointer"
          title="Fechar edição"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Formulário de dados do usuário */}
      <form onSubmit={handleSaveUser} className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
              Nome completo
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent"
            />
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
              E-mail
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
              WhatsApp
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(00) 90000-0000"
              className="mt-1 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent"
            />
          </div>

          <button
            type="button"
            onClick={() => setIsSuperAdmin((prev) => !prev)}
            className={`h-[42px] px-4 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
              isSuperAdmin
                ? 'bg-accent/15 border-accent text-accent'
                : 'bg-background border-border text-text-secondary'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            {isSuperAdmin ? 'Super Admin Ativo' : 'Tornar Super Admin'}
          </button>
        </div>

        <button
          type="submit"
          disabled={savingUser}
          className="w-full py-2.5 rounded-full bg-accent text-[#030407] font-bold text-sm flex items-center justify-center gap-2 hover:brightness-110 transition disabled:opacity-50 cursor-pointer"
        >
          {savingUser ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Salvar Dados do Usuário
        </button>
      </form>

      {/* Vínculos com Academias */}
      <div className="pt-5 border-t border-border space-y-3">
        <h3 className="text-sm font-heading font-bold flex items-center gap-2">
          <Building2 className="w-4 h-4 text-accent" />
          Vínculos com Academias ({userMemberships.length})
        </h3>

        {availableGyms.length > 0 && (
          <div className="flex gap-2">
            <select
              value={gymToAdd}
              onChange={(e) => setGymToAdd(e.target.value)}
              className="flex-1 rounded-xl border border-border bg-background px-3 py-2 text-xs outline-none focus:border-accent"
            >
              <option value="">Adicionar vínculo em outra academia...</option>
              {availableGyms.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name} (/{g.slug})
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={!gymToAdd || busyGymId === gymToAdd}
              onClick={handleAddGymLink}
              className="px-4 py-2 rounded-xl bg-accent text-[#030407] text-xs font-bold flex items-center gap-1 disabled:opacity-50 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Vincular
            </button>
          </div>
        )}

        <div className="space-y-2.5">
          {userMemberships.map((m) => {
            const g = gyms.find((item) => item.id === m.gym_id)
            const isBusy = busyGymId === m.gym_id

            return (
              <div
                key={m.id}
                className="p-3.5 rounded-2xl border border-border bg-background/60 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{g?.name || 'Academia'}</p>
                    <p className="text-[11px] text-text-secondary">/{g?.slug}</p>
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleRemoveLink(m)}
                    className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/10 transition cursor-pointer"
                    title="Remover vínculo desta academia"
                  >
                    {isBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['is_admin', 'Admin'],
                      ['is_personal', 'Personal'],
                      ['is_student', 'Aluno'],
                    ] as const
                  ).map(([field, label]) => {
                    const active = m[field]
                    return (
                      <button
                        key={field}
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleRole(m, field)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition flex items-center gap-1 cursor-pointer ${
                          active
                            ? 'bg-accent text-[#030407] border-accent'
                            : 'bg-surface text-text-secondary border-border'
                        }`}
                      >
                        {active && <Check className="w-3 h-3 stroke-[3]" />}
                        {label}
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Zona de risco */}
      {!user.is_super_admin && (
        <div className="pt-5 border-t border-border space-y-3">
          <h3 className="text-sm font-heading font-bold text-red-400">Zona de risco</h3>

          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              onClick={handleToggleActive}
              disabled={togglingActive}
              className="flex-1 py-2.5 rounded-full border border-border bg-background text-xs font-bold flex items-center justify-center gap-2 hover:border-accent/50 transition disabled:opacity-50 cursor-pointer"
            >
              {togglingActive ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isInactive ? (
                <UserCheck className="w-4 h-4 text-accent" />
              ) : (
                <UserX className="w-4 h-4" />
              )}
              {isInactive ? 'Reativar usuário' : 'Inativar usuário'}
            </button>

            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              className="flex-1 py-2.5 rounded-full border border-red-500/40 bg-red-500/10 text-red-400 text-xs font-bold flex items-center justify-center gap-2 hover:bg-red-500/20 transition cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Excluir definitivamente
            </button>
          </div>

          <p className="text-[11px] text-text-secondary">
            Inativar bloqueia o login e mantém todo o histórico (recomendado). Excluir apaga a conta e só funciona se o usuário não tiver dados vinculados.
          </p>
        </div>
      )}

      <ConfirmDeleteModal
        isOpen={confirmDeleteOpen}
        title="Excluir usuário"
        itemName={user.name}
        description="A conta será apagada definitivamente e essa ação não pode ser desfeita. Se houver contratos, cobranças ou treinos vinculados, a exclusão será recusada: nesse caso, inative o usuário."
        confirmLabel="Excluir definitivamente"
        isDeleting={deleting}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={handleDeleteUser}
      />
    </section>
  )
}