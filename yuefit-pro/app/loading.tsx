import { Skeleton } from '@/components/ui/Skeleton'

export default function DashboardLoading() {
  return (
    <div className="min-h-screen pb-28 md:pb-12 bg-background">
      <div className="h-18 border-b border-border bg-background/85">
        <div className="max-w-xl mx-auto px-5 h-full flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Skeleton className="w-8 h-8 rounded-xl" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
          <Skeleton className="w-9 h-9 rounded-full" />
        </div>
      </div>

      <main className="max-w-xl mx-auto px-5 mt-6 space-y-6">
        {/* Saudação */}
        <div className="space-y-2">
          <Skeleton className="h-3 w-28 rounded-full" />
          <Skeleton className="h-9 w-52 rounded-xl" />
        </div>

        {/* HeroWorkoutCard */}
        <div className="rounded-[2rem] bg-surface border border-border p-6 space-y-5">
          <div className="flex items-center justify-between">
            <Skeleton className="h-6 w-28 rounded-full" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-8 w-56 rounded-xl" />
            <Skeleton className="h-4 w-40 rounded-full" />
          </div>
          <Skeleton className="h-13 w-full rounded-full" />
        </div>

        {/* WeekStrip */}
        <div className="rounded-[2rem] bg-surface border border-border p-4 grid grid-cols-7 gap-2">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="flex flex-col items-center gap-2 py-1">
              <Skeleton className="h-2.5 w-6 rounded-full" />
              <Skeleton className="w-9 h-9 rounded-full" />
            </div>
          ))}
        </div>

        {/* Bento KPIs */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-3xl bg-surface border border-border p-4 space-y-2.5">
            <Skeleton className="h-3 w-20 rounded-full" />
            <Skeleton className="h-8 w-16 rounded-xl" />
          </div>
          <div className="rounded-3xl bg-surface border border-border p-4 space-y-2.5">
            <Skeleton className="h-3 w-24 rounded-full" />
            <Skeleton className="h-8 w-16 rounded-xl" />
          </div>
        </div>
      </main>
    </div>
  )
}