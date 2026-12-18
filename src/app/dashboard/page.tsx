
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { SERVICE_SIDEBAR, rupees } from "@/lib/catalog";
import { Badge, Card, Notice, buttonVariants } from "@/components/ui";
export const dynamic = "force-dynamic";
export default async function Dashboard({ searchParams }: { searchParams: Promise<Record<string,string>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const [subs, domains, sites, orders, tasks] = await Promise.all([
    db.subscription.findMany({ where: { userId: user.id }, include: { plan: true } }),
    db.domain.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
    db.site.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" }, include: { template: { select: { name: true } } } }),
    db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 5, include: { invoice: true } }),
    db.serviceTask.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" } }),
  ]);
  const active = new Map(subs.filter(s=>s.status==="ACTIVE" && s.currentPeriodEnd > new Date()).map(s=>[s.plan.slug,s]));
  return (
    <div>
      <h1 className="font-display text-3xl font-medium tracking-tight">{user.name.split(" ")[0]}, your dashboard</h1>
      <p className="mt-1.5 max-w-xl leading-relaxed text-ink-soft">Set up your domain, build your website, and manage every service from here.</p>
      <div className="mt-4 space-y-3">{sp.error && <Notice tone="err">{sp.error}</Notice>}{sp.notice && <Notice>{sp.notice}</Notice>}</div>
      <Notice tone="warn">Phase 1 test mode: payments, domain purchase and AI generation are simulated and labelled. Preview data may be reset.</Notice>

      <h2 className="mt-8 font-display text-xl font-semibold">Your services</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {SERVICE_SIDEBAR.map(s=>{
          const sub = active.get(s.slug);
          const task = tasks.find(t=>t.service===s.slug);
          return (
            <Card key={s.slug} className="p-5">
              <div className="flex items-center justify-between gap-2"><h3 className="font-semibold">{s.label}</h3>{sub ? <Badge tone="verified">Active</Badge> : <Badge>Inactive</Badge>}</div>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                {sub ? `${sub.billing === "YEARLY" ? "Yearly" : "Monthly"} plan · renews ${sub.currentPeriodEnd.toLocaleDateString("en-IN")}${task ? ` · Status: ${task.status.replaceAll("_"," ").toLowerCase()}` : ""}` : "Not purchased yet. It stays visible here so you can upgrade any time."}
              </p>
              {sub
                ? <Link href={s.slug==="website" ? "/dashboard/builder" : `/dashboard/service/${s.slug}`} className={`${buttonVariants({variant:"outline",size:"sm"})} mt-3`}>Open service</Link>
                : <Link href="/plans" className={`${buttonVariants({size:"sm"})} mt-3`}>Upgrade</Link>}
            </Card>
          );
        })}
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="font-display text-xl font-semibold">Step 1–2: Your domain</h2>
          {domains.length ? <ul className="mt-3 space-y-2 text-sm">{domains.map(d=>(<li key={d.id} className="flex flex-wrap items-center gap-2"><span className="font-mono">{d.host}</span><Badge tone={d.status==="ACTIVE"?"verified":"inferred"}>{d.status.replaceAll("_"," ")}</Badge></li>))}</ul>
            : <p className="mt-2 text-sm leading-relaxed text-ink-soft">No domain yet. Use a Louis Agent subdomain, buy a domain, or connect your own.</p>}
          <Link href="/dashboard/domain" className={`${buttonVariants({variant:"outline",size:"sm"})} mt-4`}>Set up domain</Link>
        </Card>
        <Card className="p-5">
          <h2 className="font-display text-xl font-semibold">Your websites</h2>
          {sites.length ? <ul className="mt-3 space-y-2 text-sm">{sites.map(s=>(<li key={s.id} className="flex flex-wrap items-center gap-2"><Link href={`/dashboard/builder/${s.id}`} className="font-semibold text-accent-deep underline">{s.name}</Link><Badge tone={s.status==="PUBLISHED"?"verified":"neutral"}>{s.status}</Badge><span className="text-ink-soft">{s.template.name}</span>{s.subdomain && <Link href={`/site/${s.subdomain}`} className="text-accent-deep underline">View live</Link>}</li>))}</ul>
            : <p className="mt-2 text-sm leading-relaxed text-ink-soft">No website yet. Choose a template and build your first draft.</p>}
          <Link href="/dashboard/builder" className={`${buttonVariants({variant:"outline",size:"sm"})} mt-4`}>Open website builder</Link>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="font-display text-xl font-semibold">Getting started</h2>
          <ol className="mt-3 space-y-2 text-sm text-ink-soft">
            <li>{active.size ? "✓" : "1."} Choose a plan (monthly or yearly)</li>
            <li>{domains.length ? "✓" : "2."} Set up your domain</li>
            <li>{sites.length ? "✓" : "3."} Choose a template and build your website</li>
            <li>{sites.some(s=>s.status==="PUBLISHED") ? "✓" : "4."} Publish and go live</li>
          </ol>
        </Card>
        <Card className="p-5">
          <h2 className="font-display text-xl font-semibold">Monthly report</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">Placeholder for Phase 1: once your services are live, a simple monthly summary will appear here — what was delivered, what it cost, and what is next. No invented numbers.</p>
        </Card>
      </div>
      <Card className="mt-4 p-5">
        <div className="flex items-center justify-between"><h2 className="font-display text-xl font-semibold">Recent orders</h2><Link href="/dashboard/orders" className="text-sm font-semibold text-accent-deep underline">All orders & invoices</Link></div>
        {orders.length ? <ul className="mt-3 space-y-2 text-sm">{orders.map(o=>(<li key={o.id} className="flex flex-wrap gap-2"><span className="font-medium">{o.itemName}</span><span>{rupees(o.amountPaise)}</span><Badge tone="inferred">Test mode</Badge>{o.invoice && <span className="text-ink-soft">Invoice {o.invoice.number}</span>}</li>))}</ul>
          : <p className="mt-2 text-sm text-ink-soft">No orders yet. Choose a plan to see the full flow.</p>}
      </Card>
    </div>
  );
}
