import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Users, Wallet, ShoppingBag, ContactRound } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { isActive, label, ORDER_LABEL, TASK_LABEL } from "@/lib/status";
import {
  razorpayConfigured, emailConfigured, aiCopyConfigured, registrarConfigured, whatsappConfigured, testPaymentsAllowed,
} from "@/lib/integrations";
import { Badge, buttonVariants, MetaLabel } from "@/components/ui";
import {
  paidTotal, paidMrrPaise, isPaidSub,
  serviceLabel, interestLabel, assigneeLabel, eventLabel,
} from "@/lib/revenue";
import { fmtIstDate, fmtIstDateTime, istDayStart } from "@/lib/report-period";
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
  // Visible-record counting (pattern-round audit fix): every queue
  // and KPI count here counts the same records the destination
  // screens show, RBAC-gated per queue — the Action Centre total
  // equals the bell/sidebar total in admin/layout.tsx, and neither
  // can say "all clear" above a full CRM or delivery board. Money
  // counts paid, non-test-mode orders only (the Analytics basis);
  // test-mode payments are never revenue. Record classification
  // stays internal and never labels a record on screen.
  const [
    leadRows, orderRows, subs, siteRows, clientRows, ticketRows, recentOrdersRaw,
    domainRows, followUpRows, deadJobs, queuedJobs, taskRows, recentAuditRaw, deliverableRows,
  ] = await Promise.all([
    db.lead.findMany({ orderBy: { createdAt: "desc" }, select: { id: true, userId: true, name: true, email: true, business: true, interest: true, status: true, idemKey: true, followUpAt: true, createdAt: true } }),
    db.order.findMany({ where: { OR: [{ createdAt: { gte: d60 } }, { status: "PENDING_PAYMENT" }] }, select: { status: true, testMode: true, amountPaise: true, createdAt: true, paymentRef: true, idemKey: true, user: { select: { email: true } } } }),
    db.subscription.findMany({ include: { plan: { select: { name: true, slug: true, monthlyPaise: true, yearlyPaise: true } }, user: { select: { id: true, name: true, email: true } }, order: { select: { status: true, testMode: true, paymentRef: true, idemKey: true } } } }),
    db.site.findMany({ select: { status: true, user: { select: { email: true } } } }),
    db.user.findMany({ where: { role: "CLIENT" }, select: { email: true, createdAt: true } }),
    db.supportTicket.findMany({ where: { status: { not: "RESOLVED" } }, select: { status: true, idemKey: true, subject: true, user: { select: { email: true } } } }),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 5, include: { user: { select: { id: true, name: true, email: true } } } }),
    db.domain.findMany({ where: { status: { in: ["PENDING_DNS", "PENDING_REGISTRATION"] } }, select: { host: true, user: { select: { email: true } } } }),
    db.lead.findMany({ where: { followUpAt: { lte: now }, status: { notIn: ["CONVERTED", "LOST"] } }, select: { email: true, idemKey: true, name: true, business: true } }),
    db.job.count({ where: { status: "DEAD" } }),
    db.job.count({ where: { status: { in: ["QUEUED", "RUNNING"] } } }),
    db.serviceTask.findMany({ where: { status: { not: "LIVE" } }, orderBy: [{ dueAt: "asc" }, { updatedAt: "desc" }], include: { user: { select: { id: true, name: true, email: true } } } }),
    db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 40 }),
    db.serviceDeliverable.findMany({ where: { status: { in: ["QUEUED", "IN_PROGRESS", "CHANGES_REQUESTED"] } }, select: { status: true, title: true, user: { select: { email: true } } } }),
  ]);
  const shownLeads = leadRows;
  const inWin = <T extends { createdAt: Date }>(rows: T[], from: Date, to?: Date) =>
    rows.filter((r) => r.createdAt >= from && (!to || r.createdAt < to));
  let leads7 = inWin(shownLeads, d7).length;
  let leads30 = inWin(shownLeads, d30).length;
  let leadsPrev7 = inWin(shownLeads, d14, d7).length;
  let newLeads = shownLeads.filter((l) => l.status === "NEW").length;
  // Duplicate NEW leads (same email) — warn, never silently merge.
  const newLeadEmails = shownLeads.filter((l) => l.status === "NEW").map((l) => l.email.trim().toLowerCase());
  const duplicateNewLeads = newLeadEmails.length - new Set(newLeadEmails).size;
  let recentLeads = leadRows.slice(0, 5);
  let followUpsDue = followUpRows.length;
  let leadStages = ["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL", "CONVERTED", "LOST"].map((status) => ({
    status, _count: { status: shownLeads.filter((l) => l.status === status).length },
  }));
  const shownOrders = orderRows;
  let orders30 = inWin(shownOrders, d30).length;
  let ordersPrev30 = inWin(shownOrders, d60, d30).length;
  let pendingOrders = shownOrders.filter((o) => o.status === "PENDING_PAYMENT").length;
  let paidOrders = orderRows.filter((o) => o.status === "PAID" && o.createdAt >= d30);
  let paidPrev30 = orderRows.filter((o) => o.status === "PAID" && o.createdAt >= d60 && o.createdAt < d30);
  let trendOrders = orderRows.filter((o) => o.status === "PAID" && o.createdAt >= d14);
  let trendLeads = inWin(shownLeads, d14);
  let clients = clientRows.length;
  let clients30 = inWin(clientRows, d30).length;
  let sitesPublished = siteRows.filter((x) => x.status === "PUBLISHED").length;
  let sitesTotal = siteRows.length;
  let openTickets = ticketRows.length;
  let domainsPending = domainRows.length;
  // Delivery has TWO different entities — never mix their counts:
  // open deliverables (work items: QUEUED/IN_PROGRESS/CHANGES_REQUESTED,
  // the Action Centre number) vs open service tasks (per-service setup
  // rows not yet LIVE, the queue list + delivery board task columns).
  let deliveryOpen = deliverableRows.length;
  let todayTasks = taskRows.slice(0, 6);
  const openTasks = taskRows.length;
  let recentAudit = recentAuditRaw;
  let recentOrders = recentOrdersRaw;
  let deadJobsCount = deadJobs;
  let queuedJobsCount = queuedJobs;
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
  if (!canAudit) { deadJobsCount = 0; queuedJobsCount = 0; recentAudit = []; }
  // Recent activity = work, not sign-in spam (user video 2026-12-20):
  // successful logins stay in the full Audit Log screen; here they hid
  // every real event. Failed sign-ins remain visible. Consecutive
  // repeats of the same action by the same actor collapse to one row.
  recentAudit = recentAudit
    .filter((a) => !/^login/.test(a.action))
    .filter((a, i, rows) => i === 0 || rows[i - 1].action !== a.action || rows[i - 1].actor !== a.actor)
    .slice(0, 6);
  if (!canLeads) { trendLeads = []; leadStages = []; } if (!canMoney) trendOrders = [];
  if (!canMoney) { paidOrders = []; paidPrev30 = []; }
  if (!canOrders) { orders30 = 0; pendingOrders = 0; ordersPrev30 = 0; recentOrders = []; }
  if (!canClients) { clients = 0; clients30 = 0; sitesPublished = 0; sitesTotal = 0; }
  if (!canSupport) openTickets = 0;
  if (!canDomains) domainsPending = 0;
  const canDelivery = can(admin.role, "delivery:view");
  if (!canDelivery) { todayTasks = []; deliveryOpen = 0; }
  const activeSubs = canClients ? subs.filter((s) => isActive(s, now)) : [];
  // MRR counts subscriptions activated by a paid, non-test-mode
  // order — test payments activate the service but are not revenue.
  const mrr = paidMrrPaise(activeSubs);
  const paidSubs = activeSubs.filter(isPaidSub).length;
  const expiring = [...new Set((canClients ? subs : []).filter((s) => s.status === "ACTIVE" && s.currentPeriodEnd > now && s.currentPeriodEnd <= in7).map((s) => s.userId))];
  const revenue30 = paidTotal(paidOrders);
  const temporaryDb = (process.env.DATABASE_URL ?? "").startsWith("file:/tmp/");
  const integrations: [string, boolean, string][] = [
    ["Payments (Razorpay)", razorpayConfigured(), "Checkout runs without a gateway until payment keys are connected."],
    ["Checkout without payment", testPaymentsAllowed(), "One-click start is off; orders wait for the team to confirm payment."],
    ["Email (Resend)", emailConfigured(), "Password reset and notifications wait for the email provider."],
    ["AI copy", aiCopyConfigured(), "Builder drafts use template copy until an AI key is connected."],
    ["Domain registrar", registrarConfigured(), "Domain choices are saved; the team registers them in the client's name."],
    ["WhatsApp BSP", whatsappConfigured(), "WhatsApp service is delivered by the team until a WABA number is connected."],
  ];
  const revenuePrev30 = paidTotal(paidPrev30);
  // Honest period-over-period delta; null when there is no prior-period
  // baseline to compare against (never invent a percentage).
  const delta = (cur: number, prev: number, period: string, fmt: (n: number) => string = String): { text: string; up: boolean } | null => {
    if (prev === 0) return cur > 0 ? { text: `+${fmt(cur)} vs ${fmt(0)} prior ${period}`, up: true } : null;
    const pct = Math.round(((cur - prev) / prev) * 100);
    const diff = cur - prev;
    return { text: `${pct > 0 ? "+" : ""}${pct}% (${diff >= 0 ? "+" : "−"}${fmt(Math.abs(diff))}) vs prior ${period}`, up: pct >= 0 };
  };
  // Four KPI cards max (morning 5-second test). Orders and Revenue
  // share one card: roles without analytics:view see the Orders card
  // instead, so no revenue figure ever reaches them.
  const stats: { title: string; value: string; sub: string; href: string; delta: { text: string; up: boolean } | null }[] = [
    { title: "Leads · 7d", href: "/admin/crm#leads", value: String(leads7), sub: leads30 === 0 ? "No leads yet — new enquiries land here" : `${leads30} in 30 days · ${newLeads} new awaiting first contact`, delta: delta(leads7, leadsPrev7, "7 days") },
    canMoney
      ? { title: "Revenue · 30d", href: "/admin/analytics", value: rupees(revenue30), sub: revenue30 === 0 ? `No revenue yet · ${pendingOrders} pending payment (all time)` : `${orders30} orders in 30 days · ${pendingOrders} pending payment (all time)`, delta: delta(revenue30, revenuePrev30, "30 days", rupees) }
      : { title: "Orders · 30d", href: "/admin/crm#orders", value: String(orders30), sub: orders30 === 0 ? `No orders yet · ${pendingOrders} pending payment (all time)` : `${pendingOrders} pending payment (all time)`, delta: delta(orders30, ordersPrev30, "30 days") },
    { title: "MRR", href: "/admin/analytics", value: rupees(Math.round(mrr / 100) * 100),
      sub: paidSubs === 0 ? "No paid plans yet" : `${paidSubs} paid plan${paidSubs === 1 ? "" : "s"}`,
      delta: null },
    { title: "Clients", href: "/admin/clients", value: String(clients), sub: clients === 0 ? "No clients yet" : `${sitesPublished} published of ${sitesTotal} websites`, delta: clients30 > 0 ? { text: `+${clients30} in 30 days`, up: true } : null },
  ];
  // Control-room queues: every count is a work queue with a door
  // into the screen where the work is done, counting the records
  // that screen shows. Attention total = sum of exactly these
  // queue counts; the bell/sidebar (admin/layout.tsx) sums the
  // same queues — one definition, two renderings.
  const connected = integrations.filter(([, on]) => on).length;
  const queues: { label: string; count: number; note: string; href: string; action: string }[] = [
    ...(canLeads ? [{ label: "New leads", count: newLeads, note: `Waiting for first contact${duplicateNewLeads > 0 ? ` · ${duplicateNewLeads} duplicate email${duplicateNewLeads === 1 ? "" : "s"} — check before contacting twice` : ""}`, href: "/admin/crm?ls=NEW#leads", action: "View leads" }] : []),
    ...(canOrders ? [{ label: "Unpaid orders", count: pendingOrders, note: "Orders awaiting payment", href: "/admin/crm?os=PENDING_PAYMENT#orders", action: "View orders" }] : []),
    ...(canSupport ? [{ label: "Tickets", count: openTickets, note: "Open + replied, not resolved", href: "/admin/support", action: "Support queue" }] : []),
    ...(canDomains ? [{ label: "Domains", count: domainsPending, note: "DNS or registration in progress", href: "/admin/crm?tab=domains&ds=pending#domains", action: "View domains" }] : []),
    ...(canLeads ? [{ label: "Follow-ups", count: followUpsDue, note: "Lead follow-ups due or overdue", href: "/admin/crm?view=overdue#leads", action: "View follow-ups" }] : []),
    ...(canAudit ? [{ label: "Failed jobs", count: deadJobsCount, note: `${queuedJobsCount} queued/running background jobs`, href: "/admin/audit", action: "Check health" }] : []),
    ...(canClients ? [{ label: "Expiring", count: expiring.length, note: "Plans ending this week", href: "/admin/clients?f=expiring", action: "View clients" }] : []),
    ...(canDelivery ? [{ label: "Deliverables", count: deliveryOpen, note: "Work items queued, in progress or changes requested", href: "/admin/delivery", action: "Delivery board" }] : []),
  ];
  // Zero-tile density (M4 critic P2): queues needing work stay as
  // tiles; clear (zero) queues collapse behind one expand instead
  // of 8 zero tiles filling the first phone viewport. Same counts,
  // same doors — presentation only.
  const activeQueues = queues.filter((q) => q.count > 0);
  const clearQueues = queues.filter((q) => q.count === 0);
  const queueTiles = (list: typeof queues) => (
    <ul className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-4 xl:grid-cols-8">
      {list.map((q) => (
        <li key={q.label}>
          <Link href={q.href} className="admin-action group flex h-full min-h-11 items-center gap-1.5 px-3 py-2.5">
            <span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${q.count > 0 ? "bg-warn" : "bg-line-strong"}`} />
            <span className={`text-body leading-none font-semibold tracking-tight tabular-nums ${q.count === 0 ? "text-ink-faint" : ""}`}>{q.count}</span>
            <span className="min-w-0 flex-1 text-micro leading-tight font-medium break-words">{q.label}</span>
            <ArrowRight size={14} aria-hidden className="shrink-0 text-ink-faint transition-transform group-hover:translate-x-0.5" />
          </Link>
        </li>
      ))}
    </ul>
  );
  const istDay = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  // Last 14 IST calendar days INCLUDING today (IST), oldest first.
  const todayIstStart = istDayStart(now);
  const dayDates = Array.from({ length: 14 }, (_, i) => new Date(todayIstStart.getTime() - (13 - i) * 86400000));
  const days = dayDates.map((d) => istDay(d));
  const leadByDay = days.map((d) => trendLeads.filter((l) => istDay(l.createdAt) === d).length);
  const revByDay = days.map((d) => trendOrders.filter((o) => !o.testMode && istDay(o.createdAt) === d).reduce((a, o) => a + o.amountPaise, 0));
  const maxLead = Math.max(1, ...leadByDay), maxRev = Math.max(1, ...revByDay);
  return (
    <div className="rise">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 pb-1">
        <div className="min-w-0">
          <h1 className="display-md">Overview</h1>
          <p className="mt-0.5 text-note text-ink-soft">
            Welcome back{admin.name ? `, ${admin.name.split(" ")[0]}` : ""}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <p className="inline-flex rounded-full border border-line bg-surface px-2.5 py-1 text-xs font-medium text-ink-soft tabular-nums">
            {now.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })} · {queues.reduce((a, q) => a + q.count, 0) === 0 ? "all queues clear" : `${queues.reduce((a, q) => a + q.count, 0)} need attention`}
          </p>
          {can(admin.role, "leads:create") && (
            <Link href="/admin/crm?tab=leads&add=1#leads" className={buttonVariants({ size: "sm" })}>+ New lead</Link>
          )}
          {(canLeads || canOrders || canDomains) && (
            <Link href="/admin/crm" className={buttonVariants({ variant: "outline", size: "sm" })}>Open CRM</Link>
          )}
        </div>
      </div>
            <section aria-label="Today's work queues" className="panel mt-3 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-0.5 border-b border-line px-4 py-3">
          <h2 className="text-body font-semibold tracking-tight">Action Centre</h2>
          <p className="text-xs text-ink-soft tabular-nums">
            {canSettings ? (
              <Link href="/admin/settings#connections" className="font-semibold text-accent-deep hover:underline">{connected} of {integrations.length} tools connected</Link>
            ) : <>{connected} of {integrations.length} tools connected</>}
          </p>
        </div>
        {/* Max 4 columns: at 1440 the admin column is ~945px, so 7-up
            left each label ~35px and words broke mid-word (Pend/ing).
            Overlapping -1px borders draw dividers at any column count
            without a grey empty cell when the last row is short. */}
        {activeQueues.length > 0 && queueTiles(activeQueues)}
        {clearQueues.length > 0 && (
          <details className={activeQueues.length > 0 ? "border-t border-line" : ""}>
            <summary className="flex min-h-11 cursor-pointer items-center px-3.5 text-note font-medium text-ink-soft">
              {activeQueues.length === 0
                ? `All ${clearQueues.length} queues clear — no work waiting. Show queues`
                : `${clearQueues.length} clear queue${clearQueues.length === 1 ? "" : "s"} at zero — show`}
            </summary>
            {queueTiles(clearQueues)}
          </details>
        )}
      </section>
      {(() => {
        // KPI cards the role may see; grid columns follow the visible
        // count so a scoped role never gets a half-empty panel.
        const visibleStats = stats
          .filter((st) => canMoney || !/Revenue|MRR/.test(st.title))
          .filter((st) => canLeads || !st.title.startsWith("Leads"))
          .filter((st) => canOrders || !st.title.startsWith("Orders"))
          .filter((st) => canClients || !st.title.startsWith("Clients"));
        if (!visibleStats.length) return null;
        const cols = visibleStats.length === 4 ? "lg:grid-cols-4"
          : visibleStats.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-2";
        const kpiIcon = (t: string) => t.startsWith("Leads") ? Users : t.startsWith("Orders") ? ShoppingBag : t.startsWith("Clients") ? ContactRound : Wallet;
        return (
      <ul className={`mt-3 grid grid-cols-2 gap-3 ${cols}`}>
        {visibleStats.map(({ title, value, sub, href, delta: d }, i) => (
          <li key={title} className="contents">
          <Link href={href} className={`admin-kpi group block cursor-pointer px-4 py-3.5 ${i === visibleStats.length - 1 && visibleStats.length % 2 === 1 ? "max-lg:col-span-2" : ""}  focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none`}>
            <span className="flex items-center gap-2">
              <span className="admin-icon-chip !h-7 !w-7 !rounded-lg">{(() => { const I = kpiIcon(title); return <I size={15} aria-hidden />; })()}</span>
              <MetaLabel className="min-w-0 flex-1 !text-micro leading-tight break-words !tracking-[.05em] text-ink-soft">{title}</MetaLabel>
              <ArrowUpRight size={14} aria-hidden className="hidden shrink-0 text-ink-faint transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent-deep sm:block" />
            </span>
            <span className={`mt-1.5 block text-display-sm leading-none font-semibold tracking-tight tabular-nums ${value === "0" || value === "\u20B90" ? "text-ink-soft" : ""}`}>{value}</span>
            <span className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-micro leading-snug text-ink-soft tabular-nums">
              {d && (
                <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-micro leading-none font-semibold ${d.up ? "bg-success-soft text-success" : "bg-danger-soft text-danger"}`}>
                  {d.up ? <ArrowUpRight size={11} aria-hidden /> : <ArrowDownRight size={11} aria-hidden />}{d.text}
                </span>
              )}
              <span>{sub}</span>
            </span>
          </Link>
          </li>
        ))}
      </ul>
        );
      })()}
      {/* Trends behind one expand (founder premium-feel order): the
          summary carries the 14-day totals, detail opens on tap.
          Action Centre, KPIs and Delivery Queue stay visible. */}
      {(canLeads || canMoney) && (
      <details className="panel group mt-3 overflow-hidden">
        <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-x-3 gap-y-0.5 px-4 py-3">
          <span className="text-body font-semibold tracking-tight">Trends</span>
          <span className="text-xs text-ink-soft tabular-nums">
            Last 14 days{canLeads && ` · ${leadByDay.reduce((a, b) => a + b, 0)} leads`}{canMoney && ` · ${rupees(revByDay.reduce((a, b) => a + b, 0))} revenue`}
          </span>
          <span className="ml-auto text-note font-semibold text-accent-deep group-open:hidden">Show</span>
          <span className="ml-auto hidden text-note font-semibold text-accent-deep group-open:inline">Hide</span>
        </summary>
      <div className={`grid items-start gap-4 border-t border-line p-4 ${canLeads && canMoney ? "lg:grid-cols-[1.55fr_1fr]" : ""}`}>
      {(canLeads || canMoney) && (
      <section aria-label="14 day trend" className="min-w-0">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-body font-semibold">{canLeads && canMoney ? "Leads & revenue" : canLeads ? "Leads" : "Revenue"}</h2>
          <p className="text-xs text-ink-soft">
            {canLeads && <span className="inline-flex items-center gap-1.5 font-semibold text-accent-deep"><span aria-hidden className="h-2.5 w-2.5 rounded-full bg-accent" />Leads</span>}
            {canLeads && canMoney && " · "}
            {canMoney && <span className="inline-flex items-center gap-1.5 font-semibold text-ink-soft"><span aria-hidden className="h-2.5 w-2.5 rounded-full border-2 border-accent bg-surface" />Revenue</span>}
          </p>
        </div>
        {/* Aesthetic trend chart (reference dashboards): soft plot
            panel, horizontal gridlines, rounded gradient lead bars on
            light tracks, revenue as a smooth line with dots. Zero
            data stays honest — flat line on the baseline + note,
            never fake bumps. Each series scales to its own max. */}
        {(() => {
          const W = 560, H = 150, padX = 18, padTop = 14, padBot = 8;
          const x = (i: number) => padX + (i / 13) * (W - padX * 2);
          const yRev = (v: number) => H - padBot - (v / maxRev) * (H - padTop - padBot);
          const pts = revByDay.map((v, i) => [x(i), yRev(v)] as const);
          const line = pts.map(([px, py], i) => {
            if (i === 0) return `M ${px} ${py}`;
            const [qx, qy] = pts[i - 1]; const mx = (qx + px) / 2;
            return `C ${mx} ${qy}, ${mx} ${py}, ${px} ${py}`;
          }).join(" ");
          const allZero = leadByDay.every((v) => !v) && revByDay.every((v) => !v);
          return (
        <div className="relative mt-2.5 rounded-xl border border-line bg-gradient-to-b from-accent-soft/50 to-surface px-2 pt-2 pb-1">
          <div role="img" aria-label={[canLeads ? `Leads per day: ${leadByDay.join(", ")}` : "", canMoney ? `Revenue paise per day: ${revByDay.join(", ")}` : ""].filter(Boolean).join(". ")}>
          <svg viewBox={`0 0 ${W} ${H}`} className={`block w-full ${allZero ? "h-24" : "h-32"}`} preserveAspectRatio="none" aria-hidden>
            <defs>
              <linearGradient id="leadBar" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-accent)" /><stop offset="100%" stopColor="var(--color-accent-deep)" />
              </linearGradient>
              <linearGradient id="revArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.16" /><stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[0.25, 0.5, 0.75, 1].map((f) => (
              <line key={f} x1={padX} x2={W - padX} y1={H - padBot - f * (H - padTop - padBot)} y2={H - padBot - f * (H - padTop - padBot)} stroke="var(--color-line)" strokeDasharray="3 5" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            ))}
            {canLeads && days.map((d, i) => {
              const bw = 13, bh = leadByDay[i] ? Math.max(10, (leadByDay[i] / maxLead) * (H - padTop - padBot)) : 0;
              return (
                <g key={d}>
                  <rect x={x(i) - bw / 2} y={padTop} width={bw} height={H - padTop - padBot} rx={bw / 2} fill="var(--color-paper-deep)" opacity={allZero ? "0.18" : "0.65"} />
                  {bh > 0 && <rect x={x(i) - bw / 2} y={H - padBot - bh} width={bw} height={bh} rx={bw / 2} fill="url(#leadBar)" />}
                  {leadByDay[i] > 0 && <text x={x(i)} y={H - padBot - bh - 5} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--color-accent-deep)">{leadByDay[i]}</text>}
                </g>
              );
            })}
            {canMoney && <>
              <path d={`${line} L ${x(13)} ${H - padBot} L ${x(0)} ${H - padBot} Z`} fill="url(#revArea)" />
              <path d={line} fill="none" stroke="var(--color-ink)" strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              {pts.map(([px, py], i) => revByDay[i] > 0 ? (
                <circle key={i} cx={px} cy={py} r="4" fill="var(--color-surface)" stroke="var(--color-ink)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
              ) : null)}
            </>}
            <line x1={padX} x2={W - padX} y1={H - padBot} y2={H - padBot} stroke="var(--color-line-strong)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          </svg>
          <div className="flex" aria-hidden>
            {days.map((d, i) => (
              <span key={d} className={`min-w-0 flex-1 text-center text-micro leading-5 tabular-nums ${i === 13 ? "font-bold text-accent-deep" : "text-ink-faint"}`}>{i === 13 ? "today" : i % 2 === 0 ? d.slice(8) : ""}</span>
            ))}
          </div>
          </div>
          {allZero && <p className="pointer-events-none absolute inset-x-4 top-8 mx-auto max-w-sm rounded-full border border-line bg-surface/90 px-3 py-1.5 text-center text-note font-medium text-ink-soft">No leads or revenue in these 14 days yet</p>}
          <div className="absolute inset-0 flex px-2" aria-hidden>
            {days.map((d, i) => <span key={d} className="min-w-0 flex-1 rounded-lg transition-colors hover:bg-accent-soft/40" title={`${fmtIstDate(dayDates[i])} IST${i === 13 ? " (today)" : ""}${canLeads ? ` · ${leadByDay[i]} leads` : ""}${canMoney ? ` · ${rupees(revByDay[i])} revenue` : ""}`} />)}
          </div>
        </div>
          );
        })()}
      </section>
      )}
      {canLeads && (() => {
        const stage = (k: string) => leadStages.find((x) => x.status === k)?._count.status ?? 0;
        const rows: [string, number][] = [["New leads", stage("NEW")], ["Contacted", stage("CONTACTED")], ["Qualified", stage("QUALIFIED")], ["Proposal", stage("PROPOSAL")], ["Converted", stage("CONVERTED")], ["Lost", stage("LOST")]];
        const total = rows.reduce((a, [, n]) => a + n, 0);
        return (
          <section aria-label="Leads by stage" className="min-w-0">
            <div className="flex items-center justify-between gap-2"><h2 className="text-body font-semibold tracking-tight">Leads by stage</h2><Link href="/admin/crm#leads" className="text-note font-semibold text-accent-deep hover:underline">View all</Link></div>
            {!total ? (
              <p className="mt-2.5 rounded-xl border border-dashed border-line-strong px-3 py-3 text-center text-note text-ink-soft">
                No leads yet.{" "}
                <Link href="/admin/crm#leads" className="font-semibold text-accent-deep hover:underline">Open CRM leads</Link>
              </p>
            ) : (<>
            <ul className="mt-2.5 space-y-1">{rows.map(([label2, n], i) => {
              const lost = label2 === "Lost";
              const pct = total ? Math.round((n / total) * 100) : 0;
              const w = total ? (n / total) * 100 : 0; // bar length = the % beside it
              return (
              <li key={label2} className="flex min-h-6 items-center gap-2.5 text-note">
                <span className="w-20 shrink-0 font-medium">{label2}</span>
                <span className="w-8 shrink-0 text-right font-bold tabular-nums">{n}</span>
                <span aria-hidden className="h-4 min-w-0 flex-1 overflow-hidden rounded-lg bg-paper-deep/70">
                  <span className="block h-full rounded-lg" style={{ width: `${w}%`, background: lost ? "var(--color-danger)" : `color-mix(in srgb, var(--color-accent) ${100 - i * 12}%, var(--color-surface))`, opacity: lost ? 0.45 : 1 }} />
                </span>
                <span className="w-10 shrink-0 text-right text-ink-soft tabular-nums">{pct}%</span>
              </li>);})}</ul>
            </>)}
          </section>
        );
      })()}
      </div>
      </details>
      )}
      {canDelivery && (
        <section className="panel mt-3 overflow-hidden">
          <div className="border-b border-line px-4 py-3">
            <div className="flex items-center justify-between gap-2"><h2 className="text-body font-semibold">Delivery Queue</h2><Link href="/admin/delivery" className="text-note font-semibold text-accent-deep hover:underline">Open board</Link></div>
            <p className="mt-0.5 text-xs text-ink-soft tabular-nums" title="Service tasks and deliverables are different records, so the two numbers need not match.">
              {openTasks} open tasks · {deliveryOpen} deliverables
            </p>
          </div>
          {todayTasks.length ? <ul className="grid gap-x-6 px-4 lg:grid-cols-2">{todayTasks.map((t) => <li key={t.id} className="flex min-w-0 flex-wrap gap-x-2 py-1.5 text-note break-words"><Link className="font-semibold text-accent-deep hover:underline" href={`/admin/clients/${t.user.id}`}>{t.user.name}</Link><span>{serviceLabel(t.service)} · {label(TASK_LABEL, t.status)}</span><span className="ml-auto text-xs text-ink-soft">{t.dueAt ? `Due ${fmtIstDate(t.dueAt)} IST` : "No due date"}{t.assignee ? ` · ${assigneeLabel(t.assignee)}` : " · Unassigned"}</span></li>)}</ul> : <p className="px-4 py-3.5 text-note text-ink-soft">No delivery work is waiting.</p>}
        </section>
      )}
      <div className="mt-3 grid items-start gap-3 lg:grid-cols-2 xl:grid-cols-3">
        {canOrders && (
        <section className="panel overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-4 py-3"><h2 className="text-body font-semibold tracking-tight">Recent orders</h2><Link href="/admin/crm#orders" className="text-note font-semibold text-accent-deep hover:underline">View all</Link></div>
          {recentOrders.length ? (<>
            <ul className="divide-y divide-line px-4">
              {recentOrders.map((o) => (
                <li key={o.id} className="flex flex-wrap items-center gap-x-2 gap-y-0.5 py-1.5 text-note">
                  <span className="min-w-0">
                    <Link href={`/admin/clients/${o.user.id}`} className="font-semibold text-accent-deep hover:underline">{o.user.name}</Link>
                    <span className="block text-xs break-all text-ink-soft">{o.user.email}</span>
                  </span>
                  <span className="min-w-0 text-ink-soft">{o.itemName}</span>
                  <span className="text-xs text-ink-faint tabular-nums">{fmtIstDateTime(o.createdAt)} IST</span>
                  <span className="ml-auto flex items-center gap-2">
                    <span className="font-semibold tabular-nums">{rupees(o.amountPaise)}</span>
                    <Badge tone={o.status === "PAID" ? "active" : "pending"}>{label(ORDER_LABEL, o.status)}</Badge>
                  </span>
                </li>
              ))}
            </ul>
          </>) : <p className="px-4 py-5 text-note text-ink-soft">No orders yet.</p>}
        </section>
        )}
        {canLeads && (
        <section className="panel overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-4 py-3"><h2 className="text-body font-semibold tracking-tight">Recent leads</h2><Link href="/admin/crm#leads" className="text-note font-semibold text-accent-deep hover:underline">View all</Link></div>
          {recentLeads.length ? (<>
            <ul className="divide-y divide-line px-4">
              {recentLeads.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center gap-x-2 gap-y-0.5 py-1.5 text-note">
                  {l.userId ? <Link href={`/admin/clients/${l.userId}`} className="font-semibold text-accent-deep hover:underline">{l.name}</Link> : <Link href="/admin/crm#leads" className="font-medium hover:underline">{l.name}</Link>}
                  <Badge>{interestLabel(l.interest)}</Badge>
                  <span className="min-w-0 break-words text-ink-soft [overflow-wrap:anywhere]">{l.business} · {l.email}</span>
                  <span className="ml-auto text-xs text-ink-faint tabular-nums">{fmtIstDateTime(l.createdAt)} IST</span>
                </li>
              ))}
            </ul>
          </>) : <p className="px-4 py-5 text-note text-ink-soft">No leads yet.</p>}
          {duplicateNewLeads > 0 && (
            <p className="border-t border-line px-4 py-2.5 text-xs leading-relaxed text-warn">
              {duplicateNewLeads} duplicate new lead{duplicateNewLeads === 1 ? "" : "s"} (same email) — check in CRM before contacting twice.
            </p>
          )}
        </section>
        )}
        {canAudit && (
        <section className="panel overflow-hidden"><div className="flex items-center justify-between border-b border-line px-4 py-3"><h2 className="text-body font-semibold">Recent activity</h2><Link href="/admin/audit" className="text-note font-semibold text-accent-deep hover:underline">View all</Link></div>
          {recentAudit.length ? (<>
            <ul className="divide-y divide-line px-4">{recentAudit.map((a) => <li key={a.id} className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 py-1.5 text-note break-words"><span className="font-medium">{eventLabel(a.action)}</span><span className="text-ink-soft">{assigneeLabel(a.actor)}</span><span className="ml-auto text-xs text-ink-soft tabular-nums">{fmtIstDateTime(a.createdAt)} IST</span></li>)}</ul>
          </>) : <p className="px-4 py-5 text-note text-ink-soft">No activity yet.</p>}
        </section>
        )}
      </div>
    </div>
  );
}
