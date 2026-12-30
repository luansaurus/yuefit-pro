'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Building2, Camera, Image as ImageIcon, Loader2, Plus, Smartphone, UserCheck, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import { compressSquareLogo } from '@/lib/image/compressSquareLogo'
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
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const logoInputRef = useRef<HTMLInputElement>(null)
  const [color, setColor] = useState('#10b981')
  const [enableStudentApp, setEnableStudentApp] = useState(false)
  const [creating, setCreating] = useState(false)

  const logoPreview = useMemo(
    () => (logoFile ? URL.createObjectURL(logoFile) : null),
    [logoFile]
  )

  useEffect(() => {
    return () => {
      if (logoPreview) URL.revokeObjectURL(logoPreview)
    }
  }, [logoPreview])

  function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Selecione uma imagem válida (PNG, JPG ou WebP).')
      e.target.value = ''
      return
    }
    setLogoFile(file)
  }

  function clearLogo() {
    setLogoFile(null)
    if (logoInputRef.current) logoInputRef.current.value = ''
  }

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
        primary_color: color,
        is_active: true,
        settings: {
          enable_student_app: enableStudentApp,
        },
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

    // Envia o logo (se escolhido) depois de criar a academia, pois o caminho usa o id dela
    let createdGym = gymData
    if (logoFile) {
      try {
        const blob = await compressSquareLogo(logoFile)
        const filePath = `gyms/${gymData.id}/logo.jpg`
        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(filePath, blob, { contentType: 'image/jpeg', upsert: true })
        if (uploadError) throw uploadError

        const { data: publicData } = supabase.storage.from('avatars').getPublicUrl(filePath)
        const versionedUrl = `${publicData.publicUrl}?t=${Date.now()}`
        const { error: logoDbError } = await supabase
          .from('gyms')
          .update({ logo_url: versionedUrl })
          .eq('id', gymData.id)
        if (logoDbError) throw logoDbError

        createdGym = { ...gymData, logo_url: versionedUrl }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'erro desconhecido'
        toast.error(`Academia criada, mas o logo não foi enviado (${msg}). Envie de novo ao editar a academia.`)
      }
    }

    setCreating(false)
    onCreated(createdGym, mData || null)
    setName('')
    setSlug('')
    setEnableStudentApp(false)
    clearLogo()
    toast.success(`Academia "${createdGym.name}" criada e vinculada ao responsável!`)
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
              Quando ativo, permite enviar convite de acesso por e-mail ao cadastrar alunos. Quando desativado, nenhum e-mail de confirmação é enviado.
            </p>
          </div>
        </label>

        <div>
          <label className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1">
            <ImageIcon className="w-3 h-3" />
            Logo da academia (opcional)
          </label>
          <div className="mt-1 flex items-center gap-3">
            <button
              type="button"
              onClick={() => logoInputRef.current?.click()}
              disabled={creating}
              className="group relative w-20 h-20 shrink-0 rounded-2xl border-2 border-border bg-background overflow-hidden flex items-center justify-center cursor-pointer"
              title="Escolher logo"
            >
              {logoPreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logoPreview} alt="Prévia do logo" className="w-full h-full object-cover" />
              ) : (
                <Building2 className="w-8 h-8 text-text-secondary" />
              )}
              <div className="absolute inset-0 bg-black/55 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Camera className="w-5 h-5 text-white" />
              </div>
            </button>

            <div className="min-w-0 text-xs text-text-secondary space-y-1.5">
              <p>{logoFile ? logoFile.name : 'Escolha uma imagem do seu aparelho (PNG, JPG ou WebP). Ela é recortada em quadrado automaticamente.'}</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  disabled={creating}
                  className="px-3 py-1.5 rounded-full border border-border bg-background text-[11px] font-bold hover:border-accent/50 transition cursor-pointer"
                >
                  {logoFile ? 'Trocar imagem' : 'Escolher imagem'}
                </button>
                {logoFile && (
                  <button
                    type="button"
                    onClick={clearLogo}
                    disabled={creating}
                    className="px-3 py-1.5 rounded-full border border-border bg-background text-[11px] font-bold text-red-400 hover:border-red-500/40 transition cursor-pointer flex items-center gap-1"
                  >
                    <X className="w-3 h-3" />
                    Remover
                  </button>
                )}
              </div>
            </div>

            <input
              ref={logoInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleLogoChange}
              className="hidden"
            />
          </div>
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