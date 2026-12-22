import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { isStaff } from "@/lib/rbac";
import { db } from "@/lib/db";
import { SERVICE_SIDEBAR } from "@/lib/catalog";
import { isActive, subState } from "@/lib/status";
import { DashboardSidebarNav, type DashNavSection } from "./dashboard-nav";
import { DashboardMobileBar } from "./mobile-bottom-bar";
import { Suspense } from "react";
import { NoticeToast } from "@/components/library-bits";
export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard — AgentLuice", robots: { index: false, follow: false } };
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [unread, subs, siteCount, publishedCount, domainCount, newEnquiries] = await Promise.all([
    db.notification.count({ where: { userId: user.id, readAt: null } }).catch(() => 0),
    db.subscription.findMany({ where: { userId: user.id }, include: { plan: { select: { slug: true } } } }),
    db.site.count({ where: { userId: user.id } }).catch(() => 0),
    db.site.count({ where: { userId: user.id, status: "PUBLISHED" } }).catch(() => 0),
    db.domain.count({ where: { userId: user.id } }).catch(() => 0),
    db.lead.count({ where: { userId: user.id, source: "Published website", status: "NEW" } }).catch(() => 0),
  ]);
  const bySlug = new Map(subs.map((s) => [s.plan.slug, s]));
  const websiteActive = isActive(bySlug.get("website"));
  const sections: DashNavSection[] = [
    {
      title: "Main",
      items: [
        { href: "/dashboard", label: "Overview", icon: "overview" },
        { href: "/dashboard/reports", label: "Reports", icon: "reports" },
        { href: "/dashboard/inbox", label: "Enquiry inbox", icon: "inbox",
          ...(newEnquiries > 0 ? { badge: String(newEnquiries), badgeTone: "warn" as const } : {}) },
        { href: "/dashboard/notifications", label: "Notifications", icon: "notifications",
          ...(unread > 0 ? { badge: String(unread), badgeTone: "active" as const } : {}) },
      ],
    },
    {
      title: "Your services",
      items: SERVICE_SIDEBAR.map((s) => {
        const sub = bySlug.get(s.slug);
        const state = subState(sub);
        if (isActive(sub))
          return {
            href: s.slug === "website" ? "/dashboard/builder" : `/dashboard/service/${s.slug}`,
            label: s.label, icon: s.slug, badge: "Active", badgeTone: "active" as const,
          };
        if (state === "expired" || state === "cancelled")
          return { href: `/checkout?plan=${s.slug}&billing=${sub?.billing ?? "MONTHLY"}`, label: s.label, icon: s.slug, badge: "Renew", badgeTone: "warn" as const };
        return {
          href: `/checkout?plan=${s.slug}&billing=${sub?.billing ?? "MONTHLY"}`,
          label: s.label, icon: s.slug,
          badge: "Upgrade",
          badgeTone: "upgrade" as const,
        };
      }),
    },
    {
      title: "Website",
      items: [
        // Builder is already the Website service item above (and the
        // mobile Builder tab) — a second item duplicated the label.
        { href: "/dashboard/domain", label: "Domain", icon: "domain" },
      ],
    },
    {
      title: "Account",
      items: [
        { href: "/dashboard/orders", label: "Orders & invoices", icon: "orders" },
        { href: "/dashboard/support", label: "Support", icon: "support" },
        // One Settings place (Profile/Billing/Security/Password tabs) —
        // no separate Security / Change password nav duplicates.
        { href: "/dashboard/settings", label: "Settings", icon: "settings" },
        // Staff who land here from the public login still have a clear,
        // deliberate door into the admin panel (RBAC unchanged server-side).
        ...(isStaff(user.role)
          ? [{ href: "/admin", label: "Admin panel", icon: "overview" }]
          : []),
      ],
    },
  ];
  // Real setup progress from real records — never a fake percentage.
  const setupSteps = [
    subs.some((s) => isActive(s)),
    domainCount > 0 || publishedCount > 0,
    siteCount > 0,
    publishedCount > 0,
  ];
  const setupDone = setupSteps.filter(Boolean).length;
  const setupPct = Math.round((setupDone / setupSteps.length) * 100);
  const initials = user.name.split(" ").map((w) => w[0]).filter(Boolean).slice(0, 2).join("").toUpperCase();
  // No app topbar on /dashboard (Shell renders skip-link only), so no
  // top padding is owed to one: phone header sits flush, desktop
  // content starts 16px from the top. Page scrolls naturally.
  return (
    <div className="dash-shell grid gap-3 pb-24 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-6 lg:pt-4 lg:pb-6">
      {/* Mobile: sticky top header + drawer. Must render BEFORE children —
          sticky only sticks once scrolled to, so placing it after the page
          content put the menu bar at the bottom of the page. */}
      <DashboardMobileBar sections={sections} setupPct={setupPct} setupDone={setupDone} setupTotal={setupSteps.length} userName={user.name} statusLabel={websiteActive ? "Website Active" : subs.some((x) => isActive(x)) ? "Plan Active" : "No active plan"} unread={unread} />
      {/* Sticky at the same 16px the content starts at (was top-20 for a
          topbar that no longer renders — that was the huge top gap).
          Full viewport height minus that margin; nav scrolls inside
          only if it is taller than the screen. */}
      <aside aria-label="Dashboard sidebar" className="hidden lg:sticky lg:top-4 lg:block lg:h-[calc(100dvh-2rem)] lg:self-start">
        {/* Deep navy-blue sidebar, white text (reference navy sidebar,
            own blue family). Need Help card pinned at the bottom. */}
        <div className="dash-side-navy flex h-full flex-col overflow-hidden rounded-2xl text-white shadow-lift">
          <div className="shrink-0 px-4 pt-4 pb-3">
            <p className="flex items-center gap-2 text-body font-bold tracking-tight">
              <span aria-hidden className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-sm font-bold text-white">A</span>
              AgentLuice
            </p>
            <p className="mt-1 text-xs text-accent-border/75">Client Dashboard</p>
          </div>
          <div className="flex items-center gap-3 border-y border-white/10 px-4 py-3">
            <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/12 font-mono text-xs font-semibold text-white ring-1 ring-white/25">
              {initials}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold break-words">{user.name}</span>
              <span className="block truncate text-xs text-accent-border/75" title={user.email}>{user.email}</span>
            </span>
          </div>
          {setupPct < 100 && (
          <div className="border-b border-white/10 px-4 py-3.5">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-xs font-semibold">Setup progress</p>
              <p className="text-xs font-semibold text-accent-border tabular-nums">{setupPct}% · {setupDone}/{setupSteps.length}</p>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/15" role="progressbar"
              aria-valuenow={setupPct} aria-valuemin={0} aria-valuemax={100} aria-label="Setup progress">
              <div className="h-full rounded-full bg-accent-border transition-[width]" style={{ width: `${setupPct}%` }} />
            </div>
            <Link href="/dashboard#setup" className="mt-2 inline-block text-xs font-semibold text-accent-border underline-offset-2 hover:text-white hover:underline">Finish your setup</Link>
          </div>
          )}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin]"><DashboardSidebarNav sections={sections} /></div>
          {/* Support has one home: the Account nav item above (no
              duplicate Need Help / Create Ticket card, B-06/C-08). */}
        </div>
      </aside>
      <div id="content" tabIndex={-1} className="min-w-0 outline-none"><Suspense fallback={null}><NoticeToast /></Suspense>{children}</div>
    </div>
  );
}
