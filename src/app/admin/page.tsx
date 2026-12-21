import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Users, Wallet, ShoppingBag, ContactRound, ShieldAlert } from "lucide-react";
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
  mrrPaise, demoMrrPaise, isRealPaidSub, isDemoPaidSub, isRealPaid, isDemoPaid,
  realPaidTotal, demoPaidTotal, classifyEmail, classifyLead, classifyOrder,
  partitionByClass, serviceLabel, interestLabel, assigneeLabel, eventLabel,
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
  // ONE classification (doc 149, lib/revenue.ts): operational counts
  // on this page are REAL records only. Demo (seeded demo.*@example.com
  // / demo-seed-*) and test/QA (reserved-domain accounts, test-mode
  // payments, TEST leads) are excluded from every attention/queue/KPI
  // count and labelled as excluded where they exist. Rows are fetched
  // with minimal fields and partitioned in JS so real+demo+test always
  // equals the total; Prisma `NOT: { OR: … }` over nullable markers
  // silently dropped NULL rows and made counts disagree.
  // The nav badge in admin/layout.tsx adopts this same partition
  // (doc 152), so its total equals the attention total here.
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
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { user: { select: { id: true, name: true, email: true } } } }),
    db.domain.findMany({ where: { status: { in: ["PENDING_DNS", "PENDING_REGISTRATION"] } }, select: { host: true, user: { select: { email: true } } } }),
    db.lead.findMany({ where: { followUpAt: { lte: now }, status: { notIn: ["CONVERTED", "LOST"] } }, select: { email: true, idemKey: true, name: true, business: true } }),
    db.job.count({ where: { status: "DEAD" } }),
    db.job.count({ where: { status: { in: ["QUEUED", "RUNNING"] } } }),
    db.serviceTask.findMany({ where: { status: { not: "LIVE" } }, orderBy: [{ dueAt: "asc" }, { updatedAt: "desc" }], include: { user: { select: { id: true, name: true, email: true } } } }),
    db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 40 }),
    db.serviceDeliverable.findMany({ where: { status: { in: ["QUEUED", "IN_PROGRESS", "CHANGES_REQUESTED"] } }, select: { status: true, title: true, user: { select: { email: true } } } }),
  ]);
  const leadParts = partitionByClass(leadRows, classifyLead);
  const realLeads = leadParts.real;
  const inWin = <T extends { createdAt: Date }>(rows: T[], from: Date, to?: Date) =>
    rows.filter((r) => r.createdAt >= from && (!to || r.createdAt < to));
  let leads7 = inWin(realLeads, d7).length;
  let leads30 = inWin(realLeads, d30).length;
  let leadsPrev7 = inWin(realLeads, d14, d7).length;
  let newLeads = realLeads.filter((l) => l.status === "NEW").length;
  const newLeadExcl = [...leadParts.demo, ...leadParts.test].filter((l) => l.status === "NEW").length;
  const testNewLeads = leadParts.test.filter((l) => l.status === "NEW").length;
  // Duplicate real NEW leads (same email) — warn, never silently merge.
  const newRealEmails = realLeads.filter((l) => l.status === "NEW").map((l) => l.email.trim().toLowerCase());
  const duplicateNewLeads = newRealEmails.length - new Set(newRealEmails).size;
  let recentLeads = leadRows.slice(0, 8);
  const followParts = partitionByClass(followUpRows, classifyLead);
  let followUpsDue = followParts.real.length;
  const followExcl = followParts.demo.length + followParts.test.length;
  let leadStages = ["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL", "CONVERTED", "LOST"].map((status) => ({
    status, _count: { status: realLeads.filter((l) => l.status === status).length },
  }));
  const orderParts = partitionByClass(orderRows, classifyOrder);
  const realOrders = orderParts.real;
  let orders30 = inWin(realOrders, d30).length;
  let ordersPrev30 = inWin(realOrders, d60, d30).length;
  let pendingOrders = realOrders.filter((o) => o.status === "PENDING_PAYMENT").length;
  const pendingExcl = [...orderParts.demo, ...orderParts.test].filter((o) => o.status === "PENDING_PAYMENT").length;
  let paidOrders = orderRows.filter((o) => o.status === "PAID" && o.createdAt >= d30);
  let paidPrev30 = orderRows.filter((o) => o.status === "PAID" && o.createdAt >= d60 && o.createdAt < d30);
  let trendOrders = orderRows.filter((o) => o.status === "PAID" && o.createdAt >= d14);
  let trendLeads = inWin(realLeads, d14);
  const clientParts = partitionByClass(clientRows, (c) => classifyEmail(c.email));
  let clients = clientParts.real.length;
  let clients30 = inWin(clientParts.real, d30).length;
  const clientExcl = clientParts.demo.length + clientParts.test.length;
  const siteParts = partitionByClass(siteRows, (x) => classifyEmail(x.user.email));
  let sitesPublished = siteParts.real.filter((x) => x.status === "PUBLISHED").length;
  let sitesTotal = siteParts.real.length;
  const ticketParts = partitionByClass(ticketRows, (t) =>
    (t.idemKey ?? "").startsWith("demo-seed-") || classifyEmail(t.user.email) === "demo" ? "demo"
    : classifyEmail(t.user.email) === "test" ? "test" : "real");
  let openTickets = ticketParts.real.length;
  const ticketExcl = ticketParts.demo.length + ticketParts.test.length;
  const domainParts = partitionByClass(domainRows, (d) =>
    d.host.startsWith("demo-") || classifyEmail(d.user.email) === "demo" ? "demo"
    : classifyEmail(d.user.email) === "test" ? "test" : "real");
  let domainsPending = domainParts.real.length;
  const domainExcl = domainParts.demo.length + domainParts.test.length;
  // Delivery has TWO different entities — never mix their counts:
  // open deliverables (work items: QUEUED/IN_PROGRESS/CHANGES_REQUESTED,
  // the Action Centre number) vs open service tasks (per-service setup
  // rows not yet LIVE, the queue list + delivery board task columns).
  const deliverableParts = partitionByClass(deliverableRows, (d) =>
    classifyEmail(d.user.email) === "demo" || /demo/i.test(d.title) ? "demo"
    : classifyEmail(d.user.email) === "test" ? "test" : "real");
  let deliveryOpen = deliverableParts.real.length;
  const deliveryExcl = deliverableParts.demo.length + deliverableParts.test.length;
  const taskParts = partitionByClass(taskRows, (t) => classifyEmail(t.user.email));
  let todayTasks = taskParts.real.slice(0, 6);
  const openTasksReal = taskParts.real.length;
  const taskExcl = taskParts.demo.length + taskParts.test.length;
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
    .filter((a) => !/^(login|mfa-login-ok)/.test(a.action))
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
  // MRR counts only subscriptions activated by a real payment — test
  // payments activate the service but are not revenue (docs/49).
  const mrr = mrrPaise(activeSubs);
  const realPaidSubs = activeSubs.filter(isRealPaidSub).length;
  const demoSubs = activeSubs.filter(isDemoPaidSub).length;
  const demoMrr = demoMrrPaise(activeSubs);
  const testSubs = activeSubs.length - realPaidSubs - demoSubs;
  const expiring = [...new Set((canClients ? subs : []).filter((s) => s.status === "ACTIVE" && s.currentPeriodEnd > now && s.currentPeriodEnd <= in7 && classifyEmail(s.user.email) === "real").map((s) => s.userId))];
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
    { title: "Leads (7 days)", href: "/admin/crm#leads", value: String(leads7), sub: `${leads30} real in 30 days · ${newLeads} new`, delta: delta(leads7, leadsPrev7, "7 days") },
    { title: "Orders (30 days)", href: "/admin/crm#orders", value: String(orders30), sub: `${pendingOrders} pending payment (real only)`, delta: delta(orders30, ordersPrev30, "30 days") },
    { title: "Revenue (30 days)", href: "/admin/analytics", value: rupees(revenue30), sub: `${realPaidCount30} real paid orders · test payments excluded`,
      note: demoPaidCount30 > 0 ? `Demo orders excluded: ${rupees(demoRevenue30)} (${demoPaidCount30})` : undefined,
      delta: delta(revenue30, revenuePrev30, "30 days") },
    { title: "MRR (real paid plans)", href: "/admin/analytics", value: rupees(Math.round(mrr / 100) * 100),
      sub: testSubs > 0 || demoSubs > 0
        ? `${realPaidSubs} real paid${testSubs > 0 ? ` · ${testSubs} test activation${testSubs === 1 ? "" : "s"} excluded` : ""}`
        : `${activeSubs.length} active subscriptions`,
      note: demoSubs > 0 ? `Demo plans excluded: ${rupees(Math.round(demoMrr / 100) * 100)}/mo (${demoSubs})` : undefined,
      delta: null },
    { title: "Clients (real)", href: "/admin/clients", value: String(clients), sub: `${sitesPublished} published of ${sitesTotal} real websites${clientExcl > 0 ? ` · ${clientExcl} demo/test excluded` : ""}`, delta: clients30 > 0 ? { text: `+${clients30} in 30 days`, up: true } : null },
    // No "Needs attention" stat: the Today's work queues above already
    // show those exact counts with doors — repeating them is duplicate.
  ];
  // Control-room queues: every count is a real queue with a door
  // into the screen where the work is done.
  // Attention total = sum of exactly these REAL-only queue counts.
  // The nav badge (admin/layout.tsx) sums the same partitioned
  // queues (doc 152) — one definition, two renderings.
  const connected = integrations.filter(([, on]) => on).length;
  const queues: { label: string; count: number; note: string; href: string; action: string }[] = [
    ...(canLeads ? [{ label: "New leads", count: newLeads, note: `Waiting for first contact (real only)${newLeadExcl > 0 ? ` · ${newLeadExcl} demo/test excluded` : ""}${duplicateNewLeads > 0 ? ` · ${duplicateNewLeads} duplicate email${duplicateNewLeads === 1 ? "" : "s"} — check before contacting twice` : ""}`, href: "/admin/crm?ls=NEW#leads", action: "Work leads" }] : []),
    ...(canOrders ? [{ label: "Unpaid orders", count: pendingOrders, note: `Orders awaiting payment (real only)${pendingExcl > 0 ? ` · ${pendingExcl} demo/test excluded` : ""}`, href: "/admin/crm?os=PENDING_PAYMENT#orders", action: "View orders" }] : []),
    ...(canSupport ? [{ label: "Tickets to answer", count: openTickets, note: `Open + replied, not resolved (real only)${ticketExcl > 0 ? ` · ${ticketExcl} demo/test excluded` : ""}`, href: "/admin/support", action: "Support queue" }] : []),
    ...(canDomains ? [{ label: "Domains", count: domainsPending, note: `DNS or registration in progress (real only)${domainExcl > 0 ? ` · ${domainExcl} demo/test excluded` : ""}`, href: "/admin/crm?tab=domains&ds=pending#domains", action: "View domains" }] : []),
    ...(canLeads ? [{ label: "Follow-ups", count: followUpsDue, note: `Lead follow-ups due or overdue (real only)${followExcl > 0 ? ` · ${followExcl} demo/test excluded` : ""}`, href: "/admin/crm?view=overdue#leads", action: "Work follow-ups" }] : []),
    ...(canAudit ? [{ label: "Failed jobs", count: deadJobsCount, note: `${queuedJobsCount} queued/running background jobs`, href: "/admin/audit", action: "Check health" }] : []),
    ...(canClients ? [{ label: "Expiring soon", count: expiring.length, note: "Real plans ending this week", href: "/admin/clients?f=expiring", action: "View clients" }] : []),
    ...(canDelivery ? [{ label: "Deliverables open", count: deliveryOpen, note: `Work items queued/in progress/changes requested (real only)${deliveryExcl > 0 ? ` · ${deliveryExcl} demo/test excluded` : ""}`, href: "/admin/delivery", action: "Delivery board" }] : []),
  ];
  const istDay = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  // Last 14 IST calendar days INCLUDING today (IST), oldest first.
  const todayIstStart = istDayStart(now);
  const dayDates = Array.from({ length: 14 }, (_, i) => new Date(todayIstStart.getTime() - (13 - i) * 86400000));
  const days = dayDates.map((d) => istDay(d));
  const leadByDay = days.map((d) => trendLeads.filter((l) => istDay(l.createdAt) === d).length);
  const revByDay = days.map((d) => trendOrders.filter((o) => isRealPaid(o) && istDay(o.createdAt) === d).reduce((a, o) => a + o.amountPaise, 0));
  const maxLead = Math.max(1, ...leadByDay), maxRev = Math.max(1, ...revByDay);
  return (
    <div className="rise">
      {!admin.mfaEnabledAt && admin.mfaGraceUntil && (
        <div className="mb-3 flex items-center gap-x-2.5 gap-y-1 rounded-xl border border-amber-300/60 bg-warn-soft px-3.5 py-2 text-[13px] text-ink" role="status">
          <ShieldAlert size={16} aria-hidden className="shrink-0 text-marigold" />
          <span className="min-w-0 flex-1"><strong className="font-semibold">Two-factor authentication required</strong>
          <span className="text-ink-soft"> — add an extra layer of security by {fmtIstDate(admin.mfaGraceUntil)} (IST).</span></span>
          <Link href="/admin/settings#security" className={`${buttonVariants({ size: "sm" })} shrink-0`}>Set up <ArrowRight size={14} aria-hidden /></Link>
        </div>
      )}
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 pb-1">
        <div className="min-w-0">
          <h1 className="display-md">Overview</h1>
          <p className="mt-0.5 text-[13.5px] text-ink-soft">
            Welcome back{admin.name ? `, ${admin.name.split(" ")[0]}` : ""}! Here&apos;s what&apos;s happening with AgentLuice today.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <p className="inline-flex rounded-full border border-line bg-surface px-2.5 py-1 text-xs font-medium text-ink-soft tabular-nums">
            {now.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })} · {queues.reduce((a, q) => a + q.count, 0) === 0 ? "all real queues clear" : `${queues.reduce((a, q) => a + q.count, 0)} need attention (real records only)`}
          </p>
          {can(admin.role, "leads:create") && (
            <Link href="/admin/crm#leads" className={buttonVariants({ size: "sm" })}>+ New lead</Link>
          )}
          {(canLeads || canOrders || canDomains) && (
            <Link href="/admin/crm" className={buttonVariants({ variant: "outline", size: "sm" })}>Open CRM</Link>
          )}
        </div>
      </div>
      {temporaryDb && (
        <p className="mt-2 rounded-xl border border-marigold/40 bg-marigold/10 px-3.5 py-2 text-[13px] font-medium text-marigold">
          Temporary database — data may reset. Move to production before onboarding.
        </p>
      )}
      {(() => {
        // KPI cards the role may see; grid columns follow the visible
        // count so a scoped role never gets a half-empty panel.
        const visibleStats = stats
          .filter((st) => canMoney || !/Revenue|MRR/.test(st.title))
          .filter((st) => canLeads || !st.title.startsWith("Leads"))
          .filter((st) => canOrders || !st.title.startsWith("Orders"))
          .filter((st) => canClients || !st.title.startsWith("Clients"));
        if (!visibleStats.length) return null;
        const cols = visibleStats.length >= 5 ? "lg:grid-cols-3 xl:grid-cols-5"
          : visibleStats.length === 4 ? "lg:grid-cols-4"
          : visibleStats.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-2";
        const kpiIcon = (t: string) => t.startsWith("Leads") ? Users : t.startsWith("Orders") ? ShoppingBag : t.startsWith("Clients") ? ContactRound : Wallet;
        return (
      <dl className={`mt-3 grid grid-cols-2 gap-3 ${cols}`}>
        {visibleStats.map(({ title, value, sub, note, href, delta: d }, i) => (
          <Link key={title} href={href} aria-label={`${title}: ${value}. Open.`} className={`admin-kpi group block cursor-pointer px-4 py-3.5 ${i === visibleStats.length - 1 && visibleStats.length % 2 === 1 ? "max-lg:col-span-2" : ""}  focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none`}>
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
      <section aria-label="Today's work queues" className="panel mt-3 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line px-4 py-2.5">
          <span><h2 className="text-[15px] font-semibold tracking-tight">Today&apos;s Work</h2><span className="text-xs text-ink-soft">Action Centre — real records only; demo and test/QA excluded from these counts.</span></span>
          <p className="text-xs text-ink-soft tabular-nums">
            {connected} of {integrations.length} connections on
          </p>
        </div>
        {/* Max 4 columns: at 1440 the admin column is ~945px, so 7-up
            left each label ~35px and words broke mid-word (Pend/ing).
            Overlapping -1px borders draw dividers at any column count
            without a grey empty cell when the last row is short. */}
        <ul className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-3 lg:grid-cols-4">
          {queues.map((q) => (
            <li key={q.label}>
              <Link href={q.href} aria-label={`${q.label}: ${q.count}. ${q.note} ${q.action}.`} className="admin-action group flex h-full min-h-12 items-center gap-2.5 px-3.5 py-2.5">
                <span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${q.count > 0 ? "bg-marigold" : "bg-accent"}`} />
                <span className="text-xl leading-none font-semibold tracking-tight tabular-nums">{q.count}</span>
                <span className="min-w-0 flex-1 text-[13px] leading-tight font-medium hyphens-none [overflow-wrap:normal]">{q.label}</span>
                <ArrowRight size={14} aria-hidden className="shrink-0 text-ink-faint transition-transform group-hover:translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
      {(canLeads || canMoney || canDelivery) && (
      <div className={`mt-4 grid items-start gap-4 ${(canLeads || canMoney) && canDelivery ? "lg:grid-cols-[1.6fr_1fr]" : ""}`}>
      {(canLeads || canMoney) && (
      <section aria-label="14 day trend" className="panel p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[15px] font-semibold">{canLeads && canMoney ? "Leads & revenue" : canLeads ? "Leads" : "Revenue"} — last 14 days incl. today (IST)</h2>
          <p className="text-xs text-ink-soft">
            {canLeads && <span className="inline-flex items-center gap-1.5 font-semibold text-accent-deep"><span aria-hidden className="h-2.5 w-2.5 rounded-sm bg-accent" />Real leads</span>}
            {canLeads && canMoney && " · "}
            {canMoney && <span className="inline-flex items-center gap-1.5 font-semibold text-sky-700"><span aria-hidden className="h-2.5 w-2.5 rounded-full bg-sky-400 ring-2 ring-sky-100" />Revenue (real paid)</span>}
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
        <div className="relative mt-4 rounded-xl border border-line bg-gradient-to-b from-accent-soft/50 to-surface px-2 pt-2 pb-1">
          <div role="img" aria-label={[canLeads ? `Leads per day: ${leadByDay.join(", ")}` : "", canMoney ? `Revenue paise per day: ${revByDay.join(", ")}` : ""].filter(Boolean).join(". ")}>
          <svg viewBox={`0 0 ${W} ${H}`} className="block h-40 w-full" preserveAspectRatio="none" aria-hidden>
            <defs>
              <linearGradient id="leadBar" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3b82f6" /><stop offset="100%" stopColor="#1d4ed8" />
              </linearGradient>
              <linearGradient id="revArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.28" /><stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[0.25, 0.5, 0.75, 1].map((f) => (
              <line key={f} x1={padX} x2={W - padX} y1={H - padBot - f * (H - padTop - padBot)} y2={H - padBot - f * (H - padTop - padBot)} stroke="var(--color-line)" strokeDasharray="3 5" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            ))}
            {canLeads && days.map((d, i) => {
              const bw = 13, bh = leadByDay[i] ? Math.max(10, (leadByDay[i] / maxLead) * (H - padTop - padBot)) : 0;
              return (
                <g key={d}>
                  <rect x={x(i) - bw / 2} y={padTop} width={bw} height={H - padTop - padBot} rx={bw / 2} fill="var(--color-paper-deep)" opacity="0.65" />
                  {bh > 0 && <rect x={x(i) - bw / 2} y={H - padBot - bh} width={bw} height={bh} rx={bw / 2} fill="url(#leadBar)" />}
                  {leadByDay[i] > 0 && <text x={x(i)} y={H - padBot - bh - 5} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--color-accent-deep)">{leadByDay[i]}</text>}
                </g>
              );
            })}
            {canMoney && <>
              <path d={`${line} L ${x(13)} ${H - padBot} L ${x(0)} ${H - padBot} Z`} fill="url(#revArea)" />
              <path d={line} fill="none" stroke="#0ea5e9" strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              {pts.map(([px, py], i) => revByDay[i] > 0 ? (
                <circle key={i} cx={px} cy={py} r="4" fill="#fff" stroke="#0ea5e9" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
              ) : null)}
            </>}
            <line x1={padX} x2={W - padX} y1={H - padBot} y2={H - padBot} stroke="var(--color-line-strong)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          </svg>
          <div className="flex" aria-hidden>
            {days.map((d, i) => (
              <span key={d} className={`min-w-0 flex-1 text-center text-[10px] leading-5 tabular-nums ${i === 13 ? "font-bold text-accent-deep" : "text-ink-faint"}`}>{i === 13 ? "today" : i % 2 === 0 ? d.slice(8) : ""}</span>
            ))}
          </div>
          </div>
          {allZero && <p className="pointer-events-none absolute inset-x-0 top-9 text-center text-[13px] font-medium text-ink-soft">No real leads or revenue in these 14 days yet<span className="block text-xs font-normal text-ink-faint">Bars and the revenue line will rise here as real activity arrives.</span></p>}
          <div className="absolute inset-0 flex px-2" aria-hidden>
            {days.map((d, i) => <span key={d} className="min-w-0 flex-1 rounded-lg transition-colors hover:bg-accent-soft/40" title={`${fmtIstDate(dayDates[i])} IST${i === 13 ? " (today)" : ""}${canLeads ? ` · ${leadByDay[i]} real leads` : ""}${canMoney ? ` · ${rupees(revByDay[i])} real revenue` : ""}`} />)}
          </div>
        </div>
          );
        })()}
        <p className="text-xs text-ink-soft tabular-nums">
          {fmtIstDate(dayDates[0])} → {fmtIstDate(dayDates[13])} (today, IST)
          {canLeads && ` · ${leadByDay.reduce((a,b)=>a+b,0)} real leads`}
          {canMoney && ` · ${rupees(revByDay.reduce((a,b)=>a+b,0))} real revenue`}
        </p>
      </section>
      )}
        {canDelivery && (
        <section className="panel overflow-hidden">
          <div className="border-b border-line px-4 py-3">
            <div className="flex items-center justify-between gap-2"><h2 className="text-[15px] font-semibold">Delivery Queue</h2><Link href="/admin/delivery" className="text-[13px] font-semibold text-accent-deep hover:underline">Open board</Link></div>
            <p className="mt-0.5 text-xs leading-relaxed text-ink-soft tabular-nums">
              Service tasks: showing {todayTasks.length} of {openTasksReal} open real tasks (not yet live).
              Separate count: {deliveryOpen} open real deliverables (work items) — that is the Action Centre number.
              Tasks and deliverables are different records, so the two numbers need not match.
              {taskExcl + deliveryExcl > 0 ? ` ${taskExcl} demo/test tasks + ${deliveryExcl} demo/test deliverables excluded.` : ""}
            </p>
          </div>
          {todayTasks.length ? <ul className="divide-y divide-line px-4">{todayTasks.map((t) => <li key={t.id} className="flex min-w-0 flex-wrap gap-x-2 py-2.5 text-sm break-words"><Link className="font-semibold text-accent-deep hover:underline" href={`/admin/clients/${t.user.id}`}>{t.user.name}</Link><span>{serviceLabel(t.service)} · {label(TASK_LABEL, t.status)}</span><span className="ml-auto text-xs text-ink-soft">{t.dueAt ? `Due ${fmtIstDate(t.dueAt)} IST` : "No due date"}{t.assignee ? ` · ${assigneeLabel(t.assignee)}` : " · Unassigned"}</span></li>)}</ul> : <p className="px-4 py-5 text-sm text-ink-soft">No open real delivery tasks. Queue is clear.</p>}
        </section>
        )}
      </div>
      )}
      {canLeads && (() => {
        const stage = (k: string) => leadStages.find((x) => x.status === k)?._count.status ?? 0;
        const rows: [string, number][] = [["New leads", stage("NEW")], ["Contacted", stage("CONTACTED")], ["Qualified", stage("QUALIFIED")], ["Proposal", stage("PROPOSAL")], ["Converted", stage("CONVERTED")], ["Lost", stage("LOST")]];
        const total = rows.reduce((a, [, n]) => a + n, 0);
        return (
          <section aria-label="Leads by stage" className="panel mt-4 p-4">
            <div className="flex items-center justify-between gap-2"><h2 className="text-[15px] font-semibold tracking-tight">Leads by stage <span className="text-xs font-medium text-ink-soft">(real leads, all time; demo/test excluded)</span></h2><Link href="/admin/crm#leads" className="text-[13px] font-semibold text-accent-deep hover:underline">View all</Link></div>
            {total ? <ul className="mx-auto mt-4 max-w-2xl space-y-1.5">{rows.map(([label2, n], i) => {
              const lost = label2 === "Lost";
              const w = Math.max(34, 100 - i * 11);
              return (
              <li key={label2} className="flex items-center justify-center gap-3 text-[13px]">
                <span className="w-24 shrink-0 text-right font-medium">{label2}</span>
                <span className="flex min-w-0 flex-1 justify-center"><span aria-hidden className="flex h-9 items-center justify-center rounded-lg shadow-sm transition-all" style={{ width: `${w}%`, minWidth: 72, background: lost ? "linear-gradient(90deg,#fecaca,#fca5a5)" : `linear-gradient(90deg, color-mix(in srgb, var(--color-accent) ${88 - i * 13}%, white), color-mix(in srgb, var(--color-accent) ${100 - i * 13}%, white))` }}>
                  <span className={`font-bold tabular-nums ${lost ? "text-brick" : i > 3 ? "text-accent-deep" : "text-white"}`}>{n}</span>
                </span></span>
                <span className="w-12 shrink-0 text-ink-soft tabular-nums">{Math.round((n / total) * 100)}%</span>
              </li>);})}</ul>
            : <div className="mx-auto mt-4 max-w-2xl space-y-1.5" aria-hidden>{rows.map(([label2], i) => (
                <div key={label2} className="flex items-center justify-center gap-3 text-[13px]">
                  <span className="w-24 shrink-0 text-right font-medium text-ink-soft">{label2}</span>
                  <span className="flex min-w-0 flex-1 justify-center"><span className="flex h-9 items-center justify-center rounded-lg bg-paper-deep/70 font-bold text-ink-faint tabular-nums" style={{ width: `${Math.max(34, 100 - i * 11)}%`, minWidth: 72 }}>0</span></span>
                  <span className="w-12 shrink-0 text-ink-faint tabular-nums">0%</span>
                </div>))}
                <p className="pt-2 text-center text-sm text-ink-soft">No real leads yet — the funnel fills as enquiries arrive.</p>
              </div>}
            {total > 0 && <p className="mt-3 text-xs leading-relaxed text-ink-soft">Snapshot of where real leads sit today, including Lost — not a conversion rate. Percentages are each stage&apos;s share of all {total} real leads; a lead counted as Converted is no longer counted in earlier stages.</p>}
          </section>
        );
      })()}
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
                  {classifyOrder(o) === "demo" && <Badge tone="pending">Demo</Badge>}
                  {classifyOrder(o) === "test" && !o.testMode && <Badge tone="pending">Test/QA</Badge>}
                  <span className="text-xs text-ink-faint tabular-nums">{fmtIstDateTime(o.createdAt)} IST</span>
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
                  <Badge>{interestLabel(l.interest)}</Badge>
                  {classifyLead(l) === "demo" && <Badge tone="pending">Demo</Badge>}
                  {classifyLead(l) === "test" && <Badge tone="pending">Test/QA</Badge>}
                  <span className="min-w-0 truncate text-ink-soft" title={`${l.business} · ${l.email}`}>{l.business} · {l.email}</span>
                  <span className="ml-auto text-xs text-ink-faint tabular-nums">{fmtIstDateTime(l.createdAt)} IST</span>
                </li>
              ))}
            </ul>
          ) : <p className="px-4 py-5 text-sm text-ink-soft">No leads yet.</p>}
          {(duplicateNewLeads > 0 || testNewLeads > 0) && (
            <p className="border-t border-line px-4 py-2.5 text-xs leading-relaxed text-marigold">
              {duplicateNewLeads > 0 ? `${duplicateNewLeads} duplicate real new lead${duplicateNewLeads === 1 ? "" : "s"} (same email) — check in CRM before contacting twice. ` : ""}
              {testNewLeads > 0 ? `${testNewLeads} test/QA new lead${testNewLeads === 1 ? "" : "s"} excluded from attention counts.` : ""}
            </p>
          )}
        </section>
        )}
      </div>
        {canAudit && (
        <section className="panel mt-4 overflow-hidden"><h2 className="border-b border-line px-4 py-3 text-[15px] font-semibold">Recent activity</h2>
          {recentAudit.length ? <ul className="divide-y divide-line px-4">{recentAudit.map((a) => <li key={a.id} className="flex min-w-0 flex-wrap gap-x-2 py-2 text-sm break-words"><span className="font-medium">{eventLabel(a.action)}</span><span className="text-ink-soft" title={a.actor}>{assigneeLabel(a.actor)}</span><span className="ml-auto text-xs text-ink-soft tabular-nums">{fmtIstDateTime(a.createdAt)} IST</span></li>)}</ul> : <p className="px-4 py-5 text-sm text-ink-soft">No admin activity recorded yet.</p>}
        </section>
        )}
    </div>
  );
}
