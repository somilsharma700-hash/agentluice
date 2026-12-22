"use client";
import { useEffect } from "react";

/** Counts Call / WhatsApp button taps on a published customer website
 *  for the owner's outcome report. Rendered only on the live site
 *  page — never in template previews, the builder or the demo site,
 *  so sample clicks can never inflate a client's numbers. The tap is
 *  sent with sendBeacon and never blocks the call or chat opening. */
export function OutcomeTracker({ subdomain }: { subdomain: string }) {
  useEffect(() => {
    if (!subdomain) return;
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a) return;
      const href = a.getAttribute("href") ?? "";
      const kind = href.startsWith("tel:")
        ? "call"
        : /^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(href)
          ? "whatsapp"
          : null;
      if (!kind) return;
      const payload = JSON.stringify({ subdomain, kind });
      try {
        if (!navigator.sendBeacon?.("/api/site-outcome", new Blob([payload], { type: "application/json" })))
          void fetch("/api/site-outcome", { method: "POST", body: payload, keepalive: true, headers: { "content-type": "application/json" } }).catch(() => {});
      } catch { /* counting must never break the tap */ }
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, [subdomain]);
  return null;
}
