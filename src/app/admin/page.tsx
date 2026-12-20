import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Users, Wallet, ShoppingBag, ContactRound, ShieldAlert } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { isActive, label, ORDER_LABEL, fmtDate } from "@/lib/status";
import {
  razorpayConfigured, emailConfigured, aiCopyConfigured, registrarConfigured, whatsappConfigured, testPaymentsAllowed,
} from "@/lib/integrations";
import { Badge, buttonVariants, MetaLabel } from "@/components/ui";
import { mrrPaise, demoMrrPaise, isRealPaidSub, isDemoPaidSub, isRealPaid, isDemoPaid, realPaidTotal, demoPaidTotal } from "@/lib/revenue";
export const metadata = { title: "Overview — AgentLuice Admin" };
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
    leadsPrev7, ordersPrev30, paidPrev30, clients30, followUpsDue, deadJobs, queuedJobs, trendLeads, trendOrders, todayTasks, recentAudit, deliveryOpen, leadStages,
  ] = await Promise.all([
    db.lead.count({ where: { createdAt: { gte: d7 } } }),
    db.lead.count({ where: { createdAt: { gte: d30 } } }),
    db.lead.count({ where: { status: "NEW" } }),
    db.order.count({ where: { createdAt: { gte: d30 } } }),
    db.order.findMany({ where: { status: "PAID", createdAt: { gte: d30 } }, select: { amountPaise: true, status: true, testMode: true, paymentRef: true, idemKey: true, user: { select: { email: true } } } }),
    db.order.count({ where: { status: "PENDING_PAYMENT" } }),
    db.subscription.findMany({ include: { plan: { select: { name: true, slug: true, monthlyPaise: true, yearlyPaise: true } }, user: { select: { id: true, name: true, email: true } }, order: { select: { status: true, testMode: true, paymentRef: true, idemKey: true } } } }),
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
    db.order.findMany({ where: { status: "PAID", createdAt: { gte: d60, lt: d30 } }, select: { amountPaise: true, status: true, testMode: true, paymentRef: true, idemKey: true, user: { select: { email: true } } } }),
    db.user.count({ where: { role: "CLIENT", createdAt: { gte: d30 } } }),
    db.lead.count({ where: { followUpAt: { lte: now }, status: { notIn: ["CONVERTED", "LOST"] } } }),
    db.job.count({ where: { status: "DEAD" } }),
    db.job.count({ where: { status: { in: ["QUEUED", "RUNNING"] } } }),
    db.lead.findMany({ where: { createdAt: { gte: d14 } }, select: { createdAt: true } }),
    db.order.findMany({ where: { status: "PAID", createdAt: { gte: d14 } }, select: { createdAt: true, amountPaise: true, status: true, testMode: true, paymentRef: true, idemKey: true, user: { select: { email: true } } } }),
    db.serviceTask.findMany({ where: { status: { not: "LIVE" } }, orderBy: [{ dueAt: "asc" }, { updatedAt: "desc" }], take: 6, include: { user: { select: { id: true, name: true } } } }),
    db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 40 }),
    // Same delivery-open definition as the nav badge in layout.tsx.
    db.serviceDeliverable.count({ where: { status: { in: ["QUEUED", "IN_PROGRESS", "CHANGES_REQUESTED"] } } }),
    db.lead.groupBy({ by: ["status"], _count: { status: true } }),
  ]);
  // RBAC read gate: every count/list is scrubbed server-side per
  // permission — direct URL never renders data the role cannot view.
  // Revenue/MRR aggregates follow analytics:view (Owner/Admin/Manager/
  // Finance) — SUPPORT sees invoices in CRM, not company revenue.
  const canMoney = can(admin.role, "analytics:view");
  const canLeads = can(admin.role, "leads:view");
  const canOrders = can(admin.role, "orders:view");
  const canClients = can(admin.role, "clients:view");
  const canSupport = can(admin.role, "support:view");
  const canDomains = can(admin.role, "domains:view");
  const canSettings = can(admin.role, "settings:view");
  const canAudit = can(admin.role, "audit:view");
  if (!canLeads) { leads7 = 0; leads30 = 0; newLeads = 0; recentLeads = []; leadsPrev7 = 0; followUpsDue = 0; }
  if (!canAudit) { deadJobs = 0; queuedJobs = 0; recentAudit = []; }
  // Recent activity = work, not sign-in spam (user video 2026-12-20):
  // successful logins stay in the full Audit Log screen; here they hid
  // every real event. Failed sign-ins remain visible. Consecutive
  // repeats of the same action by the same actor collapse to one row.
  recentAudit = recentAudit
    .filter((a) => !/^(login|mfa-login-ok)/.test(a.action))
    .filter((a, i, rows) => i === 0 || rows[i - 1].action !== a.action || rows[i - 1].actor !== a.actor)
    .slice(0, 6);
  if (!canLeads) { trendLeads = []; leadStages = []; } if (!canMoney) trendOrders = [];
  if (!canMoney) { paidOrders = []; paidPrev30 = []; }
  if (!canOrders) { orders30 = 0; pendingOrders = 0; ordersPrev30 = 0; recentOrders = []; }
  if (!canClients) { clients = 0; clients30 = 0; sitesPublished = 0; sitesTotal = 0; subs = []; }
  if (!canSupport) openTickets = 0;
  if (!canDomains) domainsPending = 0;
  const canDelivery = can(admin.role, "delivery:view");
  if (!canDelivery) { todayTasks = []; deliveryOpen = 0; }
  if (!canAudit) events30 = [];
  const activeSubs = subs.filter((s) => isActive(s, now));
  // MRR counts only subscriptions activated by a real payment — test
  // payments activate the service but are not revenue (docs/49).
  const mrr = mrrPaise(activeSubs);
  const realPaidSubs = activeSubs.filter(isRealPaidSub).length;
  const demoSubs = activeSubs.filter(isDemoPaidSub).length;
  const demoMrr = demoMrrPaise(activeSubs);
  const testSubs = activeSubs.length - realPaidSubs - demoSubs;
  const byPlan = new Map<string, number>();
  for (const s of activeSubs) byPlan.set(s.plan.name, (byPlan.get(s.plan.name) ?? 0) + 1);
  const expiring = [...new Set(subs.filter((s) => s.status === "ACTIVE" && s.currentPeriodEnd > now && s.currentPeriodEnd <= in7).map((s) => s.userId))];
  const revenue30 = realPaidTotal(paidOrders);
  const realPaidCount30 = paidOrders.filter(isRealPaid).length;
  const demoRevenue30 = demoPaidTotal(paidOrders);
  const demoPaidCount30 = paidOrders.filter(isDemoPaid).length;
  const temporaryDb = (process.env.DATABASE_URL ?? "").startsWith("file:/tmp/");
  const integrations: [string, boolean, string][] = [
    ["Payments (Razorpay)", razorpayConfigured(), "Test checkout until payment keys are connected."],
    ["Checkout without payment", testPaymentsAllowed(), "One-click start is off; orders wait for the team to confirm payment."],
    ["Email (Resend)", emailConfigured(), "Password reset and notifications wait for the email provider."],
    ["AI copy", aiCopyConfigured(), "Builder drafts use template copy until an AI key is connected."],
    ["Domain registrar", registrarConfigured(), "Domain choices are saved; the team registers them in the client's name."],
    ["WhatsApp BSP", whatsappConfigured(), "WhatsApp service is delivered by the team until a WABA number is connected."],
  ];
  const revenuePrev30 = realPaidTotal(paidPrev30);
  // Honest period-over-period delta; null when there is no prior-period
  // baseline to compare against (never invent a percentage).
  const delta = (cur: number, prev: number, period: string): { text: string; up: boolean } | null => {
    if (prev === 0) return cur > 0 ? { text: `new vs prior ${period}`, up: true } : null;
    const pct = Math.round(((cur - prev) / prev) * 100);
    return { text: `${pct > 0 ? "+" : ""}${pct}% vs prior ${period}`, up: pct >= 0 };
  };
  const stats: { title: string; value: string; sub: string; note?: string; href: string; delta: { text: string; up: boolean } | null }[] = [
    { title: "Leads (7 days)", href: "/admin/crm#leads", value: String(leads7), sub: `${leads30} in 30 days · ${newLeads} new`, delta: delta(leads7, leadsPrev7, "7 days") },
    { title: "Orders (30 days)", href: "/admin/crm#orders", value: String(orders30), sub: `${pendingOrders} pending payment`, delta: delta(orders30, ordersPrev30, "30 days") },
    { title: "Revenue (30 days)", href: "/admin/analytics", value: rupees(revenue30), sub: `${realPaidCount30} real paid orders · test payments excluded`,
      note: demoPaidCount30 > 0 ? `Demo orders excluded: ${rupees(demoRevenue30)} (${demoPaidCount30})` : undefined,
      delta: delta(revenue30, revenuePrev30, "30 days") },
    { title: "MRR (real paid plans)", href: "/admin/analytics", value: rupees(Math.round(mrr / 100) * 100),
      sub: testSubs > 0 || demoSubs > 0
        ? `${realPaidSubs} real paid${testSubs > 0 ? ` · ${testSubs} test activation${testSubs === 1 ? "" : "s"} excluded` : ""}`
        : `${activeSubs.length} active subscriptions`,
      note: demoSubs > 0 ? `Demo plans excluded: ${rupees(Math.round(demoMrr / 100) * 100)}/mo (${demoSubs})` : undefined,
      delta: null },
    { title: "Clients", href: "/admin/clients", value: String(clients), sub: `${sitesPublished} published of ${sitesTotal} websites`, delta: clients30 > 0 ? { text: `+${clients30} in 30 days`, up: true } : null },
    // No "Needs attention" stat: the Today's work queues above already
    // show those exact counts with doors — repeating them is duplicate.
  ];
  // Control-room queues: every count is a real queue with a door
  // into the screen where the work is done.
  // ONE counting rule (also in layout.tsx + admin-nav.tsx): the mobile
  // nav badge total = sum of exactly these queue counts — new leads,
  // unpaid orders, open tickets, domains pending, follow-ups due,
  // failed jobs, expiring soon, delivery open — each 0/hidden when the
  // role lacks that queue's view permission. Change both together.
  const connected = integrations.filter(([, on]) => on).length;
  const queues: { label: string; count: number; note: string; href: string; action: string }[] = [
    ...(canLeads ? [{ label: "New leads", count: newLeads, note: "Waiting for first contact", href: "/admin/crm?ls=NEW#leads", action: "Work leads" }] : []),
    ...(canOrders ? [{ label: "Unpaid orders", count: pendingOrders, note: "Orders awaiting payment", href: "/admin/crm?os=PENDING_PAYMENT#orders", action: "View orders" }] : []),
    ...(canSupport ? [{ label: "Tickets to answer", count: openTickets, note: "Open + replied, not resolved", href: "/admin/support", action: "Support queue" }] : []),
    ...(canDomains ? [{ label: "Domains", count: domainsPending, note: "DNS or registration in progress", href: "/admin/crm?tab=domains&ds=pending#domains", action: "View domains" }] : []),
    ...(canLeads ? [{ label: "Follow-ups", count: followUpsDue, note: "Lead follow-ups due or overdue", href: "/admin/crm?view=overdue#leads", action: "Work follow-ups" }] : []),
    ...(canAudit ? [{ label: "Failed jobs", count: deadJobs, note: `${queuedJobs} queued/running background jobs`, href: "/admin/audit", action: "Check health" }] : []),
    ...(canClients ? [{ label: "Expiring soon", count: expiring.length, note: "Plans ending this week", href: "/admin/clients?f=expiring", action: "View clients" }] : []),
    ...(canDelivery ? [{ label: "Deliverables open", count: deliveryOpen, note: "Deliverables queued or in progress", href: "/admin/delivery", action: "Delivery board" }] : []),
  ];
  const istDay = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const days = Array.from({ length: 14 }, (_, i) => istDay(new Date(now.getTime() - (13 - i) * 86400000)));
  const leadByDay = days.map((d) => trendLeads.filter((l) => istDay(l.createdAt) === d).length);
  const revByDay = days.map((d) => trendOrders.filter((o) => isRealPaid(o) && istDay(o.createdAt) === d).reduce((a, o) => a + o.amountPaise, 0));
  const maxLead = Math.max(1, ...leadByDay), maxRev = Math.max(1, ...revByDay);
  return (
    <div className="rise">
      {!admin.mfaEnabledAt && admin.mfaGraceUntil && (
        <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-amber-300/60 bg-warn-soft px-4 py-3 text-sm text-ink" role="status">
          <ShieldAlert size={18} aria-hidden className="shrink-0 text-marigold" />
          <span className="min-w-0 flex-1"><strong className="font-semibold">Two-factor authentication required</strong>
          <span className="block text-[13px] text-ink-soft">Add an extra layer of security to your account by {admin.mfaGraceUntil.toISOString().slice(0, 10)}.</span></span>
          <Link href="/admin/settings#security" className={buttonVariants({ size: "sm" })}>Set up <ArrowRight size={14} aria-hidden /></Link>
        </div>
      )}
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2 pb-1">
        <div>
          <h1 className="display-md">Overview</h1>
          <p className="mt-0.5 text-[13.5px] text-ink-soft">
            Welcome back{admin.name ? `, ${admin.name.split(" ")[0]}` : ""}! Here&apos;s what&apos;s happening with AgentLuice today.
          </p>
          <p className="mt-1 inline-flex rounded-full border border-line bg-surface px-2.5 py-0.5 text-xs font-medium text-ink-soft tabular-nums">
            {now.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })} · {queues.reduce((a, q) => a + q.count, 0) === 0 ? "all queues clear" : `${queues.reduce((a, q) => a + q.count, 0)} need attention`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {can(admin.role, "leads:create") && (
            <Link href="/admin/crm#leads" className={buttonVariants({ size: "sm" })}>+ New lead</Link>
          )}
          {(canLeads || canOrders || canDomains) && (
            <Link href="/admin/crm" className={buttonVariants({ variant: "outline", size: "sm" })}>Open CRM</Link>
          )}
        </div>
      </div>
      {temporaryDb && (
        <p className="mt-4 rounded-xl border border-marigold/40 bg-marigold/10 px-4 py-2.5 text-sm font-medium text-marigold">
          Temporary database — data may reset. Move to production before onboarding.
        </p>
      )}
      <section aria-label="Work queues" className="panel mt-3 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line px-4 py-2.5">
          <span><h2 className="text-[15px] font-semibold tracking-tight">Action Centre</h2><span className="text-xs text-ink-soft">Key items that need your attention today.</span></span>
          <p className="text-xs text-ink-soft tabular-nums">
            {connected} of {integrations.length} connections on
          </p>
        </div>
        {/* Max 4 columns: at 1440 the admin column is ~945px, so 7-up
            left each label ~35px and words broke mid-word (Pend/ing).
            Overlapping -1px borders draw dividers at any column count
            without a grey empty cell when the last row is short. */}
        <ul className="grid grid-cols-2 gap-2.5 p-3 sm:grid-cols-3 lg:grid-cols-4">
          {queues.map((q) => (
            <li key={q.label}>
              <Link href={q.href} aria-label={`${q.label}: ${q.count}. ${q.action}.`} className="admin-action group flex h-full min-h-14 items-center gap-2.5 px-3.5 py-3">
                <span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${q.count > 0 ? "bg-marigold" : "bg-accent"}`} />
                <span className="text-xl leading-none font-semibold tracking-tight tabular-nums">{q.count}</span>
                <span className="min-w-0 flex-1 text-[13px] leading-tight font-medium hyphens-none [overflow-wrap:normal]">{q.label}</span>
                <ArrowRight size={14} aria-hidden className="shrink-0 text-ink-faint transition-transform group-hover:translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
      {(canDelivery || canAudit) && (
      <div className={`mt-3 grid items-start gap-4 ${canDelivery && canAudit ? "lg:grid-cols-2" : ""}`}>
        {canDelivery && (
        <section className="panel overflow-hidden"><h2 className="border-b border-line px-4 py-3 text-[15px] font-semibold">Delivery queue</h2>
          {todayTasks.length ? <ul className="divide-y divide-line px-4">{todayTasks.map((t) => <li key={t.id} className="flex min-w-0 flex-wrap gap-x-2 py-2.5 text-sm break-words"><Link className="font-semibold text-accent-deep hover:underline" href={`/admin/clients/${t.user.id}`}>{t.user.name}</Link><span>{t.service} · {t.status.replaceAll("_"," ")}</span><span className="ml-auto text-xs text-ink-soft">{t.dueAt ? `Due ${fmtDate(t.dueAt)}` : "No due date"}{t.assignee ? ` · ${t.assignee}` : ""}</span></li>)}</ul> : <p className="px-4 py-5 text-sm text-ink-soft">No open delivery tasks. Queue is clear.</p>}
        </section>
        )}
        {canAudit && (
        <section className="panel overflow-hidden"><h2 className="border-b border-line px-4 py-3 text-[15px] font-semibold">Recent activity</h2>
          {recentAudit.length ? <ul className="divide-y divide-line px-4">{recentAudit.map((a) => <li key={a.id} className="flex min-w-0 flex-wrap gap-x-2 py-2.5 text-sm break-words"><span className="font-medium capitalize">{a.action.replaceAll("-", " ")}</span><span className="text-ink-soft">{a.actor}</span><span className="ml-auto text-xs text-ink-soft">{fmtDate(a.createdAt)}</span></li>)}</ul> : <p className="px-4 py-5 text-sm text-ink-soft">No admin activity recorded yet.</p>}
        </section>
        )}
      </div>
      )}
      {(() => {
        // KPI cards the role may see; grid columns follow the visible
        // count so a scoped role never gets a half-empty panel.
        const visibleStats = stats
          .filter((st) => canMoney || !/Revenue|MRR/.test(st.title))
          .filter((st) => canLeads || !st.title.startsWith("Leads"))
          .filter((st) => canOrders || !st.title.startsWith("Orders"))
          .filter((st) => canClients || st.title !== "Clients");
        if (!visibleStats.length) return null;
        const cols = visibleStats.length >= 5 ? "lg:grid-cols-3 xl:grid-cols-5"
          : visibleStats.length === 4 ? "lg:grid-cols-4"
          : visibleStats.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-2";
        const kpiIcon = (t: string) => t.startsWith("Leads") ? Users : t.startsWith("Orders") ? ShoppingBag : t === "Clients" ? ContactRound : Wallet;
        return (
      <dl className={`mt-4 grid grid-cols-2 gap-3 ${cols}`}>
        {visibleStats.map(({ title, value, sub, note, href, delta: d }, i) => (
          <Link key={title} href={href} aria-label={`${title}: ${value}. Open.`} className="admin-kpi group block cursor-pointer px-4 py-4 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none">
            <span className="flex items-start justify-between gap-2">
              <span className="admin-icon-chip">{(() => { const I = kpiIcon(title); return <I size={18} aria-hidden />; })()}</span>
              <ArrowUpRight size={15} aria-hidden className="shrink-0 text-ink-faint transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent-deep" />
            </span>
            <MetaLabel as="dt" className="mt-3 block text-ink-soft">{title}</MetaLabel>
            <dd className="mt-1 text-[26px] leading-none font-semibold tracking-tight tabular-nums">{value}</dd>
            <dd className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs leading-relaxed text-ink-soft tabular-nums">
              {d && (
                <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] leading-none font-semibold ${d.up ? "bg-accent-soft text-accent-deep" : "bg-brick/10 text-brick"}`}>
                  {d.up ? <ArrowUpRight size={11} aria-hidden /> : <ArrowDownRight size={11} aria-hidden />}{d.text}
                </span>
              )}
              <span>{sub}</span>
            </dd>
            {note && <dd className="mt-1 text-[11px] leading-relaxed font-medium text-marigold tabular-nums">{note}</dd>}
          </Link>
        ))}
      </dl>
        );
      })()}
      {(canLeads || canMoney) && (
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[1.5fr_1fr]">
      <section aria-label="14 day trend" className="panel p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[15px] font-semibold">{canLeads && canMoney ? "Leads & revenue" : canLeads ? "Leads" : "Revenue"} — last 14 days</h2>
          <p className="text-xs text-ink-soft">
            {canLeads && <span className="inline-flex items-center gap-1.5 font-semibold text-accent-deep"><span aria-hidden className="h-2.5 w-2.5 rounded-sm bg-accent" />Leads</span>}
            {canLeads && canMoney && " · "}
            {canMoney && <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700"><span aria-hidden className="h-2.5 w-2.5 rounded-sm bg-emerald-600" />Revenue (real paid)</span>}
          </p>
        </div>
        {/* Bars, not a zigzag line: sparse daily counts read honestly
            as columns with a baseline, gridlines and date labels
            (Shopify/Linear analytics pattern). Zero days stay zero. */}
        <div className="mt-4 flex h-32 items-end gap-1.5 sm:gap-2" role="img" aria-label={[canLeads ? `Leads per day: ${leadByDay.join(", ")}` : "", canMoney ? `Revenue paise per day: ${revByDay.join(", ")}` : ""].filter(Boolean).join(". ")}>
          {days.map((d, i) => (
            <div key={d} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1" title={`${d}${canLeads ? ` · ${leadByDay[i]} leads` : ""}${canMoney ? ` · ${rupees(revByDay[i])} real revenue` : ""}`}>
              <div className="flex w-full flex-1 items-end justify-center gap-0.5 border-b border-line-strong">
                {canLeads && <div className="w-full max-w-4 rounded-t bg-accent" style={{ height: `${Math.max(leadByDay[i] ? 8 : 2, (leadByDay[i] / maxLead) * 100)}%`, opacity: leadByDay[i] ? 1 : 0.18 }} />}
                {canMoney && <div className="w-full max-w-4 rounded-t bg-emerald-600" style={{ height: `${Math.max(revByDay[i] ? 8 : 2, (revByDay[i] / maxRev) * 100)}%`, opacity: revByDay[i] ? 1 : 0.18 }} />}
              </div>
              <span className="text-[10px] leading-none text-ink-faint tabular-nums">{i % 2 === 0 ? d.slice(8) : ""}</span>
            </div>
          ))}
        </div>
        <p className="text-xs text-ink-soft tabular-nums">
          {days[0]} → {days[13]}
          {canLeads && ` · ${leadByDay.reduce((a,b)=>a+b,0)} leads`}
          {canMoney && ` · ${rupees(revByDay.reduce((a,b)=>a+b,0))} real revenue`}
        </p>
      </section>
      {canLeads && (() => {
        const stage = (k: string) => leadStages.find((x) => x.status === k)?._count.status ?? 0;
        const rows: [string, number][] = [["New leads", stage("NEW")], ["Contacted", stage("CONTACTED")], ["Qualified", stage("QUALIFIED")], ["Proposal", stage("PROPOSAL")], ["Converted", stage("CONVERTED")]];
        const total = rows.reduce((a, [, n]) => a + n, 0);
        return (
          <section aria-label="Lead conversion funnel" className="panel p-4">
            <div className="flex items-center justify-between gap-2"><h2 className="text-[15px] font-semibold tracking-tight">Lead Conversion Funnel</h2><Link href="/admin/crm#leads" className="text-[13px] font-semibold text-accent-deep hover:underline">View all</Link></div>
            {total ? <ul className="mt-4 space-y-3">{rows.map(([label2, n], i) => (
              <li key={label2} className="grid grid-cols-[86px_1fr_34px] items-center gap-2.5 text-[13px]">
                <span className="font-medium">{label2}</span>
                <span className="flex items-center gap-2"><span className="font-semibold tabular-nums">{n}</span>
                <span aria-hidden className="h-2.5 flex-1 overflow-hidden rounded-full bg-paper-deep"><span className="block h-full rounded-full" style={{ width: `${Math.round((n / Math.max(1, total)) * 100)}%`, background: `color-mix(in srgb, var(--color-accent) ${100 - i * 16}%, white)` }} /></span></span>
                <span className="text-right text-ink-soft tabular-nums">{Math.round((n / total) * 100)}%</span>
              </li>))}</ul>
            : <p className="py-6 text-sm text-ink-soft">No leads yet — the funnel fills as enquiries arrive.</p>}
          </section>
        );
      })()}
      </div>
      )}

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        {canOrders && (
        <section className="panel overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-4 py-3"><h2 className="text-[15px] font-semibold tracking-tight">Recent orders</h2><Link href="/admin/crm#orders" className="text-[13px] font-semibold text-accent-deep hover:underline">View all</Link></div>
          {recentOrders.length ? (
            <ul className="divide-y divide-line px-4">
              {recentOrders.map((o) => (
                <li key={o.id} className="flex flex-wrap items-center gap-x-2.5 gap-y-1 py-2.5 text-sm">
                  <span className="min-w-0">
                    <Link href={`/admin/clients/${o.user.id}`} className="font-semibold text-accent-deep hover:underline">{o.user.name}</Link>
                    <span className="block truncate text-xs text-ink-soft" title={o.user.email}>{o.user.email}</span>
                  </span>
                  <span className="min-w-0 text-ink-soft">{o.itemName}</span>
                  <span className="ml-auto flex items-center gap-2">
                    <span className="font-semibold tabular-nums">{rupees(o.amountPaise)}</span>
                    {o.testMode && <Badge tone="pending">Test — no payment taken</Badge>}<Badge tone={o.status === "PAID" && !o.testMode ? "active" : "pending"}>{o.testMode && o.status === "PAID" ? "Test order" : label(ORDER_LABEL, o.status)}</Badge>
                  </span>
                </li>
              ))}
            </ul>
          ) : <p className="px-4 py-5 text-sm text-ink-soft">No orders yet.</p>}
        </section>
        )}
        {canLeads && (
        <section className="panel overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-4 py-3"><h2 className="text-[15px] font-semibold tracking-tight">Recent leads</h2><Link href="/admin/crm#leads" className="text-[13px] font-semibold text-accent-deep hover:underline">View all</Link></div>
          {recentLeads.length ? (
            <ul className="divide-y divide-line px-4">
              {recentLeads.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center gap-x-2.5 gap-y-1 py-3 text-sm">
                  {l.userId ? <Link href={`/admin/clients/${l.userId}`} className="font-semibold text-accent-deep hover:underline">{l.name}</Link> : <Link href="/admin/crm#leads" className="font-medium hover:underline">{l.name}</Link>}
                  <Badge>{l.interest}</Badge>
                  <span className="min-w-0 truncate text-ink-soft" title={`${l.business} · ${l.email}`}>{l.business} · {l.email}</span>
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
