'use client'

import { Plus } from 'lucide-react'
import type { WorkoutInput } from '@/types'

type WorkoutTabsProps = {
  workouts: WorkoutInput[]
  activeWorkoutId: string
  onSelect: (id: string) => void
  onAdd: () => void
}

export default function WorkoutTabs({
  workouts,
  activeWorkoutId,
  onSelect,
  onAdd,
}: WorkoutTabsProps) {
  return (
    <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide snap-x">
      {workouts.map((w) => (
        <button
          key={w.id}
          type="button"
          onClick={() => onSelect(w.id)}
          className={`snap-center flex-shrink-0 px-6 py-2.5 rounded-full font-bold text-sm transition-all duration-300 ${
            activeWorkoutId === w.id
              ? 'bg-accent text-background shadow-[0_0_20px_rgba(var(--theme-accent-rgb),0.4)] scale-105'
              : 'bg-surface border border-border/50 text-text-secondary hover:text-text-primary'
          }`}
        >
          {w.name}
        </button>
      ))}
      <button
        type="button"
        onClick={onAdd}
        className="snap-center flex-shrink-0 w-10 h-10 rounded-full border border-dashed border-text-secondary/50 text-text-secondary flex items-center justify-center hover:border-accent hover:text-accent transition-colors"
      >
        <Plus className="w-5 h-5" />
      </button>
    </div>
  )
}