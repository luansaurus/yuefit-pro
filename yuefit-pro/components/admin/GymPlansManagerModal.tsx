'use client'

import { X } from 'lucide-react'
import GymPlansManager from './GymPlansManager'
import type { BillingPlanRow } from './types'

type GymPlansManagerModalProps = {
  isOpen: boolean
  onClose: () => void
  gymId: string
  gymName: string
  initialPlans: BillingPlanRow[]
  editingPlan?: BillingPlanRow | null
  onPlansChange: (plans: BillingPlanRow[]) => void
}

export default function GymPlansManagerModal({
  isOpen,
  onClose,
  gymId,
  gymName,
  initialPlans,
  editingPlan = null,
  onPlansChange,
}: GymPlansManagerModalProps) {
  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-t-[2rem] sm:rounded-[2rem] bg-surface border border-border overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-3 bg-background/50">
          <div className="min-w-0">
            <h2 className="text-base font-heading font-bold text-text-primary truncate">
              {editingPlan
                ? `Editar Plano • ${editingPlan.name}`
                : `Planos da Academia • ${gymName}`}
            </h2>
            <p className="text-xs text-text-secondary truncate">
              {editingPlan
                ? 'Ajuste valores, frequência, ciclo ou status do plano'
                : 'Cadastre, ative ou pause planos da unidade (sem misturar planos de personal)'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1">
          <GymPlansManager
            gymId={gymId}
            initialPlans={initialPlans}
            planToEdit={editingPlan}
            onPlansChange={onPlansChange}
          />
        </div>
      </div>
    </div>
  )
}