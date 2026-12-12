'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Loader2, Scale, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'

type WeightModalProps = {
  onClose: () => void
}

export default function WeightModal({ onClose }: WeightModalProps) {
  const router = useRouter()
  const toast = useToast()
  const supabase = createClient()

  const [weight, setWeight] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose, saving])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const parsedWeight = Number(weight.replace(',', '.').trim())
    if (!parsedWeight || Number.isNaN(parsedWeight) || parsedWeight <= 0 || parsedWeight > 500) {
      toast.error('Informe um peso válido em kg.')
      return
    }

    setSaving(true)

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError || !user) {
        toast.error('Sessão expirada. Faça login novamente.')
        return
      }

      const { error } = await supabase.from('user_measurements').insert({
        user_id: user.id,
        weight_kg: parsedWeight,
        recorded_at: new Date().toISOString(),
      })

      if (error) throw error

      toast.success(`Peso de ${parsedWeight.toFixed(1).replace('.', ',')} kg registrado!`)
      router.refresh()
      onClose()
    } catch {
      toast.error('Não foi possível registrar o peso agora.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-5"
      onClick={() => !saving && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label="Registrar peso"
    >
      <div
        className="w-full max-w-sm rounded-[2rem] bg-surface border border-white/10 p-6 shadow-2xl animate-fade-in-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-secondary text-white flex items-center justify-center">
              <Scale className="w-4 h-4 text-accent" />
            </span>
            <div>
              <h2 className="text-base font-heading font-bold text-text-primary leading-tight">
                Registrar Peso
              </h2>
              <p className="text-[11px] text-text-secondary">
                Salvo na sua evolução física
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="p-2 rounded-full bg-surface-hover text-text-secondary hover:text-text-primary transition-colors cursor-pointer disabled:opacity-50"
            aria-label="Fechar modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="rounded-3xl bg-background/80 border border-border px-5 py-6 flex items-baseline justify-center gap-2 focus-within:border-accent/60 transition-colors">
            <input
              type="text"
              inputMode="decimal"
              autoFocus
              placeholder="00,0"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              disabled={saving}
              className="w-36 bg-transparent text-center font-display-dramatic text-5xl text-text-primary placeholder:text-text-secondary/30 focus:outline-none"
              aria-label="Peso em quilogramas"
            />
            <span className="text-lg font-heading font-bold text-accent uppercase">
              kg
            </span>
          </div>

          <button
            type="submit"
            disabled={saving || !weight.trim()}
            className="w-full py-4 px-6 rounded-full bg-accent text-[#030407] font-black text-sm flex items-center justify-center gap-2 shadow-neon hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Salvando...
              </>
            ) : (
              <>
                <Check className="w-4 h-4 stroke-[3]" />
                Salvar Registro
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  )
}