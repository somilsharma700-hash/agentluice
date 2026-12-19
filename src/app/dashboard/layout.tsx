import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { SERVICE_SIDEBAR, rupees } from "@/lib/catalog";
import { isActive, subState } from "@/lib/status";
import { DashboardNav } from "@/components/client-bits";
import { DashboardMobileBar } from "./mobile-bottom-bar";
import { Suspense } from "react";
import { NoticeToast } from "@/components/library-bits";
import { Eyebrow } from "@/components/ui";
export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard — Agent Louis", robots: { index: false, follow: false } };
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  if (user.role === "ADMIN") return <><Suspense fallback={null}><NoticeToast /></Suspense>{children}</>;
  const unread = await db.notification.count({ where: { userId: user.id, readAt: null } }).catch(() => 0);
  const [subs, plans] = await Promise.all([
    db.subscription.findMany({ where: { userId: user.id }, include: { plan: { select: { slug: true } } } }),
    db.plan.findMany({ where: { active: true }, select: { slug: true, monthlyPaise: true } }),
  ]);
  const price = new Map(plans.map((p) => [p.slug, p.monthlyPaise]));
  const bySlug = new Map(subs.map((s) => [s.plan.slug, s]));
  const items = [
    { href: "/dashboard", label: "Overview" },
    ...SERVICE_SIDEBAR.map((s) => {
      const sub = bySlug.get(s.slug);
      const state = subState(sub);
      if (isActive(sub))
        return {
          href: s.slug === "website" ? "/dashboard/builder" : `/dashboard/service/${s.slug}`,
          label: s.label, badge: "Active", badgeTone: "active" as const,
        };
      if (state === "expired" || state === "cancelled")
        return { href: `/checkout?plan=${s.slug}&billing=${sub?.billing ?? "MONTHLY"}`, label: s.label, badge: "Renew", badgeTone: "warn" as const };
      return {
        href: `/checkout?plan=${s.slug}&billing=${sub?.billing ?? "MONTHLY"}`,
        label: s.label,
        badge: price.has(s.slug) ? `Upgrade · ${rupees(price.get(s.slug)!)}` : "Upgrade",
        badgeTone: "upgrade" as const,
      };
    }),
    { href: "/dashboard/domain", label: "Domain" },
    // When Website is active its item already links to the builder;
    // a second "Website builder" item would duplicate the target and
    // both would highlight. Only show it while Website is not active.
    ...(isActive(bySlug.get("website")) ? [] : [{ href: "/dashboard/builder", label: "Website builder" }]),
    { href: "/dashboard/notifications", label: "Notifications", ...(unread > 0 ? { badge: String(unread), badgeTone: "active" as const } : {}) },
    { href: "/dashboard/orders", label: "Orders & invoices" },
    { href: "/dashboard/support", label: "Support" },
    { href: "/dashboard/security", label: "Security & passkey" },
  ];
  const initials = user.name.split(" ").map((w) => w[0]).filter(Boolean).slice(0, 2).join("").toUpperCase();
  return (
    <div className="grid gap-6 py-5 pb-24 sm:py-7 lg:grid-cols-[248px_minmax(0,1fr)] lg:gap-8 lg:pb-8">
      <aside className="hidden lg:sticky lg:top-20 lg:block lg:self-start">
        <div className="panel overflow-hidden">
          <div className="hidden items-center gap-3 border-b border-line px-4 py-4 lg:flex">
            <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent font-mono text-xs font-semibold text-white">
              {initials}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{user.name}</span>
              <span className="block truncate text-xs text-ink-soft">{user.email}</span>
            </span>
          </div>
          <Eyebrow className="hidden px-4 pt-4 pb-2 lg:block">Your dashboard</Eyebrow>
          <div className="px-2 pb-2 lg:pb-3">
            <DashboardNav items={items} />
          </div>
          <p className="hidden border-t border-line bg-surface-2 px-4 py-3 text-xs leading-relaxed text-ink-soft lg:block">
            Services you bought show as Active. The rest stay visible with an Upgrade option and price.
          </p>
        </div>
      </aside>
      <div className="min-w-0"><Suspense fallback={null}><NoticeToast /></Suspense>{children}</div>
      {/* Mobile: same Active/Upgrade service list as the sidebar, plus Domain. */}
      <DashboardMobileBar services={items.slice(1, 1 + SERVICE_SIDEBAR.length + 1)} />
    </div>
  );
}
