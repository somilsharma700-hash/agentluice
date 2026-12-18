import Link from "next/link";
import { Check } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { SERVICE_SIDEBAR, rupees } from "@/lib/catalog";
import { isActive, subState, label, ORDER_LABEL, DOMAIN_LABEL, TASK_LABEL, fmtDate } from "@/lib/status";
import { Badge, Card, Notice, buttonVariants } from "@/components/ui";
export const dynamic = "force-dynamic";
export default async function Dashboard({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const [subs, domains, sites, orders, tasks, plans, deliverables, tickets] = await Promise.all([
    db.subscription.findMany({ where: { userId: user.id }, include: { plan: true } }),
    db.domain.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
    db.site.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" }, include: { template: { select: { name: true } } } }),
    db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 5, include: { invoice: true } }),
    db.serviceTask.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" } }),
    db.plan.findMany({ where: { active: true }, select: { slug: true, monthlyPaise: true } }),
    db.serviceDeliverable.findMany({ where: { userId: user.id, createdAt: { gte: monthStart } } }),
    db.supportTicket.count({ where: { userId: user.id, status: { not: "RESOLVED" } } }),
  ]);
  const bySlug = new Map(subs.map((s) => [s.plan.slug, s]));
  const price = new Map(plans.map((p) => [p.slug, p.monthlyPaise]));
  const activeCount = subs.filter((s) => isActive(s)).length;
  const paidThisMonth = orders.filter((o) => o.status === "PAID" && o.createdAt >= monthStart)
    .reduce((sum, o) => sum + o.amountPaise, 0);
  const waitingApproval = deliverables.filter((d) => d.status === "WAITING_APPROVAL").length;
  const steps = [
    { done: activeCount > 0, label: "Choose a plan (monthly or yearly)", href: "/plans" },
    { done: domains.length > 0, label: "Set up your domain", href: "/dashboard/domain" },
    { done: sites.length > 0, label: "Choose a template and build your website", href: "/dashboard/builder" },
    { done: sites.some((s) => s.status === "PUBLISHED"), label: "Publish and go live", href: sites[0] ? `/dashboard/builder/${sites[0].id}` : "/dashboard/builder" },
  ];
  return (
    <div>
      <h1 className="font-display text-3xl font-medium tracking-tight">{user.name.split(" ")[0]}, your dashboard</h1>
      <p className="mt-1.5 max-w-xl leading-relaxed text-ink-soft">Set up your domain, build your website, and manage every service from here.</p>
      <div className="mt-4 space-y-3">
        {sp.error && <Notice tone="err">{sp.error}</Notice>}
        {sp.notice && <Notice>{sp.notice}</Notice>}
      </div>

      <h2 className="mt-8 font-display text-xl font-semibold">Your services</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {SERVICE_SIDEBAR.map((s) => {
          const sub = bySlug.get(s.slug);
          const state = subState(sub);
          const task = tasks.find((t) => t.service === s.slug);
          return (
            <Card key={s.slug} className="p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold">{s.label}</h3>
                {state === "active" ? <Badge tone="verified">Active</Badge>
                  : state === "expired" ? <Badge tone="unknown">Expired</Badge>
                  : state === "cancelled" ? <Badge>Cancelled</Badge>
                  : state === "pending-payment" ? <Badge tone="inferred">Pending payment</Badge>
                  : <Badge>Inactive</Badge>}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                {state === "active" && sub
                  ? `${sub.billing === "YEARLY" ? "Yearly" : "Monthly"} plan · active until ${fmtDate(sub.currentPeriodEnd)}${sub.cancelAtPeriodEnd ? " · will not renew" : ""}${task ? ` · ${label(TASK_LABEL, task.status)}` : ""}`
                  : state === "expired" && sub
                    ? `Your plan ended on ${fmtDate(sub.currentPeriodEnd)}. Renew to restart the service.`
                    : state === "pending-payment"
                      ? "Your order is awaiting payment."
                      : "Not purchased yet. It stays visible here so you can upgrade any time."}
              </p>
              {state === "active"
                ? <Link href={s.slug === "website" ? "/dashboard/builder" : `/dashboard/service/${s.slug}`} className={`${buttonVariants({ variant: "outline", size: "sm" })} mt-3`}>Open service</Link>
                : <Link href={`/checkout?plan=${s.slug}&billing=MONTHLY`} className={`${buttonVariants({ size: "sm" })} mt-3`}>
                    {state === "expired" || state === "cancelled" ? "Renew" : "Upgrade"}{price.has(s.slug) ? ` · ${rupees(price.get(s.slug)!)}/month` : ""}
                  </Link>}
            </Card>
          );
        })}
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="font-display text-xl font-semibold">Your domain</h2>
          {domains.length ? (
            <ul className="mt-3 space-y-2 text-sm">
              {domains.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center gap-2">
                  <span className="font-mono">{d.host}</span>
                  <Badge tone={d.status === "ACTIVE" ? "verified" : "inferred"}>{label(DOMAIN_LABEL, d.status)}</Badge>
                </li>
              ))}
            </ul>
          ) : <p className="mt-2 text-sm leading-relaxed text-ink-soft">No domain yet. Use a Louis Agent address, ask us to register a domain in your name, or connect your own.</p>}
          <Link href="/dashboard/domain" className={`${buttonVariants({ variant: "outline", size: "sm" })} mt-4`}>Set up domain</Link>
        </Card>
        <Card className="p-5">
          <h2 className="font-display text-xl font-semibold">Your websites</h2>
          {sites.length ? (
            <ul className="mt-3 space-y-2 text-sm">
              {sites.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center gap-2">
                  <Link href={`/dashboard/builder/${s.id}`} className="font-semibold text-accent-deep underline">{s.name}</Link>
                  <Badge tone={s.status === "PUBLISHED" ? "verified" : "neutral"}>{s.status === "PUBLISHED" ? "Published" : "Draft"}</Badge>
                  <span className="text-ink-soft">{s.template.name}</span>
                  {s.status === "PUBLISHED" && s.subdomain && <Link href={`/site/${s.subdomain}`} className="text-accent-deep underline">View live</Link>}
                </li>
              ))}
            </ul>
          ) : <p className="mt-2 text-sm leading-relaxed text-ink-soft">No website yet. Choose a template and build your first draft.</p>}
          <Link href="/dashboard/builder" className={`${buttonVariants({ variant: "outline", size: "sm" })} mt-4`}>Open website builder</Link>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="font-display text-xl font-semibold">Getting started</h2>
          <ol className="mt-3 space-y-2 text-sm">
            {steps.map((step, i) => (
              <li key={step.label}>
                <Link href={step.href} className="flex items-center gap-2 text-ink-soft hover:text-accent-deep">
                  {step.done
                    ? <Check size={16} className="shrink-0 text-accent" aria-label="Done" />
                    : <span className="w-4 shrink-0 text-center font-mono text-xs">{i + 1}.</span>}
                  <span className={step.done ? "line-through decoration-line-strong" : "font-medium text-ink"}>{step.label}</span>
                </Link>
              </li>
            ))}
          </ol>
        </Card>
        <Card className="p-5">
          <h2 className="font-display text-xl font-semibold">This month</h2>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-ink-soft">Active services</dt><dd className="font-display text-2xl font-semibold">{activeCount}</dd></div>
            <div><dt className="text-ink-soft">Paid this month</dt><dd className="font-display text-2xl font-semibold">{rupees(paidThisMonth)}</dd></div>
            <div><dt className="text-ink-soft">Deliverables</dt><dd className="font-display text-2xl font-semibold">{deliverables.length}</dd></div>
            <div><dt className="text-ink-soft">Waiting for your approval</dt><dd className="font-display text-2xl font-semibold">{waitingApproval}</dd></div>
          </dl>
          <p className="mt-3 text-sm text-ink-soft">
            {tickets > 0
              ? <>You have {tickets} open support {tickets === 1 ? "ticket" : "tickets"}. <Link href="/dashboard/support" className="font-semibold text-accent-deep underline">View support</Link></>
              : "No open support tickets."}
          </p>
        </Card>
      </div>

      <Card className="mt-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold">Recent orders</h2>
          <Link href="/dashboard/orders" className="text-sm font-semibold text-accent-deep underline">All orders & invoices</Link>
        </div>
        {orders.length ? (
          <ul className="mt-3 space-y-2 text-sm">
            {orders.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{o.itemName}</span>
                <span>{rupees(o.amountPaise)}</span>
                <Badge tone={o.status === "PAID" ? "verified" : "inferred"}>{label(ORDER_LABEL, o.status)}</Badge>
                {o.invoice && <span className="text-ink-soft">Invoice {o.invoice.number}</span>}
              </li>
            ))}
          </ul>
        ) : <p className="mt-2 text-sm text-ink-soft">No orders yet. Choose a plan to get started.</p>}
      </Card>
    </div>
  );
}
