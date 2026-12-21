import { Skeleton } from "@/components/ui-primitives";

/** Shape-matched lead profile skeleton: back link, name, contact
 *  actions, detail panels. */
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading lead" className="min-w-0">
      <span className="sr-only">Loading lead. Please wait.</span>
      <Skeleton className="h-11 w-36 rounded-full sm:h-6 sm:w-64 sm:rounded-xl" />
      <div className="mt-3 flex items-start gap-3">
        <Skeleton className="h-12 w-12 shrink-0 rounded-full" />
        <div className="min-w-0 flex-1 space-y-2">
          <Skeleton className="h-7 w-56 max-w-full" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Skeleton className="h-11 w-32 rounded-full" />
        <Skeleton className="h-11 w-24 rounded-full" />
        <Skeleton className="h-11 w-36 rounded-full" />
      </div>
      <div className="mt-3 grid items-start gap-3 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="panel space-y-2.5 p-4">
            <Skeleton className="h-5 w-40" />
            {Array.from({ length: 4 }).map((_, j) => <Skeleton key={j} className="h-4 w-full" />)}
          </div>
        ))}
      </div>
    </div>
  );
}
