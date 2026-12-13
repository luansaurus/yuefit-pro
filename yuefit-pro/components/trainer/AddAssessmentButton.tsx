'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, ClipboardPlus, Loader2, Ruler, Scale, X } from 'lucide-react'
import { useToast } from '@/contexts/ToastContext'
import { createClient } from '@/lib/supabase/client'

export type AssessmentRow = {
  id: string
  weight_kg: number
  height_cm: number | null
  body_fat_percentage: number | null
  lean_mass_kg: number | null
  chest_cm: number | null
  waist_cm: number | null
  abdomen_cm: number | null
  hip_cm: number | null
  arm_right_cm: number | null
  arm_left_cm: number | null
  thigh_right_cm: number | null
  thigh_left_cm: number | null
  calf_right_cm: number | null
  calf_left_cm: number | null
  notes: string | null
  recorded_at: string
}

const INITIAL_FORM = {
  weight: '',
  height: '',
  bodyFat: '',
  leanMass: '',
  chest: '',
  waist: '',
  abdomen: '',
  hip: '',
  armRight: '',
  armLeft: '',
  thighRight: '',
  thighLeft: '',
  calfRight: '',
  calfLeft: '',
  notes: '',
}

export default function AddAssessmentButton({
  userId,
  trainerId,
  onCreated,
}: {
  userId: string
  trainerId?: string
  onCreated?: (row: AssessmentRow) => void
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [form, setForm] = useState(INITIAL_FORM)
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

  const parseNum = (val: string) => {
    const clean = val.replace(',', '.').trim()
    if (!clean) return null
    const n = Number(clean)
    return Number.isNaN(n) ? null : n
  }

  const updateField = (key: keyof typeof INITIAL_FORM, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const parsedWeight = parseNum(form.weight)
    if (!parsedWeight || parsedWeight <= 0) {
      toast.error('Informe um peso válido em kg.')
      return
    }

    setLoading(true)

    const { data, error } = await supabase
      .from('user_measurements')
      .insert({
        user_id: userId,
        recorded_by: trainerId || null,
        weight_kg: parsedWeight,
        height_cm: form.height ? parseInt(form.height, 10) : null,
        body_fat_percentage: parseNum(form.bodyFat),
        lean_mass_kg: parseNum(form.leanMass),
        chest_cm: parseNum(form.chest),
        waist_cm: parseNum(form.waist),
        abdomen_cm: parseNum(form.abdomen),
        hip_cm: parseNum(form.hip),
        arm_right_cm: parseNum(form.armRight),
        arm_left_cm: parseNum(form.armLeft),
        thigh_right_cm: parseNum(form.thighRight),
        thigh_left_cm: parseNum(form.thighLeft),
        calf_right_cm: parseNum(form.calfRight),
        calf_left_cm: parseNum(form.calfLeft),
        notes: form.notes.trim() || null,
      })
      .select()
      .single()

    setLoading(false)

    if (error || !data) {
      toast.error('Erro ao salvar avaliação: ' + (error?.message || ''))
      return
    }

    toast.success('Avaliação física registrada!')
    setIsOpen(false)
    setForm(INITIAL_FORM)
    onCreated?.(data as AssessmentRow)
    router.refresh()
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-accent text-[#030407] text-xs font-black shadow-neon hover:brightness-110 active:scale-95 transition-all cursor-pointer shrink-0"
      >
        <ClipboardPlus className="w-3.5 h-3.5 stroke-[2.5]" />
        Nova Avaliação
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => !loading && setIsOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Nova avaliação física"
        >
          <div
            className="bg-surface border border-white/10 p-5 sm:p-6 rounded-[2rem] w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl animate-fade-in-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-secondary text-white flex items-center justify-center">
                  <Scale className="w-4 h-4 text-accent" />
                </span>
                <div>
                  <h3 className="text-base font-heading font-bold text-text-primary">
                    Avaliação Física Completa
                  </h3>
                  <p className="text-[11px] text-text-secondary">
                    Peso obrigatório; demais medidas opcionais (cm / %)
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

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Peso em destaque */}
              <div className="rounded-3xl bg-background/80 border border-border px-5 py-4 flex items-baseline justify-center gap-2 focus-within:border-accent/60 transition-colors">
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  autoFocus
                  value={form.weight}
                  onChange={(e) => updateField('weight', e.target.value)}
                  className="w-36 bg-transparent text-center font-display-dramatic text-5xl text-text-primary placeholder:text-text-secondary/30 focus:outline-none"
                  placeholder="75,5"
                  aria-label="Peso em kg"
                />
                <span className="text-lg font-heading font-bold text-accent uppercase">
                  kg
                </span>
              </div>

              {/* Composição Corporal */}
              <div className="space-y-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                  Composição Corporal
                </p>
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-semibold text-text-secondary mb-1">
                      Altura (cm)
                    </label>
                    <input
                      type="number"
                      value={form.height}
                      onChange={(e) => updateField('height', e.target.value)}
                      placeholder="175"
                      className="w-full px-3 py-2 bg-background border border-border rounded-xl text-sm focus:outline-none focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-text-secondary mb-1">
                      Gordura (%)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={form.bodyFat}
                      onChange={(e) => updateField('bodyFat', e.target.value)}
                      placeholder="15,5"
                      className="w-full px-3 py-2 bg-background border border-border rounded-xl text-sm focus:outline-none focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-text-secondary mb-1">
                      Massa Magra (kg)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={form.leanMass}
                      onChange={(e) => updateField('leanMass', e.target.value)}
                      placeholder="63,0"
                      className="w-full px-3 py-2 bg-background border border-border rounded-xl text-sm focus:outline-none focus:border-accent"
                    />
                  </div>
                </div>
              </div>

              {/* Circunferências — Tronco */}
              <div className="space-y-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                  <Ruler className="w-3 h-3 text-accent" />
                  Tronco (cm)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {(
                    [
                      ['chest', 'Peito / Tórax'],
                      ['waist', 'Cintura'],
                      ['abdomen', 'Abdômen'],
                      ['hip', 'Quadril'],
                    ] as const
                  ).map(([key, label]) => (
                    <div key={key}>
                      <label className="block text-[10px] font-semibold text-text-secondary mb-1">
                        {label}
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={form[key]}
                        onChange={(e) => updateField(key, e.target.value)}
                        placeholder="--"
                        className="w-full px-3 py-2 bg-background border border-border rounded-xl text-sm focus:outline-none focus:border-accent"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Circunferências — Membros */}
              <div className="space-y-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                  <Ruler className="w-3 h-3 text-accent" />
                  Membros (cm)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {(
                    [
                      ['armRight', 'Braço Dir.'],
                      ['armLeft', 'Braço Esq.'],
                      ['thighRight', 'Coxa Dir.'],
                      ['thighLeft', 'Coxa Esq.'],
                      ['calfRight', 'Panturrilha Dir.'],
                      ['calfLeft', 'Panturrilha Esq.'],
                    ] as const
                  ).map(([key, label]) => (
                    <div key={key}>
                      <label className="block text-[10px] font-semibold text-text-secondary mb-1">
                        {label}
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={form[key]}
                        onChange={(e) => updateField(key, e.target.value)}
                        placeholder="--"
                        className="w-full px-3 py-2 bg-background border border-border rounded-xl text-sm focus:outline-none focus:border-accent"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Observações */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-text-secondary mb-1.5">
                  Observações da Avaliação
                </label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => updateField('notes', e.target.value)}
                  placeholder="Ex: Boa evolução de massa magra, manter foco em mobilidade de ombro..."
                  className="w-full px-3.5 py-2.5 bg-background border border-border rounded-2xl text-sm focus:outline-none focus:border-accent resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading || !form.weight.trim()}
                className="w-full py-3.5 bg-accent text-[#030407] rounded-full font-black text-sm flex justify-center items-center gap-2 shadow-neon hover:brightness-110 disabled:opacity-50 transition-all cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Salvando avaliação...
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4 stroke-[3]" />
                    Salvar Avaliação Física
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