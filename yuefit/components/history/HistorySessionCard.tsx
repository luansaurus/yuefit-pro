import Link from 'next/link'
import {
  AlignLeft,
  ChevronDown,
  Dumbbell,
  HeartPulse,
  Minus,
  Pencil,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import DeleteSessionButton from '@/components/DeleteSessionButton'
import ShareSessionButton from '@/components/ShareSessionButton'

export type ProgressionStatus = 'up' | 'down' | 'same' | null

export function getProgression(current: any, previous: any): ProgressionStatus {
  if (!previous) return null
  if (current.weight > previous.weight) return 'up'
  if (current.weight < previous.weight) return 'down'
  if (current.reps > previous.reps) return 'up'
  if (current.reps < previous.reps) return 'down'
  return 'same'
}

function ProgressionBadge({ status }: { status: ProgressionStatus }) {
  if (!status) return null
  if (status === 'up') {
    return (
      <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-500/15 text-emerald-400">
        <TrendingUp className="w-3 h-3" />
      </span>
    )
  }
  if (status === 'down') {
    return (
      <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-red-500/15 text-red-400">
        <TrendingDown className="w-3 h-3" />
      </span>
    )
  }
  return (
    <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-white/5 text-text-secondary">
      <Minus className="w-3 h-3" />
    </span>
  )
}

type HistorySessionCardProps = {
  session: any
  sessionIndex: number
  userId: string
  isLatest: boolean
  showLatestBadge: boolean
  signedPhotoUrl: string | null
  getPreviousLog: (
    currentIndex: number,
    exerciseId: string,
    setNumber: number,
    searchingForPartnerLog: boolean
  ) => any
}

export default function HistorySessionCard({
  session,
  sessionIndex,
  userId,
  isLatest,
  showLatestBadge,
  signedPhotoUrl,
  getPreviousLog,
}: HistorySessionCardProps) {
  const workoutData: any = Array.isArray(session.workouts)
    ? session.workouts[0]
    : session.workouts
  const workoutExercises = workoutData?.workout_exercises || []
  const sessionTitle = session.custom_name || workoutData?.name || 'Treino Livre'

  const dateFormatted = new Date(session.started_at).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
  })

  const exercisesMap = new Map<
    string,
    { exerciseId: string; notes: string | null; sets: Record<number, any> }
  >()

  session.workout_logs.forEach((log: any) => {
    const exName = log.exercises?.name || 'Desconhecido'
    if (!exercisesMap.has(exName)) {
      const exerciseInfo = workoutExercises.find(
        (we: any) => we.exercise_id === log.exercise_id
      )
      exercisesMap.set(exName, {
        exerciseId: log.exercise_id,
        notes: exerciseInfo?.notes || null,
        sets: {},
      })
    }

    const exData = exercisesMap.get(exName)!
    if (!exData.sets[log.set_number]) {
      exData.sets[log.set_number] = {
        set_number: log.set_number,
        personal: null,
        partner: null,
      }
    }

    const isMyLog = session.user_id === userId ? !log.is_partner : log.is_partner
    if (isMyLog) {
      exData.sets[log.set_number].personal = log
    } else {
      exData.sets[log.set_number].partner = log
    }
  })

  return (
    <details
      className={`group relative rounded-[1.75rem] bg-surface border overflow-hidden transition-colors [&_summary::-webkit-details-marker]:hidden ${
        isLatest && showLatestBadge ? 'border-secondary/60' : 'border-border hover:border-white/15'
      }`}
    >
      {isLatest && showLatestBadge && (
        <div className="absolute -top-20 -right-20 w-48 h-48 rounded-full bg-secondary/20 blur-3xl pointer-events-none" />
      )}

      <summary className="relative z-10 flex items-center justify-between gap-2 p-4 cursor-pointer hover:bg-surface-hover/50 transition-colors select-none outline-none">
        <div className="flex items-center gap-3 min-w-0">
          <span className="metric-numeral text-xs text-accent bg-background px-2.5 py-1 rounded-full border border-border shrink-0">
            {dateFormatted}
          </span>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-heading font-bold text-text-primary group-open:text-accent transition-colors truncate">
                {sessionTitle}
              </h2>
              {isLatest && showLatestBadge && (
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary text-white text-[9px] font-bold uppercase tracking-wider shrink-0">
                  <Sparkles className="w-2.5 h-2.5 text-accent" />
                  Último
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <ShareSessionButton sessionId={session.id} userId={userId} />

          <Link
            href={`/workout/${session.id}/edit`}
            className="p-2 rounded-full bg-background border border-border text-text-secondary hover:text-accent hover:border-accent/40 active:scale-95 transition-all"
            title="Editar Treino"
            aria-label="Editar Treino"
          >
            <Pencil className="w-3.5 h-3.5" />
          </Link>

          <DeleteSessionButton sessionId={session.id} />

          <div className="p-1.5 rounded-full text-text-secondary group-open:text-accent group-open:bg-secondary/25 transition-colors">
            <ChevronDown className="w-4 h-4 group-open:rotate-180 transition-transform duration-200" />
          </div>
        </div>
      </summary>

      <div className="relative z-10 p-4 bg-background/60 border-t border-border space-y-3">
        {session.cardio_type && session.cardio_minutes && (
          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-secondary/20 border border-secondary/40 text-text-primary">
            <span className="text-xs font-bold flex items-center gap-2">
              <HeartPulse className="w-4 h-4 text-accent shrink-0" />
              Cardio: {session.cardio_type}
            </span>
            <span className="metric-numeral text-xs text-accent">
              {session.cardio_minutes} min
              {session.cardio_distance ? ` • ${session.cardio_distance} km` : ''}
            </span>
          </div>
        )}

        {signedPhotoUrl && (
          <div className="rounded-2xl overflow-hidden border border-border bg-background max-w-xs mx-auto">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={signedPhotoUrl}
              alt={`Registro do treino ${sessionTitle}`}
              className="w-full h-56 object-cover"
            />
          </div>
        )}

        {exercisesMap.size === 0 ? (
          <p className="text-xs text-text-secondary text-center py-3">
            Atividade livre registrada sem séries específicas.
          </p>
        ) : (
          Array.from(exercisesMap.entries()).map(([exerciseName, data], exIndex) => {
            const setsArray = Object.values(data.sets).sort(
              (a: any, b: any) => a.set_number - b.set_number
            )

            return (
              <div
                key={exIndex}
                className="rounded-2xl bg-surface border border-border overflow-hidden"
              >
                <div className="px-3.5 py-2.5 flex items-center justify-between bg-background/40 border-b border-border">
                  <h4 className="text-sm font-heading font-bold text-text-primary flex items-center gap-2">
                    <Dumbbell className="w-3.5 h-3.5 text-accent shrink-0" />
                    {exerciseName}
                  </h4>
                  <span className="metric-numeral text-[11px] text-text-secondary">
                    {setsArray.length} {setsArray.length === 1 ? 'série' : 'séries'}
                  </span>
                </div>

                {data.notes && (
                  <div className="px-3.5 py-2 bg-surface-hover/30 border-b border-border text-xs text-text-secondary flex items-start gap-2">
                    <AlignLeft className="w-3.5 h-3.5 shrink-0 mt-0.5 text-accent/60" />
                    <span className="leading-relaxed">{data.notes}</span>
                  </div>
                )}

                <div className="p-2.5 space-y-1.5">
                  {setsArray.map((set: any, i: number) => {
                    const prevPersonal = set.personal
                      ? getPreviousLog(sessionIndex, data.exerciseId, set.set_number, false)
                      : null
                    const prevPartner = set.partner
                      ? getPreviousLog(sessionIndex, data.exerciseId, set.set_number, true)
                      : null

                    const progPersonal = getProgression(set.personal, prevPersonal)
                    const progPartner = getProgression(set.partner, prevPartner)

                    return (
                      <div
                        key={i}
                        className="flex flex-col sm:flex-row justify-between items-stretch text-sm bg-background p-2.5 rounded-xl border border-border gap-2 sm:gap-0"
                      >
                        <div className="flex items-center justify-center sm:justify-start w-full sm:w-16 shrink-0 border-b sm:border-b-0 sm:border-r border-border pb-1.5 sm:pb-0 sm:pr-2.5">
                          <span className="metric-numeral text-[11px] uppercase font-bold text-text-secondary">
                            {set.set_number}º Set
                          </span>
                        </div>

                        <div className="flex-1 flex justify-around items-center divide-x divide-border">
                          {set.personal && (
                            <div className="flex-1 flex flex-col items-center px-2">
                              <span className="text-[9px] uppercase font-bold text-text-secondary mb-0.5 tracking-widest">
                                Você
                              </span>
                              <span className="inline-flex items-center gap-1.5">
                                <ProgressionBadge status={progPersonal} />
                                <span className="metric-numeral font-bold text-text-primary text-sm">
                                  {set.personal.weight}kg{' '}
                                  <span className="text-[11px] text-text-secondary mx-0.5">
                                    ×
                                  </span>{' '}
                                  {set.personal.reps}
                                </span>
                              </span>
                            </div>
                          )}

                          {set.partner && (
                            <div className="flex-1 flex flex-col items-center px-2">
                              <span className="text-[9px] uppercase font-bold text-accent mb-0.5 tracking-widest">
                                Dupla
                              </span>
                              <span className="inline-flex items-center gap-1.5">
                                <ProgressionBadge status={progPartner} />
                                <span className="metric-numeral font-bold text-accent text-sm">
                                  {set.partner.weight}kg{' '}
                                  <span className="text-[11px] text-accent/60 mx-0.5">
                                    ×
                                  </span>{' '}
                                  {set.partner.reps}
                                </span>
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })
        )}
      </div>
    </details>
  )
}