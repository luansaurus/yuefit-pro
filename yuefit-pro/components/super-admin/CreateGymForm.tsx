'use client'

import { useState } from 'react'
import { Image as ImageIcon, Loader2, Plus, UserCheck } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import type { GymRow, MembershipRow, UserRow } from '@/components/admin/types'

export default function CreateGymForm({
  users,
  onCreated,
}: {
  users: UserRow[]
  onCreated: (gym: GymRow, ownerMembership: MembershipRow | null) => void
}) {
  const supabase = createClient()
  const toast = useToast()

  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [ownerId, setOwnerId] = useState(users[0]?.id || '')
  const [logoUrl, setLogoUrl] = useState('')
  const [color, setColor] = useState('#10b981')
  const [creating, setCreating] = useState(false)

  function handleNameChange(value: string) {
    setName(value)
    setSlug(
      value
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
    )
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !slug.trim() || !ownerId) {
      toast.error('Informe o nome, slug e o usuário responsável pela academia.')
      return
    }

    setCreating(true)
    const { data: gymData, error } = await supabase
      .from('gyms')
      .insert({
        name: name.trim(),
        slug: slug.trim(),
        owner_id: ownerId,
        logo_url: logoUrl.trim() || null,
        primary_color: color,
        is_active: true,
      })
      .select()
      .single()

    if (error || !gymData) {
      setCreating(false)
      toast.error(`Erro ao criar academia: ${error?.message || ''}`)
      return
    }

    // Vincula o responsável como Admin + Personal + Aluno
    const { data: mData } = await supabase
      .from('gym_members')
      .upsert(
        {
          gym_id: gymData.id,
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

    setCreating(false)
    onCreated(gymData, mData || null)
    setName('')
    setSlug('')
    setLogoUrl('')
    toast.success(`Academia "${gymData.name}" criada e vinculada ao responsável!`)
  }

  return (
    <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4">
      <h2 className="text-lg font-heading font-bold text-text-primary flex items-center gap-2">
        <Plus className="w-5 h-5 text-accent" />
        Nova Academia
      </h2>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
            Nome da Academia
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder="Ex: Iron House Gym"
            className="mt-1 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent"
          />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <label className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
              Slug (URL)
            </label>
            <input
              type="text"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="iron-house"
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

        <div>
          <label className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1">
            <UserCheck className="w-3 h-3 text-accent" />
            Usuário Responsável (Admin)
          </label>
          <select
            required
            value={ownerId}
            onChange={(e) => setOwnerId(e.target.value)}
            className="mt-1 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent"
          >
            <option value="">Selecione o responsável...</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.email || 'sem e-mail'})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1">
            <ImageIcon className="w-3 h-3" />
            URL do Logo (opcional)
          </label>
          <input
            type="url"
            value={logoUrl}
            onChange={(e) => setLogoUrl(e.target.value)}
            placeholder="https://.../logo.png"
            className="mt-1 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent"
          />
        </div>

        <button
          type="submit"
          disabled={creating}
          className="w-full py-2.5 rounded-full bg-accent text-[#030407] font-bold text-sm flex items-center justify-center gap-2 hover:brightness-110 transition disabled:opacity-50 cursor-pointer"
        >
          {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          Criar Academia
        </button>
      </form>
    </section>
  )
}