'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, HeartPulse, Trash2, X } from 'lucide-react'
import { CARDIO_OPTIONS } from '@/lib/constants'

type CardioModalProps = {
  isOpen: boolean
  hasCardio: boolean
  cardioType: string
  cardioMinutes: string
  cardioDistance: string
  onClose: () => void
  onSave: (data: { type: string; minutes: string; distance: string }) => void
  onRemove: () => void
}

export default function CardioModal({
  isOpen,
  hasCardio,
  cardioType,
  cardioMinutes,
  cardioDistance,
  onClose,
  onSave,
  onRemove,
}: CardioModalProps) {
  const [mounted, setMounted] = useState(false)
  const [draftType, setDraftType] = useState('')
  const [draftMinutes, setDraftMinutes] = useState('')
  const [draftDistance, setDraftDistance] = useState('')

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!isOpen) return
    setDraftType(cardioType)
    setDraftMinutes(cardioMinutes)
    setDraftDistance(cardioDistance)

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [isOpen, cardioType, cardioMinutes, cardioDistance, onClose])

  if (!isOpen || !mounted) return null

  const canSave = draftType.trim().length > 0 && parseInt(draftMinutes, 10) > 0

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!canSave) return
    onSave({
      type: draftType.trim(),
      minutes: draftMinutes,
      distance: draftDistance,
    })
    onClose()
  }

  const modalContent = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-5 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Registrar cardio"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-[2rem] bg-surface border border-white/10 p-6 shadow-2xl animate-fade-in-up space-y-5"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-secondary text-white flex items-center justify-center">
              <HeartPulse className="w-4 h-4 text-accent" />
            </div>
            <div>
              <h3 className="font-heading font-bold text-base text-text-primary">
                Cardio do Treino
              </h3>
              <p className="text-[11px] text-text-secondary">
                Tipo, duração e distância opcional
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="p-2 rounded-full bg-background border border-border text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {CARDIO_OPTIONS.map((option) => {
            const active = draftType === option
            return (
              <button
                key={option}
                type="button"
                onClick={() => setDraftType(option)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all active:scale-95 cursor-pointer ${
                  active
                    ? 'bg-accent text-[#030407] border-accent shadow-neon'
                    : 'bg-background border-border text-text-secondary hover:text-text-primary hover:border-white/20'
                }`}
              >
                {option}
              </button>
            )
          })}
        </div>

        <div className="space-y-3">
          <input
            type="text"
            value={draftType}
            onChange={(e) => setDraftType(e.target.value)}
            placeholder="Qual cardio? (Ex: Esteira)"
            className="w-full px-4 py-3 bg-background border border-border rounded-2xl text-sm font-bold text-text-primary placeholder:text-text-secondary/40 focus:border-accent outline-none"
          />

          <div className="grid grid-cols-2 gap-3">
            <div className="relative">
              <input
                type="number"
                min="1"
                required
                value={draftMinutes}
                onChange={(e) => setDraftMinutes(e.target.value)}
                placeholder="20"
                className="w-full px-3 py-3 pr-11 bg-background border border-border rounded-2xl text-center metric-numeral text-sm text-text-primary placeholder:text-text-secondary/40 focus:border-accent outline-none"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-text-secondary">
                min
              </span>
            </div>

            <div className="relative">
              <input
                type="number"
                min="0"
                step="0.1"
                value={draftDistance}
                onChange={(e) => setDraftDistance(e.target.value)}
                placeholder="Opcional"
                className="w-full px-3 py-3 pr-10 bg-background border border-border rounded-2xl text-center metric-numeral text-sm text-text-primary placeholder:text-text-secondary/40 focus:border-accent outline-none"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-text-secondary">
                km
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 pt-1">
          {hasCardio && (
            <button
              type="button"
              onClick={() => {
                onRemove()
                onClose()
              }}
              title="Remover cardio"
              aria-label="Remover cardio"
              className="p-3.5 rounded-full bg-background border border-border text-text-secondary hover:text-red-400 hover:border-red-500/40 hover:bg-red-500/10 active:scale-95 transition-all cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}

          <button
            type="submit"
            disabled={!canSave}
            className="flex-1 py-3.5 px-5 rounded-full bg-accent text-[#030407] font-black text-sm flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] disabled:opacity-40 shadow-neon transition-all cursor-pointer"
          >
            <Check className="w-4 h-4 stroke-[2.8]" />
            Salvar Cardio
          </button>
        </div>
      </form>
    </div>
  )

  return createPortal(modalContent, document.body)
}