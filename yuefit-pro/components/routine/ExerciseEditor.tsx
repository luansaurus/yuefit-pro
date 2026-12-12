'use client'

import { GripVertical, Trash2 } from 'lucide-react'
import { TECHNIQUES } from '@/lib/constants'
import type { ExerciseInput } from '@/types'
import type { DbExercise } from '@/hooks/useRoutineForm'
import ExerciseAutocomplete from './ExerciseAutocomplete'

type ExerciseEditorProps = {
  exercise: ExerciseInput
  canRemove: boolean
  dbExercises: DbExercise[]
  isSearchOpen: boolean
  isDragged: boolean
  onUpdate: (field: keyof ExerciseInput, value: string) => void
  onRemove: () => void
  onSearchFocus: () => void
  onSearchBlur: () => void
  onDragStart: (e: React.DragEvent) => void
  onDragEnd: (e: React.DragEvent) => void
  onDragOver: (e: React.DragEvent) => void
  onDrop: (e: React.DragEvent) => void
}

export default function ExerciseEditor({
  exercise,
  canRemove,
  dbExercises,
  isSearchOpen,
  isDragged,
  onUpdate,
  onRemove,
  onSearchFocus,
  onSearchBlur,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop,
}: ExerciseEditorProps) {
  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragOver={onDragOver}
      onDrop={onDrop}
      className={`group relative bg-surface border rounded-2xl flex items-stretch overflow-visible transition-all duration-300 ${
        isSearchOpen ? 'border-accent/50 shadow-md' : 'border-border/50 hover:border-accent/30'
      } ${isDragged ? 'opacity-50 scale-95 border-dashed border-accent' : ''}`}
    >
      <div
        className={`w-1.5 bg-border/50 transition-colors rounded-l-2xl ${
          isSearchOpen ? 'bg-accent' : 'group-hover:bg-accent/50'
        }`}
      />

      <div className="flex-1 p-4">
        <div className="flex justify-between items-start gap-4 mb-3">
          <div className="flex-1 flex items-center gap-3 relative">
            <div className="cursor-grab active:cursor-grabbing p-1 -ml-1 hover:bg-surface-hover rounded-md transition-colors">
              <GripVertical className="w-4 h-4 text-text-secondary/50" />
            </div>

            <ExerciseAutocomplete
              value={exercise.name}
              dbExercises={dbExercises}
              isOpen={isSearchOpen}
              onChange={(val) => onUpdate('name', val)}
              onFocus={onSearchFocus}
              onBlur={onSearchBlur}
              onSelect={(name) => {
                onUpdate('name', name)
                onSearchBlur()
              }}
            />
          </div>

          {canRemove && (
            <button
              type="button"
              onClick={onRemove}
              className="text-text-secondary/50 hover:text-red-500 transition-colors shrink-0"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-4 pl-9 relative z-0">
          <div className="flex items-center bg-background border border-border/50 rounded-lg overflow-hidden focus-within:border-accent/50 transition-colors">
            <input
              type="number"
              required
              value={exercise.sets}
              onChange={(e) => onUpdate('sets', e.target.value)}
              className="w-12 py-2 text-center bg-transparent focus:outline-none text-sm font-bold"
            />
            <span className="text-text-secondary/50 text-xs">✕</span>
            <input
              type="text"
              required
              value={exercise.reps}
              onChange={(e) => onUpdate('reps', e.target.value)}
              placeholder="10"
              className="w-16 py-2 text-center bg-transparent focus:outline-none text-sm font-bold"
            />
          </div>

          <select
            value={exercise.technique}
            onChange={(e) => onUpdate('technique', e.target.value)}
            className="flex-1 py-2 px-3 bg-background border border-border/50 rounded-lg text-sm text-text-secondary focus:text-text-primary focus:border-accent/50 outline-none appearance-none font-medium"
          >
            {TECHNIQUES.map((tech) => (
              <option key={tech} value={tech}>
                {tech}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3 pl-9 relative z-0">
          <input
            type="text"
            value={exercise.notes || ''}
            onChange={(e) => onUpdate('notes', e.target.value)}
            placeholder="Instruções extras (Ex: 10 + 10s isometria + 10)"
            className="w-full px-4 py-2 bg-background/50 border border-border/50 rounded-lg text-sm text-text-primary placeholder:text-text-secondary/40 focus:border-accent/50 outline-none"
          />
        </div>
      </div>
    </div>
  )
}