'use client'

import { useEffect } from 'react'
import { AlertTriangle, Loader2 } from 'lucide-react'

type CancelWorkoutModalProps = {
  isOpen: boolean
  canceling: boolean
  onClose: () => void
  onConfirm: () => void
}

export default function CancelWorkoutModal({
  isOpen,
  canceling,
  onClose,
  onConfirm,
}: CancelWorkoutModalProps) {
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !canceling) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, canceling, onClose])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-5 bg-black/80 backdrop-blur-sm"
      onClick={() => !canceling && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label="Cancelar treino"
    >
      <div
        className="bg-surface border border-white/10 p-6 rounded-[2rem] max-w-sm w-full shadow-2xl animate-fade-in-up text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-12 h-12 rounded-2xl bg-red-500/15 border border-red-500/30 text-red-400 mx-auto mb-4 flex items-center justify-center">
          <AlertTriangle className="w-6 h-6" />
        </div>

        <h3 className="text-xl font-heading font-bold text-text-primary mb-2">
          Descartar Treino?
        </h3>
        <p className="text-xs sm:text-sm text-text-secondary mb-6 leading-relaxed">
          Todo o progresso desta sessão será removido. Para sair e continuar depois, use apenas a seta de voltar.
        </p>

        <div className="flex gap-3 w-full">
          <button
            type="button"
            onClick={onClose}
            disabled={canceling}
            className="flex-1 py-3 bg-surface-hover border border-border rounded-full font-bold text-xs text-text-primary hover:border-white/20 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
          >
            Continuar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={canceling}
            className="flex-1 py-3 bg-red-500 text-white rounded-full font-bold text-xs flex justify-center items-center gap-2 hover:bg-red-600 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
          >
            {canceling ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Descartar'}
          </button>
        </div>
      </div>
    </div>
  )
}