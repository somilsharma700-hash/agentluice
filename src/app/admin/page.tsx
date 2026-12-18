import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { isActive, label, ORDER_LABEL, fmtDate } from "@/lib/status";
import {
  razorpayConfigured, emailConfigured, aiCopyConfigured, registrarConfigured, whatsappConfigured,
} from "@/lib/integrations";
import { Badge, Card, Table, Th, Td, buttonVariants } from "@/components/ui";
export const dynamic = "force-dynamic";

export default async function AdminOverview() {
  await requireAdmin();
  const now = new Date();
  const d7 = new Date(now.getTime() - 7 * 86400000);
  const d30 = new Date(now.getTime() - 30 * 86400000);
  const in7 = new Date(now.getTime() + 7 * 86400000);
  const [
    leads7, leads30, newLeads, orders30, paidOrders, pendingOrders,
    subs, sitesPublished, sitesTotal, clients, openTickets, recentOrders,
    recentLeads, events30, domainsPending,
  ] = await Promise.all([
    db.lead.count({ where: { createdAt: { gte: d7 } } }),
    db.lead.count({ where: { createdAt: { gte: d30 } } }),
    db.lead.count({ where: { status: "NEW" } }),
    db.order.count({ where: { createdAt: { gte: d30 } } }),
    db.order.findMany({ where: { status: "PAID", createdAt: { gte: d30 } }, select: { amountPaise: true } }),
    db.order.count({ where: { status: "PENDING_PAYMENT" } }),
    db.subscription.findMany({ include: { plan: { select: { name: true, slug: true, monthlyPaise: true, yearlyPaise: true } }, user: { select: { name: true, email: true } } } }),
    db.site.count({ where: { status: "PUBLISHED" } }),
    db.site.count(),
    db.user.count({ where: { role: "CLIENT" } }),
    db.supportTicket.count({ where: { status: { not: "RESOLVED" } } }),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { user: { select: { name: true, email: true } } } }),
    db.lead.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
    db.event.groupBy({ by: ["type"], where: { createdAt: { gte: d30 } }, _count: { type: true } }),
    db.domain.count({ where: { status: { in: ["PENDING_DNS", "PENDING_REGISTRATION"] } } }),
  ]);
  const activeSubs = subs.filter((s) => isActive(s, now));
  const mrr = activeSubs.reduce(
    (sum, s) => sum + (s.billing === "YEARLY" ? Math.round(s.plan.yearlyPaise / 12) : s.plan.monthlyPaise), 0
  );
  const byPlan = new Map<string, number>();
  for (const s of activeSubs) byPlan.set(s.plan.name, (byPlan.get(s.plan.name) ?? 0) + 1);
  const expiring = activeSubs.filter((s) => s.currentPeriodEnd <= in7);
  const revenue30 = paidOrders.reduce((sum, o) => sum + o.amountPaise, 0);
  const temporaryDb = (process.env.DATABASE_URL ?? "").startsWith("file:/tmp/");
  const integrations: [string, boolean, string][] = [
    ["Payments (Razorpay)", razorpayConfigured(), "Checkout completes as a test payment until keys are connected."],
    ["Email (Resend)", emailConfigured(), "Password reset and notifications wait for the email provider."],
    ["AI copy", aiCopyConfigured(), "Builder drafts use template copy until an AI key is connected."],
    ["Domain registrar", registrarConfigured(), "Domain choices are saved; the team registers them in the client's name."],
    ["WhatsApp BSP", whatsappConfigured(), "WhatsApp service is delivered by the team until a WABA number is connected."],
  ];
  const stats: [string, string, string][] = [
    ["Leads (7 days)", String(leads7), `${leads30} in 30 days · ${newLeads} new`],
    ["Orders (30 days)", String(orders30), `${pendingOrders} pending payment`],
    ["Revenue (30 days)", rupees(revenue30), `${paidOrders.length} paid orders`],
    ["MRR (active plans)", rupees(mrr), `${activeSubs.length} active subscriptions`],
    ["Clients", String(clients), `${sitesPublished} published of ${sitesTotal} websites`],
    ["Needs attention", String(newLeads + openTickets + domainsPending), `${openTickets} open tickets · ${domainsPending} domains pending`],
  ];
  return (
    <div>
      <h1 className="mt-6 font-display text-3xl font-medium tracking-tight">Overview</h1>
      <p className="mt-1.5 max-w-2xl text-ink-soft">
        Leads, orders, active services and delivery for Louis Agent. Work the queues in the CRM.
      </p>
      {temporaryDb && (
        <p className="mt-4 rounded-md border border-marigold/40 bg-[#f6ecd4] px-4 py-3 text-sm font-medium text-marigold">
          Warning: this deployment uses a temporary database. Data may be reset.
          Move to the production database before onboarding customers.
        </p>
      )}
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map(([title, value, sub]) => (
          <Card key={title} className="p-5">
            <p className="text-xs font-semibold tracking-wide text-ink-soft uppercase">{title}</p>
            <p className="mt-1 font-display text-3xl font-semibold">{value}</p>
            <p className="mt-1 text-sm text-ink-soft">{sub}</p>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="font-display text-xl font-semibold">Active services by plan</h2>
          {byPlan.size ? (
            <ul className="mt-3 space-y-2 text-sm">
              {[...byPlan.entries()].map(([name, count]) => (
                <li key={name} className="flex justify-between"><span>{name}</span><strong>{count}</strong></li>
              ))}
            </ul>
          ) : <p className="mt-2 text-sm text-ink-soft">No active subscriptions yet.</p>}
          <h3 className="mt-5 font-semibold">Expiring in the next 7 days</h3>
          {expiring.length ? (
            <ul className="mt-2 space-y-1.5 text-sm text-ink-soft">
              {expiring.map((s) => (
                <li key={s.id}>{s.user.name} ({s.user.email}) — {s.plan.name} until {fmtDate(s.currentPeriodEnd)}{s.cancelAtPeriodEnd ? " · cancelled" : ""}</li>
              ))}
            </ul>
          ) : <p className="mt-2 text-sm text-ink-soft">None.</p>}
          <h3 className="mt-5 font-semibold">Activity (30 days)</h3>
          <p className="mt-2 text-sm text-ink-soft">
            {events30.length
              ? events30.map((e) => `${e.type}: ${e._count.type}`).join(" · ")
              : "No events recorded yet."}
          </p>
        </Card>

        <Card className="p-5">
          <h2 className="font-display text-xl font-semibold">Connections</h2>
          <ul className="mt-3 space-y-3 text-sm">
            {integrations.map(([name, on, noteText]) => (
              <li key={name} className="flex flex-wrap items-start gap-2">
                <Badge tone={on ? "verified" : "inferred"}>{on ? "Connected" : "Not connected"}</Badge>
                <span><strong>{name}.</strong> <span className="text-ink-soft">{on ? "Live." : noteText}</span></span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/admin/crm" className={buttonVariants({ size: "sm" })}>Open CRM</Link>
            <Link href="/admin/catalog" className={buttonVariants({ variant: "outline", size: "sm" })}>Plans & templates</Link>
            <Link href="/admin/support" className={buttonVariants({ variant: "outline", size: "sm" })}>Support queue</Link>
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="font-display text-xl font-semibold">Recent orders</h2>
          {recentOrders.length ? (
            <Table className="mt-3">
              <thead><tr><Th>Client</Th><Th>Item</Th><Th>Amount</Th><Th>Status</Th></tr></thead>
              <tbody>
                {recentOrders.map((o) => (
                  <tr key={o.id}>
                    <Td>{o.user.name}<br /><span className="text-ink-soft">{o.user.email}</span></Td>
                    <Td>{o.itemName}</Td><Td>{rupees(o.amountPaise)}</Td>
                    <Td><Badge tone={o.status === "PAID" ? "verified" : "inferred"}>{label(ORDER_LABEL, o.status)}</Badge></Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : <p className="mt-2 text-sm text-ink-soft">No orders yet.</p>}
        </Card>
        <Card className="p-5">
          <h2 className="font-display text-xl font-semibold">Recent leads</h2>
          {recentLeads.length ? (
            <ul className="mt-3 space-y-2.5 text-sm">
              {recentLeads.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{l.name}</span>
                  <Badge>{l.interest}</Badge>
                  <span className="text-ink-soft">{l.business} · {l.email} · {fmtDate(l.createdAt)}</span>
                </li>
              ))}
            </ul>
          ) : <p className="mt-2 text-sm text-ink-soft">No leads yet.</p>}
        </Card>
      </div>
    </div>
  );
}
