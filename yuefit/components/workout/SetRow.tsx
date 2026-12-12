'use client'

import { Lock, Pencil, Unlock, Users } from 'lucide-react'
import type { SetLog } from '@/hooks/useWorkoutSession'

type SetRowProps = {
  setIndex: number
  setLog?: SetLog
  isSaved: boolean
  isDuoMode: boolean
  isSetUnlocked: boolean
  repsUnlocked: boolean
  isEditActive: boolean
  onChange: (field: keyof SetLog, value: string) => void
  onBlur: (isPartner: boolean) => void
  onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void
  onToggleEdit: () => void
}

export default function SetRow({
  setIndex,
  setLog,
  isSaved,
  isDuoMode,
  isSetUnlocked,
  repsUnlocked,
  isEditActive,
  onChange,
  onBlur,
  onKeyDown,
  onToggleEdit,
}: SetRowProps) {
  const isFirstSet = setIndex === 0
  const weightDisabled = isSaved || !isSetUnlocked
  const repsDisabled = isSaved || !repsUnlocked

  return (
    <div className="space-y-2">
      {/* Linha Principal (Você) */}
      <div className="flex items-center gap-2.5 p-2.5 rounded-2xl border bg-background/70 border-border">
        <div className="w-16 shrink-0 flex flex-col items-center">
          <span className="metric-numeral text-[11px] font-bold text-text-secondary">
            {setIndex + 1}ª Série
          </span>
          <span className="text-[9px] font-bold uppercase tracking-wider text-text-secondary mt-0.5">
            Você
          </span>
        </div>

        <div className="flex-1 flex items-center gap-2">
          <div className="relative flex-1">
            <input
              type="number"
              inputMode="decimal"
              step="0.5"
              value={setLog?.weight ?? ''}
              disabled={weightDisabled}
              onChange={(e) => onChange('weight', e.target.value)}
              onBlur={() => onBlur(false)}
              onKeyDown={onKeyDown}
              placeholder="Kg"
              className="workout-input w-full px-3 py-2 bg-surface border border-border rounded-xl text-center metric-numeral text-sm text-text-primary placeholder:text-text-secondary/40 focus:border-accent outline-none disabled:opacity-50 transition-colors"
            />
          </div>

          <span className="text-text-secondary/40 text-xs">✕</span>

          <div className="relative flex-1">
            <input
              type="number"
              inputMode="numeric"
              value={setLog?.reps ?? ''}
              disabled={repsDisabled}
              onChange={(e) => onChange('reps', e.target.value)}
              onBlur={() => onBlur(false)}
              onKeyDown={onKeyDown}
              placeholder="Reps"
              className="workout-input w-full px-3 py-2 bg-surface border border-border rounded-xl text-center metric-numeral text-sm text-text-primary placeholder:text-text-secondary/40 focus:border-accent outline-none disabled:opacity-50 transition-colors"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleEdit}
          disabled={isSaved}
          title={
            isFirstSet
              ? isEditActive
                ? 'Travar repetições'
                : 'Editar repetições'
              : isEditActive
                ? 'Sincronizar com a 1ª série'
                : 'Personalizar esta série'
          }
          aria-label={
            isFirstSet
              ? isEditActive
                ? 'Travar repetições'
                : 'Editar repetições'
              : isEditActive
                ? 'Sincronizar com a 1ª série'
                : 'Personalizar esta série'
          }
          className={`p-2 rounded-full border transition-all active:scale-95 shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-default ${
            isEditActive
              ? 'bg-secondary border-white/15 text-accent'
              : 'bg-surface border-border text-text-secondary hover:text-text-primary hover:border-white/20'
          }`}
        >
          {isFirstSet ? (
            <Pencil className="w-3.5 h-3.5" />
          ) : isEditActive ? (
            <Unlock className="w-3.5 h-3.5" />
          ) : (
            <Lock className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {/* Linha da Dupla (Separada, igual ao EditSessionForm) */}
      {isDuoMode && (
        <div className="flex items-center gap-2.5 p-2.5 rounded-2xl border bg-secondary/20 border-secondary/40">
          <div className="w-16 shrink-0 flex flex-col items-center">
            <span className="metric-numeral text-[11px] font-bold text-text-secondary">
              {setIndex + 1}ª Série
            </span>
            <span className="text-[9px] font-bold uppercase tracking-wider text-accent flex items-center gap-1 mt-0.5">
              <Users className="w-2.5 h-2.5" />
              Dupla
            </span>
          </div>

          <div className="flex-1 flex items-center gap-2">
            <div className="relative flex-1">
              <input
                type="number"
                inputMode="decimal"
                step="0.5"
                value={setLog?.partnerWeight ?? ''}
                disabled={weightDisabled}
                onChange={(e) => onChange('partnerWeight', e.target.value)}
                onBlur={() => onBlur(true)}
                onKeyDown={onKeyDown}
                placeholder="Kg"
                className="workout-input w-full px-3 py-2 bg-surface border border-border rounded-xl text-center metric-numeral text-sm text-text-primary placeholder:text-text-secondary/40 focus:border-accent outline-none disabled:opacity-50 transition-colors"
              />
            </div>

            <span className="text-accent/50 text-xs">✕</span>

            <div className="relative flex-1">
              <input
                type="number"
                inputMode="numeric"
                value={setLog?.partnerReps ?? ''}
                disabled={repsDisabled}
                onChange={(e) => onChange('partnerReps', e.target.value)}
                onBlur={() => onBlur(true)}
                onKeyDown={onKeyDown}
                placeholder="Reps"
                className="workout-input w-full px-3 py-2 bg-surface border border-border rounded-xl text-center metric-numeral text-sm text-text-primary placeholder:text-text-secondary/40 focus:border-accent outline-none disabled:opacity-50 transition-colors"
              />
            </div>
          </div>

          {/* Espaçador para manter os inputs alinhados com a linha de cima */}
          <div className="w-[34px] shrink-0" aria-hidden="true" />
        </div>
      )}
    </div>
  )
}