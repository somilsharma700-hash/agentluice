import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { SERVICE_SIDEBAR, rupees } from "@/lib/catalog";
import { isActive, subState } from "@/lib/status";
import { DashboardNav } from "@/components/client-bits";
export const dynamic = "force-dynamic";
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  if (user.role === "ADMIN") return <>{children}</>;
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
        return { href: `/checkout?plan=${s.slug}&billing=MONTHLY`, label: s.label, badge: "Renew", badgeTone: "warn" as const };
      return {
        href: `/checkout?plan=${s.slug}&billing=MONTHLY`,
        label: s.label,
        badge: price.has(s.slug) ? `Upgrade · ${rupees(price.get(s.slug)!)}` : "Upgrade",
        badgeTone: "upgrade" as const,
      };
    }),
    { href: "/dashboard/domain", label: "Domain" },
    { href: "/dashboard/builder", label: "Website builder" },
    { href: "/dashboard/orders", label: "Orders & invoices" },
    { href: "/dashboard/support", label: "Support" },
  ];
  return (
    <div className="grid gap-6 py-8 lg:grid-cols-[240px_1fr]">
      <aside className="lg:sticky lg:top-20 lg:self-start">
        <p className="mb-3 hidden font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase lg:block">
          Your dashboard
        </p>
        <DashboardNav items={items} />
        <p className="mt-4 hidden px-3 text-xs leading-relaxed text-ink-soft lg:block">
          Services you bought show as Active. The rest stay visible with an Upgrade option and price.
        </p>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
