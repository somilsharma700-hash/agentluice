"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, LayoutTemplate, Menu, ReceiptText, LifeBuoy, X, LogOut } from "lucide-react";
import { DashboardDrawerNav, type DashNavSection } from "./dashboard-nav";
import { cn } from "@/components/cn";
import { logoutAction } from "@/lib/actions";


const ITEMS = [
  { href: "/dashboard/builder", label: "Builder", Icon: LayoutTemplate },
  { href: "/dashboard/orders", label: "Orders", Icon: ReceiptText },
  { href: "/dashboard/support", label: "Support", Icon: LifeBuoy },
] as const;


/** App-style bottom navigation for the client dashboard on small screens.
 *  The desktop sidebar is hidden below lg, so "Menu" opens a drawer with
 *  the same sections — every service, domain, orders, support, security
 *  and password page stays reachable on mobile. */
export function DashboardMobileBar({ sections = [], setupPct = 0, setupDone = 0, setupTotal = 4, userName = "", statusLabel = "", unread = 0 }: {
  sections?: DashNavSection[]; setupPct?: number; setupDone?: number; setupTotal?: number; userName?: string; statusLabel?: string; unread?: number;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const close = () => {
    setOpen(false);
    // Return focus to the Services trigger that opened the sheet.
    requestAnimationFrame(() => triggerRef.current?.focus());
  };
  const servicesActive = pathname.startsWith("/dashboard/service") || pathname === "/dashboard/domain" || pathname.startsWith("/dashboard/notifications") || pathname.startsWith("/dashboard/security") || pathname.startsWith("/dashboard/change-password");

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
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Dashboard menu">
          <button type="button" aria-label="Close menu" onClick={close}
            className="absolute inset-0 bg-ink/45" />
          <div ref={sheetRef} className="absolute inset-y-0 left-0 h-dvh w-[min(86vw,320px)] overflow-y-auto border-r border-line bg-surface pb-[env(safe-area-inset-bottom)] shadow-2xl">
            <div className="flex items-center justify-between px-5 pt-4 pb-2">
              <h2 className="text-[15px] font-semibold tracking-tight">Dashboard menu</h2>
              <button type="button" onClick={close} aria-label="Close"
                className="flex h-11 w-11 items-center justify-center rounded-full text-ink-soft hover:bg-paper-deep hover:text-ink">
                <X size={17} aria-hidden />
              </button>
            </div>
            <div className="px-5 pb-3">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-xs font-semibold">Setup progress</p>
                <p className="text-xs font-semibold text-accent-deep tabular-nums">{setupPct}% · {setupDone}/{setupTotal}</p>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-paper-deep" role="progressbar"
                aria-valuenow={setupPct} aria-valuemin={0} aria-valuemax={100} aria-label="Setup progress">
                <div className="h-full rounded-full bg-accent" style={{ width: `${setupPct}%` }} />
              </div>
              <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">
                Services you bought show as Active. The rest stay visible with an Upgrade option and price.
              </p>
            </div>
            <div className="border-t border-line">
              <DashboardDrawerNav sections={sections} onNavigate={() => setOpen(false)} />
            </div>
            <form action={logoutAction} className="border-t border-line px-5 py-3">
              <button className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface px-4 text-sm font-semibold text-ink">
                <LogOut size={15} aria-hidden /> Log out
              </button>
            </form>
          </div>
        </div>
      )}
      <div className="sticky top-0 z-40 -mx-4 border-b border-line bg-surface/95 px-4 pt-[env(safe-area-inset-top)] backdrop-blur sm:-mx-6 sm:px-6 lg:hidden">
        <div className="flex min-h-14 items-center gap-3">
          <button ref={triggerRef} type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open} aria-label="Open dashboard menu"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line-strong bg-surface">
            <Menu size={20} aria-hidden />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-semibold">{userName || "Your dashboard"}</p>
            <p className="text-xs text-ink-soft">{statusLabel} · Setup {setupPct}%</p>
          </div>
          <Link href="/dashboard/notifications" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`} className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-line-strong bg-surface">
            <LifeBuoy size={18} aria-hidden />{unread > 0 && <span className="absolute -top-1 -right-1 rounded-full bg-accent px-1.5 text-[11px] font-bold text-white">{unread}</span>}
          </Link>
        </div>
        <nav aria-label="Dashboard" className="-mb-px flex gap-1 overflow-x-auto">
          {[{href:"/dashboard",label:"Overview"},...ITEMS].map(({href,label})=>{const active=href==="/dashboard"?overviewActive:pathname.startsWith(href);return <Link key={href} href={href} aria-current={active?"page":undefined} className={cn("inline-flex min-h-11 shrink-0 items-center border-b-2 px-3 text-sm font-medium",active?"border-accent font-semibold text-accent-deep":"border-transparent text-ink-soft")}>{label}</Link>})}
        </nav>
      </div>
    </>
  );
}
