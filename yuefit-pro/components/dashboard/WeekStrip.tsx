'use client'

export type WeekSessionItem = {
  id: string
  started_at: string
  completed_at: string | null
  workouts?: { name?: string | null } | null
  workout_logs?: { id?: string }[] | null
}

export type WeekDay = {
  dateKey: string
  label: string
  dayNumber: number
  isToday: boolean
  sessions: WeekSessionItem[]
}

type WeekStripProps = {
  days: WeekDay[]
  selectedDateKey: string | null
  onSelectDay: (dateKey: string) => void
}

export default function WeekStrip({
  days,
  selectedDateKey,
  onSelectDay,
}: WeekStripProps) {
  return (
    <div className="grid grid-cols-7 gap-2 mb-6 animate-fade-in-up">
      {days.map((day) => {
        const hasWorkout = day.sessions.length > 0
        const isSelected = selectedDateKey === day.dateKey

        return (
          <button
            key={day.dateKey}
            type="button"
            onClick={() => onSelectDay(day.dateKey)}
            className={`flex flex-col items-center justify-center py-2.5 rounded-2xl border transition-all cursor-pointer ${
              isSelected
                ? 'ring-2 ring-accent bg-surface-hover text-text-primary border-accent/60'
                : day.isToday
                  ? 'bg-accent text-[#030407] border-accent shadow-neon'
                  : hasWorkout
                    ? 'bg-secondary/20 text-text-primary border-secondary/40 hover:border-secondary'
                    : 'bg-surface/70 text-text-secondary border-border hover:border-white/15'
            }`}
          >
            <span
              className={`text-[10px] font-bold uppercase tracking-wider ${
                day.isToday && !isSelected ? 'text-[#030407]/70' : ''
              }`}
            >
              {day.label}
            </span>
            <span className="text-sm font-heading font-extrabold mt-0.5">
              {day.dayNumber}
            </span>
            <span
              className={`w-1.5 h-1.5 rounded-full mt-1 ${
                hasWorkout
                  ? day.isToday && !isSelected
                    ? 'bg-[#030407]'
                    : 'bg-accent'
                  : 'bg-transparent'
              }`}
            />
          </button>
        )
      })}
    </div>
  )
}