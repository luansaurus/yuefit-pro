import { Skeleton } from '@/components/ui/Skeleton'

export default function ActiveWorkoutSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="space-y-4 animate-fade-in-up">
      {/* Barra de Progresso */}
      <div className="rounded-3xl bg-surface border border-border p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-3 w-32 rounded-full" />
          <Skeleton className="h-4 w-20 rounded-full" />
        </div>
        <Skeleton className="h-2 w-full rounded-full" />
      </div>

      {/* Card de Cardio */}
      <div className="rounded-[1.75rem] bg-surface border border-border p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <Skeleton className="w-10 h-10 rounded-xl shrink-0" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-28 rounded-full" />
            <Skeleton className="h-3 w-44 rounded-full" />
          </div>
        </div>
        <Skeleton className="w-12 h-7 rounded-full shrink-0" />
      </div>

      {/* Cards de Exercícios */}
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-[1.75rem] bg-surface border border-border overflow-hidden flex items-stretch"
        >
          <div className="w-9 border-r border-border bg-background/40 flex flex-col items-center justify-center gap-2 py-3 shrink-0">
            <Skeleton className="w-3.5 h-3.5 rounded-full" />
            <Skeleton className="w-3.5 h-3.5 rounded-full" />
          </div>

          <div className="flex-1 p-4 flex items-center justify-between gap-3">
            <div className="space-y-2 flex-1">
              <Skeleton className="h-2.5 w-8 rounded-full" />
              <Skeleton className="h-4 w-44 rounded-full" />
            </div>
            <Skeleton className="h-7 w-16 rounded-full shrink-0" />
          </div>
        </div>
      ))}

      {/* Barra fixa inferior */}
      <div className="fixed bottom-0 inset-x-0 z-30 bg-background/90 backdrop-blur-xl border-t border-border p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <div className="max-w-xl mx-auto">
          <Skeleton className="h-14 w-full rounded-full" />
        </div>
      </div>
    </div>
  )
}