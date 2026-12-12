import { Skeleton } from './Skeleton'

type PageSkeletonVariant = 'default' | 'workout' | 'form'

export default function PageSkeleton({
  variant = 'default',
}: {
  variant?: PageSkeletonVariant
}) {
  return (
    <div className="min-h-screen bg-background pb-28">
      {/* Header */}
      <header className="h-18 border-b border-border bg-background/85 sticky top-0 z-30">
        <div className="max-w-xl mx-auto px-5 h-full flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Skeleton className="w-9 h-9 rounded-full shrink-0" />
            <div className="space-y-1.5">
              <Skeleton className="h-2.5 w-20 rounded-full" />
              <Skeleton className="h-4 w-36 rounded-full" />
            </div>
          </div>
          <Skeleton className="w-9 h-9 rounded-full shrink-0" />
        </div>
      </header>

      <main className="max-w-xl mx-auto px-5 mt-6 space-y-5">
        {variant === 'workout' && (
          <>
            <div className="rounded-[2rem] bg-surface border border-border p-6 space-y-5">
              <Skeleton className="h-6 w-28 rounded-full" />
              <Skeleton className="h-9 w-56 rounded-xl" />
              <Skeleton className="h-14 w-full rounded-2xl" />
              <Skeleton className="h-14 w-full rounded-full" />
            </div>

            <div className="rounded-[2rem] bg-surface border border-border p-5 space-y-3">
              <Skeleton className="h-3 w-32 rounded-full" />
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-2xl bg-background/60 border border-border px-3.5 py-3"
                >
                  <Skeleton className="h-4 w-44 rounded-full" />
                  <Skeleton className="h-6 w-14 rounded-full" />
                </div>
              ))}
            </div>
          </>
        )}

        {variant === 'form' && (
          <>
            <div className="space-y-2">
              <Skeleton className="h-8 w-48 rounded-xl" />
              <Skeleton className="h-3.5 w-64 rounded-full" />
            </div>

            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="rounded-[1.75rem] bg-surface border border-border p-4 space-y-3"
              >
                <Skeleton className="h-4 w-40 rounded-full" />
                <div className="space-y-2">
                  <Skeleton className="h-12 w-full rounded-2xl" />
                  <Skeleton className="h-12 w-full rounded-2xl" />
                </div>
              </div>
            ))}
          </>
        )}

        {variant === 'default' && (
          <>
            <div className="flex items-end justify-between gap-4">
              <div className="space-y-2">
                <Skeleton className="h-2.5 w-20 rounded-full" />
                <Skeleton className="h-9 w-52 rounded-xl" />
              </div>
              <Skeleton className="h-10 w-24 rounded-full" />
            </div>

            <div className="rounded-[2rem] bg-surface border border-border p-6 space-y-4">
              <Skeleton className="h-6 w-28 rounded-full" />
              <Skeleton className="h-8 w-48 rounded-xl" />
              <Skeleton className="h-12 w-full rounded-full" />
            </div>

            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="rounded-[1.75rem] bg-surface border border-border p-4 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 flex-1">
                    <Skeleton className="h-8 w-16 rounded-full shrink-0" />
                    <Skeleton className="h-4 w-40 rounded-full" />
                  </div>
                  <Skeleton className="w-8 h-8 rounded-full shrink-0" />
                </div>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  )
}