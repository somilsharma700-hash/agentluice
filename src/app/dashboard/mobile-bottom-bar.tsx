"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, LayoutTemplate, LayoutGrid, ReceiptText, LifeBuoy, X, ChevronRight, LogOut } from "lucide-react";
import { cn } from "@/components/cn";
import { logoutAction } from "@/lib/actions";

export type MobileServiceItem = {
  href: string;
  label: string;
  badge?: string;
  badgeTone?: "active" | "warn" | "upgrade";
};

const ITEMS = [
  { href: "/dashboard/builder", label: "Builder", Icon: LayoutTemplate },
  { href: "/dashboard/orders", label: "Orders", Icon: ReceiptText },
  { href: "/dashboard/support", label: "Support", Icon: LifeBuoy },
] as const;

const badgeCls = {
  active: "bg-accent-soft text-accent-deep",
  warn: "bg-warn-soft text-marigold",
  upgrade: "bg-brass-soft text-brass ring-1 ring-brass/40",
} as const;

/** App-style bottom navigation for the client dashboard on small screens.
 *  The desktop sidebar (Active/Upgrade service list) is hidden below lg, so
 *  "Services" opens a bottom sheet with that same list — every service and
 *  the domain page stay reachable on mobile. */
export function DashboardMobileBar({ services = [] }: { services?: MobileServiceItem[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const close = () => {
    setOpen(false);
    // Return focus to the Services trigger that opened the sheet.
    requestAnimationFrame(() => triggerRef.current?.focus());
  };
  const servicesActive = pathname.startsWith("/dashboard/service") || pathname === "/dashboard/domain";

  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    // Move focus into the sheet and trap Tab inside it while open.
    const sheet = sheetRef.current;
    const focusables = () =>
      sheet ? [...sheet.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')] : [];
    focusables()[0]?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { close(); return; }
      if (e.key !== "Tab") return;
      const items = focusables();
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const cell = (active: boolean) =>
    cn(
      "flex min-h-14 w-full flex-col items-center justify-center gap-0.5 px-1 py-2 text-[11px] font-medium",
      active ? "font-semibold text-accent-deep" : "text-ink-soft"
    );
  const iconPill = (active: boolean) =>
    cn("flex h-6 w-10 items-center justify-center rounded-full", active && "bg-accent-soft");
  const overviewActive = pathname === "/dashboard";

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Your services">
          <button type="button" aria-label="Close services" onClick={close}
            className="absolute inset-0 bg-ink/45" />
          <div ref={sheetRef} className="absolute inset-x-0 bottom-0 max-h-[82dvh] overflow-y-auto rounded-t-3xl border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] shadow-[0_-16px_40px_rgba(15,23,42,0.22)]">
            <div className="flex items-center justify-between px-5 pt-4 pb-2">
              <h2 className="text-[15px] font-semibold tracking-tight">Your services</h2>
              <button type="button" onClick={close} aria-label="Close"
                className="flex h-11 w-11 items-center justify-center rounded-full text-ink-soft hover:bg-paper-deep hover:text-ink">
                <X size={17} aria-hidden />
              </button>
            </div>
            <p className="px-5 pb-3 text-[13px] leading-relaxed text-ink-soft">
              Services you bought show as Active. The rest stay visible with an Upgrade option and price.
            </p>
            <ul className="divide-y divide-line border-t border-line">
              {services.map((s) => (
                <li key={`${s.href}-${s.label}`}>
                  <Link href={s.href} onClick={() => setOpen(false)}
                    aria-current={pathname === s.href ? "page" : undefined}
                    className="flex min-h-14 items-center gap-3 px-5 py-3 text-sm font-medium hover:bg-surface-2">
                    <span className="flex-1">{s.label}</span>
                    {s.badge && (
                      <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap tabular-nums", badgeCls[s.badgeTone ?? "upgrade"])}>
                        {s.badge}
                      </span>
                    )}
                    <ChevronRight size={15} aria-hidden className="shrink-0 text-ink-faint" />
                  </Link>
                </li>
              ))}
            </ul>
            <form action={logoutAction} className="border-t border-line px-5 py-3">
              <button className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface px-4 text-sm font-semibold text-ink">
                <LogOut size={15} aria-hidden /> Log out
              </button>
            </form>
          </div>
        </div>
      )}
      <nav
        aria-label="Dashboard"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        <ul className="mx-auto grid max-w-lg grid-cols-5">
          <li>
            <Link href="/dashboard" aria-current={overviewActive ? "page" : undefined} className={cell(overviewActive)}>
              <span className={iconPill(overviewActive)}><LayoutDashboard size={18} aria-hidden /></span>
              Overview
            </Link>
          </li>
          <li>
            <button ref={triggerRef} type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open}
              className={cell(servicesActive)}>
              <span className={iconPill(servicesActive)}><LayoutGrid size={18} aria-hidden /></span>
              Services
            </button>
          </li>
          {ITEMS.map(({ href, label, Icon }) => {
            const active = pathname.startsWith(href);
            return (
              <li key={href}>
                <Link href={href} aria-current={active ? "page" : undefined} className={cell(active)}>
                  <span className={iconPill(active)}><Icon size={18} aria-hidden /></span>
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
