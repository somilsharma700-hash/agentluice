"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useFormStatus } from "react-dom";
import { useState } from "react";
import { Check, Copy, Menu, X } from "lucide-react";
import { cn } from "@/components/cn";

const NAV = [
  ["/builder", "Website Builder"],
  ["/templates", "Templates"],
  ["/plans", "Plans"],
  ["/whatsapp", "WhatsApp"],
  ["/social-media", "Social Media"],
  ["/ads", "Ads"],
  ["/geo", "GEO / AI"],
  ["/how-it-works", "How it works"],
  ["/faq", "FAQ"],
  ["/contact", "Contact"],
] as const;

/** Mobile navigation (hamburger). Desktop nav lives in the header. */
export function MobileNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen(!open)}
        className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-line-strong bg-surface text-ink"
      >
        {open ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
      </button>
      {open && (
        <nav
          aria-label="Mobile"
          className="absolute inset-x-0 top-full border-b border-line bg-paper px-4 py-3 shadow-sm"
        >
          <ul className="grid gap-1">
            {NAV.map(([href, label]) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={() => setOpen(false)}
                  aria-current={pathname === href ? "page" : undefined}
                  className={cn(
                    "block rounded-md px-3 py-3 text-base font-medium",
                    pathname === href ? "bg-accent-soft text-accent-deep" : "text-ink hover:bg-paper-deep"
                  )}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}

/** Submit button with pending state — double-click safe in the UI as well. */
export function SubmitButton({
  children, className, pendingLabel = "Working…", name, value,
}: {
  children: React.ReactNode;
  className?: string;
  pendingLabel?: string;
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      aria-disabled={pending}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-deep disabled:pointer-events-none disabled:opacity-50",
        className
      )}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}

/** Copy-to-clipboard for DNS records and similar values. */
export function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-line-strong bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-accent hover:text-accent-deep"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setDone(true);
          setTimeout(() => setDone(false), 2000);
        } catch { /* clipboard unavailable; value stays visible to copy manually */ }
      }}
    >
      {done ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
      {done ? "Copied" : label}
    </button>
  );
}

/** Idempotency key field: one key per form render, stable across retries. */
export function IdemField() {
  const [key] = useState(() =>
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2) + Date.now().toString(36)
  );
  return <input type="hidden" name="idem" value={key} />;
}

/** Dashboard sidebar with active state; collapses on mobile via <details>. */
export function DashboardNav({ items }: {
  items: { href: string; label: string; badge?: string; badgeTone?: "active" | "upgrade" | "warn" }[];
}) {
  const pathname = usePathname();
  const list = (
    <nav aria-label="Your services" className="space-y-1">
      {items.map((item) => {
        const active = item.href === "/dashboard"
          ? pathname === "/dashboard"
          : pathname.startsWith(item.href.split("?")[0]);
        return (
          <Link
            key={item.label}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center justify-between gap-2 rounded-md px-3 py-2 text-sm",
              active ? "bg-accent-soft font-semibold text-accent-deep" : "text-ink hover:bg-paper-deep"
            )}
          >
            <span>{item.label}</span>
            {item.badge && (
              <span className={cn(
                "rounded-sm px-1.5 py-0.5 font-mono text-[11px] font-semibold tracking-wide uppercase",
                item.badgeTone === "active" ? "bg-accent-soft text-accent-deep"
                  : item.badgeTone === "warn" ? "bg-[#f6ecd4] text-marigold"
                  : "text-accent-deep"
              )}>{item.badge}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
  return (
    <>
      <details className="rounded-lg border border-line bg-surface lg:hidden">
        <summary className="cursor-pointer px-4 py-3 text-sm font-semibold">Your services menu</summary>
        <div className="border-t border-line px-2 py-2">{list}</div>
      </details>
      <div className="hidden lg:block">{list}</div>
    </>
  );
}

/** Desktop/mobile width toggle for template previews. */
export function PreviewToggle({ children }: { children: React.ReactNode }) {
  const [mobile, setMobile] = useState(false);
  return (
    <div>
      <div className="mb-2 flex gap-1" role="group" aria-label="Preview size">
        {(["Desktop", "Mobile"] as const).map((label) => {
          const isMobile = label === "Mobile";
          return (
            <button
              key={label} type="button" aria-pressed={mobile === isMobile}
              onClick={() => setMobile(isMobile)}
              className={cn(
                "min-h-9 rounded-md border px-3 py-1.5 text-xs font-semibold",
                mobile === isMobile
                  ? "border-accent bg-accent-soft text-accent-deep"
                  : "border-line-strong bg-surface text-ink-soft hover:text-ink"
              )}
            >{label}</button>
          );
        })}
      </div>
      <div className={mobile ? "mx-auto max-w-[390px]" : ""}>{children}</div>
    </div>
  );
}
