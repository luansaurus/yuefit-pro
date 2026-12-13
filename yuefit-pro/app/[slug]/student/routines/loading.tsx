import { Skeleton } from '@/components/ui/Skeleton'

export default function RoutinesLoading() {
  return (
    <div className="min-h-screen pb-28 md:pb-12 bg-background">
      <div className="h-18 border-b border-border bg-background/85" />

      <main className="max-w-xl mx-auto px-5 mt-6 space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-2.5 w-20 rounded-full" />
            <Skeleton className="h-9 w-48 rounded-xl" />
            <Skeleton className="h-3 w-32 rounded-full" />
          </div>
          <Skeleton className="h-10 w-28 rounded-full" />
        </div>

        {Array.from({ length: 2 }).map((_, i) => (
          <div
            key={i}
            className="rounded-[2rem] bg-surface border border-border overflow-hidden"
          >
            <div className="p-5 sm:p-6 border-b border-border flex items-start justify-between gap-3">
              <div className="space-y-2.5 flex-1">
                <div className="flex gap-2">
                  <Skeleton className="h-5 w-20 rounded-full" />
                  <Skeleton className="h-5 w-16 rounded-full" />
                </div>
                <Skeleton className="h-7 w-48 rounded-xl" />
                <Skeleton className="h-3 w-32 rounded-full" />
              </div>
              <div className="flex gap-1.5">
                <Skeleton className="w-8 h-8 rounded-full" />
                <Skeleton className="w-8 h-8 rounded-full" />
              </div>
            </div>

            <div className="p-4 sm:p-5 space-y-2.5">
              {Array.from({ length: 3 }).map((_, j) => (
                <div
                  key={j}
                  className="rounded-2xl bg-background/60 border border-border p-4 flex items-center justify-between"
                >
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-36 rounded-full" />
                    <Skeleton className="h-3 w-24 rounded-full" />
                  </div>
                  <Skeleton className="h-6 w-14 rounded-full" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </main>
    </div>
  )
}