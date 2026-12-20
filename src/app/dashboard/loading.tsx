import { Skeleton } from "@/components/ui-primitives";

// Sized to the overview it stands in for (header row, stat strip,
// panel) so content does not jump when data arrives.
export default function Loading() {
  return (
    <div role="status" aria-label="Loading your dashboard" className="py-4">
      <span className="sr-only">Loading your dashboard. Please wait.</span>
      <div aria-hidden className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <Skeleton className="h-7 w-44" />
        <Skeleton className="h-11 w-32 rounded-xl" />
      </div>
      <div aria-hidden className="panel mt-4 grid grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="px-4 py-3.5">
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="mt-2 h-6 w-16" />
            <Skeleton className="mt-2 h-3 w-24" />
          </div>
        ))}
      </div>
      <div aria-hidden className="panel mt-4 p-4">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="mt-3 h-4 w-full" />
        <Skeleton className="mt-2.5 h-4 w-5/6" />
        <Skeleton className="mt-2.5 h-4 w-2/3" />
      </div>
    </div>
  );
}
