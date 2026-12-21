import { Skeleton } from "@/components/ui-primitives";

/** Shape-matched CRM skeleton: title, search, section cards, chips, rows. */
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading CRM" className="min-w-0">
      <span className="sr-only">Loading CRM. Please wait.</span>
      <Skeleton className="h-8 w-28" />
      <Skeleton className="mt-3 h-11 w-full max-w-xl" />
      <div className="mt-3 grid grid-cols-3 gap-2 lg:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-11" />)}
      </div>
      <div className="mt-3 flex gap-1.5 overflow-hidden">
        {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-9 w-24 shrink-0 rounded-full" />)}
      </div>
      <div className="panel mt-3 space-y-2 p-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 border-b border-line pb-2 last:border-0">
            <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <Skeleton className="h-4 w-2/5" />
              <Skeleton className="h-3 w-3/5" />
            </div>
            <Skeleton className="hidden h-9 w-36 shrink-0 sm:block" />
          </div>
        ))}
      </div>
    </div>
  );
}
