"use client";
import { useEffect } from "react";
import Link from "next/link";

// Dashboard error boundary (§I: notice + retry). Nothing here
// changes account data — retry re-runs the same screen.
export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="panel mt-4 p-4" role="alert">
      <h1 className="text-body font-semibold tracking-tight">This screen could not load</h1>
      <p className="mt-1.5 max-w-xl text-note leading-relaxed text-ink-soft">
        Nothing was changed in your account. Try again — if it keeps failing, tell our team through Support and note the time.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button onClick={reset} className="inline-flex min-h-11 items-center rounded-xl bg-accent px-4 py-2 text-note font-semibold text-white">Try again</button>
        <Link href="/dashboard" className="inline-flex min-h-11 items-center rounded-xl border border-line-strong px-4 py-2 text-note font-semibold">Back to overview</Link>
        <Link href="/dashboard/support" className="inline-flex min-h-11 items-center rounded-xl border border-line-strong px-4 py-2 text-note font-semibold">Open support</Link>
      </div>
    </div>
  );
}
