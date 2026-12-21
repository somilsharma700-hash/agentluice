import { Skeleton } from "@/components/ui-primitives";

// Sized to the decluttered overview it stands in for (header,
// next-step banner, service rows, setup checklist) so content
// does not jump when data arrives.
export default function Loading() {
  return (
    <div role="status" aria-label="Loading your dashboard" className="py-4">
      <span className="sr-only">Loading your dashboard. Please wait.</span>
      <div aria-hidden className="flex flex-wrap items-end justify-between gap-2 px-1">
        <div>
          <Skeleton className="h-7 w-52" />
          <Skeleton className="mt-2 h-4 w-64" />
        </div>
        <Skeleton className="h-11 w-36 rounded-full" />
      </div>
      <div aria-hidden className="mt-2 flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-accent-soft px-3.5 py-3">
        <div className="min-w-0 flex-1">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="mt-2 h-5 w-72 max-w-full" />
        </div>
        <Skeleton className="h-11 w-32 rounded-xl" />
      </div>
      <div aria-hidden className="mt-3 px-1">
        <Skeleton className="h-5 w-32" />
      </div>
      <div aria-hidden className="mt-2 divide-y divide-line rounded-2xl border border-line bg-surface sm:grid sm:grid-cols-2 sm:gap-2 sm:divide-y-0 sm:border-0 sm:bg-transparent lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center gap-3 px-3.5 py-3 sm:flex-col sm:items-start sm:rounded-2xl sm:border sm:border-line sm:bg-surface sm:p-3.5">
            <Skeleton className="h-11 w-11 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1 sm:w-full">
              <Skeleton className="h-5 w-28" />
              <Skeleton className="mt-2 h-4 w-40 max-w-full" />
            </div>
            <Skeleton className="h-11 w-24 shrink-0 rounded-xl sm:w-full" />
          </div>
        ))}
      </div>
      <div aria-hidden className="panel mt-2 p-3.5">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="mt-3 h-4 w-full" />
        <Skeleton className="mt-2.5 h-4 w-5/6" />
      </div>
    </div>
  );
}
