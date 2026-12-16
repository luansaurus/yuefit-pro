import { CalendarOff, Clock } from 'lucide-react'
import type { GymClosure } from '@/components/admin/types'

function getTodayBrazilISO() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
  }).format(new Date())
}

function diffDays(fromISO: string, toISO: string) {
  const [y1, m1, d1] = fromISO.split('-').map(Number)
  const [y2, m2, d2] = toISO.split('-').map(Number)
  const t1 = Date.UTC(y1, m1 - 1, d1)
  const t2 = Date.UTC(y2, m2 - 1, d2)
  return Math.round((t2 - t1) / 86_400_000)
}

function formatDateBR(dateStr: string) {
  const [y, m, d] = dateStr.split('-')
  return `${d}/${m}`
}

export default function GymClosureBanner({
  closures = [],
  gymName,
}: {
  closures?: GymClosure[]
  gymName: string
}) {
  if (!closures || closures.length === 0) return null

  const todayISO = getTodayBrazilISO()

  // Mostra avisos em andamento hoje ou que começam nos próximos 15 dias
  const upcoming = closures
    .filter((item) => {
      const end = item.end_date || item.start_date
      if (end < todayISO) return false
      const daysUntilStart = diffDays(todayISO, item.start_date)
      return daysUntilStart <= 15
    })
    .sort((a, b) => a.start_date.localeCompare(b.start_date))

  if (upcoming.length === 0) return null

  return (
    <div className="space-y-2.5 mb-5 animate-fade-in-up">
      {upcoming.map((item) => {
        const end = item.end_date || item.start_date
        const isToday = item.start_date <= todayISO && end >= todayISO
        const daysUntil = diffDays(todayISO, item.start_date)
        const isRange = Boolean(item.end_date && item.end_date !== item.start_date)

        const dateLabel = isToday
          ? isRange
            ? `Em andamento até ${formatDateBR(end)}`
            : 'Hoje'
          : daysUntil === 1
            ? isRange
              ? `Amanhã (${formatDateBR(item.start_date)} a ${formatDateBR(end)})`
              : `Amanhã (${formatDateBR(item.start_date)})`
            : isRange
              ? `De ${formatDateBR(item.start_date)} a ${formatDateBR(end)}`
              : `Dia ${formatDateBR(item.start_date)}`

        const toneClasses = item.is_closed
          ? 'bg-red-500/10 border-red-500/30 text-red-200'
          : 'bg-amber-500/10 border-amber-500/30 text-amber-100'

        const iconBg = item.is_closed
          ? 'bg-red-500/20 text-red-400'
          : 'bg-amber-500/20 text-amber-400'

        return (
          <div
            key={item.id}
            className={`p-4 rounded-3xl border flex items-start gap-3.5 ${toneClasses}`}
          >
            <div className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${iconBg}`}>
              {item.is_closed ? (
                <CalendarOff className="w-4 h-4" />
              ) : (
                <Clock className="w-4 h-4" />
              )}
            </div>

            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-black uppercase tracking-wider text-text-primary">
                  Aviso — {gymName}
                </p>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-background/60 text-text-primary">
                  {dateLabel}
                </span>
              </div>

              <p className="text-sm font-semibold text-text-primary">
                {item.title}:{' '}
                {item.is_closed
                  ? 'não haverá expediente.'
                  : `funcionamento especial das ${item.open || '--:--'} às ${item.close || '--:--'}.`}
              </p>

              {item.message && (
                <p className="text-xs text-text-secondary pt-0.5">{item.message}</p>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}