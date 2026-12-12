'use client'

import { useState } from 'react'
import WeekStrip, { type WeekDay } from '@/components/dashboard/WeekStrip'
import DashboardBento from '@/components/dashboard/DashboardBento'

type WeeklyBar = {
  label: string
  count: number
}

type DashboardInteractiveSectionProps = {
  weekDays: WeekDay[]
  suggestedWorkoutsByDay: Record<string, string | null>
  allWorkoutsHref: string
  weeklyCompleted: number
  weeklyGoal: number
  weeklyBars: WeeklyBar[]
  workoutsInRoutine: number
  totalSessions: number
}

export default function DashboardInteractiveSection({
  weekDays,
  suggestedWorkoutsByDay,
  allWorkoutsHref,
  weeklyCompleted,
  weeklyGoal,
  weeklyBars,
  workoutsInRoutine,
  totalSessions,
}: DashboardInteractiveSectionProps) {
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null)

  const handleToggleDay = (dateKey: string) => {
    setSelectedDateKey((prev) => (prev === dateKey ? null : dateKey))
  }

  return (
    <>
      <WeekStrip
        days={weekDays}
        selectedDateKey={selectedDateKey}
        onSelectDay={handleToggleDay}
      />

      <DashboardBento
        weeklyCompleted={weeklyCompleted}
        weeklyGoal={weeklyGoal}
        weeklyBars={weeklyBars}
        workoutsInRoutine={workoutsInRoutine}
        totalSessions={totalSessions}
        weekDays={weekDays}
        selectedDateKey={selectedDateKey}
        onSelectDateKey={setSelectedDateKey}
        suggestedWorkoutsByDay={suggestedWorkoutsByDay}
        allWorkoutsHref={allWorkoutsHref}
      />
    </>
  )
}