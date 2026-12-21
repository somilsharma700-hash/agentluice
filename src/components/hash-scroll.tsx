"use client";
import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/** Next.js Link hash navigation does not reliably scroll when the target
 *  section sits far down a long server-rendered page (Orders anchor landed
 *  at page top, verified 2026-12-20). Scroll to the hash target on mount
 *  and on hash change; scroll-margin on sections keeps it clear of headers.
 *  With `tabs`, the page renders one section at a time (CRM split): a hash
 *  naming another section (#orders from analytics/nav) becomes ?tab=orders
 *  so old hash links keep landing on the right section. */
export function HashScroll({ tabs }: { tabs?: string[] }) {
  const pathname = usePathname();
  const search = useSearchParams();
  const router = useRouter();
  useEffect(() => {
    const go = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!id) return;
      if (tabs?.includes(id) && search.get("tab") !== id) {
        const next = new URLSearchParams(search.toString());
        next.set("tab", id);
        router.replace(`${pathname}?${next.toString()}`, { scroll: false });
        return;
      }
      const el = document.getElementById(id);
      // Anchor targets that are collapsed <details> sections (Settings
      // Business/Connections) open on arrival, so the jump lands on
      // visible content instead of a closed summary.
      if (el instanceof HTMLDetailsElement) el.open = true;
      el?.scrollIntoView({ block: "start" });
    };
    go();
    const t = setTimeout(go, 350);
    window.addEventListener("hashchange", go);
    return () => { clearTimeout(t); window.removeEventListener("hashchange", go); };
  }, [pathname, search, router, tabs]);
  return null;
}
