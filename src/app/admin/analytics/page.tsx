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
      <div className="mt-1 border-b border-line pb-2">
        <Eyebrow>Admin · Analytics</Eyebrow>
        <h1 className="display-md mt-0.5">Analytics</h1>
        <p className="mt-0.5 truncate text-note text-ink-soft" title="Revenue counts real payments only; demo and test/QA payments are excluded and labelled. Times are India time (IST).">Buyers, revenue and renewals — revenue is real payments only; demo/test excluded and labelled. IST.</p>
        <div className="mt-2 flex flex-wrap items-center gap-1" role="group" aria-label="Analytics range and data">
          {[7, 30, 90].map((d) => (
            <Link key={d} href={`/admin/analytics?days=${d}${includeDemo ? "&demo=include" : ""}`} aria-current={days === d ? "page" : undefined} className={`inline-flex min-h-10 items-center rounded-full border px-3 py-1 text-note font-semibold ${days === d ? "border-accent bg-accent text-white" : "border-line-strong bg-surface text-ink-soft hover:border-accent"}`}>Last {d} days</Link>
          ))}
          <span className="ml-2 text-note font-medium text-ink-soft">Data:</span>
          {([["exclude", "Real only"], ["include", "Include demo data"]] as const).map(([v, labelText]) => (
            <Link key={v} href={`/admin/analytics?days=${days}${v === "include" ? "&demo=include" : ""}`} aria-current={(v === "include") === includeDemo ? "page" : undefined} className={`inline-flex min-h-10 items-center rounded-full border px-3 py-1 text-note font-semibold ${(v === "include") === includeDemo ? "border-accent bg-accent text-white" : "border-line-strong bg-surface text-ink-soft hover:border-accent"}`}>{labelText}</Link>
          ))}
          <span className="min-w-0 flex-1 basis-48 text-micro leading-snug text-ink-faint">{includeDemo ? "Demo included in counts and badged; test/QA excluded; revenue still real-only." : "Demo and test/QA excluded from every count, labelled on each card."}</span>
        </div>
      </div>
      {/* KPI cards are links, not a definition list: <dl> may only contain
          dt/dd (optionally div-wrapped), so <dl><a><dt> was invalid nesting. */}
      <div className={`mt-2.5 grid grid-cols-2 gap-2 ${cards.length >= 4 ? "lg:grid-cols-4" : cards.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-2"}`}>
        {cards.map(([t, v, s, href]) => {
          const inner = (<>
            <MetaLabel as="p" className="flex items-center justify-between gap-2 text-ink-soft">{t}{href && <ArrowUpRight size={15} aria-hidden className="shrink-0 text-ink-faint transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent-deep" />}</MetaLabel>
            <p className="mt-1 text-2xl leading-none font-semibold tracking-tight tabular-nums">{v}</p>
            <p className="mt-1 text-xs leading-snug text-ink-soft">{s}</p>
          </>);
          const cls = "admin-kpi px-3 py-2.5";
          return href ? (
            <Link key={t} href={href} className={`group block cursor-pointer transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent ${cls}`}>{inner}</Link>
          ) : (<div key={t} className={cls}>{inner}</div>);
        })}
      </div>
      <div className="mt-2.5 grid items-start gap-2.5 lg:grid-cols-2">
        <section className="panel overflow-hidden">
          <h2 className="border-b border-line px-3 py-2 text-body font-semibold">What sold ({days} days){includeDemo ? " · demo included" : " · real only"}</h2>
          {byItem.length ? <ul className="divide-y divide-line px-3">{byItem.map((r) => (
            <li key={r.itemName} className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 py-2 text-sm">
              <span className="flex-1 font-medium">{r.itemName}</span>
              {r.demoCount > 0 && <Badge tone="pending">Demo × {r.demoCount}</Badge>}
              <span className="tabular-nums text-ink-soft">{r.count} orders</span>
              {canMoney && <span className="font-semibold tabular-nums">{rupees(r.sum)}{r.demoSum > 0 ? <span className="block text-right text-xs font-medium text-warn">+ {rupees(r.demoSum)} demo (not revenue)</span> : null}</span>}
            </li>))}</ul> : <p className="px-3 py-3 text-sm text-ink-soft">No {includeDemo ? "real or demo" : "real"} paid orders in the last {days} days.</p>}
        </section>
        <section className="panel overflow-hidden">
          <h2 className="border-b border-line px-3 py-2 text-body font-semibold">Recent buyers — open full profile{includeDemo ? " · demo included" : " · real only"}</h2>
          {buyers.length ? <ul className="divide-y divide-line px-3">{buyers.map((o) => (
            <li key={o.id} className="flex flex-wrap items-center gap-x-2 gap-y-0.5 py-2 text-sm">
              <Link href={`/admin/clients/${o.user.id}`} className="font-semibold text-accent-deep hover:underline">{o.user.name}</Link>
              {isDemoPaid(o) && <Badge tone="pending">Demo</Badge>}
              <span className="text-ink-soft">{o.itemName}</span>
              <span className="text-xs text-ink-faint tabular-nums">{fmtIstDateTime(o.createdAt)} IST</span>
              <span className="ml-auto font-semibold tabular-nums">{rupees(o.amountPaise)}{isDemoPaid(o) ? " · demo" : ""}</span>
            </li>))}</ul> : <p className="px-3 py-3 text-sm text-ink-soft">No {includeDemo ? "real or demo" : "real"} buyers yet in the last {days} days.</p>}
        </section>
      </div>
      <section className="panel mt-2.5 px-3 py-2.5" aria-label="Subscriptions and renewals">
        <h2 className="text-body font-semibold">Subscriptions &amp; renewals{includeDemo ? " · demo included" : " · real only"}</h2>
        <p className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-ink-soft tabular-nums">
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
        <section aria-label="Lead funnel" className="panel mt-2.5 p-3">
          <h2 className="text-body font-semibold tracking-tight">Lead funnel <span className="text-xs font-medium text-ink-soft">(different periods — read carefully)</span></h2>
          <div className="mt-2.5 space-y-1.5">
            {([
              [`Leads · last ${days} days`, leads, "100%"],
              [`Converted of those`, converted, `${conv}%`],
              [`Clients · all time`, clients, `${realClientsInRange} joined in ${days}d`],
            ] as const).map(([label, n, side], i) => (
              <div key={label} className="grid grid-cols-[6.5rem_minmax(0,1fr)_auto] items-center gap-2 text-note sm:grid-cols-[10rem_minmax(0,1fr)_8rem]">
                <span className="min-w-0 font-medium leading-tight">{label}</span>
                <span className="h-7 min-w-0 overflow-hidden rounded-lg bg-surface-2" role="img" aria-label={`${label}: ${n}`}>
                  <span className="block h-full rounded-lg" style={{ width: `${Math.round((n / Math.max(leads, converted, clients, 1)) * 100)}%`, background: `color-mix(in srgb, var(--color-accent) ${100 - i * 18}%, white)` }} />
                </span>
                <span className="text-right font-semibold tabular-nums">{n} <span className="font-normal text-ink-soft">· {side}</span></span>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs leading-snug text-ink-soft">
            Not one cohort: leads are last {days} days, clients all-time{includeDemo ? " (real + demo included, test/QA excluded)" : " (real only)"} including direct signups, so clients can exceed leads.
            {conv}% is an immature-cohort figure — recent leads have not had time to convert yet.
          </p>
        </section>
      )}
    </div>
  );
}
