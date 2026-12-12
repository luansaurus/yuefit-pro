'use client'

import { Plus, Trash2, Users } from 'lucide-react'

export type FreeSet = {
  id: string
  weight: string
  reps: string
  partnerWeight: string
  partnerReps: string
}

export type FreeExercise = {
  id: string
  name: string
  sets: FreeSet[]
}

type DbExerciseOption = {
  id: string
  name: string
  muscle_group: string | null
}

type FreeExerciseCardProps = {
  exercise: FreeExercise
  index: number
  isDuoMode: boolean
  isSearchActive: boolean
  dbExercises: DbExerciseOption[]
  onFocusSearch: () => void
  onBlurSearch: () => void
  onUpdateName: (name: string) => void
  onRemoveExercise: () => void
  onAddSet: () => void
  onRemoveSet: (setId: string) => void
  onUpdateSet: (setId: string, field: keyof FreeSet, value: string) => void
}

export default function FreeExerciseCard({
  exercise,
  index,
  isDuoMode,
  isSearchActive,
  dbExercises,
  onFocusSearch,
  onBlurSearch,
  onUpdateName,
  onRemoveExercise,
  onAddSet,
  onRemoveSet,
  onUpdateSet,
}: FreeExerciseCardProps) {
  const suggestions =
    isSearchActive && exercise.name.length >= 2
      ? dbExercises
          .filter((d) => d.name.toLowerCase().includes(exercise.name.toLowerCase()))
          .slice(0, 8)
      : []

  return (
    <div className="rounded-[1.75rem] bg-surface border border-border p-4 space-y-3.5">
      {/* Nome + Autocomplete */}
      <div className="flex items-center gap-2.5">
        <span className="metric-numeral text-xs text-accent w-6 text-center shrink-0">
          {String(index + 1).padStart(2, '0')}
        </span>

        <div className="relative flex-1">
          <input
            type="text"
            value={exercise.name}
            onChange={(e) => {
              onUpdateName(e.target.value)
              onFocusSearch()
            }}
            onFocus={onFocusSearch}
            onBlur={onBlurSearch}
            placeholder="Ex: Abdominal Supra, Corrida, Prancha..."
            className="w-full px-3.5 py-2.5 bg-background border border-border rounded-2xl font-bold text-sm text-text-primary placeholder:text-text-secondary/40 focus:border-accent outline-none"
          />

          {suggestions.length > 0 && (
            <div className="absolute top-full left-0 mt-1.5 w-full max-h-48 overflow-y-auto bg-surface border border-white/10 rounded-2xl shadow-2xl z-50">
              {suggestions.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault()
                    onUpdateName(d.name)
                    onBlurSearch()
                  }}
                  className="w-full text-left px-3.5 py-2.5 text-sm font-bold text-text-primary hover:bg-secondary/30 hover:text-accent border-b border-border last:border-0 flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span className="truncate">{d.name}</span>
                  {d.muscle_group && (
                    <span className="text-[10px] font-semibold text-text-secondary uppercase shrink-0">
                      {d.muscle_group}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onRemoveExercise}
          className="p-2 rounded-full text-text-secondary/60 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer shrink-0"
          title="Remover exercício"
          aria-label="Remover exercício"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Séries */}
      <div className="space-y-2">
        <div className="grid grid-cols-[28px_1fr_14px_1fr_28px] items-center gap-2 px-2 text-[10px] font-bold uppercase tracking-wider text-text-secondary/70">
          <span className="text-center">#</span>
          <span className="text-center">Carga (kg)</span>
          <span />
          <span className="text-center">Reps</span>
          <span />
        </div>

        {exercise.sets.map((set, sIdx) => (
          <div
            key={set.id}
            className="p-2.5 rounded-2xl bg-background/60 border border-border space-y-2"
          >
            <div className="grid grid-cols-[28px_1fr_14px_1fr_28px] items-center gap-2">
              <span className="metric-numeral text-xs text-text-secondary text-center">
                {sIdx + 1}
              </span>
              <input
                type="number"
                step="0.5"
                value={set.weight}
                onChange={(e) => onUpdateSet(set.id, 'weight', e.target.value)}
                placeholder="0"
                className="w-full px-2.5 py-2 bg-surface border border-border rounded-xl text-center metric-numeral text-sm text-text-primary focus:border-accent outline-none"
              />
              <span className="text-text-secondary/40 text-xs text-center">×</span>
              <input
                type="number"
                value={set.reps}
                onChange={(e) => onUpdateSet(set.id, 'reps', e.target.value)}
                placeholder="15"
                className="w-full px-2.5 py-2 bg-surface border border-border rounded-xl text-center metric-numeral text-sm text-text-primary focus:border-accent outline-none"
              />
              <div className="flex justify-center">
                {exercise.sets.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onRemoveSet(set.id)}
                    aria-label="Remover série"
                    className="p-1.5 text-text-secondary/50 hover:text-red-400 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {isDuoMode && (
              <div className="grid grid-cols-[28px_1fr_14px_1fr_28px] items-center gap-2 pt-2 border-t border-border">
                <span className="flex justify-center">
                  <Users className="w-3.5 h-3.5 text-accent" />
                </span>
                <input
                  type="number"
                  step="0.5"
                  value={set.partnerWeight}
                  onChange={(e) => onUpdateSet(set.id, 'partnerWeight', e.target.value)}
                  placeholder="0"
                  className="w-full px-2.5 py-2 bg-secondary/20 border border-secondary/40 rounded-xl text-center metric-numeral text-sm text-text-primary focus:border-accent outline-none"
                />
                <span className="text-accent/50 text-xs text-center">×</span>
                <input
                  type="number"
                  value={set.partnerReps}
                  onChange={(e) => onUpdateSet(set.id, 'partnerReps', e.target.value)}
                  placeholder="15"
                  className="w-full px-2.5 py-2 bg-secondary/20 border border-secondary/40 rounded-xl text-center metric-numeral text-sm text-text-primary focus:border-accent outline-none"
                />
                <span />
              </div>
            )}
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={onAddSet}
        className="w-full py-2.5 rounded-full border border-dashed border-border text-xs font-bold text-text-secondary hover:text-accent hover:border-accent/50 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" />
        Adicionar Série
      </button>
    </div>
  )
}