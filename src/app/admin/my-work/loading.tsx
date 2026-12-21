import { Skeleton } from "@/components/ui-primitives";

/** Shape-matched Today's work skeleton: title, scope toggle,
 *  today summary, type tiles, work rows. */
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading today's work" className="min-w-0">
      <span className="sr-only">Loading today&apos;s work. Please wait.</span>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <Skeleton className="h-8 w-44" />
          <Skeleton className="mt-2 h-4 w-56" />
        </div>
        <Skeleton className="h-11 w-48 rounded-full" />
      </div>
      <Skeleton className="mt-3 h-5 w-72 max-w-full" />
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16" />)}
      </div>
      <div className="panel mt-3 space-y-2 p-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 border-b border-line pb-2 last:border-0">
            <div className="min-w-0 flex-1 space-y-1.5">
              <Skeleton className="h-4 w-2/5" />
              <Skeleton className="h-3 w-3/5" />
            </div>
            <Skeleton className="h-6 w-20 shrink-0 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
