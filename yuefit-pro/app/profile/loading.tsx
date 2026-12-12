import { Skeleton } from '@/components/ui/Skeleton'

export default function ProfileLoading() {
  return (
    <div className="min-h-screen pb-28 md:pb-12 bg-background">
      {/* Header */}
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
        {/* ProfileHero */}
        <div className="rounded-[2rem] bg-surface border border-border p-6 flex flex-col items-center text-center space-y-4">
          <Skeleton className="w-24 h-24 rounded-full" />

          <div className="space-y-2 flex flex-col items-center">
            <Skeleton className="h-7 w-44 rounded-xl" />
            <Skeleton className="h-3.5 w-52 rounded-full" />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <Skeleton className="h-7 w-24 rounded-full" />
            <Skeleton className="h-7 w-28 rounded-full" />
          </div>
        </div>

        {/* ProfileTabs */}
        <div className="rounded-full bg-surface border border-border p-1.5 grid grid-cols-3 gap-1.5">
          <Skeleton className="h-10 rounded-full" />
          <Skeleton className="h-10 rounded-full" />
          <Skeleton className="h-10 rounded-full" />
        </div>

        {/* Card Principal (Calendário / Medidas) */}
        <div className="rounded-[2rem] bg-surface border border-border p-5 space-y-5">
          <div className="flex items-center justify-between">
            <div className="space-y-1.5">
              <Skeleton className="h-2.5 w-24 rounded-full" />
              <Skeleton className="h-5 w-36 rounded-full" />
            </div>
            <div className="flex items-center gap-1.5">
              <Skeleton className="w-8 h-8 rounded-full" />
              <Skeleton className="w-8 h-8 rounded-full" />
            </div>
          </div>

          {/* Grid simulando o calendário mensal */}
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: 28 }).map((_, i) => (
              <Skeleton key={i} className="aspect-square w-full rounded-xl" />
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}