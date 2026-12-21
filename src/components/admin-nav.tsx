"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  LayoutDashboard, Users, LifeBuoy, ScrollText, Briefcase, LayoutTemplate, LayoutGrid,
  SquareKanban, ContactRound, Settings, LogOut, X, PanelLeftClose, PanelLeftOpen,
  ShoppingBag, Globe, BarChart3, ClipboardList,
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
    { href: "/admin/my-work", label: "Today's work", icon: ClipboardList, keywords: "today work my work assigned tasks leads delivery support due everyone team" },
    { href: "/admin/analytics", label: "Analytics", icon: BarChart3, keywords: "analytics revenue leads funnel clients plans" },
  ]},
  { title: "Operations", items: [
    { href: "/admin/crm#leads", label: "CRM · Leads", icon: Briefcase, countKey: "newLeads", countLabel: "new leads", keywords: "leads enquiry pipeline follow up" },
    // One door for orders + invoices (same screen): two identical links
    // both lighting up read as a duplicate, not as two places.
    { href: "/admin/crm#orders", label: "Orders", icon: ShoppingBag, countKey: "pendingOrders", countLabel: "pending payments", keywords: "orders invoices billing payments pending pdf" },
    { href: "/admin/crm#domains", label: "Domains", icon: Globe, countKey: "domainsPending", countLabel: "domains pending", keywords: "domains dns registration" },
    { href: "/admin/delivery", label: "Work", icon: SquareKanban, countKey: "deliveryOpen", countLabel: "open delivery items", keywords: "delivery tasks queue board" },
    { href: "/admin/support", label: "Help", icon: LifeBuoy, countKey: "openTickets", countLabel: "tickets needing attention", keywords: "support tickets help" },
  ]},
  { title: "Product & Team", items: [
    { href: "/admin/clients", label: "Clients", icon: ContactRound, keywords: "clients customers profile websites" },
    { href: "/admin/catalog", label: "Catalogue", icon: LayoutTemplate, keywords: "plans pricing templates catalog" },
  ]},
  { title: "System", items: [
    { href: "/admin/users", label: "Users & Roles", icon: Users, keywords: "users accounts disable" },
    { href: "/admin/audit", label: "Audit Logs", icon: ScrollText, keywords: "audit log activity history" },
    { href: "/admin/settings", label: "Settings", icon: Settings, keywords: "settings business connections security" },
  ]},
];

// ONE counting rule (also in admin/layout.tsx + admin/page.tsx): the
// mobile badge total below = sum of exactly the Overview Action
// Centre queue counts, counting the records each destination screen
// shows, each already RBAC-scrubbed to 0 when the role lacks that
// queue's view permission.
export type AdminNavCounts = {
  newLeads: number; openTickets: number; deliveryOpen: number; pendingOrders: number;
  domainsPending: number; followUpsDue: number; deadJobs: number; expiringSoon: number;
};

export function AdminNav({ counts, allowed, userName, role, bell }: {
  counts?: AdminNavCounts; allowed?: string[]; userName?: string; role?: string;
  /** Notification Center bell, rendered in the phone top bar. */
  bell?: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [hash, setHash] = useState("");
  const [tab, setTab] = useState("");
  const [synced, setSynced] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  // Desktop icon-mode collapse (persisted); phone drawer unaffected.
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    setCollapsed(window.localStorage.getItem("agentluice-admin-sidebar") === "collapsed");
  }, []);
  const toggleCollapsed = () => setCollapsed((v) => {
    window.localStorage.setItem("agentluice-admin-sidebar", v ? "expanded" : "collapsed");
    return !v;
  });
  // Light blue/white only (founder order 2026-12-21): clear any
  // stored dark preference from before dark-mode removal so users
  // who had it on land on light with no stale state.
  useEffect(() => {
    window.localStorage.removeItem("agentluice-admin-theme");
  }, []);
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
  const drawerRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open) return;
    // Drawer transitions visibility hidden->visible; focusing in the
    // same frame can be dropped, so focus after paint.
    const raf = requestAnimationFrame(() => closeRef.current?.focus());
    const t = setTimeout(() => { if (!drawerRef.current?.contains(document.activeElement)) closeRef.current?.focus(); }, 80);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { closeDrawer(); return; }
      // Focus trap: the drawer is modal on phone — Tab must cycle
      // inside it, never escape to the page/bottom-nav behind the overlay.
      if (e.key !== "Tab" || !drawerRef.current) return;
      const focusables = drawerRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])');
      const visible = [...focusables].filter((el) => el.offsetParent !== null);
      if (!visible.length) return;
      const first = visible[0], last = visible[visible.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      else if (!drawerRef.current.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => { cancelAnimationFrame(raf); clearTimeout(t); document.removeEventListener("keydown", onKey); };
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
      <div className={`side-head flex items-center justify-between gap-2 px-3.5 pt-3 pb-2 ${collapsed ? "lg:justify-center lg:px-2" : ""}`}>
        <p className={`flex items-center gap-2.5 ${collapsed ? "lg:hidden" : ""}`}>
          <span aria-hidden className="side-brand inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white font-display text-lg font-bold text-navy">A</span>
          <span className="side-text font-display text-lg font-semibold tracking-tight text-white">AgentLuice</span>
        </p>
        <button type="button" onClick={toggleCollapsed}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar to icons"}
          aria-expanded={!collapsed} title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={`hidden min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lg:inline-flex ${collapsed ? "" : "ml-auto"}`}>
          {collapsed ? <PanelLeftOpen size={17} aria-hidden /> : <PanelLeftClose size={17} aria-hidden />}
        </button>
        <button ref={closeRef} type="button" onClick={closeDrawer} aria-label="Close admin menu"
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lg:hidden">
          <X size={18} aria-hidden />
        </button>
      </div>
      <nav aria-label="Admin" className="admin-scroll flex-1 overflow-y-auto px-2 pb-2">
        {sections.map((section) => (
          <div key={section.title} className="mt-2.5 first:mt-0.5">
            <p className="side-label px-2.5 pt-1 pb-1 text-micro font-semibold tracking-[0.14em] uppercase">{section.title}</p>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const active = isActive(item.href);
                const count = item.countKey && counts ? counts[item.countKey] : 0;
                const Icon = item.icon;
                return (
                  <li key={`${item.href}-${item.label}`}>
                    <Link href={item.href} onClick={() => { setOpen(false); setPendingHref(item.href); }}
                      aria-current={active ? "page" : undefined}
                      aria-label={count > 0 ? `${item.label}, ${count} need attention` : item.label}
                      title={collapsed ? item.label : undefined}
                      data-active={active}
                      className={cn(
                        "side-link flex min-h-11 items-center gap-2.5 rounded-xl px-3 py-2 text-note whitespace-nowrap transition-colors lg:min-h-10",
                        active ? "font-semibold" : "font-medium")}>
                      <Icon size={16} aria-hidden className="shrink-0 opacity-90" />
                      <span className="side-text flex-1">{item.label}</span>
                      {count > 0 && (
                        <span aria-hidden className="side-badge inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-micro leading-none font-semibold tabular-nums">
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
      <div className="side-foot px-3.5 py-2.5">
        <p className="side-text text-note leading-snug font-semibold break-words text-white" title={userName || undefined}>{userName || "Admin"}<span className="side-label block text-micro font-medium">{role === "OWNER" ? "Owner" : role === "ADMIN" ? "Admin" : role ? role.charAt(0) + role.slice(1).toLowerCase() : "Admin"}</span></p>
        <div className="mt-1 flex items-center gap-1">
          <form action={logoutAction}>
            <button className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 py-1.5 text-note font-medium whitespace-nowrap text-white/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lg:min-h-9">
              <LogOut size={15} aria-hidden /> <span className="side-text">Log out</span>
            </button>
          </form>
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Deep navy sidebar: .admin-side-navy in globals.css (token gradient). */}
      {/* Mobile top bar: brand + pending-work badge at a glance, one tap
          to the drawer. No long name/role string crowding the bar. */}
      <header className="panel sticky top-2 z-40 mb-3 flex items-center gap-1 px-2 py-1.5 shadow-md lg:hidden">
        {/* One menu door on phone: bottom-nav Menu. Top bar shows brand +
            pending count only (no duplicate Menu button). */}
        <span className="pl-2 font-display text-body font-semibold tracking-tight">AgentLuice</span>
        {pendingTotal > 0 && (
          <span className="ml-auto inline-flex items-center gap-1.5 px-1 py-2 text-note font-medium text-ink-soft">
            <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-accent px-1.5 py-0.5 text-micro leading-none font-semibold text-white tabular-nums">{pendingTotal > 99 ? "99+" : pendingTotal}</span>
            need attention
          </span>
        )}
        {bell && <span className={pendingTotal > 0 ? "shrink-0" : "ml-auto shrink-0"}>{bell}</span>}
      </header>
      {/* Mobile drawer */}
      {open && (
        <button type="button" aria-hidden="true" tabIndex={-1} onClick={closeDrawer}
          className="fixed inset-0 z-40 bg-ink/45 lg:hidden" />
      )}
      <aside ref={drawerRef} id="admin-drawer" aria-label="Admin sidebar" data-collapsed={collapsed || undefined} role={open ? "dialog" : undefined} aria-modal={open || undefined}
        className={cn(
          "admin-side admin-side-navy flex flex-col overflow-hidden shadow-xl",
          "max-lg:fixed max-lg:inset-y-0 max-lg:left-0 max-lg:z-50 max-lg:h-dvh max-lg:w-[min(84vw,300px)] max-lg:rounded-none max-lg:shadow-2xl max-lg:transition-[transform,visibility] max-lg:duration-200",
          open ? "max-lg:visible max-lg:translate-x-0" : "max-lg:invisible max-lg:pointer-events-none max-lg:-translate-x-full",
          "lg:sticky lg:top-4 lg:h-[calc(100dvh-2rem)] lg:self-start")}>
        {body}
      </aside>
      {/* Support gets its own slot and each queue shows the same
          RBAC-scrubbed visible-record count as the sidebar badge
          (counts prop — no new queries). Column count follows the role-filtered
          items + Menu, so a scoped role gets no empty tracks. */}
      <nav aria-label="Admin quick navigation" className="admin-bottomnav fixed inset-x-0 bottom-0 z-40 grid lg:hidden"
        style={{ gridTemplateColumns: `repeat(${[
          "/admin", "/admin/crm#leads", "/admin/crm#orders", "/admin/delivery", "/admin/support",
        ].filter((h) => !allowed || allowed.includes(h)).length + 1}, minmax(0, 1fr))` }}>
        {([
          { href: "/admin", label: "Home", icon: LayoutDashboard },
          { href: "/admin/crm#leads", label: "Leads", icon: Briefcase, countKey: "newLeads", countLabel: "new leads" },
          { href: "/admin/crm#orders", label: "Orders", icon: ShoppingBag, countKey: "pendingOrders", countLabel: "pending payments" },
          { href: "/admin/delivery", label: "Work", icon: SquareKanban, countKey: "deliveryOpen", countLabel: "open delivery items" },
          { href: "/admin/support", label: "Help", icon: LifeBuoy, countKey: "openTickets", countLabel: "tickets needing attention" },
        ] as Pick<Item, "href" | "label" | "icon" | "countKey" | "countLabel">[]).filter((i) => !allowed || allowed.includes(i.href)).map((i) => {
          const Icon = i.icon; const active = isActive(i.href);
          const count = i.countKey && counts ? counts[i.countKey] : 0;
          return (
            <Link key={i.href} href={i.href} onClick={() => setPendingHref(i.href)} aria-current={active ? "page" : undefined}
              aria-label={count > 0 ? `${i.label} ${count}` : undefined}
              className={cn("flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 px-0.5 text-micro", active ? "font-semibold text-accent-deep" : "font-medium text-ink-soft")}>
              <span className={`relative rounded-full px-3 py-0.5 ${active ? "bg-accent-soft" : ""}`}>
                <Icon size={19} aria-hidden />
                {count > 0 && (
                  <span aria-hidden className="absolute -top-1.5 -right-1 inline-flex min-w-5 items-center justify-center rounded-full bg-accent px-1 py-0.5 text-micro leading-none font-semibold text-white tabular-nums">
                    {count > 99 ? "99+" : count}
                  </span>
                )}
              </span>
              <span className="max-w-full text-center leading-none tracking-tight whitespace-nowrap">{i.label}</span>
            </Link>
          );
        })}
        <button ref={menuRef} type="button" onClick={() => setOpen(true)} aria-expanded={open} aria-controls="admin-drawer" aria-haspopup="dialog" aria-label={pendingTotal > 0 ? `Open admin menu, ${pendingTotal} items need attention` : "Open admin menu"}
          className="flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 px-0.5 text-micro font-medium text-ink-soft">
          <span className="relative rounded-full px-3 py-0.5">
            <LayoutGrid size={19} aria-hidden />
            {pendingTotal > 0 && (
              <span aria-hidden className="absolute -top-1.5 -right-1 inline-flex min-w-5 items-center justify-center rounded-full bg-accent px-1 py-0.5 text-micro leading-none font-semibold text-white tabular-nums">
                {pendingTotal > 99 ? "99+" : pendingTotal}
              </span>
            )}
          </span>
          Menu
        </button>
      </nav>
    </>
  );
}
