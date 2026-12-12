'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Loader2, Plus, Scale, X } from 'lucide-react'
import { useToast } from '@/contexts/ToastContext'
import { createClient } from '@/lib/supabase/client'

export default function AddMeasurementButton({ userId }: { userId: string }) {
  const [isOpen, setIsOpen] = useState(false)
  const [weight, setWeight] = useState('')
  const [height, setHeight] = useState('')
  const [bodyFat, setBodyFat] = useState('')
  const [loading, setLoading] = useState(false)

  const router = useRouter()
  const supabase = createClient()
  const toast = useToast()

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) setIsOpen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, loading])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const parsedWeight = Number(weight.replace(',', '.').trim())
    if (!parsedWeight || Number.isNaN(parsedWeight) || parsedWeight <= 0) {
      toast.error('Informe um peso válido em kg.')
      return
    }

    setLoading(true)

    const { error } = await supabase.from('user_measurements').insert({
      user_id: userId,
      weight_kg: parsedWeight,
      height_cm: height ? parseInt(height, 10) : null,
      body_fat_percentage: bodyFat ? parseFloat(bodyFat.replace(',', '.')) : null,
    })

    setLoading(false)

    if (!error) {
      toast.success('Medida registrada com sucesso!')
      setIsOpen(false)
      setWeight('')
      setHeight('')
      setBodyFat('')
      router.refresh()
    } else {
      toast.error('Erro ao salvar medida: ' + error.message)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-accent text-[#030407] text-xs font-black shadow-neon hover:brightness-110 active:scale-95 transition-all cursor-pointer shrink-0"
      >
        <Plus className="w-3.5 h-3.5 stroke-[2.8]" />
        Nova Medida
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-5"
          onClick={() => !loading && setIsOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Nova medição"
        >
          <div
            className="bg-surface border border-white/10 p-6 rounded-[2rem] w-full max-w-sm shadow-2xl animate-fade-in-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-secondary text-white flex items-center justify-center">
                  <Scale className="w-4 h-4 text-accent" />
                </span>
                <div>
                  <h3 className="text-base font-heading font-bold text-text-primary">
                    Nova Medição
                  </h3>
                  <p className="text-[11px] text-text-secondary">
                    Peso obrigatório, demais campos opcionais
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => !loading && setIsOpen(false)}
                className="p-2 rounded-full bg-surface-hover text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
                aria-label="Fechar modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="rounded-3xl bg-background/80 border border-border px-5 py-5 flex items-baseline justify-center gap-2 focus-within:border-accent/60 transition-colors">
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  autoFocus
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  className="w-36 bg-transparent text-center font-display-dramatic text-5xl text-text-primary placeholder:text-text-secondary/30 focus:outline-none"
                  placeholder="75,5"
                  aria-label="Peso em kg"
                />
                <span className="text-lg font-heading font-bold text-accent uppercase">
                  kg
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-text-secondary mb-1.5">
                    Altura (cm)
                  </label>
                  <input
                    type="number"
                    value={height}
                    onChange={(e) => setHeight(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-background border border-border rounded-2xl text-sm text-text-primary focus:outline-none focus:border-accent"
                    placeholder="Opcional"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-text-secondary mb-1.5">
                    Gordura (%)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={bodyFat}
                    onChange={(e) => setBodyFat(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-background border border-border rounded-2xl text-sm text-text-primary focus:outline-none focus:border-accent"
                    placeholder="Opcional"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !weight.trim()}
                className="w-full py-3.5 mt-2 bg-accent text-[#030407] rounded-full font-black text-sm flex justify-center items-center gap-2 shadow-neon hover:brightness-110 disabled:opacity-50 transition-all cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4 stroke-[3]" />
                    Salvar Medida
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  )
}