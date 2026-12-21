import { Skeleton } from "@/components/ui-primitives";

/** Shape-matched Delivery skeleton: title, summary, toggle, board columns. */
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading delivery" className="min-w-0">
      <span className="sr-only">Loading delivery. Please wait.</span>
      <Skeleton className="h-8 w-36" />
      <Skeleton className="mt-2 h-4 w-72 max-w-full" />
      <Skeleton className="mt-3 h-11 w-full max-w-xl" />
      <div className="mt-3 flex gap-1.5">
        <Skeleton className="h-10 w-44 rounded-full" />
        <Skeleton className="h-10 w-24 rounded-full" />
        <Skeleton className="h-10 w-24 rounded-full" />
      </div>
      <div className="mt-3 grid items-start gap-2.5 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, col) => (
          <div key={col} className="panel space-y-2 p-2.5">
            <Skeleton className="h-5 w-1/2" />
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="space-y-1.5 rounded-xl border border-line p-2.5">
                <Skeleton className="h-4 w-3/5" />
                <Skeleton className="h-3 w-4/5" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
