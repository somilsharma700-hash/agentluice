"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui-primitives";
import { cn } from "@/components/cn";
import { choosePlanLabel, planCtaHref, useSignedIn } from "@/components/plan-cta";

/** Sticky main action on phones for long plan/service pages: price +
 *  the one buy button stay one tap away after the price panel scrolls
 *  off, and the bar hides over the footer so it never covers footer
 *  links. Same pattern as the template-page sticky bar; desktop keeps
 *  the sticky price panel instead (lg:hidden). */
export function MobileStickyCta({ title, priceLine, checkoutPath, planName }: {
  title: string;
  priceLine: string;
  checkoutPath: string;
  planName: string;
}) {
  const signedIn = useSignedIn();
  // Visible by default, hidden by JS once mounted at the top of the
  // page: service pages are ISR-cached, where the per-request CSP
  // nonce does not match the cached HTML and hydration scripts are
  // blocked — the main button must still work there. When JS does
  // run, the bar appears only after the price panel scrolls away.
  const [pastHeader, setPastHeader] = useState(true);
  const [overFooter, setOverFooter] = useState(false);

  useEffect(() => {
    const onScroll = () => setPastHeader(window.scrollY > 560);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const footer = document.querySelector("footer");
    const observer = footer
      ? new IntersectionObserver(([entry]) => setOverFooter(entry.isIntersecting), { threshold: 0.05 })
      : null;
    if (footer && observer) observer.observe(footer);
    return () => {
      window.removeEventListener("scroll", onScroll);
      observer?.disconnect();
    };
  }, []);

  const visible = pastHeader && !overFooter;
  return (
    <div
      aria-hidden={!visible}
      className={cn(
        "fixed inset-x-3 bottom-3 z-30 transition-all duration-300 sm:inset-x-6 lg:hidden",
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0",
      )}
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto flex max-w-3xl items-center gap-3 rounded-2xl border border-line-strong bg-surface p-3 shadow-[var(--shadow-lift)]">
        <p className="min-w-0 flex-1 text-sm">
          <span className="block truncate font-semibold">{title}</span>
          <span className="block truncate text-ink-soft tabular-nums">{priceLine}</span>
        </p>
        <Link
          href={planCtaHref(checkoutPath, signedIn)}
          tabIndex={visible ? undefined : -1}
          className={`${buttonVariants({ size: "md" })} shrink-0`}
        >
          {signedIn ? choosePlanLabel(planName, true) : "Create account"} <ArrowRight size={15} aria-hidden />
        </Link>
      </div>
    </div>
  );
}
