'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  AlignLeft,
  ChevronDown,
  Dumbbell,
  Play,
  Sparkles,
  Users,
} from 'lucide-react'

export type SelectorWorkoutExercise = {
  id?: string
  sort_order?: number | null
  technique?: string | null
  notes?: string | null
  exercises?: { name?: string | null } | null
}

export type SelectorWorkout = {
  id: string
  name: string
  is_duo?: boolean | null
  workout_exercises?: SelectorWorkoutExercise[] | null
}

type WorkoutSelectorCardProps = {
  workout: SelectorWorkout
  isToday: boolean
}

export default function WorkoutSelectorCard({
  workout,
  isToday,
}: WorkoutSelectorCardProps) {
  const [showExercises, setShowExercises] = useState(isToday)

  const exercises = [...(workout.workout_exercises || [])].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
  )

  return (
    <div
      className={`rounded-[2rem] overflow-hidden border transition-all duration-300 ${
        isToday
          ? 'bg-surface border-secondary/60 shadow-[0_12px_40px_-16px_rgba(var(--theme-secondary-rgb),0.45)]'
          : 'bg-surface border-border hover:border-white/15'
      }`}
    >
      {/* Topo do card */}
      <div
        className={`relative p-5 sm:p-6 overflow-hidden ${
          isToday ? 'bg-secondary/90' : 'bg-surface'
        }`}
      >
        {isToday && (
          <div className="absolute -top-14 -right-14 w-44 h-44 rounded-full bg-accent/20 blur-3xl pointer-events-none" />
        )}

        <div className="relative z-10 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                {isToday && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/25 text-accent text-[10px] font-bold uppercase tracking-wider">
                    <Sparkles className="w-3 h-3" />
                    Sugerido hoje
                  </span>
                )}

                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    isToday
                      ? 'bg-white/15 text-white'
                      : 'bg-surface-hover text-text-secondary border border-border'
                  }`}
                >
                  <Dumbbell className="w-3 h-3" />
                  <span className="metric-numeral">{exercises.length}</span>{' '}
                  {exercises.length === 1 ? 'exercício' : 'exercícios'}
                </span>

                {workout.is_duo && (
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      isToday
                        ? 'bg-accent/20 text-accent'
                        : 'bg-secondary/20 text-text-primary border border-secondary/40'
                    }`}
                  >
                    <Users className="w-3 h-3" />
                    Dupla
                  </span>
                )}
              </div>

              <h3
                className={`font-display-dramatic text-2xl sm:text-3xl truncate ${
                  isToday ? 'text-white' : 'text-text-primary'
                }`}
              >
                {workout.name}
              </h3>
            </div>

            {!isToday && (
              <Link
                href={`/workout/${workout.id}`}
                aria-label={`Iniciar ${workout.name}`}
                className="w-12 h-12 rounded-full bg-surface-hover border border-border text-text-primary hover:bg-accent hover:text-[#030407] hover:border-accent hover:shadow-neon flex items-center justify-center shrink-0 transition-all"
              >
                <Play className="w-5 h-5 fill-current ml-0.5" />
              </Link>
            )}
          </div>

          {isToday && (
            <Link
              href={`/workout/${workout.id}`}
              className="w-full py-3.5 px-5 rounded-full bg-accent text-[#030407] font-black text-sm flex items-center justify-center gap-2 shadow-neon hover:brightness-110 active:scale-[0.98] transition-all"
            >
              <Play className="w-4 h-4 fill-current" />
              Iniciar este Treino
            </Link>
          )}
        </div>
      </div>

      {/* Toggle + Lista de exercícios */}
      {exercises.length > 0 && (
        <div className="border-t border-border bg-surface">
          <button
            type="button"
            onClick={() => setShowExercises((prev) => !prev)}
            className="w-full px-5 sm:px-6 py-3 flex items-center justify-between text-xs font-bold text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
          >
            <span>
              {showExercises ? 'Ocultar exercícios' : `Ver ${exercises.length} exercícios`}
            </span>
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${
                showExercises ? 'rotate-180 text-accent' : ''
              }`}
            />
          </button>

          {showExercises && (
            <div className="px-5 sm:px-6 pb-5 pt-1 space-y-2.5">
              {exercises.map((we, idx) => (
                <div
                  key={we.id || `${workout.id}-ex-${idx}`}
                  className="rounded-2xl bg-background/60 border border-border px-3.5 py-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-bold text-text-primary leading-snug">
                      <span className="metric-numeral text-xs text-accent mr-2">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      {we.exercises?.name || 'Exercício'}
                    </p>

                    {we.technique && (
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-secondary/25 text-text-primary border border-secondary/40 shrink-0">
                        {we.technique}
                      </span>
                    )}
                  </div>

                  {we.notes && (
                    <p className="text-xs text-text-secondary mt-1.5 pl-6 flex items-start gap-1.5">
                      <AlignLeft className="w-3 h-3 shrink-0 mt-0.5 text-accent/60" />
                      <span>{we.notes}</span>
                    </p>
                  )}
                </div>
              ))}

              {!isToday && (
                <Link
                  href={`/workout/${workout.id}`}
                  className="mt-2 w-full py-3 px-4 rounded-full bg-secondary hover:bg-secondary-hover text-white font-bold text-xs flex items-center justify-center gap-2 transition-all"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Iniciar {workout.name}
                </Link>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}