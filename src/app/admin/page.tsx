import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { isActive, label, ORDER_LABEL, fmtDate } from "@/lib/status";
import {
  razorpayConfigured, emailConfigured, aiCopyConfigured, registrarConfigured, whatsappConfigured,
} from "@/lib/integrations";
import { Badge, Table, Th, Td, buttonVariants, Eyebrow, MetaLabel } from "@/components/ui";
import { mrrPaise, isRealPaidSub } from "@/lib/revenue";
import nextDynamic from "next/dynamic";
const AdminCharts = nextDynamic(() => import("@/components/admin-bits").then((m) => m.AdminCharts), { loading: () => <div aria-hidden className="skeleton mt-4 h-64 rounded-2xl" /> });
export const dynamic = "force-dynamic";

export default async function AdminOverview() {
  const admin = await requireAdmin();
  const now = new Date();
  const d7 = new Date(now.getTime() - 7 * 86400000);
  const d30 = new Date(now.getTime() - 30 * 86400000);
  const d14 = new Date(now.getTime() - 14 * 86400000);
  const d60 = new Date(now.getTime() - 60 * 86400000);
  const in7 = new Date(now.getTime() + 7 * 86400000);
  let [
    leads7, leads30, newLeads, orders30, paidOrders, pendingOrders,
    subs, sitesPublished, sitesTotal, clients, openTickets, recentOrders,
    recentLeads, events30, domainsPending,
    leadsPrev7, ordersPrev30, paidPrev30, clients30, followUpsDue, deadJobs, queuedJobs, trendLeads, trendOrders, todayTasks, recentAudit,
  ] = await Promise.all([
    db.lead.count({ where: { createdAt: { gte: d7 } } }),
    db.lead.count({ where: { createdAt: { gte: d30 } } }),
    db.lead.count({ where: { status: "NEW" } }),
    db.order.count({ where: { createdAt: { gte: d30 } } }),
    db.order.findMany({ where: { status: "PAID", testMode: false, createdAt: { gte: d30 } }, select: { amountPaise: true } }),
    db.order.count({ where: { status: "PENDING_PAYMENT" } }),
    db.subscription.findMany({ include: { plan: { select: { name: true, slug: true, monthlyPaise: true, yearlyPaise: true } }, user: { select: { id: true, name: true, email: true } }, order: { select: { status: true, testMode: true } } } }),
    db.site.count({ where: { status: "PUBLISHED" } }),
    db.site.count(),
    db.user.count({ where: { role: "CLIENT" } }),
    db.supportTicket.count({ where: { status: { not: "RESOLVED" } } }),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { user: { select: { id: true, name: true, email: true } } } }),
    db.lead.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
    db.event.groupBy({ by: ["type"], where: { createdAt: { gte: d30 } }, _count: { type: true } }),
    db.domain.count({ where: { status: { in: ["PENDING_DNS", "PENDING_REGISTRATION"] } } }),
    db.lead.count({ where: { createdAt: { gte: d14, lt: d7 } } }),
    db.order.count({ where: { createdAt: { gte: d60, lt: d30 } } }),
    db.order.findMany({ where: { status: "PAID", testMode: false, createdAt: { gte: d60, lt: d30 } }, select: { amountPaise: true } }),
    db.user.count({ where: { role: "CLIENT", createdAt: { gte: d30 } } }),
    db.lead.count({ where: { followUpAt: { lte: now }, status: { notIn: ["CONVERTED", "LOST"] } } }),
    db.job.count({ where: { status: "DEAD" } }),
    db.job.count({ where: { status: { in: ["QUEUED", "RUNNING"] } } }),
    db.lead.findMany({ where: { createdAt: { gte: d14 } }, select: { createdAt: true } }),
    db.order.findMany({ where: { status: "PAID", testMode: false, createdAt: { gte: d14 } }, select: { createdAt: true, amountPaise: true } }),
    db.serviceTask.findMany({ where: { status: { not: "LIVE" } }, orderBy: [{ dueAt: "asc" }, { updatedAt: "desc" }], take: 6, include: { user: { select: { id: true, name: true } } } }),
    db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
  ]);
  // RBAC read gate: every count/list is scrubbed server-side per
  // permission — direct URL never renders data the role cannot view.
  const canMoney = can(admin.role, "invoices:view");
  const canLeads = can(admin.role, "leads:view");
  const canOrders = can(admin.role, "orders:view");
  const canClients = can(admin.role, "clients:view");
  const canSupport = can(admin.role, "support:view");
  const canDomains = can(admin.role, "domains:view");
  const canSettings = can(admin.role, "settings:view");
  const canAudit = can(admin.role, "audit:view");
  if (!canLeads) { leads7 = 0; leads30 = 0; newLeads = 0; recentLeads = []; leadsPrev7 = 0; followUpsDue = 0; }
  if (!canAudit) { deadJobs = 0; queuedJobs = 0; recentAudit = []; }
  if (!canLeads) trendLeads = []; if (!canMoney) trendOrders = [];
  if (!canMoney) { paidOrders = []; paidPrev30 = []; }
  if (!canOrders) { orders30 = 0; pendingOrders = 0; ordersPrev30 = 0; recentOrders = []; }
  if (!canClients) { clients = 0; clients30 = 0; sitesPublished = 0; sitesTotal = 0; subs = []; }
  if (!canSupport) openTickets = 0;
  if (!canDomains) domainsPending = 0;
  if (!can(admin.role, "delivery:view")) todayTasks = [];
  if (!canAudit) events30 = [];
  const activeSubs = subs.filter((s) => isActive(s, now));
  // MRR counts only subscriptions activated by a real payment — test
  // payments activate the service but are not revenue (docs/49).
  const mrr = mrrPaise(activeSubs);
  const realPaidSubs = activeSubs.filter(isRealPaidSub).length;
  const testSubs = activeSubs.length - realPaidSubs;
  const byPlan = new Map<string, number>();
  for (const s of activeSubs) byPlan.set(s.plan.name, (byPlan.get(s.plan.name) ?? 0) + 1);
  const expiring = activeSubs.filter((s) => s.currentPeriodEnd <= in7);
  const revenue30 = paidOrders.reduce((sum, o) => sum + o.amountPaise, 0);
  const temporaryDb = (process.env.DATABASE_URL ?? "").startsWith("file:/tmp/");
  const integrations: [string, boolean, string][] = [
    ["Payments (Razorpay)", razorpayConfigured(), "Checkout completes as a payment not taken until keys are connected."],
    ["Email (Resend)", emailConfigured(), "Password reset and notifications wait for the email provider."],
    ["AI copy", aiCopyConfigured(), "Builder drafts use template copy until an AI key is connected."],
    ["Domain registrar", registrarConfigured(), "Domain choices are saved; the team registers them in the client's name."],
    ["WhatsApp BSP", whatsappConfigured(), "WhatsApp service is delivered by the team until a WABA number is connected."],
  ];
  const revenuePrev30 = paidPrev30.reduce((sum, o) => sum + o.amountPaise, 0);
  // Honest period-over-period delta; null when there is no prior-period
  // baseline to compare against (never invent a percentage).
  const delta = (cur: number, prev: number, period: string): { text: string; up: boolean } | null => {
    if (prev === 0) return cur > 0 ? { text: `new vs prior ${period}`, up: true } : null;
    const pct = Math.round(((cur - prev) / prev) * 100);
    return { text: `${pct > 0 ? "+" : ""}${pct}% vs prior ${period}`, up: pct >= 0 };
  };
  const stats: { title: string; value: string; sub: string; delta: { text: string; up: boolean } | null }[] = [
    { title: "Leads (7 days)", value: String(leads7), sub: `${leads30} in 30 days · ${newLeads} new`, delta: delta(leads7, leadsPrev7, "7 days") },
    { title: "Orders (30 days)", value: String(orders30), sub: `${pendingOrders} pending payment`, delta: delta(orders30, ordersPrev30, "30 days") },
    { title: "Revenue (30 days)", value: rupees(revenue30), sub: `${paidOrders.length} real paid orders · payment not takens excluded`, delta: delta(revenue30, revenuePrev30, "30 days") },
    { title: "MRR (real paid plans)", value: rupees(mrr),
      sub: testSubs > 0
        ? `${realPaidSubs} real paid · ${testSubs} test activation${testSubs === 1 ? "" : "s"} excluded`
        : `${activeSubs.length} active subscriptions`,
      delta: null },
    { title: "Clients", value: String(clients), sub: `${sitesPublished} published of ${sitesTotal} websites`, delta: clients30 > 0 ? { text: `+${clients30} in 30 days`, up: true } : null },
    { title: "Needs attention", value: String(newLeads + pendingOrders + openTickets + domainsPending), sub: `${pendingOrders} pending payments · ${openTickets} open tickets · ${domainsPending} domains pending`, delta: null },
  ];
  // Control-room queues: every count is a real queue with a door
  // into the screen where the work is done.
  const connected = integrations.filter(([, on]) => on).length;
  const queues: { label: string; count: number; note: string; href: string; action: string }[] = [
    ...(canLeads ? [{ label: "New leads", count: newLeads, note: "Waiting for first contact", href: "/admin/crm?ls=NEW#leads", action: "Work leads" }] : []),
    ...(canOrders ? [{ label: "Pending payments", count: pendingOrders, note: "Orders awaiting payment", href: "/admin/crm?os=PENDING_PAYMENT#orders", action: "View orders" }] : []),
    ...(canSupport ? [{ label: "Open tickets", count: openTickets, note: "Support waiting on the team", href: "/admin/support", action: "Support queue" }] : []),
    ...(canDomains ? [{ label: "Domains pending", count: domainsPending, note: "DNS or registration in progress", href: "/admin/crm#domains", action: "View domains" }] : []),
    ...(canLeads ? [{ label: "Follow-ups due", count: followUpsDue, note: "Lead follow-ups due or overdue", href: "/admin/crm#leads", action: "Work follow-ups" }] : []),
    ...(canAudit ? [{ label: "Failed jobs", count: deadJobs, note: `${queuedJobs} queued/running background jobs`, href: "/admin/audit", action: "Check health" }] : []),
    ...(canClients ? [{ label: "Expiring in 7 days", count: expiring.length, note: "Plans ending this week", href: "/admin/clients?f=active", action: "View clients" }] : []),
  ];
  const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(now.getTime() - (13 - i) * 86400000); return d.toISOString().slice(0, 10); });
  const leadByDay = days.map((d) => trendLeads.filter((l) => l.createdAt.toISOString().slice(0, 10) === d).length);
  const revByDay = days.map((d) => trendOrders.filter((o) => o.createdAt.toISOString().slice(0, 10) === d).reduce((a, o) => a + o.amountPaise, 0));
  const maxLead = Math.max(1, ...leadByDay), maxRev = Math.max(1, ...revByDay);
  const points = (vals: number[], max: number) => vals.map((v, i) => `${(i / 13) * 560},${86 - (v / max) * 72}`).join(" ");
  return (
    <div className="rise">
      <div className="mt-5 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
        <div>
          <Eyebrow>Super Admin · Agency OS</Eyebrow>
          <h1 className="display-md mt-2">Today</h1>
          <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-ink-soft">
            {now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" })} — leads, revenue, delivery and everything needing attention.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/crm#leads" className={buttonVariants({ size: "sm" })}>+ New lead</Link>
          <Link href="/admin/crm" className={buttonVariants({ variant: "outline", size: "sm" })}>Open CRM</Link>
          <Link href="/admin/catalog" className={buttonVariants({ variant: "outline", size: "sm" })}>Plans &amp; templates</Link>
          <Link href="/admin/delivery" className={buttonVariants({ variant: "outline", size: "sm" })}>Delivery board</Link>
          <Link href="/admin/support" className={buttonVariants({ variant: "outline", size: "sm" })}>Support queue</Link>
        </div>
      </div>
      {temporaryDb && (
        <p className="mt-4 rounded-xl border border-marigold/40 bg-[#fffbeb] px-4 py-3 text-sm font-medium text-marigold">
          Warning: this deployment uses a temporary database. Data may be reset.
          Move to the production database before onboarding customers.
        </p>
      )}
      <section aria-label="14 day trend" className="panel mt-4 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="text-[15px] font-semibold">Leads & revenue — last 14 days</h2><p className="text-xs text-ink-soft"><span className="font-semibold text-accent-deep">— Leads</span> · <span className="font-semibold text-emerald-700">— Revenue (real paid)</span></p></div>
        <svg viewBox="0 0 560 96" className="mt-3 h-28 w-full" role="img" aria-label={`Leads per day: ${leadByDay.join(", ")}. Revenue paise per day: ${revByDay.join(", ")}`}>
          <polyline fill="none" stroke="#2563eb" strokeWidth="2.5" points={points(leadByDay, maxLead)} />
          <polyline fill="none" stroke="#047857" strokeWidth="2.5" points={points(revByDay, maxRev)} />
        </svg>
        <p className="text-xs text-ink-soft tabular-nums">{days[0]} → {days[13]} · {leadByDay.reduce((a,b)=>a+b,0)} leads · {rupees(revByDay.reduce((a,b)=>a+b,0))} real revenue</p>
      </section>
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        <section className="panel overflow-hidden"><h2 className="border-b border-line px-4 py-3 text-[15px] font-semibold">Today queue</h2>
          {todayTasks.length ? <ul className="divide-y divide-line px-4">{todayTasks.map((t) => <li key={t.id} className="flex flex-wrap gap-x-2 py-2.5 text-sm"><Link className="font-semibold text-accent-deep hover:underline" href={`/admin/clients/${t.user.id}`}>{t.user.name}</Link><span>{t.service} · {t.status.replaceAll("_"," ")}</span><span className="ml-auto text-xs text-ink-soft">{t.dueAt ? `Due ${fmtDate(t.dueAt)}` : "No due date"}{t.assignee ? ` · ${t.assignee}` : ""}</span></li>)}</ul> : <p className="px-4 py-5 text-sm text-ink-soft">No open delivery tasks. Queue is clear.</p>}
        </section>
        <section className="panel overflow-hidden"><h2 className="border-b border-line px-4 py-3 text-[15px] font-semibold">Recent activity</h2>
          {recentAudit.length ? <ul className="divide-y divide-line px-4">{recentAudit.map((a) => <li key={a.id} className="flex flex-wrap gap-x-2 py-2.5 text-sm"><span className="font-medium">{a.action}</span><span className="text-ink-soft">{a.actor}</span><span className="ml-auto text-xs text-ink-soft">{fmtDate(a.createdAt)}</span></li>)}</ul> : <p className="px-4 py-5 text-sm text-ink-soft">No admin activity recorded yet.</p>}
        </section>
      </div>
      <section aria-label="Work queues" className="panel mt-4 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line px-4 py-2.5">
          <MetaLabel as="h2" className="text-ink-soft">Control room · Queues</MetaLabel>
          <p className="text-xs text-ink-soft tabular-nums">
            {connected} of {integrations.length} connections live
            {newLeads + pendingOrders + openTickets + domainsPending === 0
              ? " · all queues clear"
              : ` · ${newLeads + pendingOrders + openTickets + domainsPending} items need attention`}
          </p>
        </div>
        <ul className="grid grid-cols-2 divide-line max-lg:[&>*:nth-child(odd)]:border-r lg:grid-cols-5 lg:divide-x">
          {queues.map((q, i) => (
            <li key={q.label} className={i >= 2 ? "border-t border-line lg:border-t-0" : ""}>
              <Link href={q.href} className="group block px-4 py-3.5 transition-colors hover:bg-surface-2">
                <span className="flex items-baseline gap-2">
                  <span aria-hidden className={`h-2 w-2 shrink-0 translate-y-[-1px] rounded-full ${q.count > 0 ? "bg-line-strong" : "bg-accent"}`} />
                  <span className="text-[26px] leading-none font-semibold tracking-tight tabular-nums">{q.count}</span>
                  <span className="text-[13px] font-semibold">{q.label}</span>
                </span>
                <span className="mt-1.5 block text-xs leading-relaxed text-ink-soft">{q.note}</span>
                <span className="mt-2 inline-flex items-center gap-1 text-[13px] font-semibold text-accent-deep">
                  {q.action} <ArrowRight size={13} aria-hidden className="transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <dl className="panel mt-4 grid grid-cols-2 overflow-hidden divide-line max-lg:[&>*:nth-child(odd)]:border-r lg:grid-cols-3 xl:grid-cols-6 xl:divide-x">
        {stats
          .filter((st) => canMoney || !/Revenue|MRR/.test(st.title))
          .filter((st) => canLeads || !st.title.startsWith("Leads"))
          .filter((st) => canOrders || !st.title.startsWith("Orders"))
          .filter((st) => canClients || st.title !== "Clients")
          .filter((st) => (canLeads || canSupport || canDomains) || st.title !== "Needs attention")
          .map(({ title, value, sub, delta: d }, i) => (
          <div key={title} className={`px-4 py-3 ${i >= 2 ? "border-t border-line" : ""} ${i >= 3 ? "xl:border-t-0" : ""} ${i === 2 ? "lg:border-t-0 xl:border-t-0" : ""}`}>
            <MetaLabel as="dt" className="text-ink-soft">{title}</MetaLabel>
            <dd className="mt-1 text-[26px] leading-none font-semibold tracking-tight tabular-nums">{value}</dd>
            <dd className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs leading-relaxed text-ink-soft tabular-nums">
              {d && (
                <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] leading-none font-semibold ${d.up ? "bg-accent-soft text-accent-deep" : "bg-[#fef2f2] text-brick"}`}>
                  {d.up ? <ArrowUpRight size={11} aria-hidden /> : <ArrowDownRight size={11} aria-hidden />}{d.text}
                </span>
              )}
              <span>{sub}</span>
            </dd>
          </div>
        ))}
      </dl>
      {(canClients || canAudit) && (
        <AdminCharts
          plans={canClients ? [...byPlan.entries()].map(([name, value]) => ({ name, value })) : []}
          events={canAudit ? events30.map((e) => ({ name: e.type, value: e._count.type })) : []}
        />
      )}

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        {canClients && (
        <section className="panel overflow-hidden">
          <h2 className="border-b border-line px-4 py-3 text-[15px] font-semibold tracking-tight">Active services by plan</h2>
          <div className="px-4 py-3">
            {byPlan.size ? (
              <ul className="divide-y divide-line">
                {[...byPlan.entries()].map(([name, count]) => (
                  <li key={name} className="flex items-center justify-between py-2.5 text-sm first:pt-0 last:pb-0">
                    <span className="font-medium">{name}</span>
                    <span className="font-mono text-sm font-semibold tabular-nums">{count}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-ink-soft">No active subscriptions yet.</p>}
            <MetaLabel as="h3" className="mt-5 border-t border-line pt-4 text-ink-soft">Expiring in the next 7 days</MetaLabel>
            {expiring.length ? (
              <ul className="mt-2 space-y-1.5 text-sm text-ink-soft">
                {expiring.map((s) => (
                  <li key={s.id} className="tabular-nums"><Link href={`/admin/clients/${s.user.id}`} className="font-medium text-accent-deep hover:underline">{s.user.name}</Link> ({s.user.email}) — {s.plan.name} until {fmtDate(s.currentPeriodEnd)}{s.cancelAtPeriodEnd ? " · cancelled" : ""}</li>
                ))}
              </ul>
            ) : <p className="mt-2 text-sm text-ink-soft">None.</p>}
            <MetaLabel as="h3" className="mt-5 border-t border-line pt-4 text-ink-soft">Activity (30 days)</MetaLabel>
            <p className="mt-2 font-mono text-xs leading-relaxed text-ink-soft tabular-nums">
              {canAudit && events30.length
                ? events30.map((e) => `${e.type}: ${e._count.type}`).join(" · ")
                : "No events recorded yet."}
            </p>
          </div>
        </section>
        )}
        {canSettings && (
        <section className="panel overflow-hidden">
          <h2 className="border-b border-line px-4 py-3 text-[15px] font-semibold tracking-tight">Connections</h2>
          <ul className="divide-y divide-line px-4">
            {integrations.map(([name, on, noteText]) => (
              <li key={name} className="flex items-start gap-3 py-3.5 text-sm">
                <span aria-hidden className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${on ? "bg-accent" : "bg-line-strong"}`} />
                <span className="flex-1"><strong className="font-semibold">{name}.</strong> <span className="text-ink-soft">{on ? "Live." : noteText}</span></span>
                <Badge tone={on ? "active" : "pending"}>{on ? "Connected" : "Not connected"}</Badge>
              </li>
            ))}
          </ul>
        </section>
        )}
      </div>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        {canOrders && (
        <section className="panel overflow-hidden">
          <h2 className="border-b border-line px-4 py-3 text-[15px] font-semibold tracking-tight">Recent orders</h2>
          {recentOrders.length ? (
            <div className="px-4 py-1.5 [&_td]:py-2 [&_th]:py-2">
              <Table>
                <thead><tr><Th>Client</Th><Th>Item</Th><Th className="text-right">Amount</Th><Th>Status</Th></tr></thead>
                <tbody>
                  {recentOrders.map((o) => (
                    <tr key={o.id} className="transition-colors hover:bg-surface-2">
                      <Td><Link href={`/admin/clients/${o.user.id}`} className="font-semibold text-accent-deep hover:underline">{o.user.name}</Link><br /><span className="text-xs text-ink-soft">{o.user.email}</span></Td>
                      <Td>{o.itemName}</Td>
                      <Td className="text-right font-semibold tabular-nums">{rupees(o.amountPaise)}</Td>
                      <Td><Badge tone={o.status === "PAID" ? "active" : "pending"}>{label(ORDER_LABEL, o.status)}</Badge></Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          ) : <p className="px-4 py-5 text-sm text-ink-soft">No orders yet.</p>}
        </section>
        )}
        {canLeads && (
        <section className="panel overflow-hidden">
          <h2 className="border-b border-line px-4 py-3 text-[15px] font-semibold tracking-tight">Recent leads</h2>
          {recentLeads.length ? (
            <ul className="divide-y divide-line px-4">
              {recentLeads.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center gap-x-2.5 gap-y-1 py-3 text-sm">
                  {l.userId ? <Link href={`/admin/clients/${l.userId}`} className="font-semibold text-accent-deep hover:underline">{l.name}</Link> : <Link href="/admin/crm#leads" className="font-medium hover:underline">{l.name}</Link>}
                  <Badge>{l.interest}</Badge>
                  <span className="text-ink-soft">{l.business} · {l.email}</span>
                  <span className="ml-auto text-xs text-ink-faint tabular-nums">{fmtDate(l.createdAt)}</span>
                </li>
              ))}
            </ul>
          ) : <p className="px-4 py-5 text-sm text-ink-soft">No leads yet.</p>}
        </section>
        )}
      </div>
    </div>
  );
}
