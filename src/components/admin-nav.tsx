"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  LayoutDashboard, Users, LifeBuoy, ScrollText, Briefcase, LayoutTemplate,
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
  { title: "Workspace", items: [
    { href: "/admin", label: "Overview", icon: LayoutDashboard, keywords: "overview today home metrics revenue queues" },
    { href: "/admin/analytics", label: "Analytics", icon: BarChart3, keywords: "analytics revenue leads funnel clients plans" },
  ]},
  { title: "Operations", items: [
    { href: "/admin/crm#leads", label: "CRM · Leads", icon: Briefcase, countKey: "newLeads", countLabel: "new leads", keywords: "leads enquiry pipeline follow up" },
    // One door for orders + invoices (same screen): two identical links
    // both lighting up read as a duplicate, not as two places.
    { href: "/admin/crm#orders", label: "Orders & Invoices", icon: ShoppingBag, countKey: "pendingOrders", countLabel: "pending payments", keywords: "orders invoices billing payments pending pdf" },
    { href: "/admin/crm#domains", label: "Domains", icon: Globe, countKey: "domainsPending", countLabel: "domains pending", keywords: "domains dns registration" },
    { href: "/admin/delivery", label: "Delivery", icon: SquareKanban, countKey: "deliveryOpen", countLabel: "open delivery items", keywords: "delivery tasks queue board" },
    { href: "/admin/support", label: "Support", icon: LifeBuoy, countKey: "openTickets", countLabel: "tickets needing attention", keywords: "support tickets help" },
  ]},
  { title: "Business", items: [
    { href: "/admin/clients", label: "Clients", icon: ContactRound, keywords: "clients customers profile websites" },
    { href: "/admin/catalog", label: "Plans & Templates", icon: LayoutTemplate, keywords: "plans pricing templates catalog" },
  ]},
  { title: "Management", items: [
    { href: "/admin/users", label: "Users", icon: Users, keywords: "users accounts disable" },
    { href: "/admin/audit", label: "Audit Log", icon: ScrollText, keywords: "audit log activity history" },
    { href: "/admin/settings", label: "Settings", icon: Settings, keywords: "settings business connections security mfa" },
  ]},
];

// ONE counting rule (also in admin/layout.tsx + admin/page.tsx): the
// mobile badge total below = sum of exactly the Today queue counts,
// each already RBAC-scrubbed to 0 server-side when not permitted.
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
        <p className="flex items-baseline gap-2">
          <span className="font-display text-base font-semibold tracking-tight">AgentLuice</span>
          <span className="rounded-full bg-ink px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wide text-paper uppercase">{role === "OWNER" || role === "ADMIN" ? "Owner" : role ?? "Admin"}</span>
        </p>
        <button ref={closeRef} type="button" onClick={closeDrawer} aria-label="Close admin menu"
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-ink-soft hover:bg-paper-deep hover:text-ink lg:hidden">
          <X size={18} aria-hidden />
        </button>
      </div>
      <nav aria-label="Admin" className="admin-scroll flex-1 overflow-y-auto px-2 pb-2">
        {sections.map((section) => (
          <div key={section.title} className="mt-2.5 first:mt-0.5">
            <p className="px-2.5 pb-0.5 font-mono text-[10px] font-semibold tracking-[0.08em] text-ink-faint uppercase">{section.title}</p>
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
                      className={cn(
                        "flex min-h-11 items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] whitespace-nowrap transition-colors lg:min-h-9",
                        active
                          ? "bg-accent-soft font-semibold text-accent-deep shadow-[inset_0_0_0_1px_rgba(37,99,235,0.18)]"
                          : "font-medium text-ink-soft hover:bg-paper-deep hover:text-ink")}>
                      <Icon size={15} aria-hidden className={active ? "shrink-0 text-accent" : "shrink-0 text-ink-faint"} />
                      <span className="flex-1">{item.label}</span>
                      {count > 0 && (
                        <span aria-hidden className="inline-flex min-w-5 items-center justify-center rounded-full bg-accent px-1.5 py-0.5 text-[11px] leading-none font-semibold text-white tabular-nums">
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
      <div className="border-t border-line px-3.5 py-2">
        {userName && <p className="text-[13px] leading-snug font-semibold break-words" title={userName}>{userName}</p>}
        <form action={logoutAction}>
          <button className="mt-0.5 inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 py-1.5 text-[13px] lg:min-h-9 font-medium whitespace-nowrap text-ink-soft transition-colors hover:bg-paper-deep hover:text-ink">
            <LogOut size={15} aria-hidden /> Log out
          </button>
        </form>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile top bar: brand + pending-work badge at a glance, one tap
          to the drawer. No long name/role string crowding the bar. */}
      <div className="panel sticky top-2 z-40 mb-3 flex items-center gap-1 bg-surface px-2 py-1.5 shadow-md lg:hidden">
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
          <span className="rounded-full bg-ink px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wide text-paper uppercase">{role === "OWNER" || role === "ADMIN" ? "Owner" : role ?? "Admin"}</span>
        </span>
      </div>
      {/* Mobile drawer */}
      {open && (
        <button type="button" aria-label="Close admin menu" onClick={closeDrawer}
          className="fixed inset-0 z-40 bg-ink/45 lg:hidden" />
      )}
      <aside aria-label="Admin sidebar"
        className={cn(
          "panel flex flex-col overflow-hidden",
          "max-lg:fixed max-lg:inset-y-0 max-lg:left-0 max-lg:z-50 max-lg:h-dvh max-lg:w-[min(84vw,300px)] max-lg:rounded-none max-lg:shadow-2xl max-lg:transition-[transform,visibility] max-lg:duration-200",
          open ? "max-lg:visible max-lg:translate-x-0" : "max-lg:invisible max-lg:pointer-events-none max-lg:-translate-x-full",
          "lg:sticky lg:top-4 lg:h-[calc(100dvh-2rem)] lg:self-start")}>
        {body}
      </aside>
    </>
  );
}
