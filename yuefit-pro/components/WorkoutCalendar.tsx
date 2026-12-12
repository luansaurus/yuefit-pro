'use client'

import { useState } from 'react'
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Dumbbell,
  Flame,
} from 'lucide-react'
import ShareSessionButton from '@/components/ShareSessionButton'

export type CalendarSession = {
  id: string
  started_at: string | null
  completed_at: string | null
  workouts?: { name?: string | null } | null
  workout_logs?: { id?: string }[] | null
}

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate()
const getFirstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay()
const formatDateStr = (date: Date) => {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export default function WorkoutCalendar({
  sessions,
  title = 'Frequência mensal',
}: {
  sessions: CalendarSession[]
  title?: string
}) {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState<string>(formatDateStr(new Date()))

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()

  const daysInMonth = getDaysInMonth(year, month)
  const firstDay = getFirstDayOfMonth(year, month)
  const todayStr = formatDateStr(new Date())

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1))
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1))

  // Agrupa sessões concluídas por data YYYY-MM-DD
  const sessionsByDay = new Map<string, CalendarSession[]>()
  for (const s of sessions) {
    if (!s.completed_at) continue
    const key = formatDateStr(new Date(s.started_at || s.completed_at))
    const list = sessionsByDay.get(key) || []
    list.push(s)
    sessionsByDay.set(key, list)
  }

  const days: (Date | null)[] = []
  for (let i = 0; i < firstDay; i++) days.push(null)
  for (let i = 1; i <= daysInMonth; i++) days.push(new Date(year, month, i))

  const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`
  const trainedDaysInMonth = Array.from(sessionsByDay.keys()).filter((k) =>
    k.startsWith(monthPrefix)
  ).length

  const selectedSessions = sessionsByDay.get(selectedDate) || []
  const monthLabel = currentDate.toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric',
  })

  return (
    <div className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-5">
      {/* Topo com mês e contador */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-heading font-bold text-text-primary flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-accent" />
            {title}
          </h2>
          <p className="text-xs text-text-secondary mt-0.5 capitalize">
            {monthLabel} •{' '}
            <span className="font-bold text-accent">{trainedDaysInMonth}</span>{' '}
            {trainedDaysInMonth === 1 ? 'dia treinado' : 'dias treinados'}
          </p>
        </div>

        <div className="flex items-center gap-1 bg-background/70 rounded-full p-1 border border-border">
          <button
            type="button"
            onClick={prevMonth}
            aria-label="Mês anterior"
            className="p-1.5 rounded-full hover:bg-surface-hover text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={nextMonth}
            aria-label="Próximo mês"
            className="p-1.5 rounded-full hover:bg-surface-hover text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Dias da semana */}
      <div>
        <div className="grid grid-cols-7 gap-1.5 mb-2 text-center">
          {WEEKDAYS.map((day) => (
            <span
              key={day}
              className="text-[10px] font-bold text-text-secondary/75 uppercase tracking-wider"
            >
              {day}
            </span>
          ))}
        </div>

        {/* Grade de dias */}
        <div className="grid grid-cols-7 gap-1.5">
          {days.map((date, idx) => {
            if (!date) return <div key={`empty-${idx}`} className="aspect-square" />

            const dateStr = formatDateStr(date)
            const isToday = dateStr === todayStr
            const isSelected = dateStr === selectedDate
            const hasTrained = (sessionsByDay.get(dateStr)?.length || 0) > 0

            return (
              <button
                key={dateStr}
                type="button"
                onClick={() => setSelectedDate(dateStr)}
                className={`aspect-square rounded-2xl flex flex-col items-center justify-center gap-1 border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-accent text-[#030407] border-accent shadow-neon font-black'
                    : hasTrained
                      ? 'bg-secondary/25 text-text-primary border-secondary/50 hover:border-secondary'
                      : isToday
                        ? 'bg-surface-hover text-accent border-accent/40'
                        : 'bg-background/50 text-text-secondary border-border hover:border-white/15'
                }`}
              >
                <span className="text-xs font-heading font-bold leading-none">
                  {date.getDate()}
                </span>
                {hasTrained ? (
                  <Flame
                    className={`w-3 h-3 ${
                      isSelected ? 'text-[#030407] fill-[#030407]/25' : 'text-accent fill-accent/25'
                    }`}
                  />
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full bg-transparent" />
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Sessões do dia selecionado */}
      <div className="pt-4 border-t border-border space-y-2.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-text-secondary">
          Registros em{' '}
          {new Date(`${selectedDate}T12:00:00`).toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: 'long',
          })}
        </p>

        {selectedSessions.length > 0 ? (
          <div className="space-y-2">
            {selectedSessions.map((session) => (
              <div
                key={session.id}
                className="rounded-2xl bg-surface-hover/65 border border-border p-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-heading font-bold text-text-primary flex items-center gap-1.5 truncate">
                    <Dumbbell className="w-3.5 h-3.5 text-accent shrink-0" />
                    <span className="truncate">{session.workouts?.name || 'Treino Livre'}</span>
                  </p>
                  <div className="flex items-center gap-2 mt-1 text-[11px] text-text-secondary">
                    {session.completed_at && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(session.completed_at).toLocaleTimeString('pt-BR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    )}
                    <span>•</span>
                    <span className="font-bold text-accent">
                      {session.workout_logs?.length || 0} sets
                    </span>
                  </div>
                </div>

                <div className="shrink-0">
                  <ShareSessionButton sessionId={session.id} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-4 rounded-2xl bg-background/40 border border-dashed border-border">
            <p className="text-xs font-semibold text-text-secondary">
              Descanso ou nenhum treino registrado neste dia.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}