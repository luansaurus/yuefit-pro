'use client'

import type { DbExercise } from '@/hooks/useRoutineForm'

type ExerciseAutocompleteProps = {
  value: string
  dbExercises: DbExercise[]
  isOpen: boolean
  onChange: (value: string) => void
  onFocus: () => void
  onBlur: () => void
  onSelect: (name: string) => void
}

export default function ExerciseAutocomplete({
  value,
  dbExercises,
  isOpen,
  onChange,
  onFocus,
  onBlur,
  onSelect,
}: ExerciseAutocompleteProps) {
  const filtered =
    isOpen && value.length >= 3
      ? dbExercises.filter((dbEx) =>
          dbEx.name.toLowerCase().includes(value.toLowerCase())
        )
      : []

  return (
    <div className="relative w-full">
      <input
        type="text"
        required
        value={value}
        onChange={(e) => {
          onChange(e.target.value)
          onFocus()
        }}
        onFocus={onFocus}
        onBlur={() => setTimeout(onBlur, 200)}
        placeholder="Buscar exercício..."
        className="w-full bg-transparent font-bold text-text-primary placeholder:text-text-secondary/50 focus:outline-none py-1"
      />

      {isOpen && value.length >= 3 && (
        <div className="absolute top-full left-0 mt-2 w-full max-h-60 overflow-y-auto bg-surface/95 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl z-[100] flex flex-col">
          {filtered.map((dbEx) => (
            <button
              key={dbEx.name}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault()
                onSelect(dbEx.name)
              }}
              className="w-full text-left px-4 py-3 border-b border-border/30 last:border-0 hover:bg-accent/10 transition-colors flex justify-between items-center group/item"
            >
              <span className="font-bold text-sm text-text-primary group-hover/item:text-accent transition-colors">
                {dbEx.name}
              </span>
              {dbEx.muscle_group && (
                <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary bg-background px-2 py-1 rounded-md border border-border/50">
                  {dbEx.muscle_group}
                </span>
              )}
            </button>
          ))}
          {filtered.length === 0 && (
            <div className="px-4 py-4 text-center text-sm text-text-secondary">
              Nenhum exercício encontrado. <br /> Será salvo como novo.
            </div>
          )}
        </div>
      )}
    </div>
  )
}