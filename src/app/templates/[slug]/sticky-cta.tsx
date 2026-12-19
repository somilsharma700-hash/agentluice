"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui";
import { cn } from "@/components/cn";

/* Sticky try-it bar for the template detail page (docs/59: long
   preview, no sticky CTA). Appears once the header price panel has
   scrolled away, hides again over the footer so it never covers
   footer links. Shown below lg, where the sticky licence aside is
   not on screen. */
export function TemplateStickyCta({
  name,
  priceLine,
  buildHref,
}: {
  name: string;
  priceLine: string;
  buildHref: string;
}) {
  const [pastHeader, setPastHeader] = useState(false);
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
      <div className="mx-auto flex max-w-3xl items-center gap-3 rounded-2xl border border-line-strong bg-surface/95 p-3 shadow-[var(--shadow-lift)] backdrop-blur">
        <p className="min-w-0 flex-1 text-sm">
          <span className="block truncate font-semibold">{name}</span>
          <span className="block truncate text-ink-soft tabular-nums">{priceLine}</span>
        </p>
        <Link
          href="/plans"
          tabIndex={visible ? undefined : -1}
          className="hidden min-h-11 shrink-0 items-center px-2 text-sm font-semibold text-accent-deep underline underline-offset-4 min-[480px]:inline-flex"
        >
          Plan pricing
        </Link>
        <Link
          href={buildHref}
          tabIndex={visible ? undefined : -1}
          className={`${buttonVariants({ size: "md" })} shrink-0`}
        >
          Try it with your details <ArrowRight size={15} aria-hidden />
        </Link>
      </div>
    </div>
  );
}
