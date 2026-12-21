"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { displayPlanName } from "@/lib/plan-name";
export { displayPlanName };

/**
 * Guest checkout honesty (docs/63 §2): a guest who picks a plan must
 * create an account before checkout, so the CTA says so and goes
 * straight to signup with the checkout path preserved in `next` —
 * instead of implying checkout and bouncing off the login wall.
 * Signed-in users go straight to checkout. Auth itself is unchanged:
 * /checkout stays behind middleware + server-side checks.
 *
 * Session state comes from /api/session (same pattern as the header
 * auth buttons) so marketing pages stay statically cacheable. The
 * default render is the guest version — correct for guests and for
 * crawlers — and upgrades in place once a session is confirmed.
 */
let sessionPromise: Promise<boolean> | null = null;
function fetchSignedIn(): Promise<boolean> {
  sessionPromise ??= fetch("/api/session")
    .then((r) => r.json())
    .then((d) => Boolean(d?.role))
    .catch(() => false);
  return sessionPromise;
}

export function useSignedIn(): boolean {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    let live = true;
    fetchSignedIn().then((v) => { if (live) setSignedIn(v); });
    return () => { live = false; };
  }, []);
  return signedIn;
}

/** Checkout for signed-in users; signup (with return-to) for guests. */
export function planCtaHref(checkoutPath: string, signedIn: boolean): string {
  return signedIn ? checkoutPath : `/signup?next=${encodeURIComponent(checkoutPath)}`;
}


export function choosePlanLabel(planName: string, signedIn: boolean): string {
  const name = displayPlanName(planName);
  return signedIn ? `Choose ${name}` : `Create account — ${name}`;
}

export function PlanCta({
  checkoutPath,
  planName,
  className,
  iconSize = 15,
}: {
  checkoutPath: string;
  planName: string;
  className?: string;
  iconSize?: number;
}) {
  const signedIn = useSignedIn();
  return (
    <Link href={planCtaHref(checkoutPath, signedIn)} className={className}>
      {choosePlanLabel(planName, signedIn)} <ArrowRight size={iconSize} aria-hidden />
    </Link>
  );
}
