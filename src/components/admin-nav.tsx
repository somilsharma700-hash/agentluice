"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  LayoutDashboard, Users, LifeBuoy, ScrollText, Briefcase, LayoutTemplate, Moon, Sun, LayoutGrid,
  SquareKanban, ContactRound, Settings, LogOut, Menu, X,
  ShoppingBag, Globe, BarChart3,
} from "lucide-react";
import { cn } from "@/components/cn";
import { logoutAction } from "@/lib/actions";
import { useScrollLock } from "@/components/use-scroll-lock";

/* Role-aware left sidebar (Shopify/Stripe pattern): the server passes only
   the hrefs this staff role may open (docs/48 matrix). Hiding is
   presentation only — every page and action re-checks permission
   server-side. Mobile: top bar + slide-in drawer with overlay, Escape,
   scroll lock and close-on-navigation (the drawer is width-capped to the
   viewport so it can never sit off-screen). */
type Item = {
  href: string; label: string; icon: typeof LayoutDashboard;
  countKey?: keyof AdminNavCounts; countLabel?: string; keywords: string;
};
// Four groups only (doc 122): Workspace / Operations / Business /
// Management. Every item still appears only when the server passes its
// href in `allowed` for this role.
const SECTIONS: { title: string; items: Item[] }[] = [
  { title: "Owner Workspace", items: [
    { href: "/admin", label: "Overview", icon: LayoutDashboard, keywords: "overview today home metrics revenue queues" },
    { href: "/admin/analytics", label: "Analytics", icon: BarChart3, keywords: "analytics revenue leads funnel clients plans" },
  ]},
  { title: "Operations", items: [
    { href: "/admin/crm#leads", label: "CRM · Leads", icon: Briefcase, countKey: "newLeads", countLabel: "new leads", keywords: "leads enquiry pipeline follow up" },
    // One door for orders + invoices (same screen): two identical links
    // both lighting up read as a duplicate, not as two places.
    { href: "/admin/crm#orders", label: "Orders", icon: ShoppingBag, countKey: "pendingOrders", countLabel: "pending payments", keywords: "orders invoices billing payments pending pdf" },
    { href: "/admin/crm#domains", label: "Domains", icon: Globe, countKey: "domainsPending", countLabel: "domains pending", keywords: "domains dns registration" },
    { href: "/admin/delivery", label: "Delivery", icon: SquareKanban, countKey: "deliveryOpen", countLabel: "open delivery items", keywords: "delivery tasks queue board" },
    { href: "/admin/support", label: "Support", icon: LifeBuoy, countKey: "openTickets", countLabel: "tickets needing attention", keywords: "support tickets help" },
  ]},
  { title: "Product & Team", items: [
    { href: "/admin/clients", label: "Clients", icon: ContactRound, keywords: "clients customers profile websites" },
    { href: "/admin/catalog", label: "Catalogue", icon: LayoutTemplate, keywords: "plans pricing templates catalog" },
  ]},
  { title: "System", items: [
    { href: "/admin/users", label: "Users & Roles", icon: Users, keywords: "users accounts disable" },
    { href: "/admin/audit", label: "Audit Logs", icon: ScrollText, keywords: "audit log activity history" },
    { href: "/admin/settings", label: "Settings", icon: Settings, keywords: "settings business connections security mfa" },
  ]},
];

// ONE counting rule (also in admin/layout.tsx + admin/page.tsx): the
// mobile badge total below = sum of exactly the Overview Action
// Centre queue counts, REAL records only (demo/test partitioned out
// server-side, doc 152), each already RBAC-scrubbed to 0 when the
// role lacks that queue's view permission.
export type AdminNavCounts = {
  newLeads: number; openTickets: number; deliveryOpen: number; pendingOrders: number;
  domainsPending: number; followUpsDue: number; deadJobs: number; expiringSoon: number;
};

export function AdminNav({ counts, allowed, userName, role }: {
  counts?: AdminNavCounts; allowed?: string[]; userName?: string; role?: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [hash, setHash] = useState("");
  const [tab, setTab] = useState("");
  const [synced, setSynced] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const saved = window.localStorage.getItem("agentluice-admin-theme");
    const isDark = saved === "dark";
    setDark(isDark);
    document.querySelector(".admin-shell")?.setAttribute("data-admin-theme", isDark ? "dark" : "light");
  }, []);
  const toggleTheme = () => {
    const next = !dark; setDark(next);
    window.localStorage.setItem("agentluice-admin-theme", next ? "dark" : "light");
    document.querySelector(".admin-shell")?.setAttribute("data-admin-theme", next ? "dark" : "light");
  };
  const closeRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);
  // Close via Escape / overlay / X returns focus to the Menu trigger
  // (keyboard users must not be dropped to <body>); close via a nav
  // link or route change does not — focus belongs to the new page.
  const closeDrawer = () => { setOpen(false); menuRef.current?.focus(); };
  const pendingTotal = counts
    ? counts.newLeads + counts.openTickets + counts.deliveryOpen + counts.pendingOrders +
      counts.domainsPending + counts.followUpsDue + counts.deadJobs + counts.expiringSoon
    : 0;

  // Track the URL hash so CRM section links (Leads / Orders / Domains)
  // highlight one at a time instead of all together.
  useEffect(() => {
    const sync = () => {
      setHash(window.location.hash);
      setTab(new URLSearchParams(window.location.search).get("tab") ?? "");
      setSynced(true);
    };
    sync();
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => { window.removeEventListener("hashchange", sync); window.removeEventListener("popstate", sync); };
  }, [pathname]);

  const sections = useMemo(() => SECTIONS
    .map((s) => ({ ...s, items: s.items.filter((i) => !allowed || allowed.includes(i.href)) }))
    .filter((s) => s.items.length > 0), [allowed]);

  // Close on navigation; lock scroll + Escape while the drawer is open.
  useEffect(() => { setOpen(false); setPendingHref(null); }, [pathname]);
  useScrollLock(open);
  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeDrawer(); };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); };
  }, [open ]);

  // Exactly one item highlights: "/admin" (Overview) is exact-match only
  // (prefix matching lit it up on every admin subpage alongside the
  // real section). CRM hash sections (leads/orders/domains) highlight
  // by hash; with no/unknown hash the default section (leads)
  // highlights instead of none/all.
  const isActive = (href: string) => {
    // Clicked item lights immediately and alone; the old section must
    // not stay lit beside it while the next page loads (dual flash).
    if (pendingHref) return href === pendingHref;
    const [path, frag] = href.split("#");
    if (frag) {
      if (pathname !== path) return false;
      if (!synced) return false; // no wrong Leads flash before tab sync
      // CRM renders one ?tab= section; HashScroll rewrites #orders to
      // ?tab=orders and drops the hash, so the tab param is the truth.
      // A CRM tab with no sidebar item (delivery/deliverables/clients)
      // highlights none of the three instead of wrongly lighting Leads.
      if (tab) return tab === frag;
      if (hash === `#${frag}`) return true;
      return !["#leads", "#orders", "#domains"].includes(hash) && frag === "leads";
    }
    if (path === "/admin") return pathname === "/admin";
    if (pathname === path) return true;
    return pathname.startsWith(`${path}/`);
  };

  const body = (
    <>
      <div className="flex items-center justify-between gap-2 px-3.5 pt-3 pb-2">
        <p className="flex items-center gap-2.5">
          <span aria-hidden className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white font-display text-lg font-bold text-[#0b2a6b]">A</span>
          <span className="font-display text-[17px] font-semibold tracking-tight text-white">AgentLuice</span>
        </p>
        <button ref={closeRef} type="button" onClick={closeDrawer} aria-label="Close admin menu"
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white lg:hidden">
          <X size={18} aria-hidden />
        </button>
      </div>
      <nav aria-label="Admin" className="admin-scroll flex-1 overflow-y-auto px-2 pb-2">
        {sections.map((section) => (
          <div key={section.title} className="mt-2.5 first:mt-0.5">
            <p className="side-label px-2.5 pt-1 pb-1 text-[10px] font-semibold tracking-[0.14em] uppercase">{section.title}</p>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const active = isActive(item.href);
                const count = item.countKey && counts ? counts[item.countKey] : 0;
                const Icon = item.icon;
                return (
                  <li key={`${item.href}-${item.label}`}>
                    <Link href={item.href} onClick={() => { setOpen(false); setPendingHref(item.href); }}
                      aria-current={active ? "page" : undefined}
                      aria-label={count > 0 ? `${item.label}, ${count} ${item.countLabel}` : undefined}
                      data-active={active}
                      className={cn(
                        "side-link flex min-h-11 items-center gap-2.5 rounded-xl px-3 py-2 text-[13.5px] whitespace-nowrap transition-colors lg:min-h-10",
                        active ? "font-semibold" : "font-medium")}>
                      <Icon size={16} aria-hidden className="shrink-0 opacity-90" />
                      <span className="flex-1">{item.label}</span>
                      {count > 0 && (
                        <span aria-hidden className="side-badge inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] leading-none font-semibold tabular-nums">
                          {count}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="mx-3 mb-3 hidden rounded-2xl border border-white/10 bg-white/10 p-3.5 lg:block">
        <p className="text-[13px] leading-snug font-semibold text-white">Grow client businesses with digital services</p>
        <p className="side-label mt-1 text-xs">Website · WhatsApp · Social · Ads</p>
      </div>
      <div className="side-foot px-3.5 py-2.5">
        <p className="text-[13px] leading-snug font-semibold break-words text-white" title={userName || undefined}>{userName || "Admin"}<span className="side-label block text-[11px] font-medium">{role === "OWNER" || role === "ADMIN" ? "Owner" : role ?? "Admin"}</span></p>
        <div className="mt-1 flex items-center gap-1">
          <button type="button" onClick={toggleTheme} aria-label={dark ? "Switch to light theme" : "Switch to dark theme"} aria-pressed={dark}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 py-1.5 text-[13px] font-medium whitespace-nowrap text-white/85 transition-colors hover:bg-white/10 hover:text-white lg:min-h-9">
            {dark ? <Sun size={15} aria-hidden /> : <Moon size={15} aria-hidden />} {dark ? "Light" : "Dark"}
          </button>
          <form action={logoutAction}>
            <button className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 py-1.5 text-[13px] font-medium whitespace-nowrap text-white/85 transition-colors hover:bg-white/10 hover:text-white lg:min-h-9">
              <LogOut size={15} aria-hidden /> Log out
            </button>
          </form>
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Deep navy sidebar (own blue family, reference dark-sidebar
          placement). Scoped here because globals.css .admin-side is the
          light shell and is owned elsewhere; brand/footer text in this
          component is white, so the sidebar must always be dark or the
          brand and user name are white-on-white invisible. */}
      <style>{`
        .admin-side.admin-side-navy{background:linear-gradient(180deg,#0b2a6b 0%,#0a2540 55%,#081c33 100%);color:#fff;border-color:rgba(255,255,255,.14)}
        .admin-side.admin-side-navy .side-label{color:rgba(191,219,254,.75)}
        .admin-side.admin-side-navy a.side-link{color:rgba(219,234,254,.9)}
        .admin-side.admin-side-navy a.side-link:hover{background:rgba(255,255,255,.1);color:#fff}
        .admin-side.admin-side-navy a.side-link[data-active="true"]{background:#fff;color:#0b2a6b;box-shadow:none}
        .admin-side.admin-side-navy a.side-link:focus-visible{outline:2px solid #93c5fd;outline-offset:2px}
        .admin-side.admin-side-navy .side-badge{background:#2563eb;color:#fff}
        .admin-side.admin-side-navy .side-foot{border-top-color:rgba(255,255,255,.16)}
      `}</style>
      {/* Mobile top bar: brand + pending-work badge at a glance, one tap
          to the drawer. No long name/role string crowding the bar. */}
      <div className="panel sticky top-2 z-40 mb-3 flex items-center gap-1 px-2 py-1.5 shadow-md lg:hidden">
        <button ref={menuRef} type="button" onClick={() => setOpen(true)} aria-expanded={open}
          aria-label={pendingTotal > 0 ? `Open admin menu, ${pendingTotal} items need attention` : "Open admin menu"}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-semibold hover:bg-paper-deep">
          <Menu size={18} aria-hidden /> Menu
          {pendingTotal > 0 && (
            <span aria-hidden className="inline-flex min-w-5 items-center justify-center rounded-full bg-accent px-1.5 py-0.5 text-[11px] leading-none font-semibold text-white tabular-nums">
              {pendingTotal}
            </span>
          )}
        </button>
        <span className="ml-auto flex items-baseline gap-2 pr-2">
          <span className="font-display text-[15px] font-semibold tracking-tight">AgentLuice</span>
          <button type="button" onClick={toggleTheme} aria-label={dark ? "Switch to light theme" : "Switch to dark theme"} aria-pressed={dark} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg hover:bg-paper-deep">{dark ? <Sun size={17} aria-hidden /> : <Moon size={17} aria-hidden />}</button>
        </span>
      </div>
      {/* Mobile drawer */}
      {open && (
        <button type="button" aria-label="Close admin menu" onClick={closeDrawer}
          className="fixed inset-0 z-40 bg-ink/45 lg:hidden" />
      )}
      <aside aria-label="Admin sidebar"
        className={cn(
          "admin-side admin-side-navy flex flex-col overflow-hidden shadow-xl",
          "max-lg:fixed max-lg:inset-y-0 max-lg:left-0 max-lg:z-50 max-lg:h-dvh max-lg:w-[min(84vw,300px)] max-lg:rounded-none max-lg:shadow-2xl max-lg:transition-[transform,visibility] max-lg:duration-200",
          open ? "max-lg:visible max-lg:translate-x-0" : "max-lg:invisible max-lg:pointer-events-none max-lg:-translate-x-full",
          "lg:sticky lg:top-4 lg:h-[calc(100dvh-2rem)] lg:self-start")}>
        {body}
      </aside>
      <nav aria-label="Admin quick navigation" className="admin-bottomnav fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 lg:hidden">
        {[
          { href: "/admin", label: "Overview", icon: LayoutDashboard },
          { href: "/admin/crm#leads", label: "Leads", icon: Briefcase },
          { href: "/admin/crm#orders", label: "Orders", icon: ShoppingBag },
          { href: "/admin/delivery", label: "Delivery", icon: SquareKanban },
        ].filter((i) => !allowed || allowed.includes(i.href)).map((i) => {
          const Icon = i.icon; const active = isActive(i.href);
          return (
            <Link key={i.href} href={i.href} onClick={() => setPendingHref(i.href)} aria-current={active ? "page" : undefined}
              className={cn("flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px]", active ? "font-semibold text-accent-deep" : "font-medium text-ink-soft")}>
              <Icon size={19} aria-hidden />{i.label}
            </Link>
          );
        })}
        <button type="button" onClick={() => setOpen(true)} aria-expanded={open} aria-label="Open admin menu"
          className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-ink-soft">
          <LayoutGrid size={19} aria-hidden />Menu
        </button>
      </nav>
    </>
  );
}
