"use client";
import { useEffect } from "react";
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="mx-auto max-w-xl py-16 text-center">
      <h1 className="font-display text-3xl font-medium tracking-tight">Something went wrong</h1>
      <p className="mt-3 leading-relaxed text-ink-soft">
        This page could not load. Your data is safe — try again, or contact support if it keeps happening.
      </p>
      <button onClick={reset} className="mt-6 inline-flex min-h-11 items-center rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-deep">
        Try again
      </button>
    </div>
  );
}
