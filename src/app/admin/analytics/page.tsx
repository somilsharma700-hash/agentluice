import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { Eyebrow, MetaLabel } from "@/components/ui";
import { ArrowUpRight } from "lucide-react";
import { isRealPaid, isDemoPaid, isDemoOrder, realPaidTotal, demoPaidTotal } from "@/lib/revenue";
export const metadata = { title: "Analytics — AgentLuice Admin" };
export const dynamic = "force-dynamic";
export default async function Analytics({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  // Server-side gate (doc 122): analytics aggregates are Owner/Admin/
  // Manager/Finance only. Direct URL for other staff redirects to
  // Overview — nav hiding alone is never the control.
  const admin = await requirePermission("analytics:view");
  const sp = await searchParams;
  const days = [7, 30, 90].includes(Number(sp.days)) ? Number(sp.days) : 30;
  // Demo-data toggle (re-audit P0-8): default is real records only, so
  // headline counts are never demo-inflated. ?demo=include shows the
  // seeded demo rows too, labelled as included on every card. Revenue
  // stays real-only in both modes; demo money is a separate note.
  const includeDemo = sp.demo === "include";
  const demoLead = { OR: [{ email: { endsWith: "@example.com" } }, { idemKey: { startsWith: "demo-seed-" } }] };
  const demoClient = { email: { startsWith: "demo.", endsWith: "@example.com" } };
  const demoOrder = { OR: [{ idemKey: { startsWith: "demo-seed-" } }, { paymentRef: { startsWith: "demo-seed-" } }, { user: demoClient }] };
  const leadScope = includeDemo ? {} : { NOT: demoLead };
  const clientScope = includeDemo ? {} : { NOT: demoClient };
  const orderScope = includeDemo ? {} : { NOT: demoOrder };
  const d30 = new Date(Date.now() - days * 86400000);
  const in30 = new Date(Date.now() + 30 * 86400000);
  const [leads, converted, clients, clients30, orders, paidAll, pending, refunded, demoLeads, demoClients, demoOrders, activeSubRows] = await Promise.all([
    db.lead.count({ where: { createdAt: { gte: d30 }, ...leadScope } }),
    db.lead.count({ where: { status: "CONVERTED", createdAt: { gte: d30 }, ...leadScope } }),
    db.user.count({ where: { role: "CLIENT", ...clientScope } }),
    db.user.count({ where: { role: "CLIENT", createdAt: { gte: d30 }, ...clientScope } }),
    db.order.count({ where: { createdAt: { gte: d30 }, ...orderScope } }),
    // All PAID orders in range (incl. test/demo) with demo markers;
    // partitioned below so demo/test never count as revenue or sales.
    db.order.findMany({ where: { status: "PAID", createdAt: { gte: d30 } }, orderBy: { createdAt: "desc" }, include: { user: { select: { id: true, name: true, email: true } } } }),
    db.order.count({ where: { status: "PENDING_PAYMENT", ...orderScope } }),
    db.order.count({ where: { status: "REFUNDED", createdAt: { gte: d30 }, ...orderScope } }),
    // Active subscriptions with demo markers, so demo plans are not
    // counted as real active/renewing subscriptions below.
    db.lead.count({ where: { createdAt: { gte: d30 }, email: { endsWith: "@example.com" } } }),
    db.user.count({ where: { role: "CLIENT", email: { endsWith: "@example.com" } } }),
    db.order.count({ where: { createdAt: { gte: d30 }, idemKey: { startsWith: "demo-seed-" } } }),
    db.subscription.findMany({
      where: { status: "ACTIVE", currentPeriodEnd: { gt: new Date() } },
      select: {
        currentPeriodEnd: true, cancelAtPeriodEnd: true,
        user: { select: { email: true } },
        order: { select: { paymentRef: true, idemKey: true } },
      },
    }),
  ]);
  const canMoney = can(admin.role, "analytics:view"); // guaranteed by the gate above; kept explicit for KPI rendering
  const realPaid = paidAll.filter(isRealPaid);
  const demoPaidCount = paidAll.filter(isDemoPaid).length;
  const demoRevenue = demoPaidTotal(paidAll);
  const revenue = canMoney ? realPaidTotal(paidAll) : 0;
  const buyers = realPaid.slice(0, 10);
  const byItemMap = new Map<string, { itemName: string; count: number; sum: number }>();
  for (const o of realPaid) {
    const row = byItemMap.get(o.itemName) ?? { itemName: o.itemName, count: 0, sum: 0 };
    row.count += 1; row.sum += o.amountPaise; byItemMap.set(o.itemName, row);
  }
  const byItem = [...byItemMap.values()].sort((a, b) => b.count - a.count);
  const realActiveSubs = includeDemo ? activeSubRows : activeSubRows.filter(
    (sub) => !isDemoOrder({ paymentRef: sub.order?.paymentRef, idemKey: sub.order?.idemKey, user: sub.user }));
  const activeSubs = realActiveSubs.length;
  const renewing30 = realActiveSubs.filter((sub) => sub.currentPeriodEnd <= in30 && !sub.cancelAtPeriodEnd).length;
  const expiringNoRenew = realActiveSubs.filter((sub) => sub.currentPeriodEnd <= in30 && sub.cancelAtPeriodEnd).length;
  const conv = leads ? Math.round((converted / leads) * 100) : 0;
  const canLeads = can(admin.role, "leads:view");
  const canClients = can(admin.role, "clients:view");
  const canOrders = can(admin.role, "orders:view");
  const aov = realPaid.length ? Math.round(revenue / realPaid.length) : 0;
  const refundRate = realPaid.length + refunded ? Math.round((refunded / (realPaid.length + refunded)) * 100) : 0;
  // KPI visibility follows the role's own permissions: a card the role
  // cannot view is not rendered at all (no "Hidden" placeholder, no
  // count in the HTML).
  const cards: [string, string, string, string | null][] = [
    ...(canLeads ? [[`Leads (${days}d)`, String(leads), `${converted} converted · ${conv}% conversion${demoLeads > 0 ? includeDemo ? ` · includes ${demoLeads} demo` : demoLeads > 0 ? ` · ${demoLeads} demo excluded` : "" : ""}`, "/admin/crm#leads"]] as [string, string, string, string | null][] : []),
    ...(canClients ? [["Clients", String(clients), `+${clients30} in ${days} days${demoClients > 0 ? includeDemo ? ` · includes ${demoClients} demo` : demoClients > 0 ? ` · ${demoClients} demo excluded` : "" : ""}`, "/admin/clients"]] as [string, string, string, string | null][] : []),
    ...(canOrders ? [[`Orders (${days}d)`, String(orders), `${pending} pending payment · ${refunded} refunded (${refundRate}%)${demoOrders > 0 ? includeDemo ? ` · includes ${demoOrders} demo` : demoOrders > 0 ? ` · ${demoOrders} demo excluded` : "" : ""}`, "/admin/crm#orders"]] as [string, string, string, string | null][] : []),
    ...(canMoney ? [[`Revenue (${days}d)`, rupees(revenue), `${realPaid.length} real paid orders · avg ${rupees(aov)} · test excluded${demoPaidCount > 0 ? ` · Demo orders excluded: ${rupees(demoRevenue)} (${demoPaidCount})` : ""}`, "/admin/crm#orders"]] as [string, string, string, string | null][] : []),
  ];
  return (
    <div className="rise">
      <div className="mt-2 border-b border-line pb-3">
        <Eyebrow>Admin · Analytics</Eyebrow>
        <h1 className="display-md mt-0.5">Business analytics</h1>
        <p className="mt-0.5 text-sm text-ink-soft">Buyers, revenue and renewals — revenue counts real payments only; test and demo payments are excluded.</p>
        <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Analytics range">
          {[7, 30, 90].map((d) => (
            <Link key={d} href={`/admin/analytics?days=${d}${includeDemo ? "&demo=include" : ""}`} aria-current={days === d ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-full border px-3.5 py-2 text-[13px] font-semibold ${days === d ? "border-accent bg-accent text-white" : "border-line-strong bg-surface text-ink-soft hover:border-accent"}`}>Last {d} days</Link>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-1.5" role="group" aria-label="Demo data">
          <span className="text-[13px] font-medium text-ink-soft">Data:</span>
          {([["exclude", "Real only"], ["include", "Include demo data"]] as const).map(([v, labelText]) => (
            <Link key={v} href={`/admin/analytics?days=${days}${v === "include" ? "&demo=include" : ""}`} aria-current={(v === "include") === includeDemo ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-full border px-3.5 py-2 text-[13px] font-semibold ${(v === "include") === includeDemo ? "border-accent bg-accent text-white" : "border-line-strong bg-surface text-ink-soft hover:border-accent"}`}>{labelText}</Link>
          ))}
          <span className="text-xs text-ink-faint">{includeDemo ? "Seeded demo leads, clients and orders are included in the counts and labelled." : "Seeded demo records are excluded from every count on this page."}</span>
        </div>
      </div>
      <dl className={`panel mt-3 grid grid-cols-2 overflow-hidden ${cards.length >= 4 ? "lg:grid-cols-4" : cards.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-2"}`}>
        {cards.map(([t, v, s, href]) => {
          const inner = (<>
            <MetaLabel as="dt" className="flex items-center justify-between gap-2 text-ink-soft">{t}{href && <ArrowUpRight size={15} aria-hidden className="shrink-0 text-ink-faint transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent-deep" />}</MetaLabel>
            <dd className="mt-1 text-[28px] leading-none font-semibold tabular-nums">{v}</dd>
            <dd className="mt-1.5 text-xs text-ink-soft">{s}</dd>
          </>);
          const cls = "border-line px-4 py-4 max-lg:odd:border-r lg:border-r lg:last:border-r-0";
          return href ? (
            <Link key={t} href={href} className={`group block cursor-pointer transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent ${cls}`}>{inner}</Link>
          ) : (<div key={t} className={cls}>{inner}</div>);
        })}
      </dl>
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        <section className="panel overflow-hidden">
          <h2 className="border-b border-line px-4 py-3 text-[15px] font-semibold">What sold ({days} days)</h2>
          {byItem.length ? <ul className="divide-y divide-line px-4">{byItem.map((r) => (
            <li key={r.itemName} className="flex items-center gap-3 py-3 text-sm">
              <span className="flex-1 font-medium">{r.itemName}</span>
              <span className="tabular-nums text-ink-soft">{r.count} orders</span>
              {canMoney && <span className="font-semibold tabular-nums">{rupees(r.sum)}</span>}
            </li>))}</ul> : <p className="px-4 py-5 text-sm text-ink-soft">No real paid orders in the last {days} days.</p>}
        </section>
        <section className="panel overflow-hidden">
          <h2 className="border-b border-line px-4 py-3 text-[15px] font-semibold">Recent buyers — open full profile</h2>
          {buyers.length && canMoney ? <ul className="divide-y divide-line px-4">{buyers.map((o) => (
            <li key={o.id} className="flex flex-wrap items-center gap-x-2 py-3 text-sm">
              <Link href={`/admin/clients/${o.user.id}`} className="font-semibold text-accent-deep hover:underline">{o.user.name}</Link>
              <span className="text-ink-soft">{o.itemName}</span>
              {canMoney && <span className="ml-auto font-semibold tabular-nums">{rupees(o.amountPaise)}{o.testMode ? " · test" : ""}</span>}
            </li>))}</ul> : <p className="px-4 py-5 text-sm text-ink-soft">No real buyers yet in the last {days} days.</p>}
        </section>
      </div>
      <section className="panel mt-3 px-3.5 py-3" aria-label="Subscriptions and renewals">
        <h2 className="text-[15px] font-semibold">Subscriptions &amp; renewals</h2>
        <p className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-soft tabular-nums">
          <span><strong className="font-semibold text-ink">{activeSubs}</strong> active</span>
          <span><strong className="font-semibold text-ink">{renewing30}</strong> renewing in 30 days</span>
          <span><strong className="font-semibold text-ink">{expiringNoRenew}</strong> ending without renewal</span>
        </p>
      </section>
      {canLeads && canClients && (
        <p className="mt-4 flex flex-wrap gap-x-2 text-sm text-ink-soft">
          <span className="font-semibold text-ink">Funnel</span>
          <span className="tabular-nums">{leads} leads → {converted} converted ({conv}%) → {clients} clients</span>
        </p>
      )}
    </div>
  );
}
