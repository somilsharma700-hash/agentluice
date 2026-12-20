"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const [offline, setOffline] = useState(false);
  useEffect(() => { console.error(error); setOffline(!navigator.onLine);
    const on = () => setOffline(false), off = () => setOffline(true);
    window.addEventListener("online", on); window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); }; }, [error]);
  return (
    <div className="relative mx-auto max-w-2xl py-12 text-center sm:py-10">
      <div className="texture-dots pointer-events-none absolute inset-0 -z-10 opacity-50 [mask-image:radial-gradient(closest-side,black,transparent)]" aria-hidden />
      <p className="eyebrow rise">AgentLuice</p>
      <h1 className="display-lg rise rise-1 mt-5">Something went wrong</h1>
      <p className="lede rise rise-2 mx-auto mt-4 max-w-md">
        {offline ? "You appear to be offline. Check your connection, then try again — your data is safe." : "This page could not load. Your data is safe — try again, or contact support if it keeps happening."}
      </p>
      <div className="rise rise-3 mt-9 flex flex-wrap justify-center gap-3">
        <button
          onClick={reset}
          className="inline-flex min-h-11 items-center rounded-md bg-accent px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-accent-deep"
        >
          Try again
        </button>
        <Link
          href="/contact"
          className="inline-flex min-h-11 items-center rounded-md border border-line-strong bg-surface px-6 py-3 text-base font-semibold text-ink transition-colors hover:border-accent hover:text-accent-deep"
        >
          Contact support
        </Link>
      </div>
    </div>
  );
}
