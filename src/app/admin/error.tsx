"use client";
import { useEffect } from "react";
import Link from "next/link";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="panel mt-5 p-6" role="alert">
      <h1 className="text-lg font-semibold tracking-tight">This admin screen could not load</h1>
      <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-ink-soft">
        Nothing was changed. Try again — if it keeps failing, note the time and check the audit log.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button onClick={reset} className="inline-flex min-h-11 items-center rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white">Try again</button>
        <Link href="/admin" className="inline-flex min-h-11 items-center rounded-lg border border-line-strong px-4 py-2 text-sm font-semibold">Back to overview</Link>
      </div>
    </div>
  );
}
