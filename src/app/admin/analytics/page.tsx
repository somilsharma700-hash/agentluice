import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { Eyebrow, MetaLabel } from "@/components/ui";
export const dynamic = "force-dynamic";
export default async function Analytics() {
  const admin = await requireAdmin();
  const d30 = new Date(Date.now() - 30 * 86400000);
  const [leads, converted, clients, clients30, orders, paid, pending, refunded, byItem, buyers] = await Promise.all([
    db.lead.count({ where: { createdAt: { gte: d30 } } }),
    db.lead.count({ where: { status: "CONVERTED", createdAt: { gte: d30 } } }),
    db.user.count({ where: { role: "CLIENT" } }),
    db.user.count({ where: { role: "CLIENT", createdAt: { gte: d30 } } }),
    db.order.count({ where: { createdAt: { gte: d30 } } }),
    db.order.findMany({ where: { status: "PAID", testMode: false, createdAt: { gte: d30 } }, select: { amountPaise: true } }),
    db.order.count({ where: { status: "PENDING_PAYMENT" } }),
    db.order.count({ where: { status: "REFUNDED", createdAt: { gte: d30 } } }),
    // Test payments never count as sales — same honesty rule as revenue.
    db.order.groupBy({ by: ["itemName"], where: { status: "PAID", testMode: false, createdAt: { gte: d30 } }, _count: { itemName: true }, _sum: { amountPaise: true }, orderBy: { _count: { itemName: "desc" } } }),
    db.order.findMany({ where: { status: "PAID", testMode: false, createdAt: { gte: d30 } }, orderBy: { createdAt: "desc" }, take: 10, include: { user: { select: { id: true, name: true, email: true } } } }),
  ]);
  const canMoney = ["OWNER", "ADMIN", "MANAGER", "FINANCE"].includes(admin.role);
  const revenue = canMoney ? paid.reduce((a, o) => a + o.amountPaise, 0) : 0;
  const conv = leads ? Math.round((converted / leads) * 100) : 0;
  const canLeads = can(admin.role, "leads:view");
  const canClients = can(admin.role, "clients:view");
  const canOrders = can(admin.role, "orders:view");
  const cards: [string, string, string][] = [
    ["Leads (30d)", canLeads ? String(leads) : "Hidden", canLeads ? `${converted} converted · ${conv}% conversion` : "Needs leads permission"],
    ["Clients", canClients ? String(clients) : "Hidden", canClients ? `+${clients30} in 30 days` : "Needs clients permission"],
    ["Orders (30d)", canOrders ? String(orders) : "Hidden", canOrders ? `${pending} pending payment · ${refunded} refunded` : "Needs orders permission"],
    ["Revenue (30d)", canMoney ? rupees(revenue) : "Hidden", canMoney ? `${paid.length} real paid orders, test excluded` : "Owner/Manager/Finance only"],
  ];
  return (
    <div className="rise">
      <div className="mt-5 border-b border-line pb-4">
        <Eyebrow>Admin · Analytics</Eyebrow>
        <h1 className="display-md mt-2">Business analytics</h1>
        <p className="mt-1.5 text-[15px] text-ink-soft">Visitors, buyers and plan performance — real data only.</p>
      </div>
      <dl className="panel mt-4 grid grid-cols-2 overflow-hidden lg:grid-cols-4">
        {cards.map(([t, v, s]) => (
          <div key={t} className="border-line px-4 py-4 max-lg:odd:border-r lg:border-r lg:last:border-r-0">
            <MetaLabel as="dt" className="text-ink-soft">{t}</MetaLabel>
            <dd className="mt-1 text-[28px] leading-none font-semibold tabular-nums">{v}</dd>
            <dd className="mt-1.5 text-xs text-ink-soft">{s}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        <section className="panel overflow-hidden">
          <h2 className="border-b border-line px-4 py-3 text-[15px] font-semibold">What sold (30 days)</h2>
          {byItem.length ? <ul className="divide-y divide-line px-4">{byItem.map((r) => (
            <li key={r.itemName} className="flex items-center gap-3 py-3 text-sm">
              <span className="flex-1 font-medium">{r.itemName}</span>
              <span className="tabular-nums text-ink-soft">{r._count.itemName} orders</span>
              {canMoney && <span className="font-semibold tabular-nums">{rupees(r._sum.amountPaise ?? 0)}</span>}
            </li>))}</ul> : <p className="px-4 py-5 text-sm text-ink-soft">No paid orders in the last 30 days.</p>}
        </section>
        <section className="panel overflow-hidden">
          <h2 className="border-b border-line px-4 py-3 text-[15px] font-semibold">Recent buyers — open full profile</h2>
          {buyers.length && canMoney ? <ul className="divide-y divide-line px-4">{buyers.map((o) => (
            <li key={o.id} className="flex flex-wrap items-center gap-x-2 py-3 text-sm">
              <Link href={`/admin/clients/${o.user.id}`} className="font-semibold text-accent-deep hover:underline">{o.user.name}</Link>
              <span className="text-ink-soft">{o.itemName}</span>
              {canMoney && <span className="ml-auto font-semibold tabular-nums">{rupees(o.amountPaise)}{o.testMode ? " · test" : ""}</span>}
            </li>))}</ul> : <p className="px-4 py-5 text-sm text-ink-soft">No buyers yet in the last 30 days.</p>}
        </section>
      </div>
      {canLeads && canClients && (
        <p className="mt-4 flex flex-wrap gap-x-2 text-sm text-ink-soft">
          <span className="font-semibold text-ink">Funnel</span>
          <span className="tabular-nums">{leads} leads → {converted} converted ({conv}%) → {clients} clients</span>
        </p>
      )}
    </div>
  );
}
