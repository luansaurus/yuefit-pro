'use client'

import Link from 'next/link'
import { ArrowUpRight, Dumbbell, Flame, History } from 'lucide-react'
import DayInspectorPanel from '@/components/dashboard/DayInspectorPanel'
import type { WeekDay } from '@/components/dashboard/WeekStrip'
import { useOptionalGym } from '@/contexts/GymContext'

type WeeklyBar = {
  label: string
  count: number
}

type DashboardBentoProps = {
  weeklyCompleted: number
  weeklyGoal: number
  weeklyBars: WeeklyBar[]
  workoutsInRoutine: number
  totalSessions: number
  weekDays: WeekDay[]
  selectedDateKey: string | null
  onSelectDateKey: (dateKey: string | null) => void
  suggestedWorkoutsByDay: Record<string, string | null>
  allWorkoutsHref: string
}

export default function DashboardBento({
  weeklyCompleted,
  weeklyGoal,
  weeklyBars,
  workoutsInRoutine,
  totalSessions,
  weekDays,
  selectedDateKey,
  onSelectDateKey,
  suggestedWorkoutsByDay,
  allWorkoutsHref,
}: DashboardBentoProps) {
  const gymCtx = useOptionalGym()

  const routinesHref = gymCtx ? gymCtx.gymPath('/student/routines') : '/routines'
  const historyHref = gymCtx ? gymCtx.gymPath('/student/history') : '/history'

  const safeGoal = Math.max(weeklyGoal, 1)
  const progress = Math.min(weeklyCompleted / safeGoal, 1)
  const radius = 28
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference * (1 - progress)
  const maxBar = Math.max(...weeklyBars.map((b) => b.count), 1)

  const selectedDay = weekDays.find((d) => d.dateKey === selectedDateKey) || null

  return (
    <div className="grid grid-cols-2 gap-3.5 animate-fade-in-up delay-200">
      {/* Painel interativo dentro do Bento ao clicar em um dia */}
      {selectedDay && (
        <DayInspectorPanel
          day={selectedDay}
          suggestedWorkoutName={suggestedWorkoutsByDay[selectedDay.dateKey] ?? null}
          allWorkoutsHref={allWorkoutsHref}
          onClose={() => onSelectDateKey(null)}
        />
      )}

      {/* Widget 1: Meta da Semana (Anel) */}
      <div className="rounded-3xl bg-surface border border-border p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold text-text-secondary">Meta Semanal</span>
          <Flame className="w-4 h-4 text-accent" />
        </div>

        <div className="flex items-center justify-center my-1">
          <div className="relative w-20 h-20 flex items-center justify-center">
            <svg className="w-20 h-20 -rotate-90" viewBox="0 0 72 72">
              <circle
                cx="36"
                cy="36"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="7"
              />
              <circle
                cx="36"
                cy="36"
                r={radius}
                fill="none"
                stroke="var(--theme-accent)"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
              />
            </svg>
            <div className="absolute text-center">
              <span className="text-lg font-heading font-extrabold text-text-primary leading-none">
                {weeklyCompleted}
              </span>
              <span className="text-[11px] font-bold text-text-secondary">/{safeGoal}</span>
            </div>
          </div>
        </div>

        <p className="text-[11px] text-text-secondary text-center mt-2">
          {weeklyCompleted >= safeGoal ? 'Meta batida!' : 'treinos nesta semana'}
        </p>
      </div>

      {/* Widget 2: Ritmo nas últimas 5 semanas (Barras) */}
      <div className="rounded-3xl bg-surface border border-border p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold text-text-secondary">Ritmo</span>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-secondary/25 text-text-primary">
            5 sem
          </span>
        </div>

        <div className="flex items-end justify-between gap-2 h-20 px-1">
          {weeklyBars.map((bar, idx) => {
            const heightPct = Math.max((bar.count / maxBar) * 100, bar.count > 0 ? 18 : 8)
            const isCurrent = idx === weeklyBars.length - 1
            return (
              <div key={bar.label} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                <div className="w-full max-w-[14px] h-full bg-white/5 rounded-full flex items-end overflow-hidden">
                  <div
                    className={`w-full rounded-full transition-all ${
                      isCurrent ? 'bg-accent' : 'bg-secondary'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span className="text-[9px] font-bold text-text-secondary">{bar.label}</span>
              </div>
            )
          })}
        </div>

        <p className="text-[11px] text-text-secondary text-center mt-2">
          frequência semanal
        </p>
      </div>

      {/* Widget 3: Fichas */}
      <Link
        href={routinesHref}
        className="rounded-3xl bg-surface border border-border p-4 hover:border-secondary/60 transition-all group flex flex-col justify-between"
      >
        <div className="flex items-center justify-between mb-3">
          <div className="w-8 h-8 rounded-xl bg-secondary/20 text-white flex items-center justify-center">
            <Dumbbell className="w-4 h-4" />
          </div>
          <ArrowUpRight className="w-4 h-4 text-text-secondary group-hover:text-accent transition-colors" />
        </div>
        <div>
          <p className="text-2xl font-heading font-extrabold text-text-primary">{workoutsInRoutine}</p>
          <p className="text-[11px] font-bold text-text-secondary">Treinos na Ficha</p>
        </div>
      </Link>

      {/* Widget 4: Histórico Total */}
      <Link
        href={historyHref}
        className="rounded-3xl bg-surface border border-border p-4 hover:border-accent/50 transition-all group flex flex-col justify-between"
      >
        <div className="flex items-center justify-between mb-3">
          <div className="w-8 h-8 rounded-xl bg-accent/15 text-accent flex items-center justify-center">
            <History className="w-4 h-4" />
          </div>
          <ArrowUpRight className="w-4 h-4 text-text-secondary group-hover:text-accent transition-colors" />
        </div>
        <div>
          <p className="text-2xl font-heading font-extrabold text-text-primary">{totalSessions}</p>
          <p className="text-[11px] font-bold text-text-secondary">Sessões Feitas</p>
        </div>
      </Link>
    </div>
  )
}