import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { SERVICE_SIDEBAR, rupees } from "@/lib/catalog";
import { isActive, subState } from "@/lib/status";
import { DashboardSidebarNav, type DashNavSection } from "./dashboard-nav";
import { DashboardMobileBar } from "./mobile-bottom-bar";
import { Suspense } from "react";
import { NoticeToast } from "@/components/library-bits";
export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard — AgentLuice", robots: { index: false, follow: false } };
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  if (user.role === "ADMIN") return <><Suspense fallback={null}><NoticeToast /></Suspense>{children}</>;
  const [unread, subs, plans, siteCount, publishedCount, domainCount] = await Promise.all([
    db.notification.count({ where: { userId: user.id, readAt: null } }).catch(() => 0),
    db.subscription.findMany({ where: { userId: user.id }, include: { plan: { select: { slug: true } } } }),
    db.plan.findMany({ where: { active: true }, select: { slug: true, monthlyPaise: true } }),
    db.site.count({ where: { userId: user.id } }).catch(() => 0),
    db.site.count({ where: { userId: user.id, status: "PUBLISHED" } }).catch(() => 0),
    db.domain.count({ where: { userId: user.id } }).catch(() => 0),
  ]);
  const price = new Map(plans.map((p) => [p.slug, p.monthlyPaise]));
  const bySlug = new Map(subs.map((s) => [s.plan.slug, s]));
  const websiteActive = isActive(bySlug.get("website"));
  const sections: DashNavSection[] = [
    {
      title: "Main",
      items: [
        { href: "/dashboard", label: "Overview", icon: "overview" },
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
          badge: price.has(s.slug) ? `Upgrade · ${rupees(price.get(s.slug)!)}/month` : "Upgrade",
          badgeTone: "upgrade" as const,
        };
      }),
    },
    {
      title: "Website",
      items: [
        // When Website is active its service item already links to the
        // builder; a second item would duplicate the target.
        ...(websiteActive ? [] : [{ href: "/dashboard/builder", label: "Website builder", icon: "builder" }]),
        { href: "/dashboard/domain", label: "Domain", icon: "domain" },
      ],
    },
    {
      title: "Account",
      items: [
        { href: "/dashboard/orders", label: "Orders & invoices", icon: "orders" },
        { href: "/dashboard/support", label: "Support", icon: "support" },
        { href: "/dashboard/security", label: "Security & passkey", icon: "security" },
        { href: "/dashboard/change-password", label: "Change password", icon: "password" },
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
  return (
    <div className="grid gap-6 py-5 pb-10 sm:py-7 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-8 lg:pb-8">
      {/* Mobile: sticky top header + drawer. Must render BEFORE children —
          sticky only sticks once scrolled to, so placing it after the page
          content put the menu bar at the bottom of the page. */}
      <DashboardMobileBar sections={sections} setupPct={setupPct} setupDone={setupDone} setupTotal={setupSteps.length} userName={user.name} statusLabel={websiteActive ? "Website Active" : subs.some((x) => isActive(x)) ? "Plan Active" : "No active plan"} unread={unread} />
      <aside className="hidden lg:sticky lg:top-20 lg:block lg:max-h-[calc(100dvh-6rem)] lg:self-start lg:overflow-y-auto">
        <div className="panel overflow-hidden">
          <div className="flex items-center gap-3 border-b border-line px-4 py-4">
            <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent font-mono text-xs font-semibold text-white">
              {initials}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{user.name}</span>
              <span className="block truncate text-xs text-ink-soft">{user.email}</span>
            </span>
          </div>
          <div className="border-b border-line px-4 py-3.5">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-xs font-semibold">Setup progress</p>
              <p className="text-xs font-semibold text-accent-deep tabular-nums">{setupPct}% · {setupDone}/{setupSteps.length}</p>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-paper-deep" role="progressbar"
              aria-valuenow={setupPct} aria-valuemin={0} aria-valuemax={100} aria-label="Setup progress">
              <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${setupPct}%` }} />
            </div>
            {setupPct < 100
              ? <Link href="/dashboard#setup" className="mt-2 inline-block text-xs font-semibold text-accent-deep underline-offset-2 hover:underline">Finish your setup</Link>
              : <p className="mt-2 text-xs text-ink-soft">Setup complete. Your website is live.</p>}
          </div>
          <DashboardSidebarNav sections={sections} />
          <p className="border-t border-line bg-surface-2 px-4 py-3 text-xs leading-relaxed text-ink-soft">
            Services you bought show as Active. The rest stay visible with an Upgrade option and price.
          </p>
        </div>
      </aside>
      <div className="min-w-0"><Suspense fallback={null}><NoticeToast /></Suspense>{children}</div>
    </div>
  );
}
