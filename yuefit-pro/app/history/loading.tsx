import { Skeleton } from '@/components/ui/Skeleton'

export default function HistoryLoading() {
  return (
    <div className="min-h-screen pb-28 md:pb-12 bg-background">
      <div className="h-18 border-b border-border bg-background/85" />

      <main className="max-w-xl mx-auto px-5 mt-6 space-y-6">
        <div className="flex items-center gap-3.5">
          <Skeleton className="w-9 h-9 rounded-full shrink-0" />
          <div className="space-y-2">
            <Skeleton className="h-2.5 w-24 rounded-full" />
            <Skeleton className="h-8 w-56 rounded-xl" />
          </div>
        </div>

        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="rounded-[1.75rem] bg-surface border border-border p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 flex-1">
                <Skeleton className="h-7 w-16 rounded-full shrink-0" />
                <Skeleton className="h-4 w-40 rounded-full" />
              </div>
              <div className="flex items-center gap-1.5">
                <Skeleton className="w-8 h-8 rounded-full" />
                <Skeleton className="w-8 h-8 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}