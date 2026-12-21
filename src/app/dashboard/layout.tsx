import Link from "next/link";
import { ArrowRight, Headset } from "lucide-react";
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
        { href: "/dashboard/reports", label: "Reports", icon: "reports" },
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
          badge: price.has(s.slug) ? `${rupees(price.get(s.slug)!)}/month` : "Upgrade",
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
    <div className="dash-shell grid gap-5 py-4 pb-24 sm:py-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-6 lg:pb-8">
      {/* Mobile: sticky top header + drawer. Must render BEFORE children —
          sticky only sticks once scrolled to, so placing it after the page
          content put the menu bar at the bottom of the page. */}
      <DashboardMobileBar sections={sections} setupPct={setupPct} setupDone={setupDone} setupTotal={setupSteps.length} userName={user.name} statusLabel={websiteActive ? "Website Active" : subs.some((x) => isActive(x)) ? "Plan Active" : "No active plan"} unread={unread} />
      <aside className="hidden lg:sticky lg:top-20 lg:block lg:h-[calc(100dvh-6rem)] lg:self-start">
        {/* Deep navy-blue sidebar, white text (reference dark sidebar,
            own blue family). Need Help card pinned at the bottom. */}
        <div className="flex h-full flex-col overflow-y-auto rounded-[18px] bg-[linear-gradient(180deg,#0a2a52_0%,#071c38_60%)] text-white shadow-[0_18px_40px_-20px_rgba(7,28,56,.55)]">
          <div className="px-4 pt-4 pb-3">
            <p className="flex items-center gap-2 text-[15px] font-bold tracking-tight">
              <span aria-hidden className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#2563eb] text-sm font-bold text-white">A</span>
              AgentLuice
            </p>
            <p className="mt-1 text-xs text-blue-200/75">Client Dashboard</p>
          </div>
          <div className="flex items-center gap-3 border-y border-white/10 px-4 py-3">
            <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/12 font-mono text-xs font-semibold text-white ring-1 ring-white/25">
              {initials}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{user.name}</span>
              <span className="block truncate text-xs text-blue-200/75">{user.email}</span>
            </span>
          </div>
          {setupPct < 100 && (
          <div className="border-b border-white/10 px-4 py-3.5">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-xs font-semibold">Setup progress</p>
              <p className="text-xs font-semibold text-blue-200 tabular-nums">{setupPct}% · {setupDone}/{setupSteps.length}</p>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/15" role="progressbar"
              aria-valuenow={setupPct} aria-valuemin={0} aria-valuemax={100} aria-label="Setup progress">
              <div className="h-full rounded-full bg-[#60a5fa] transition-[width]" style={{ width: `${setupPct}%` }} />
            </div>
            <Link href="/dashboard#setup" className="mt-2 inline-block text-xs font-semibold text-blue-200 underline-offset-2 hover:text-white hover:underline">Finish your setup</Link>
          </div>
          )}
          <DashboardSidebarNav sections={sections} />
          <div className="mt-auto px-3 pt-3 pb-3">
            <div className="rounded-2xl border border-white/15 bg-white/8 p-3.5">
              <Headset size={20} aria-hidden className="text-blue-200" />
              <p className="mt-2 text-sm font-semibold">Need Help?</p>
              <p className="mt-0.5 text-xs leading-relaxed text-blue-100/80">Get quick support from our team.</p>
              <Link href="/dashboard/support"
                className="mt-2.5 flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-white px-3 text-[13px] font-semibold text-[#0a2a52] transition-colors hover:bg-[#dbeafe]">
                Create Ticket <ArrowRight size={14} aria-hidden />
              </Link>
            </div>
          </div>
        </div>
      </aside>
      <div className="min-w-0"><Suspense fallback={null}><NoticeToast /></Suspense>{children}</div>
    </div>
  );
}
