import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { Eyebrow, MetaLabel, Badge } from "@/components/ui";
import { ArrowUpRight } from "lucide-react";
import {
  isRealPaid, isDemoPaid, isDemoOrder, realPaidTotal, demoPaidTotal,
  classifyEmail, classifyLead, classifyOrder, partitionByClass, classNote,
  type RecordClass,
} from "@/lib/revenue";
import { fmtIstDateTime } from "@/lib/report-period";
export const metadata = { title: "Analytics — AgentLuice Admin" };
export const dynamic = "force-dynamic";
export default async function Analytics({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  // Server-side gate (doc 122): analytics aggregates are Owner/Admin/
  // Manager/Finance only. Direct URL for other staff redirects to
  // Overview — nav hiding alone is never the control.
  const admin = await requirePermission("analytics:view");
  const sp = await searchParams;
  const days = [7, 30, 90].includes(Number(sp.days)) ? Number(sp.days) : 30;
  // ONE classification (doc 149, lib/revenue.ts): demo = seeded
  // demo.*@example.com / demo-seed-* only; test/QA = reserved-domain
  // accounts (@example.com non-demo, @test.in, *.test, *.local,
  // deleted accounts) and test-mode payments; real = the rest.
  // Default shows real only; ?demo=include adds demo back, labelled.
  // Test/QA is excluded in BOTH modes and labelled, so the arithmetic
  // always checks: include-demo total = real-only total + demo shown,
  // and real + demo + test/QA = every record. Rows are fetched with
  // minimal fields and partitioned in JS — Prisma `NOT: { OR: … }`
  // over nullable idemKey/paymentRef silently dropped NULL-marker
  // rows (SQL three-valued logic), which made counts not add up.
  // Revenue stays real-only in both modes; demo money is a note.
  const includeDemo = sp.demo === "include";
  const since = new Date(Date.now() - days * 86400000);
  const in30 = new Date(Date.now() + 30 * 86400000);
  const [leadRows, clientRows, orderRows, pendingRows, activeSubRows] = await Promise.all([
    db.lead.findMany({
      where: { createdAt: { gte: since } },
      select: { status: true, email: true, idemKey: true, name: true, business: true },
    }),
    db.user.findMany({
      where: { role: "CLIENT" },
      select: { email: true, createdAt: true },
    }),
    db.order.findMany({
      where: { createdAt: { gte: since } },
      orderBy: { createdAt: "desc" },
      select: {
        id: true, status: true, testMode: true, amountPaise: true, itemName: true,
        createdAt: true, paymentRef: true, idemKey: true,
        user: { select: { id: true, name: true, email: true } },
      },
    }),
    db.order.findMany({
      where: { status: "PENDING_PAYMENT" },
      select: { testMode: true, paymentRef: true, idemKey: true, user: { select: { email: true } } },
    }),
    db.subscription.findMany({
      where: { status: "ACTIVE", currentPeriodEnd: { gt: new Date() } },
      select: {
        currentPeriodEnd: true, cancelAtPeriodEnd: true,
        user: { select: { email: true } },
        order: { select: { status: true, testMode: true, paymentRef: true, idemKey: true } },
      },
    }),
  ]);
  const shown = <T,>(parts: Record<RecordClass, T[]>) =>
    includeDemo ? [...parts.real, ...parts.demo] : parts.real;
  const noteFor = (parts: Record<RecordClass, unknown[]>) =>
    includeDemo
      ? `${parts.demo.length ? ` · includes ${parts.demo.length} demo` : ""}${parts.test.length ? ` · ${parts.test.length} test/QA excluded` : ""}`
      : classNote(parts.demo.length, parts.test.length, "excluded");

  const leadParts = partitionByClass(leadRows, classifyLead);
  const leadsShown = shown(leadParts);
  const leads = leadsShown.length;
  const converted = leadsShown.filter((l) => l.status === "CONVERTED").length;

  const clientParts = partitionByClass(clientRows, (c) => classifyEmail(c.email));
  const clientsShown = shown(clientParts);
  const clients = clientsShown.length;
  const clientsInRange = clientsShown.filter((c) => c.createdAt >= since).length;
  const realClientsInRange = clientParts.real.filter((c) => c.createdAt >= since).length;

  const orderParts = partitionByClass(orderRows, classifyOrder);
  const orders = shown(orderParts).length;
  const pendingParts = partitionByClass(pendingRows, classifyOrder);
  const pending = shown(pendingParts).length;
  const refunded = shown(orderParts).filter((o) => o.status === "REFUNDED").length;

  const paidAll = orderRows.filter((o) => o.status === "PAID");
  const realPaid = paidAll.filter(isRealPaid);
  const demoPaid = paidAll.filter(isDemoPaid);
  const testPaidCount = paidAll.filter((o) => classifyOrder(o) === "test").length;
  const demoRevenue = demoPaidTotal(paidAll);
  const canMoney = can(admin.role, "analytics:view"); // guaranteed by the gate above; kept explicit for KPI rendering
  const revenue = canMoney ? realPaidTotal(paidAll) : 0;

  // What sold / Recent buyers follow the same toggle (doc 149): demo
  // rows appear only in include-demo mode, badged, and their money is
  // shown separately — never added into the real revenue figure.
  const soldRows = includeDemo ? [...realPaid, ...demoPaid] : realPaid;
  const byItemMap = new Map<string, { itemName: string; count: number; demoCount: number; sum: number; demoSum: number }>();
  for (const o of soldRows) {
    const row = byItemMap.get(o.itemName) ?? { itemName: o.itemName, count: 0, demoCount: 0, sum: 0, demoSum: 0 };
    row.count += 1;
    if (isDemoPaid(o)) { row.demoCount += 1; row.demoSum += o.amountPaise; } else row.sum += o.amountPaise;
    byItemMap.set(o.itemName, row);
  }
  const byItem = [...byItemMap.values()].sort((a, b) => b.count - a.count);
  const buyers = [...soldRows].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, 10);

  const subParts = partitionByClass(activeSubRows, (s): RecordClass =>
    isDemoOrder({ paymentRef: s.order?.paymentRef, idemKey: s.order?.idemKey, user: s.user }) || classifyEmail(s.user?.email) === "demo"
      ? "demo"
      : s.order?.testMode || classifyEmail(s.user?.email) === "test" ? "test" : "real");
  const subsShown = shown(subParts);
  const activeSubs = subsShown.length;
  const renewing30 = subsShown.filter((sub) => sub.currentPeriodEnd <= in30 && !sub.cancelAtPeriodEnd).length;
  const expiringNoRenew = subsShown.filter((sub) => sub.currentPeriodEnd <= in30 && sub.cancelAtPeriodEnd).length;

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
    ...(canLeads ? [[`Leads (${days}d)`, String(leads), `${converted} converted · ${conv}% conversion${noteFor(leadParts)}`, "/admin/crm#leads"]] as [string, string, string, string | null][] : []),
    ...(canClients ? [["Clients (all time)", String(clients), `+${clientsInRange} in ${days} days${noteFor(clientParts)}`, "/admin/clients"]] as [string, string, string, string | null][] : []),
    ...(canOrders ? [[`Orders (${days}d)`, String(orders), `${pending} pending payment · ${refunded} refunded (${refundRate}%)${noteFor(orderParts)}`, "/admin/crm#orders"]] as [string, string, string, string | null][] : []),
    ...(canMoney ? [[`Revenue (${days}d)`, rupees(revenue), `${realPaid.length} real paid orders · avg ${rupees(aov)}${demoPaid.length > 0 ? ` · demo excluded: ${rupees(demoRevenue)} (${demoPaid.length})` : ""}${testPaidCount > 0 ? ` · ${testPaidCount} test/QA excluded` : ""}`, "/admin/crm#orders"]] as [string, string, string, string | null][] : []),
  ];
  return (
    <div className="rise">
      <div className="mt-2 border-b border-line pb-3">
        <Eyebrow>Admin · Analytics</Eyebrow>
        <h1 className="display-md mt-0.5">Analytics</h1>
        <p className="mt-0.5 text-sm text-ink-soft">Buyers, revenue and renewals — revenue counts real payments only; demo and test/QA payments are excluded and labelled. Times are India time (IST).</p>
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
          <span className="text-xs text-ink-faint">{includeDemo ? "Seeded demo records are included in counts and badged; test/QA records stay excluded. Revenue is still real-only." : "Seeded demo and test/QA records are excluded from every count on this page and labelled on each card."}</span>
        </div>
      </div>
      <dl className={`mt-4 grid grid-cols-2 gap-3 ${cards.length >= 4 ? "lg:grid-cols-4" : cards.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-2"}`}>
        {cards.map(([t, v, s, href]) => {
          const inner = (<>
            <MetaLabel as="dt" className="flex items-center justify-between gap-2 text-ink-soft">{t}{href && <ArrowUpRight size={15} aria-hidden className="shrink-0 text-ink-faint transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent-deep" />}</MetaLabel>
            <dd className="mt-2 text-[28px] leading-none font-semibold tracking-tight tabular-nums">{v}</dd>
            <dd className="mt-1.5 text-xs text-ink-soft">{s}</dd>
          </>);
          const cls = "admin-kpi px-4 py-4";
          return href ? (
            <Link key={t} href={href} className={`group block cursor-pointer transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent ${cls}`}>{inner}</Link>
          ) : (<div key={t} className={cls}>{inner}</div>);
        })}
      </dl>
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        <section className="panel overflow-hidden">
          <h2 className="border-b border-line px-4 py-3 text-[15px] font-semibold">What sold ({days} days){includeDemo ? " · demo included" : " · real only"}</h2>
          {byItem.length ? <ul className="divide-y divide-line px-4">{byItem.map((r) => (
            <li key={r.itemName} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 text-sm">
              <span className="flex-1 font-medium">{r.itemName}</span>
              {r.demoCount > 0 && <Badge tone="pending">Demo × {r.demoCount}</Badge>}
              <span className="tabular-nums text-ink-soft">{r.count} orders</span>
              {canMoney && <span className="font-semibold tabular-nums">{rupees(r.sum)}{r.demoSum > 0 ? <span className="block text-right text-xs font-medium text-marigold">+ {rupees(r.demoSum)} demo (not revenue)</span> : null}</span>}
            </li>))}</ul> : <p className="px-4 py-5 text-sm text-ink-soft">No {includeDemo ? "real or demo" : "real"} paid orders in the last {days} days.</p>}
        </section>
        <section className="panel overflow-hidden">
          <h2 className="border-b border-line px-4 py-3 text-[15px] font-semibold">Recent buyers — open full profile{includeDemo ? " · demo included" : " · real only"}</h2>
          {buyers.length && canMoney ? <ul className="divide-y divide-line px-4">{buyers.map((o) => (
            <li key={o.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 py-3 text-sm">
              <Link href={`/admin/clients/${o.user.id}`} className="font-semibold text-accent-deep hover:underline">{o.user.name}</Link>
              {isDemoPaid(o) && <Badge tone="pending">Demo</Badge>}
              <span className="text-ink-soft">{o.itemName}</span>
              <span className="text-xs text-ink-faint tabular-nums">{fmtIstDateTime(o.createdAt)} IST</span>
              <span className="ml-auto font-semibold tabular-nums">{rupees(o.amountPaise)}{isDemoPaid(o) ? " · demo" : ""}</span>
            </li>))}</ul> : <p className="px-4 py-5 text-sm text-ink-soft">No {includeDemo ? "real or demo" : "real"} buyers yet in the last {days} days.</p>}
        </section>
      </div>
      <section className="panel mt-3 px-3.5 py-3" aria-label="Subscriptions and renewals">
        <h2 className="text-[15px] font-semibold">Subscriptions &amp; renewals{includeDemo ? " · demo included" : " · real only"}</h2>
        <p className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-soft tabular-nums">
          <span><strong className="font-semibold text-ink">{activeSubs}</strong> active</span>
          <span><strong className="font-semibold text-ink">{renewing30}</strong> renewing in 30 days</span>
          <span><strong className="font-semibold text-ink">{expiringNoRenew}</strong> ending without renewal</span>
          {(subParts.demo.length > 0 || subParts.test.length > 0) && (
            <span>{includeDemo
              ? `includes ${subParts.demo.length} demo${subParts.test.length ? ` · ${subParts.test.length} test/QA excluded` : ""}`
              : `${subParts.demo.length} demo + ${subParts.test.length} test/QA excluded`}</span>
          )}
        </p>
      </section>
      {canLeads && canClients && (
        <section aria-label="Lead funnel" className="panel mt-4 p-4">
          <h2 className="text-[15px] font-semibold tracking-tight">Lead funnel <span className="text-xs font-medium text-ink-soft">(different periods — read carefully)</span></h2>
          <div className="mx-auto mt-4 max-w-2xl space-y-1.5">
            {([
              [`Leads · last ${days} days`, leads, "100%"],
              [`Converted of those`, converted, `${conv}%`],
              [`Clients · all time`, clients, `${realClientsInRange} joined in ${days}d`],
            ] as const).map(([label, n, side], i) => (
              <div key={label} className="flex items-center justify-center gap-3 text-[13px]">
                <span className="w-36 shrink-0 text-right font-medium">{label}</span>
                <span className="flex min-w-0 flex-1 justify-center">
                  <span className="flex h-10 items-center justify-center rounded-lg font-bold text-white shadow-sm tabular-nums" style={{ width: `${100 - i * 18}%`, minWidth: 72, background: `linear-gradient(90deg, color-mix(in srgb, var(--color-accent) ${82 - i * 16}%, white), color-mix(in srgb, var(--color-accent) ${100 - i * 16}%, white))` }}>{n}</span>
                </span>
                <span className="w-28 shrink-0 text-ink-soft tabular-nums">{side}</span>
              </div>
            ))}
          </div>
          <p className="mx-auto mt-3 max-w-2xl text-center text-xs leading-relaxed text-ink-soft">
            Clients all time{includeDemo ? " (real + demo included, test/QA excluded)" : " (real only; demo/test excluded)"}.
            Clients also join by direct signup without a lead, and the client total is all-time while leads are last-{days}-days,
            so clients can be higher than leads — this is not one cohort. The conversion rate is also an immature-cohort
            figure: leads that arrived near the end of the last {days} days have not had time to convert yet, so {conv}%
            understates this cohort&apos;s eventual rate — judge it only once the cohort has aged.
          </p>
        </section>
      )}
    </div>
  );
}
