'use client'

import { useState, useEffect } from 'react'
import { Loader2, Palette, Save } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import GymLogoUpload from './GymLogoUpload'
import type { GymRow } from './types'

export default function GymIdentityForm({
  gym,
  onUpdated,
}: {
  gym: GymRow
  onUpdated: (updated: GymRow) => void
}) {
  const supabase = createClient()
  const toast = useToast()

  const [name, setName] = useState(gym.name)
  const [color, setColor] = useState(gym.primary_color || '#10b981')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setName(gym.name)
    setColor(gym.primary_color || '#10b981')
  }, [gym])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return

    setSaving(true)
    const { data, error } = await supabase
      .from('gyms')
      .update({ name: name.trim(), primary_color: color })
      .eq('id', gym.id)
      .select()
      .single()

    setSaving(false)

    if (error || !data) {
      toast.error('Erro ao salvar identidade da academia.')
      return
    }

    onUpdated(data)
    toast.success('Identidade da academia atualizada!')
  }

  return (
    <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-5">
      <div>
        <h2 className="text-lg font-heading font-bold text-text-primary flex items-center gap-2">
          <Palette className="w-5 h-5 text-accent" />
          Identidade — {gym.name}
        </h2>
        <p className="text-xs text-text-secondary mt-0.5">
          Logo, nome no cabeçalho e cor principal da academia
        </p>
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
                Nome no Header
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent"
              />
            </div>

            <div className="flex items-center gap-3">
              <label className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                Cor Principal
              </label>
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="w-12 h-8 rounded-lg border border-border bg-background p-0.5 cursor-pointer"
              />
              <span className="text-xs text-text-secondary font-mono">{color}</span>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-accent text-[#030407] font-bold text-xs flex items-center justify-center gap-1.5 hover:brightness-110 transition disabled:opacity-50 cursor-pointer"
        >
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          Salvar Alterações
        </button>
      </form>
    </section>
  )
}