'use client'

import Link from 'next/link'
import { CheckCircle2, Clock, Dumbbell, Play, X } from 'lucide-react'
import ShareSessionButton from '@/components/ShareSessionButton'
import type { WeekDay } from '@/components/dashboard/WeekStrip'

type DayInspectorPanelProps = {
  day: WeekDay
  suggestedWorkoutName: string | null
  allWorkoutsHref: string
  onClose: () => void
}

export default function DayInspectorPanel({
  day,
  suggestedWorkoutName,
  allWorkoutsHref,
  onClose,
}: DayInspectorPanelProps) {
  const completedSessions = day.sessions.filter((s) => Boolean(s.completed_at))

  return (
    <div className="col-span-2 rounded-3xl bg-surface-hover/70 border border-secondary/50 p-4 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full bg-secondary text-white text-[11px] font-bold">
            {day.label}, dia {day.dayNumber}
          </span>
          <span className="text-xs font-semibold text-text-secondary">
            {day.isToday ? 'Hoje' : 'Dia da semana'}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-lg text-text-secondary hover:text-text-primary hover:bg-white/5 transition-colors cursor-pointer"
          aria-label="Fechar detalhes do dia"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Treino sugerido para o dia + botão que leva para escolher entre os demais treinos */}
      <div className="rounded-2xl bg-surface border border-border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
            Treino sugerido para o dia
          </p>
          <p className="text-sm font-heading font-extrabold text-text-primary flex items-center gap-1.5 mt-0.5 truncate">
            <Dumbbell className="w-4 h-4 text-accent shrink-0" />
            <span className="truncate">
              {suggestedWorkoutName || 'Treino Livre / Ficha'}
            </span>
          </p>
        </div>

        <Link
          href={allWorkoutsHref}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-accent text-[#030407] font-black text-xs shrink-0 shadow-neon hover:brightness-110 transition-all"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          Iniciar Treino
        </Link>
      </div>

      {/* Treinos já concluídos no dia + ações de compartilhar/foto */}
      {completedSessions.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-bold text-accent flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Concluído neste dia ({completedSessions.length})
          </p>

          {completedSessions.map((session) => {
            const setsCount = session.workout_logs?.length || 0
            const sessionName = session.workouts?.name || 'Treino Livre'
            const timeLabel = session.completed_at
              ? new Date(session.completed_at).toLocaleTimeString('pt-BR', {
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : null

            return (
              <div
                key={session.id}
                className="rounded-2xl bg-surface border border-border p-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-text-primary truncate">
                    {sessionName}
                  </p>
                  <div className="flex items-center gap-2 mt-1 text-[10px] text-text-secondary">
                    {timeLabel && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {timeLabel}
                      </span>
                    )}
                    <span>•</span>
                    <span className="font-semibold text-accent">{setsCount} sets</span>
                  </div>
                </div>

                <div className="shrink-0">
                  <ShareSessionButton sessionId={session.id} />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}