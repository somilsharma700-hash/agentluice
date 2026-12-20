"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Bell, X, LogOut, LayoutDashboard, ChartColumn, LayoutGrid, LifeBuoy } from "lucide-react";
import { DashboardDrawerNav, type DashNavSection } from "./dashboard-nav";
import { cn } from "@/components/cn";
import { logoutAction } from "@/lib/actions";
import { useScrollLock } from "@/components/use-scroll-lock";

type Sheet = "services" | "more" | null;

/** Sticky top header + tab row for the client dashboard on small
 *  screens. Tabs: Overview / Reports / Services / Support / More.
 *  "Services" opens a sheet with the client's services (Active ones
 *  first-class, with badges), Domain and Notifications — the things a
 *  paying client needs on the phone. "More" (and the hamburger) opens
 *  the full menu: orders, support, settings, log out. The desktop
 *  sidebar is hidden below lg, so these sheets carry the same sections
 *  the layout builds — one nav source, no mobile-only destinations. */
export function DashboardMobileBar({ sections = [], setupPct = 0, setupDone = 0, setupTotal = 4, userName = "", statusLabel = "", unread = 0 }: {
  sections?: DashNavSection[]; setupPct?: number; setupDone?: number; setupTotal?: number; userName?: string; statusLabel?: string; unread?: number;
}) {
  const pathname = usePathname();
  const [sheet, setSheet] = useState<Sheet>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const openSheet = (which: Exclude<Sheet, null>, trigger: HTMLButtonElement) => {
    triggerRef.current = trigger;
    setSheet(which);
  };
  const close = () => {
    setSheet(null);
    // Return focus to the tab/button that opened the sheet.
    requestAnimationFrame(() => triggerRef.current?.focus());
  };

  useEffect(() => { setSheet(null); }, [pathname]);
  useScrollLock(sheet !== null);
  useEffect(() => {
    if (!sheet) return;
    // Move focus into the sheet and trap Tab inside it while open.
    const el = sheetRef.current;
    const focusables = () =>
      el ? [...el.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')] : [];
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
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheet]);

  // Services sheet: paid services + Domain + Notifications, pulled from
  // the same sections as the sidebar (badges/prices stay in sync).
  const notificationsItem = sections
    .flatMap((s) => s.items)
    .find((i) => i.href === "/dashboard/notifications");
  const servicesSections: DashNavSection[] = [
    ...sections.filter((s) => s.title === "Your services" || s.title === "Website"),
    ...(notificationsItem ? [{ title: "Updates", items: [notificationsItem] }] : []),
  ];

  const overviewActive = pathname === "/dashboard";
  const reportsActive = pathname.startsWith("/dashboard/reports");
  const servicesActive =
    pathname.startsWith("/dashboard/service") ||
    pathname.startsWith("/dashboard/builder") ||
    pathname === "/dashboard/domain" ||
    pathname.startsWith("/dashboard/notifications");
  const supportActive = pathname.startsWith("/dashboard/support");
  const moreActive =
    pathname.startsWith("/dashboard/orders") ||
    pathname.startsWith("/dashboard/settings") ||
    pathname.startsWith("/dashboard/security") ||
    pathname.startsWith("/dashboard/change-password");

  const tabCls = (active: boolean) =>
    cn(
      "relative flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-medium",
      active ? "bg-accent-soft font-semibold text-accent-deep" : "text-ink-soft"
    );

  return (
    <>
      {sheet && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true"
          aria-label={sheet === "services" ? "Your services" : "Dashboard menu"}>
          <button type="button" aria-label="Close menu" onClick={close}
            className="absolute inset-0 bg-ink/45" />
          <div ref={sheetRef} className="absolute inset-y-0 left-0 h-dvh w-[min(86vw,320px)] overflow-y-auto border-r border-line bg-surface pb-[env(safe-area-inset-bottom)] shadow-2xl">
            <div className="flex items-center justify-between px-5 pt-4 pb-2">
              <h2 className="text-[15px] font-semibold tracking-tight">
                {sheet === "services" ? "Your services" : "Dashboard menu"}
              </h2>
              <button type="button" onClick={close} aria-label="Close"
                className="flex h-11 w-11 items-center justify-center rounded-full text-ink-soft hover:bg-paper-deep hover:text-ink">
                <X size={17} aria-hidden />
              </button>
            </div>
            {sheet === "more" && setupPct < 100 && (
              <div className="px-5 pb-3">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-xs font-semibold">Setup progress</p>
                  <p className="text-xs font-semibold text-accent-deep tabular-nums">{setupPct}% · {setupDone}/{setupTotal}</p>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-paper-deep" role="progressbar"
                  aria-valuenow={setupPct} aria-valuemin={0} aria-valuemax={100} aria-label="Setup progress">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${setupPct}%` }} />
                </div>
              </div>
            )}
            <div className="border-t border-line">
              <DashboardDrawerNav
                sections={sheet === "services" ? servicesSections : sections}
                onNavigate={() => setSheet(null)}
              />
            </div>
            {sheet === "more" && (
              <form action={logoutAction} className="border-t border-line px-5 py-3">
                <button className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface px-4 text-sm font-semibold text-ink">
                  <LogOut size={15} aria-hidden /> Log out
                </button>
              </form>
            )}
          </div>
        </div>
      )}
      <div className="sticky top-0 z-40 -mx-4 border-b border-line bg-surface/95 px-4 pt-[env(safe-area-inset-top)] backdrop-blur sm:-mx-6 sm:px-6 lg:hidden">
        <div className="flex min-h-14 items-center gap-3">
          <button type="button" onClick={(e) => openSheet("more", e.currentTarget)}
            aria-haspopup="dialog" aria-expanded={sheet === "more"} aria-label="Open dashboard menu"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line-strong bg-surface">
            <Menu size={20} aria-hidden />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-semibold">{userName || "Your dashboard"}</p>
            <p className="text-xs text-ink-soft">{statusLabel}{setupPct < 100 ? ` · Setup ${setupPct}%` : ""}</p>
          </div>
          <Link href="/dashboard/notifications" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`} className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-line-strong bg-surface">
            <Bell size={18} aria-hidden />{unread > 0 && <span className="absolute -top-1 -right-1 rounded-full bg-accent px-1.5 text-[11px] font-bold text-white">{unread}</span>}
          </Link>
        </div>

      </div>
        <nav aria-label="Dashboard" className="dash-bottomnav fixed inset-x-0 bottom-0 z-40 flex gap-1 px-2 pt-1.5 lg:hidden">
          <Link href="/dashboard" aria-current={overviewActive ? "page" : undefined}
            className={tabCls(overviewActive)}><LayoutDashboard size={19} aria-hidden />Overview</Link>
          <Link href="/dashboard/reports" aria-current={reportsActive ? "page" : undefined}
            className={tabCls(reportsActive)}><ChartColumn size={19} aria-hidden />Reports</Link>
          <button type="button" onClick={(e) => openSheet("services", e.currentTarget)}
            aria-haspopup="dialog" aria-expanded={sheet === "services"}
            aria-label={`Services${unread ? `, ${unread} unread notifications` : ""}`}
            className={tabCls(servicesActive)}>
            <LayoutGrid size={19} aria-hidden />
            Services
            {unread > 0 && (
              <span aria-hidden className="absolute top-1 right-[calc(50%-22px)] rounded-full bg-accent px-1.5 text-[11px] font-bold text-white">
                {unread}
              </span>
            )}
          </button>
          <Link href="/dashboard/support" aria-current={supportActive ? "page" : undefined}
            className={tabCls(supportActive)}><LifeBuoy size={19} aria-hidden />Support</Link>
          <button type="button" onClick={(e) => openSheet("more", e.currentTarget)}
            aria-haspopup="dialog" aria-expanded={sheet === "more"}
            className={tabCls(moreActive)}><Menu size={19} aria-hidden />More</button>
        </nav>
    </>
  );
}
