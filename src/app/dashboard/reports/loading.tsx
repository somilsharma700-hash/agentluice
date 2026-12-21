import { Skeleton } from "@/components/ui-primitives";

// Same shape as the report page: title + period toggle, summary
// strip of four, then a section panel. No jump when numbers land.
export default function Loading() {
  return (
    <div role="status" aria-label="Loading your report">
      <span className="sr-only">Loading your report. Please wait.</span>
      <div aria-hidden className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div>
          <Skeleton className="h-7 w-40" />
          <Skeleton className="mt-2 h-4 w-72 max-w-full" />
        </div>
        <Skeleton className="h-12 w-64 rounded-xl" />
      </div>
      <div aria-hidden className="mt-3 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="panel px-4 py-3.5">
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="mt-2 h-6 w-14" />
            <Skeleton className="mt-2 h-3 w-24" />
          </div>
        ))}
      </div>
      <div aria-hidden className="panel mt-4 p-4">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="mt-3 h-4 w-full" />
        <Skeleton className="mt-2.5 h-4 w-4/5" />
        <Skeleton className="mt-2.5 h-4 w-3/5" />
      </div>
    </div>
  );
}
