'use client'

import { useState, useEffect } from 'react'
import { Loader2, Pencil, Power, Save, Smartphone, UserCheck } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import GymLogoUpload from '@/components/admin/GymLogoUpload'
import type { GymRow, MembershipRow, UserRow } from '@/components/admin/types'

type GymWithSettings = GymRow & {
  settings?: Record<string, unknown> | null
}

function readStudentAppEnabled(gym: GymRow): boolean {
  const settings = (gym as GymWithSettings).settings
  return Boolean(settings?.enable_student_app)
}

export default function EditGymForm({
  gym,
  users,
  onUpdated,
  onOwnerMembershipUpdated,
}: {
  gym: GymRow
  users: UserRow[]
  onUpdated: (updated: GymRow) => void
  onOwnerMembershipUpdated: (membership: MembershipRow) => void
}) {
  const supabase = createClient()
  const toast = useToast()

  const [name, setName] = useState(gym.name)
  const [slug, setSlug] = useState(gym.slug)
  const [ownerId, setOwnerId] = useState(gym.owner_id || '')
  const [color, setColor] = useState(gym.primary_color || '#10b981')
  const [isActive, setIsActive] = useState(gym.is_active)
  const [enableStudentApp, setEnableStudentApp] = useState(() =>
    readStudentAppEnabled(gym)
  )
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setName(gym.name)
    setSlug(gym.slug)
    setOwnerId(gym.owner_id || '')
    setColor(gym.primary_color || '#10b981')
    setIsActive(gym.is_active)
    setEnableStudentApp(readStudentAppEnabled(gym))
  }, [gym])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !slug.trim()) return

    setSaving(true)

    const currentSettings = ((gym as GymWithSettings).settings || {}) as Record<
      string,
      unknown
    >

    const { data, error } = await supabase
      .from('gyms')
      .update({
        name: name.trim(),
        slug: slug.trim().toLowerCase(),
        owner_id: ownerId || null,
        primary_color: color,
        is_active: isActive,
        settings: {
          ...currentSettings,
          enable_student_app: enableStudentApp,
        },
      })
      .eq('id', gym.id)
      .select()
      .single()

    if (error || !data) {
      setSaving(false)
      toast.error(`Erro ao atualizar academia: ${error?.message || ''}`)
      return
    }

    // Se definiu um responsável, garante vínculo como Admin
    if (ownerId) {
      const { data: mData } = await supabase
        .from('gym_members')
        .upsert(
          {
            gym_id: gym.id,
            user_id: ownerId,
            role: 'admin',
            is_admin: true,
            is_personal: true,
            is_student: true,
            status: 'active',
          },
          { onConflict: 'gym_id,user_id' }
        )
        .select('id, gym_id, user_id, is_admin, is_personal, is_student, status')
        .single()

      if (mData) onOwnerMembershipUpdated(mData)
    }

    setSaving(false)
    onUpdated(data)
    toast.success('Academia atualizada com sucesso!')
  }

  return (
    <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-heading font-bold text-text-primary flex items-center gap-2">
            <Pencil className="w-4 h-4 text-accent" />
            Editar Academia
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Alterando dados de <strong>{gym.name}</strong>
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsActive((prev) => !prev)}
          className={`px-3 py-1.5 rounded-full text-xs font-bold border flex items-center gap-1.5 transition cursor-pointer ${
            isActive
              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
              : 'bg-red-500/15 border-red-500/30 text-red-400'
          }`}
        >
          <Power className="w-3.5 h-3.5" />
          {isActive ? 'Ativa' : 'Inativa'}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center gap-4">
          <GymLogoUpload
            gymId={gym.id}
            gymName={gym.name}
            initialLogoUrl={gym.logo_url}
            onUploaded={(newUrl) => onUpdated({ ...gym, logo_url: newUrl })}
          />

          <div className="flex-1 space-y-3 min-w-0">
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                Nome da Academia
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent"
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="col-span-2">
                <label className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                  Slug (URL)
                </label>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                  Cor
                </label>
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="mt-1 w-full h-[42px] rounded-xl border border-border bg-background p-1 cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>

        <div>
          <label className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1">
            <UserCheck className="w-3.5 h-3.5 text-accent" />
            Usuário Responsável (Admin)
          </label>
          <select
            value={ownerId}
            onChange={(e) => setOwnerId(e.target.value)}
            className="mt-1 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent"
          >
            <option value="">Sem responsável definido</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.email || 'sem e-mail'})
              </option>
            ))}
          </select>
        </div>

        <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-border bg-background/60 cursor-pointer hover:border-accent/40 transition">
          <input
            type="checkbox"
            checked={enableStudentApp}
            onChange={(e) => setEnableStudentApp(e.target.checked)}
            className="mt-0.5 rounded accent-accent"
          />
          <div className="min-w-0">
            <p className="text-xs font-bold text-text-primary flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-accent shrink-0" />
              Plano com Acesso ao App para Alunos
            </p>
            <p className="text-[11px] text-text-secondary mt-0.5 leading-relaxed">
              Quando ativo, habilita o envio de convite por e-mail ao cadastrar alunos. Quando desativado, o e-mail é opcional e nenhum convite é enviado.
            </p>
          </div>
        </label>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-2.5 rounded-full bg-accent text-[#030407] font-bold text-sm flex items-center justify-center gap-2 hover:brightness-110 transition disabled:opacity-50 cursor-pointer"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Salvar Alterações da Academia
        </button>
      </form>
    </section>
  )
}