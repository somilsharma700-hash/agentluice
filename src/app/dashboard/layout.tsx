
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { SERVICE_SIDEBAR } from "@/lib/catalog";
import { Badge } from "@/components/ui";
export const dynamic = "force-dynamic";
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const subs = user.role === "ADMIN" ? [] : await db.subscription.findMany({ where: { userId: user.id, status: "ACTIVE", currentPeriodEnd: { gt: new Date() } }, include: { plan: { select: { slug: true } } } });
  const active = new Set(subs.map(s=>s.plan.slug));
  if (user.role === "ADMIN") return <>{children}</>;
  return (
    <div className="grid gap-6 py-8 lg:grid-cols-[230px_1fr]">
      <aside className="lg:sticky lg:top-20 lg:self-start">
        <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">Client dashboard</p>
        <nav aria-label="Your services" className="mt-3 space-y-1">
          <Link href="/dashboard" className="block rounded-md px-3 py-2 text-sm font-semibold hover:bg-paper-deep">Overview</Link>
          {SERVICE_SIDEBAR.map(s=>{
            const isActive = active.has(s.slug);
            return (
              <Link key={s.slug} href={isActive ? (s.slug==="website" ? "/dashboard/builder" : `/dashboard/service/${s.slug}`) : `/plans`}
                className={`flex items-center justify-between gap-2 rounded-md px-3 py-2 text-sm ${isActive ? "font-semibold text-ink hover:bg-paper-deep" : "text-ink-soft hover:bg-paper-deep"}`}>
                <span>{s.label}</span>
                {isActive ? <Badge tone="verified">Active</Badge> : <span className="text-xs font-semibold text-accent-deep">Upgrade</span>}
              </Link>
            );
          })}
          <div className="border-t border-line pt-2">
            <Link href="/dashboard/domain" className="block rounded-md px-3 py-2 text-sm font-medium hover:bg-paper-deep">Domain</Link>
            <Link href="/dashboard/builder" className="block rounded-md px-3 py-2 text-sm font-medium hover:bg-paper-deep">Website builder</Link>
            <Link href="/dashboard/orders" className="block rounded-md px-3 py-2 text-sm font-medium hover:bg-paper-deep">Orders & invoices</Link>
            <Link href="/dashboard/support" className="block rounded-md px-3 py-2 text-sm font-medium hover:bg-paper-deep">Support</Link>
          </div>
        </nav>
        <p className="mt-4 px-3 text-xs leading-relaxed text-ink-soft">Services you bought show as Active. The rest stay visible with an Upgrade option.</p>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
