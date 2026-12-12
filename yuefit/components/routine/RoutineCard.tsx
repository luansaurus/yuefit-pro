import Link from 'next/link'
import {
  AlignLeft,
  Calendar,
  ChevronDown,
  Dumbbell,
  Play,
  Sparkles,
  Users,
} from 'lucide-react'
import { WEEK_DAYS } from '@/lib/constants'
import RoutineActions from '@/components/RoutineActions'

const SHORT_DAYS_MAP = WEEK_DAYS.map((d) => d.slice(0, 3))

export type RoutineCardItem = {
  id: string
  name: string
  created_at: string | null
  workouts?: {
    id: string
    name: string
    target_days: number[] | null
    is_duo: boolean | null
    workout_exercises?: {
      sort_order: number | null
      target_sets: number | null
      target_reps: string | null
      notes: string | null
      technique: string | null
      exercises?: { name?: string | null } | null
    }[] | null
  }[] | null
}

type RoutineCardProps = {
  routine: RoutineCardItem
  isLatest: boolean
}

export default function RoutineCard({ routine, isLatest }: RoutineCardProps) {
  const workouts = routine.workouts || []
  const createdLabel = routine.created_at
    ? new Date(routine.created_at).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—'

  return (
    <article
      className={`relative rounded-[2rem] bg-surface border overflow-hidden transition-colors ${
        isLatest ? 'border-secondary/60' : 'border-border'
      }`}
    >
      {isLatest && (
        <div className="absolute -top-20 -right-20 w-52 h-52 rounded-full bg-secondary/20 blur-3xl pointer-events-none" />
      )}

      {/* Cabeçalho da Ficha */}
      <div className="relative z-10 p-5 sm:p-6 border-b border-border flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center flex-wrap gap-2 mb-2">
            {isLatest && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-secondary text-white text-[10px] font-bold uppercase tracking-wider">
                <Sparkles className="w-3 h-3 text-accent" />
                Ficha Ativa
              </span>
            )}
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-background border border-border text-[10px] font-bold uppercase tracking-wider text-text-secondary">
              <Dumbbell className="w-3 h-3 text-accent" />
              <span className="metric-numeral">{workouts.length}</span>{' '}
              {workouts.length === 1 ? 'treino' : 'treinos'}
            </span>
          </div>

          <h2 className="font-display-dramatic text-2xl sm:text-3xl text-text-primary truncate">
            {routine.name}
          </h2>
          <p className="text-xs text-text-secondary mt-1">
            Criada em {createdLabel}
          </p>
        </div>

        <RoutineActions routineId={routine.id} />
      </div>

      {/* Lista de Treinos */}
      <div className="relative z-10 p-4 sm:p-5 space-y-2.5">
        {workouts.map((workout) => {
          const exercises = [...(workout.workout_exercises || [])].sort(
            (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
          )

          return (
            <details
              key={workout.id}
              className="group rounded-2xl bg-background/60 border border-border open:border-secondary/50 transition-colors [&_summary::-webkit-details-marker]:hidden"
            >
              <summary className="p-3.5 sm:p-4 flex items-center justify-between gap-3 list-none cursor-pointer select-none">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-heading font-bold text-sm sm:text-base text-text-primary group-open:text-accent transition-colors truncate">
                      {workout.name}
                    </span>
                    {workout.is_duo && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary/25 text-text-primary text-[9px] font-bold uppercase tracking-wider shrink-0">
                        <Users className="w-2.5 h-2.5 text-accent" />
                        Dupla
                      </span>
                    )}
                  </div>

                  <span className="text-[11px] text-text-secondary flex items-center gap-1.5 mt-1">
                    <Calendar className="w-3 h-3 text-accent/80 shrink-0" />
                    {workout.target_days && workout.target_days.length > 0
                      ? workout.target_days.map((d) => SHORT_DAYS_MAP[d]).join(', ')
                      : 'Dias livres'}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="metric-numeral text-xs text-text-secondary bg-surface px-2.5 py-1 rounded-full border border-border">
                    {exercises.length} ex
                  </span>
                  <ChevronDown className="w-4 h-4 text-text-secondary transition-transform duration-200 group-open:rotate-180 group-open:text-accent" />
                </div>
              </summary>

              <div className="px-3.5 sm:px-4 pb-4 pt-3 border-t border-border space-y-2">
                {exercises.map((we, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-surface/80 border border-border px-3 py-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-text-primary font-bold truncate flex items-center gap-2">
                        <span className="metric-numeral text-[11px] text-accent">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="truncate">{we.exercises?.name}</span>
                        {we.technique && (
                          <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-secondary/25 text-text-primary border border-secondary/40 whitespace-nowrap">
                            {we.technique}
                          </span>
                        )}
                      </span>

                      <span className="metric-numeral text-accent shrink-0">
                        {we.target_sets}x {we.target_reps}
                      </span>
                    </div>

                    {we.notes && (
                      <div className="mt-1.5 text-text-secondary flex items-start gap-1.5 pl-6">
                        <AlignLeft className="w-3 h-3 mt-0.5 shrink-0 text-accent/60" />
                        <span className="leading-relaxed">{we.notes}</span>
                      </div>
                    )}
                  </div>
                ))}

                <div className="pt-1">
                  <Link
                    href={`/workout/${workout.id}`}
                    className="w-full py-2.5 px-4 rounded-full bg-secondary hover:bg-secondary-hover text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
                  >
                    <Play className="w-3.5 h-3.5 fill-current text-accent" />
                    Iniciar {workout.name}
                  </Link>
                </div>
              </div>
            </details>
          )
        })}
      </div>
    </article>
  )
}