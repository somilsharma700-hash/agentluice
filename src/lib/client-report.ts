import { db } from "@/lib/db";
import { SERVICE_SIDEBAR } from "@/lib/catalog";
import { isActive, subState } from "@/lib/status";
import { istDayStart, reportPeriod, type ReportRange } from "@/lib/report-period";

// Client daily / weekly report — honest data only.
// Every number comes from records in this client's own account:
// their website enquiries (leads), their orders and payments, and
// the work (deliverables + team tasks) recorded for their services.
// Nothing is estimated: visitors, ad spend and social reach are not
// shown until those accounts are connected and measured for real.
// Test payments activate a service but are never counted as money.
export async function getClientReport(userId: string, range: ReportRange) {
  const period = reportPeriod(range);
  const inPeriod = { gte: period.start, lt: period.end };
  const inPrev = { gte: period.prevStart, lt: period.prevEnd };
  // A client's leads are enquiries from their own published website.
  // Admin CRM leads about the client are a different thing and are
  // never shown here.
  const leadWhere = { userId, source: "Published website" };

  const [
    subs, tasks, deliverables, prevDeliverables, waitingNow,
    orders, prevOrders, leads, leadsTotal, leadsNewCount, prevLeads,
    tickets, teamReplies, openTickets, sites,
    callTaps, callTapsPrev, whatsappTaps, whatsappTapsPrev,
  ] = await Promise.all([
    db.subscription.findMany({ where: { userId }, include: { plan: true } }),
    db.serviceTask.findMany({ where: { userId }, orderBy: { updatedAt: "desc" } }),
    db.serviceDeliverable.findMany({
      where: { userId, createdAt: inPeriod },
      orderBy: { createdAt: "desc" },
    }),
    db.serviceDeliverable.count({ where: { userId, createdAt: inPrev } }),
    db.serviceDeliverable.count({ where: { userId, status: "WAITING_APPROVAL" } }),
    db.order.findMany({
      where: { userId, createdAt: inPeriod },
      orderBy: { createdAt: "desc" },
      include: { invoice: { select: { number: true } } },
    }),
    db.order.count({ where: { userId, createdAt: inPrev } }),
    db.lead.findMany({
      where: { ...leadWhere, createdAt: inPeriod },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    db.lead.count({ where: { ...leadWhere, createdAt: inPeriod } }),
    db.lead.count({ where: { ...leadWhere, createdAt: inPeriod, status: "NEW" } }),
    db.lead.count({ where: { ...leadWhere, createdAt: inPrev } }),
    db.supportTicket.findMany({
      where: { userId, createdAt: inPeriod },
      orderBy: { createdAt: "desc" },
      select: { id: true, subject: true, status: true, createdAt: true },
    }),
    db.supportReply.count({
      where: { authorRole: "ADMIN", createdAt: inPeriod, ticket: { userId } },
    }),
    db.supportTicket.count({ where: { userId, status: { not: "RESOLVED" } } }),
    db.site.findMany({
      where: { userId },
      select: { id: true, name: true, status: true, subdomain: true, updatedAt: true },
      orderBy: { updatedAt: "desc" },
    }),
    // Outcome taps on the published website (Call / WhatsApp buttons).
    // Taps only — a completed call or chat happens outside AgentLuice
    // and is never claimed here.
    db.event.count({ where: { userId, type: "site-call-tap", createdAt: inPeriod } }).catch(() => 0),
    db.event.count({ where: { userId, type: "site-call-tap", createdAt: inPrev } }).catch(() => 0),
    db.event.count({ where: { userId, type: "site-whatsapp-tap", createdAt: inPeriod } }).catch(() => 0),
    db.event.count({ where: { userId, type: "site-whatsapp-tap", createdAt: inPrev } }).catch(() => 0),
  ]);

  const bySlug = new Map(subs.map((s) => [s.plan.slug, s]));
  const paidReal = orders.filter((o) => o.status === "PAID" && !o.testMode);
  const paidTest = orders.filter((o) => o.status === "PAID" && o.testMode);
  const pending = orders.filter((o) => o.status === "PENDING_PAYMENT");

  const services = SERVICE_SIDEBAR.map((s) => {
    const sub = bySlug.get(s.slug);
    const mine = deliverables.filter((d) => d.service === s.slug);
    const task = tasks.find((t) => t.service === s.slug);
    return {
      slug: s.slug,
      label: s.label,
      state: subState(sub),
      active: isActive(sub),
      renewsAt: sub && isActive(sub) ? sub.currentPeriodEnd : null,
      workRecorded: mine.length,
      workApproved: mine.filter((d) => d.status === "APPROVED" || d.status === "DELIVERED").length,
      workWaiting: mine.filter((d) => d.status === "WAITING_APPROVAL").length,
      taskStatus: task?.status ?? null,
    };
  });

  const activity = [
    ...leads.map((l) => ({
      at: l.createdAt, kind: "Lead",
      text: `New enquiry from ${l.name}`,
      href: "#leads",
    })),
    ...orders.map((o) => ({
      at: o.createdAt, kind: "Order",
      text: `${o.itemName} — ${o.status === "PAID" ? "paid" : o.status.replaceAll("_", " ").toLowerCase()}`,
      href: "/dashboard/orders",
    })),
    ...deliverables.map((d) => ({
      at: d.createdAt, kind: "Work",
      text: d.title,
      href: `/dashboard/service/${d.service}`,
    })),
    ...tickets.map((t) => ({
      at: t.createdAt, kind: "Support",
      text: t.subject,
      href: "/dashboard/support",
    })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, 20);

  // Per-IST-day buckets for the chart. Weekly/monthly totals are the
  // sum of these dailies by construction (same fetched rows).
  const dayCount = Math.round((period.end.getTime() - period.start.getTime()) / 86400000);
  const buckets = Array.from({ length: dayCount }, (_, i) => ({
    day: new Date(period.start.getTime() + i * 86400000),
    leads: 0, orders: 0, work: 0,
  }));
  const bucketOf = (d: Date) => Math.floor((istDayStart(d).getTime() - period.start.getTime()) / 86400000);
  for (const l of leads) { const i = bucketOf(l.createdAt); if (buckets[i]) buckets[i].leads++; }
  for (const o of orders) { const i = bucketOf(o.createdAt); if (buckets[i]) buckets[i].orders++; }
  for (const d of deliverables) { const i = bucketOf(d.createdAt); if (buckets[i]) buckets[i].work++; }

  return {
    period,
    buckets,
    services,
    activeServices: services.filter((s) => s.active).length,
    leads,
    leadsPrev: prevLeads,
    leadsTotal,
    leadsNew: leadsNewCount,
    orders,
    ordersPrev: prevOrders,
    paidRealPaise: paidReal.reduce((a, o) => a + o.amountPaise, 0),
    paidRealCount: paidReal.length,
    paidTestCount: paidTest.length,
    pendingCount: pending.length,
    pendingPaise: pending.reduce((a, o) => a + o.amountPaise, 0),
    refundedPaise: orders.reduce((a, o) => a + o.refundedPaise, 0),
    deliverables,
    deliverablesPrev: prevDeliverables,
    workApproved: deliverables.filter((d) => d.status === "APPROVED" || d.status === "DELIVERED").length,
    workInProgress: deliverables.filter((d) => d.status === "QUEUED" || d.status === "IN_PROGRESS").length,
    waitingNow,
    tasksLive: tasks.filter((t) => t.status === "LIVE").length,
    tasksOpen: tasks.filter((t) => t.status !== "LIVE").length,
    tickets,
    teamReplies,
    openTickets,
    sitesPublished: sites.filter((s) => s.status === "PUBLISHED").length,
    outcomes: { callTaps, callTapsPrev, whatsappTaps, whatsappTapsPrev },
    activity,
  };
}
