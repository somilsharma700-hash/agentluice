"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
const MAP: Record<string, string> = { "/": "home", "/plans": "plans", "/templates": "templates", "/checkout": "checkout", "/signup": "signup", "/contact": "contact" };
/** First-party funnel pageview: page name only, no PII, no cookies. */
export function FunnelBeacon() {
  const pathname = usePathname();
  useEffect(() => {
    const page = pathname ? MAP[pathname] : undefined;
    if (!page) return;
    fetch("/api/funnel", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ page }), keepalive: true }).catch(() => {});
  }, [pathname]);
  return null;
}
