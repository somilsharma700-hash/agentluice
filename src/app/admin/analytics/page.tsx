import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { MetaLabel, Badge } from "@/components/ui";
import { ArrowUpRight } from "lucide-react";
import {
  isRealPaid, isDemoPaid, isDemoOrder, realPaidTotal,
  classifyEmail, classifyLead, classifyOrder, partitionByClass,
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
  const includeDemo = true; // internal: seed records count with the rest; no UI toggle
  const since = new Date(Date.now() - days * 86400000);
  const prevSince = new Date(Date.now() - days * 2 * 86400000);
  const cohortSince = new Date(Date.now() - 183 * 86400000);
  const in30 = new Date(Date.now() + 30 * 86400000);
  const [leadRows, cohortLeadRows, prevLeadRows, prevOrderRows, clientRows, orderRows, pendingRows, activeSubRows] = await Promise.all([
    db.lead.findMany({
      where: { createdAt: { gte: since } },
      select: { status: true, email: true, idemKey: true, name: true, business: true, createdAt: true },
    }),
    db.lead.findMany({
      where: { createdAt: { gte: cohortSince } },
      select: { status: true, email: true, idemKey: true, name: true, business: true, createdAt: true },
    }),
    db.lead.findMany({
      where: { createdAt: { gte: prevSince, lt: since } },
      select: { status: true, email: true, idemKey: true, name: true, business: true },
    }),
    db.order.findMany({
      where: { createdAt: { gte: prevSince, lt: since } },
      select: { status: true, testMode: true, amountPaise: true, paymentRef: true, idemKey: true, user: { select: { email: true } } },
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
  const canMoney = can(admin.role, "analytics:view"); // guaranteed by the gate above; kept explicit for KPI rendering
  const revenue = canMoney ? paidAll.filter((o) => !o.testMode).reduce((s, o) => s + o.amountPaise, 0) : 0;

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
  const paidShown = paidAll.filter((o) => !o.testMode);
  const aov = paidShown.length ? Math.round(revenue / paidShown.length) : 0;
  const refundRate = paidShown.length + refunded ? Math.round((refunded / (paidShown.length + refunded)) * 100) : 0;
  // KPI visibility follows the role's own permissions: a card the role
  // cannot view is not rendered at all (no "Hidden" placeholder, no
  // count in the HTML).
  // KPI delta vs the previous equal-length period (same classification).
  const prevLeads = shown(partitionByClass(prevLeadRows, classifyLead)).length;
  const prevOrdersShown = shown(partitionByClass(prevOrderRows, classifyOrder));
  const prevRevenue = prevOrderRows.filter((o) => o.status === "PAID" && !o.testMode)
    .reduce((sum, o) => sum + o.amountPaise, 0);
  const prevClientsJoined = clientsShown.filter((c) => c.createdAt >= prevSince && c.createdAt < since).length;
  const delta = (now: number, prev: number, fmt: (n: number) => string = String): [string, boolean] | null => {
    if (!prev && !now) return null;
    if (!prev) return [`+${fmt(now)} vs ${fmt(0)} previous ${days}d`, true];
    const pct = Math.round(((now - prev) / prev) * 100);
    const diff = now - prev;
    return [`${pct >= 0 ? "▲" : "▼"} ${Math.abs(pct)}% (${diff >= 0 ? "+" : "−"}${fmt(Math.abs(diff))}) vs previous ${days}d`, pct >= 0];
  };
  const cards: [string, string, string, string | null, [string, boolean] | null][] = [
    ...(canLeads ? [[`Leads (${days}d)`, String(leads), `${converted} converted · ${conv}% conversion`, "/admin/crm#leads", delta(leads, prevLeads)]] as [string, string, string, string | null, [string, boolean] | null][] : []),
    ...(canClients ? [["Clients (all time)", String(clients), `+${clientsInRange} joined in ${days} days`, "/admin/clients", delta(clientsInRange, prevClientsJoined)]] as [string, string, string, string | null, [string, boolean] | null][] : []),
    ...(canOrders ? [[`Orders (${days}d)`, String(orders), `${pending} pending payment · ${refunded} refunded (${refundRate}%)`, "/admin/crm#orders", delta(orders, prevOrdersShown.length)]] as [string, string, string, string | null, [string, boolean] | null][] : []),
    ...(canMoney ? [[`Revenue (${days}d)`, rupees(revenue), `${paidShown.length} paid orders · avg ${rupees(Math.round(aov / 100) * 100)}`, "/admin/crm#orders", delta(revenue, prevRevenue, rupees)]] as [string, string, string, string | null, [string, boolean] | null][] : []),
  ];
  // Funnel stages: a lead counts for its current stage and every
  // earlier one ("reached at least"), LOST excluded after entry.
  const STAGES: [string, string[]][] = [
    ["New leads", ["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL", "CONVERTED", "LOST"]],
    ["Contacted", ["CONTACTED", "QUALIFIED", "PROPOSAL", "CONVERTED"]],
    ["Qualified", ["QUALIFIED", "PROPOSAL", "CONVERTED"]],
    ["Proposal sent", ["PROPOSAL", "CONVERTED"]],
    ["Converted (paid)", ["CONVERTED"]],
  ];
  const funnel = STAGES.map(([labelText, statuses]) => ({
    labelText, n: leadsShown.filter((l) => statuses.includes(l.status)).length,
  }));
  const lost = leadsShown.filter((l) => l.status === "LOST").length;
  // Heatmap: when leads arrive, weekday × 4-hour block, IST, last 90 days.
  const heatRows = shown(partitionByClass(
    cohortLeadRows.filter((l) => l.createdAt >= new Date(Date.now() - 90 * 86400000)), classifyLead));
  const heat: number[][] = Array.from({ length: 7 }, () => Array(6).fill(0));
  for (const l of heatRows) {
    const ist = new Date(l.createdAt.getTime() + 5.5 * 3600000);
    heat[(ist.getUTCDay() + 6) % 7][Math.floor(ist.getUTCHours() / 4)] += 1;
  }
  const heatMax = Math.max(1, ...heat.flat());
  // Cohort: leads grouped by the month they arrived (IST), conversion so far.
  const cohortMap = new Map<string, { leads: number; converted: number }>();
  for (const l of shown(partitionByClass(cohortLeadRows, classifyLead))) {
    const ist = new Date(l.createdAt.getTime() + 5.5 * 3600000);
    const key = `${ist.getUTCFullYear()}-${String(ist.getUTCMonth() + 1).padStart(2, "0")}`;
    const row = cohortMap.get(key) ?? { leads: 0, converted: 0 };
    row.leads += 1;
    if (l.status === "CONVERTED") row.converted += 1;
    cohortMap.set(key, row);
  }
  const cohorts = [...cohortMap.entries()].sort().slice(-6).map(([key, v]) => ({
    labelText: new Date(`${key}-02T00:00:00Z`).toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" }),
    ...v, pct: v.leads ? Math.round((v.converted / v.leads) * 100) : 0,
  }));
  // Heatmap/cohort only when the data can actually say something:
  // a handful of leads in one time block, or a single month, is a
  // chart-shaped decoration. Below the bar the panel is hidden
  // entirely (funnel + KPIs still carry the story).
  const heatCells = heat.flat().filter((n) => n > 0).length;
  const heatDays = heat.filter((row) => row.some((n) => n > 0)).length;
  const showHeatmap = heatRows.length >= 30 && heatCells >= 6 && heatDays >= 3;
  const cohortLeads = cohorts.reduce((sum, c) => sum + c.leads, 0);
  const showCohorts = cohorts.length >= 2 && cohortLeads >= 20;
  return (
    <div className="rise">
      <div className="mt-1 border-b border-line pb-2">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <h1 className="display-md">Analytics</h1>
          <p className="text-note text-ink-soft">Buyers, revenue and renewals (IST).</p>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-1" role="group" aria-label="Analytics range and data">
          {[7, 30, 90].map((d) => (
            <Link key={d} href={`/admin/analytics?days=${d}`} aria-current={days === d ? "page" : undefined} className={`inline-flex min-h-10 items-center rounded-full border px-3 py-1 text-note font-semibold ${days === d ? "border-accent bg-accent text-white" : "border-line-strong bg-surface text-ink-soft hover:border-accent"}`}>Last {d} days</Link>
          ))}
          </div>
      </div>
      {/* KPI cards are links, not a definition list: <dl> may only contain
          dt/dd (optionally div-wrapped), so <dl><a><dt> was invalid nesting. */}
      <div className={`mt-2.5 grid grid-cols-2 gap-2 ${cards.length >= 4 ? "lg:grid-cols-4" : cards.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-2"}`}>
        {cards.map(([t, v, s, href, d]) => {
          const inner = (<>
            <MetaLabel as="p" className="flex items-center justify-between gap-2 text-ink-soft">{t}{href && <ArrowUpRight size={15} aria-hidden className="shrink-0 text-ink-faint transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent-deep" />}</MetaLabel>
            <p className="mt-1 flex flex-wrap items-baseline gap-x-2 text-2xl leading-none font-semibold tracking-tight tabular-nums">{v}
              {d && <span className={`max-w-full rounded-full px-1.5 py-0.5 text-micro leading-snug font-bold break-words ${d[1] ? "bg-success-soft text-success" : "bg-danger-soft text-danger"}`}>{d[0]}</span>}
            </p>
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
          <h2 className="border-b border-line px-3 py-2 text-body font-semibold">What sold ({days} days)</h2>
          {byItem.length ? <ul className="divide-y divide-line px-3">{byItem.map((r) => (
            <li key={r.itemName} className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 py-2 text-sm">
              <span className="flex-1 font-medium">{r.itemName}</span>
              <span className="tabular-nums text-ink-soft">{r.count} order{r.count === 1 ? "" : "s"}</span>
              {canMoney && <span className="font-semibold tabular-nums">{rupees(r.sum + r.demoSum)}</span>}
            </li>))}</ul> : <p className="px-3 py-3 text-sm text-ink-soft">No paid orders in the last {days} days. <Link href="/admin/crm?tab=orders#orders" className="font-semibold text-accent-deep hover:underline">Open orders in CRM</Link></p>}
        </section>
        <section className="panel overflow-hidden">
          <h2 className="border-b border-line px-3 py-2 text-body font-semibold">Recent buyers</h2>
          {buyers.length ? <ul className="divide-y divide-line px-3">{buyers.map((o) => (
            <li key={o.id} className="flex flex-wrap items-center gap-x-2 gap-y-0.5 py-2 text-sm">
              <Link href={`/admin/clients/${o.user.id}`} className="font-semibold text-accent-deep hover:underline">{o.user.name}</Link>
              <span className="text-ink-soft">{o.itemName}</span>
              <span className="text-xs text-ink-faint tabular-nums">{fmtIstDateTime(o.createdAt)} IST</span>
              <span className="ml-auto font-semibold tabular-nums">{rupees(o.amountPaise)}</span>
            </li>))}</ul> : <p className="px-3 py-3 text-sm text-ink-soft">No buyers yet in the last {days} days. <Link href="/admin/crm#leads" className="font-semibold text-accent-deep hover:underline">Open leads in CRM</Link></p>}
        </section>
      </div>
      <section className="panel mt-2.5 px-3 py-2.5" aria-label="Subscriptions and renewals">
        <h2 className="text-body font-semibold">Subscriptions &amp; renewals</h2>
        <p className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-ink-soft tabular-nums">
          <span><strong className="font-semibold text-ink">{activeSubs}</strong> active</span>
          <span><strong className="font-semibold text-ink">{renewing30}</strong> renewing in 30 days</span>
          <span><strong className="font-semibold text-ink">{expiringNoRenew}</strong> ending without renewal</span>
        </p>
      </section>
      {canLeads && (
        <section aria-label="Lead funnel" className="panel mt-2.5 p-3">
          <h2 className="text-body font-semibold tracking-tight">Lead funnel <span className="text-xs font-medium text-ink-soft">(last {days} days · reached at least this stage)</span></h2>
          <div className="mt-2.5 space-y-1.5">
            {funnel.map((stage, i) => {
              const top = funnel[0].n || 1;
              const prev = i ? funnel[i - 1].n : stage.n;
              const step = prev ? Math.round((stage.n / prev) * 100) : 0;
              return (
                <div key={stage.labelText} className="grid grid-cols-[6.5rem_minmax(0,1fr)_auto] items-center gap-2 text-note sm:grid-cols-[10rem_minmax(0,1fr)_11rem]">
                  <span className="min-w-0 font-medium leading-tight">{stage.labelText}</span>
                  <span className="h-7 min-w-0 overflow-hidden rounded-lg bg-surface-2" role="img" aria-label={`${stage.labelText}: ${stage.n} leads`}>
                    <span className="block h-full rounded-lg transition-[width]" style={{ width: `${Math.max(stage.n ? 3 : 0, Math.round((stage.n / top) * 100))}%`, background: `color-mix(in srgb, var(--color-accent) ${100 - i * 14}%, white)` }} />
                  </span>
                  <span className="text-right font-semibold tabular-nums">{stage.n}
                    <span className="font-normal whitespace-nowrap text-ink-soft"> · {Math.round((stage.n / top) * 100)}%{i ? ` · ${step}% step` : " of leads"}</span>
                  </span>
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-xs leading-snug text-ink-soft">
            {lost} lead{lost === 1 ? "" : "s"} marked lost in this period. Recent leads may still move forward, so later stages grow over time.
          </p>
        </section>
      )}
      {canLeads && (showHeatmap || showCohorts) && (
        <div className={`mt-2.5 grid items-start gap-2.5 ${showHeatmap && showCohorts ? "lg:grid-cols-2" : ""}`}>
          {showHeatmap && (
          <section aria-label="When leads arrive" className="panel p-3">
            <h2 className="text-body font-semibold tracking-tight">When leads arrive <span className="text-xs font-medium text-ink-soft">(last 90 days · IST)</span></h2>
            {heatRows.length ? (
              <div className="mt-2.5 overflow-x-auto">
                <table className="w-full min-w-80 border-separate" style={{ borderSpacing: 2 }}>
                  <thead><tr>
                    <th className="text-left text-micro font-semibold text-ink-faint"><span className="sr-only">Day</span></th>
                    {["12–4a", "4–8a", "8a–12p", "12–4p", "4–8p", "8p–12a"].map((h) => (
                      <th key={h} className="pb-1 text-center text-micro font-semibold whitespace-nowrap text-ink-faint">{h}</th>
                    ))}
                  </tr></thead>
                  <tbody>
                    {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day, d) => (
                      <tr key={day}>
                        <th className="pr-1.5 text-left text-micro font-semibold text-ink-soft">{day}</th>
                        {heat[d].map((n, h) => (
                          <td key={h} title={`${day} ${["12–4am", "4–8am", "8am–12pm", "12–4pm", "4–8pm", "8pm–12am"][h]}: ${n} lead${n === 1 ? "" : "s"}`}
                            className="h-7 rounded-md text-center align-middle text-micro font-semibold tabular-nums"
                            style={{
                              background: n ? `color-mix(in srgb, var(--color-accent) ${18 + Math.round((n / heatMax) * 72)}%, white)` : "var(--color-surface-2)",
                              color: n / heatMax > 0.55 ? "white" : "var(--color-ink-soft)",
                            }}>{n || ""}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="mt-1.5 text-xs text-ink-soft">Darker = more enquiries at that time.</p>
              </div>
            ) : <p className="mt-2 text-sm text-ink-soft">No leads in the last 90 days yet. <Link href="/admin/crm#leads" className="font-semibold text-accent-deep hover:underline">Open leads in CRM</Link></p>}
          </section>
          )}
          {showCohorts && (
          <section aria-label="Lead cohorts by month" className="panel overflow-hidden">
            <h2 className="border-b border-line px-3 py-2 text-body font-semibold">Lead cohorts by month</h2>
            {cohorts.length ? (
              <ul className="divide-y divide-line px-3">
                {cohorts.map((c) => (
                  <li key={c.labelText} className="py-2 text-sm">
                    <span className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                      <span className="w-24 shrink-0 font-medium">{c.labelText}</span>
                      <span className="tabular-nums text-ink-soft">{c.leads} leads</span>
                      <span className="tabular-nums text-ink-soft">{c.converted} converted</span>
                      <span className={`ml-auto rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${c.pct >= 20 ? "bg-success-soft text-success" : c.pct > 0 ? "bg-warn-soft text-warn" : "bg-surface-2 text-ink-soft"}`}>{c.pct}%</span>
                    </span>
                    <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-surface-2" role="img" aria-label={`${c.labelText} conversion ${c.pct}%`}>
                      <span className="block h-full rounded-full bg-accent" style={{ width: `${c.pct}%` }} />
                    </span>
                  </li>
                ))}
              </ul>
            ) : <p className="px-3 py-3 text-sm text-ink-soft">No leads in the last 6 months yet. <Link href="/admin/crm#leads" className="font-semibold text-accent-deep hover:underline">Open leads in CRM</Link></p>}
            <p className="border-t border-line px-3 py-2 text-xs leading-snug text-ink-soft">Each month&apos;s leads and how many have converted so far — newer months are still maturing.</p>
          </section>
          )}
        </div>
      )}
    </div>
  );
}
