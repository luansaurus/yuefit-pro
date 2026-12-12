'use client'

import { useState } from 'react'
import {
  AlignLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  History,
  Layers,
  Loader2,
  Pencil,
  Save,
} from 'lucide-react'
import type { ExecutionExercise, LastLogsByExercise } from '@/lib/data/workoutExecution'
import type { SetLog } from '@/hooks/useWorkoutSession'
import SetRow from './SetRow'

type ExerciseCardProps = {
  exercise: ExecutionExercise
  exIndex: number
  totalExercises: number
  isSaved: boolean
  isSaving: boolean
  isExpanded: boolean
  isDuoMode: boolean
  previousLog?: LastLogsByExercise[string]
  exerciseLogs?: Record<number, SetLog>
  unlockedReps?: Record<number, boolean>
  unlockedSets?: Record<number, boolean>
  onToggleExpand: () => void
  onMove: (direction: 'up' | 'down') => void
  onUpdateLog: (setIndex: number, field: keyof SetLog, value: string) => void
  onBlurSet: (setIndex: number, isPartner: boolean) => void
  onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void
  onToggleUnlockReps: (setIndex: number) => void
  onToggleUnlockSet: (setIndex: number) => void
  onSaveExercise: () => void
  onEditExercise: () => void
}

export default function ExerciseCard({
  exercise,
  exIndex,
  totalExercises,
  isSaved,
  isSaving,
  isExpanded,
  isDuoMode,
  previousLog,
  exerciseLogs,
  unlockedReps,
  unlockedSets,
  onToggleExpand,
  onMove,
  onUpdateLog,
  onBlurSet,
  onKeyDown,
  onToggleUnlockReps,
  onToggleUnlockSet,
  onSaveExercise,
  onEditExercise,
}: ExerciseCardProps) {
  const [showAllSets, setShowAllSets] = useState(false)

  const hasMultipleSets = exercise.target_sets > 1
  const hasUnlockedExtraSets =
    hasMultipleSets &&
    Array.from({ length: exercise.target_sets - 1 }, (_, i) => i + 1).some(
      (idx) => !!unlockedSets?.[idx]
    )

  const isShowingAllSets = !hasMultipleSets || showAllSets || hasUnlockedExtraSets
  const visibleSetsCount = isShowingAllSets ? exercise.target_sets : 1

  return (
    <div
      className={`rounded-[1.75rem] bg-surface border transition-all duration-200 overflow-hidden flex items-stretch ${
        isSaved
          ? 'border-accent/45'
          : isExpanded
            ? 'border-secondary/60'
            : 'border-border hover:border-white/15'
      }`}
    >
      {/* Trilho lateral de reordenação */}
      <div className="flex flex-col items-center justify-center px-1 border-r border-border bg-background/40 shrink-0">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onMove('up')
          }}
          disabled={exIndex === 0}
          aria-label="Mover exercício para cima"
          className="p-1.5 text-text-secondary/50 hover:text-accent active:scale-90 disabled:opacity-20 disabled:hover:text-text-secondary/50 transition-all cursor-pointer disabled:cursor-default"
        >
          <ChevronUp className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onMove('down')
          }}
          disabled={exIndex === totalExercises - 1}
          aria-label="Mover exercício para baixo"
          className="p-1.5 text-text-secondary/50 hover:text-accent active:scale-90 disabled:opacity-20 disabled:hover:text-text-secondary/50 transition-all cursor-pointer disabled:cursor-default"
        >
          <ChevronDown className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 min-w-0">
        {/* Cabeçalho clicável */}
        <div
          onClick={onToggleExpand}
          className={`p-4 flex justify-between items-start gap-3 cursor-pointer select-none transition-colors hover:bg-surface-hover/50 ${
            isExpanded ? 'bg-surface-hover/40 border-b border-border' : ''
          }`}
        >
          <div className="flex-1 min-w-0">
            <div className="flex items-center flex-wrap gap-2 mb-1">
              <span className="metric-numeral text-[11px] text-accent">
                {String(exIndex + 1).padStart(2, '0')}
              </span>

              {exercise.technique && (
                <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-secondary/25 text-text-primary border border-secondary/40">
                  {exercise.technique}
                </span>
              )}

              {isSaved && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-accent/15 text-accent">
                  <CheckCircle2 className="w-3 h-3" />
                  Salvo
                </span>
              )}
            </div>

            <h3 className="text-base sm:text-lg font-heading font-bold leading-snug text-text-primary">
              {exercise.name}
            </h3>

            {exercise.notes && (
              <p className="text-text-secondary text-xs mt-1.5 flex items-start gap-1.5">
                <AlignLeft className="w-3.5 h-3.5 shrink-0 mt-0.5 text-accent/60" />
                <span className="leading-relaxed">{exercise.notes}</span>
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="metric-numeral text-xs text-text-primary bg-background px-3 py-1.5 rounded-full border border-border whitespace-nowrap">
              {exercise.target_sets}x {exercise.target_reps}
            </span>

            <ChevronDown
              className={`w-4 h-4 text-text-secondary transition-transform duration-200 ${
                isExpanded ? 'rotate-180 text-accent' : ''
              }`}
            />
          </div>
        </div>

        {/* Corpo expandido */}
        {isExpanded && (
          <div>
            {(previousLog?.personal || (isDuoMode && previousLog?.partner)) && (
              <div className="px-4 py-2.5 bg-background/70 border-b border-border flex items-center gap-2.5 flex-wrap">
                <span className="text-[10px] font-bold text-text-secondary uppercase tracking-wider flex items-center gap-1 shrink-0">
                  <History className="w-3.5 h-3.5 text-accent" />
                  Último
                </span>

                <div className="flex gap-2 flex-wrap">
                  {previousLog?.personal && (
                    <span className="text-[11px] font-bold text-text-primary bg-surface px-2.5 py-1 rounded-full border border-border">
                      Você:{' '}
                      <span className="metric-numeral text-accent">
                        {previousLog.personal.weight}kg
                      </span>{' '}
                      × {previousLog.personal.reps}
                    </span>
                  )}
                  {isDuoMode && previousLog?.partner && (
                    <span className="text-[11px] font-bold text-text-primary bg-secondary/20 px-2.5 py-1 rounded-full border border-secondary/40">
                      Dupla:{' '}
                      <span className="metric-numeral text-accent">
                        {previousLog.partner.weight}kg
                      </span>{' '}
                      × {previousLog.partner.reps}
                    </span>
                  )}
                </div>
              </div>
            )}

            <div className="p-4 space-y-2.5 relative">
              {isSaved && (
                <div className="absolute inset-0 bg-background/45 z-10 pointer-events-none backdrop-blur-[1px]" />
              )}

              {Array.from({ length: visibleSetsCount }).map((_, setIndex) => {
                const isFirstSet = setIndex === 0
                const isSetUnlocked = isFirstSet || !!unlockedSets?.[setIndex]
                const repsUnlocked = isFirstSet ? !!unlockedReps?.[setIndex] : isSetUnlocked
                const isEditActive = isFirstSet ? repsUnlocked : isSetUnlocked

                return (
                  <SetRow
                    key={setIndex}
                    setIndex={setIndex}
                    setLog={exerciseLogs?.[setIndex]}
                    isSaved={isSaved}
                    isDuoMode={isDuoMode}
                    isSetUnlocked={isSetUnlocked}
                    repsUnlocked={repsUnlocked}
                    isEditActive={isEditActive}
                    onChange={(field, value) => onUpdateLog(setIndex, field, value)}
                    onBlur={(isPartner) => onBlurSet(setIndex, isPartner)}
                    onKeyDown={onKeyDown}
                    onToggleEdit={() =>
                      isFirstSet ? onToggleUnlockReps(setIndex) : onToggleUnlockSet(setIndex)
                    }
                  />
                )
              })}

              {hasMultipleSets && (
                <button
                  type="button"
                  onClick={() => setShowAllSets((prev) => !prev)}
                  disabled={hasUnlockedExtraSets}
                  className="w-full py-2 px-3 rounded-xl border border-dashed border-border bg-background/40 hover:border-white/20 text-[11px] font-bold text-text-secondary hover:text-text-primary flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-default"
                >
                  <span className="flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-accent" />
                    {isShowingAllSets
                      ? `Exibindo todas as ${exercise.target_sets} séries`
                      : `Aplicado às ${exercise.target_sets} séries`}
                  </span>

                  {!hasUnlockedExtraSets && (
                    <span className="text-accent flex items-center gap-1">
                      {isShowingAllSets ? 'Recolher' : 'Personalizar'}
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-200 ${
                          isShowingAllSets ? 'rotate-180' : ''
                        }`}
                      />
                    </span>
                  )}
                </button>
              )}
            </div>

            <div className="px-4 pb-4">
              {isSaved ? (
                <button
                  type="button"
                  onClick={onEditExercise}
                  className="w-full py-3 rounded-full font-bold text-xs flex justify-center items-center gap-2 transition-all active:scale-[0.98] bg-surface-hover border border-border text-text-primary hover:border-accent/50 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5 text-accent" />
                  Editar Séries
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onSaveExercise}
                  disabled={isSaving}
                  className="w-full py-3 rounded-full font-bold text-xs flex justify-center items-center gap-2 transition-all active:scale-[0.98] bg-secondary hover:bg-secondary-hover text-white disabled:opacity-60 cursor-pointer"
                >
                  {isSaving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5 text-accent" />
                      Salvar Séries
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}