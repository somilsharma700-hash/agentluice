"use client";
import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/** Next.js Link hash navigation does not reliably scroll when the target
 *  section sits far down a long server-rendered page (Orders anchor landed
 *  at page top, verified 2026-12-20). Scroll to the hash target on mount
 *  and on hash change; scroll-margin on sections keeps it clear of headers. */
export function HashScroll() {
  const pathname = usePathname();
  const search = useSearchParams();
  useEffect(() => {
    const go = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!id) return;
      document.getElementById(id)?.scrollIntoView({ block: "start" });
    };
    go();
    const t = setTimeout(go, 350);
    window.addEventListener("hashchange", go);
    return () => { clearTimeout(t); window.removeEventListener("hashchange", go); };
  }, [pathname, search]);
  return null;
}
