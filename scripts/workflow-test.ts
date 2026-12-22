// Workflow logic guards: lead/health scores, stale-lead reminder (3d),
// support escalation (1d), paid-order delivery auto-assign, renewal
// warning window. Throwaway SQLite DB; never touches dev/production.
import { execSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";

const DB_FILE = "/tmp/agentluice-workflow-test.db";
rmSync(DB_FILE, { force: true });
process.env.DATABASE_URL = `file:${DB_FILE}`;
// Same bootstrap as acceptance-test: copy schema from a seeded DB when
// present (no engine download), else prisma db push.
const seedDb = ["prisma/preview-seed.db", "dev.db"].find((f) => existsSync(f));
if (seedDb) {
  execSync(`sqlite3 ${seedDb} .schema | sqlite3 ${DB_FILE}`, { stdio: "pipe" });
} else {
  execSync("npx prisma db push --schema prisma/schema.prisma", {
    stdio: "pipe", env: { ...process.env },
  });
}

let passed = 0, failed = 0;
const ok = (name: string, cond: boolean, extra = "") => {
  if (cond) { passed++; console.log("PASS", name); }
  else { failed++; console.log("FAIL", name, extra); }
};

const DAY = 86400000;
const now = new Date("2026-12-22T10:00:00Z");
const daysAgo = (d: number) => new Date(now.getTime() - d * DAY);
const daysAhead = (d: number) => new Date(now.getTime() + d * DAY);

async function main() {
  const {
    leadScore, leadStaleDays, clientHealthScore, supportNeedsEscalation,
    supportWaitingSince, pickAssignee, renewalWarning,
  } = await import("../src/lib/workflow");

  /* ---- Lead score ---- */
  const hot = leadScore({
    status: "PROPOSAL", phone: "9876543210", email: "a@b.in", business: "Glow Studio",
    interest: "Website", message: "Need a website with online booking please",
    assignee: "sales@example.test", followUpAt: daysAhead(1), createdAt: daysAgo(0),
  }, now);
  ok("hot lead scores >=70", hot.score >= 70 && hot.band === "Hot", JSON.stringify(hot));
  const cold = leadScore({
    status: "NEW", email: "a@b.in", interest: "General", message: "",
    createdAt: daysAgo(10),
  }, now);
  ok("cold stale lead scores low", cold.score < 45 && cold.band === "Cold", JSON.stringify(cold));
  ok("converted lead = 100", leadScore({ status: "CONVERTED", createdAt: daysAgo(30) }, now).score === 100);
  ok("lost lead = 0", leadScore({ status: "LOST", createdAt: daysAgo(1) }, now).score === 0);
  ok("score capped at 100", hot.score <= 100);

  /* ---- Stale lead rule (3d) ---- */
  ok("3d no follow-up is stale",
    leadStaleDays({ status: "NEW", createdAt: daysAgo(3), followUpAt: null }, now) === 3);
  ok("2d no follow-up is not stale",
    leadStaleDays({ status: "NEW", createdAt: daysAgo(2), followUpAt: null }, now) === null);
  ok("future follow-up is never stale",
    leadStaleDays({ status: "NEW", createdAt: daysAgo(30), followUpAt: daysAhead(1) }, now) === null);
  ok("recent touch resets staleness",
    leadStaleDays({ status: "CONTACTED", createdAt: daysAgo(30), followUpAt: null }, now, daysAgo(1)) === null);
  ok("converted/lost never stale",
    leadStaleDays({ status: "CONVERTED", createdAt: daysAgo(30), followUpAt: null }, now) === null
    && leadStaleDays({ status: "LOST", createdAt: daysAgo(30), followUpAt: null }, now) === null);

  /* ---- Client health ---- */
  const healthy = clientHealthScore({
    subscriptions: [{ status: "ACTIVE", currentPeriodEnd: daysAhead(20), graceUntil: daysAhead(27) }],
    tasks: [{ status: "LIVE" }], openTickets: 0, unansweredTickets: 0,
    publishedSites: 1, draftSites: 0, paidOrders: 2, pendingOrders: 0,
  }, now);
  ok("healthy client >=75", healthy.score >= 75 && healthy.band === "Healthy", JSON.stringify(healthy));
  const atRisk = clientHealthScore({
    subscriptions: [{ status: "EXPIRED", currentPeriodEnd: daysAgo(10), graceUntil: daysAgo(3) }],
    tasks: [], openTickets: 1, unansweredTickets: 1,
    publishedSites: 0, draftSites: 0, paidOrders: 1, pendingOrders: 0,
  }, now);
  ok("expired + unanswered = at risk", atRisk.band === "At risk" && atRisk.score < 50, JSON.stringify(atRisk));
  const renewing = clientHealthScore({
    subscriptions: [{ status: "ACTIVE", currentPeriodEnd: daysAhead(5), graceUntil: daysAhead(12) }],
    tasks: [{ status: "LIVE" }], openTickets: 0, unansweredTickets: 0,
    publishedSites: 1, draftSites: 0, paidOrders: 1, pendingOrders: 0,
  }, now);
  ok("renewal within 7d lowers health + reason",
    renewing.score < healthy.score && renewing.reasons.some((r) => r.includes("Renewal")), JSON.stringify(renewing));
  ok("disabled client = 0",
    clientHealthScore({
      disabled: true, subscriptions: [], tasks: [], openTickets: 0, unansweredTickets: 0,
      publishedSites: 0, draftSites: 0, paidOrders: 0, pendingOrders: 0,
    }, now).score === 0);

  /* ---- Support escalation rule (1d) ---- */
  ok("1d unanswered escalates",
    supportNeedsEscalation({ status: "OPEN", createdAt: daysAgo(1), replies: [] }, now));
  ok("12h unanswered does not escalate",
    !supportNeedsEscalation({ status: "OPEN", createdAt: new Date(now.getTime() - 12 * 3600000), replies: [] }, now));
  ok("team reply stops escalation",
    !supportNeedsEscalation({
      status: "REPLIED", createdAt: daysAgo(5),
      replies: [{ authorRole: "ADMIN", createdAt: daysAgo(4) }],
    }, now));
  ok("client reply after team reply restarts the clock",
    supportNeedsEscalation({
      status: "OPEN", createdAt: daysAgo(5),
      replies: [
        { authorRole: "ADMIN", createdAt: daysAgo(4) },
        { authorRole: "CLIENT", createdAt: daysAgo(2) },
      ],
    }, now));
  ok("resolved never escalates",
    !supportNeedsEscalation({ status: "RESOLVED", createdAt: daysAgo(5), replies: [] }, now)
    && supportWaitingSince({ status: "RESOLVED", createdAt: daysAgo(5), replies: [] }) === null);

  /* ---- Assignee pick + renewal warning ---- */
  ok("least-loaded assignee wins",
    pickAssignee(
      [{ email: "a@x.in", name: "Ari" }, { email: "b@x.in", name: "Bea" }],
      { "a@x.in": 3, "b@x.in": 1 }) === "b@x.in");
  ok("tie breaks by name", pickAssignee(
    [{ email: "b@x.in", name: "Bea" }, { email: "a@x.in", name: "Ari" }], {}) === "a@x.in");
  ok("no staff = unassigned", pickAssignee([], {}) === "");
  ok("renewal warning at 7d",
    renewalWarning({ status: "ACTIVE", currentPeriodEnd: daysAhead(7), graceUntil: daysAhead(14) }, now)?.daysLeft === 7);
  ok("no warning at 8d",
    renewalWarning({ status: "ACTIVE", currentPeriodEnd: daysAhead(8), graceUntil: daysAhead(15) }, now) === null);
  ok("grace warns",
    renewalWarning({ status: "ACTIVE", currentPeriodEnd: daysAgo(1), graceUntil: daysAhead(6) }, now)?.inGrace === true);
  ok("cancel-at-period-end does not warn",
    renewalWarning({ status: "ACTIVE", currentPeriodEnd: daysAhead(3), graceUntil: daysAhead(10), cancelAtPeriodEnd: true }, now) === null);

  /* ---- DB: sweep + auto-assign ---- */
  const { db } = await import("../src/lib/db");
  const { runWorkflowSweep } = await import("../src/lib/workflow-sweep");
  const { activateOrder } = await import("../src/lib/orders");

  const owner = await db.user.create({ data: { name: "Zed Owner", email: "owner@example.test", passwordHash: "x", role: "OWNER" } });
  const ari = await db.user.create({ data: { name: "Ari Delivery", email: "ari@example.test", passwordHash: "x", role: "DELIVERY" } });
  const bea = await db.user.create({ data: { name: "Bea Delivery", email: "bea@example.test", passwordHash: "x", role: "DELIVERY" } });
  const sales = await db.user.create({ data: { name: "Sam Sales", email: "sam@example.test", passwordHash: "x", role: "SALES" } });
  const client = await db.user.create({ data: { name: "Client One", email: "client@example.test", passwordHash: "x", role: "CLIENT" } });
  // Ari already carries two open tasks; Bea and Owner carry none.
  for (let i = 0; i < 2; i++)
    await db.serviceTask.create({ data: { userId: client.id, service: "social", assignee: ari.email } });

  const staleLead = await db.lead.create({
    data: {
      name: "Stale Lead", email: "stale@example.test", interest: "Website",
      status: "CONTACTED", assignee: sales.email, createdAt: daysAgo(5),
    },
  });
  await db.lead.create({
    data: { name: "Fresh Lead", email: "fresh@example.test", status: "NEW", createdAt: daysAgo(1) },
  });
  await db.lead.create({
    data: {
      name: "Scheduled Lead", email: "sched@example.test", status: "NEW",
      createdAt: daysAgo(9), followUpAt: daysAhead(1),
    },
  });
  const ticket = await db.supportTicket.create({
    data: {
      userId: client.id, subject: "Website not opening", body: "Please check",
      status: "OPEN", priority: "MEDIUM", assignee: "", createdAt: daysAgo(2),
    },
  });
  const answered = await db.supportTicket.create({
    data: {
      userId: client.id, subject: "Answered", body: "Hi",
      status: "REPLIED", priority: "LOW", createdAt: daysAgo(4),
    },
  });
  await db.supportReply.create({
    data: { ticketId: answered.id, authorId: owner.id, authorRole: "ADMIN", body: "Done", createdAt: daysAgo(3) },
  });

  const first = await runWorkflowSweep(now);
  ok("sweep reminds 1 stale lead", first.leadReminders === 1, JSON.stringify(first));
  ok("sweep escalates 1 ticket", first.supportEscalations === 1, JSON.stringify(first));
  const escalated = await db.supportTicket.findUnique({ where: { id: ticket.id } });
  ok("escalated ticket is HIGH", escalated?.priority === "HIGH");
  const answeredAfter = await db.supportTicket.findUnique({ where: { id: answered.id } });
  ok("answered ticket untouched", answeredAfter?.priority === "LOW");
  ok("assignee notified about stale lead",
    await db.notification.count({ where: { userId: sales.id, type: "lead-stale" } }) === 1);
  ok("owner notified about escalation (unassigned)",
    await db.notification.count({ where: { userId: owner.id, type: "support-escalated" } }) === 1);

  const second = await runWorkflowSweep(now);
  ok("second sweep is a no-op (dedupe)",
    second.leadReminders === 0 && second.supportEscalations === 0, JSON.stringify(second));
  ok("no duplicate notifications",
    await db.notification.count({ where: { type: "lead-stale" } }) === 1
    && await db.notification.count({ where: { type: "support-escalated" } }) === 1);

  // A recorded follow-up ends the episode: no reminder while fresh.
  await db.auditLog.create({
    data: { actor: sales.email, action: "lead-update", detail: staleLead.id, createdAt: now },
  });
  const third = await runWorkflowSweep(daysAhead(1));
  ok("follow-up recorded stops reminders", third.leadReminders === 0, JSON.stringify(third));

  /* Paid order -> delivery task auto-create + assign (least loaded). */
  const plan = await db.plan.create({
    data: { slug: "website", name: "Website", monthlyPaise: 99900, yearlyPaise: 999000 },
  });
  void plan;
  const order = await db.order.create({
    data: {
      userId: client.id, kind: "PLAN", itemSlug: "website", itemName: "Website",
      billing: "MONTHLY", amountPaise: 99900, status: "PENDING_PAYMENT",
    },
  });
  const paid = await activateOrder(order.id, "test", "pay_test_1");
  ok("order activates", paid.ok && !paid.already);
  const task = await db.serviceTask.findFirst({ where: { userId: client.id, service: "website" } });
  ok("delivery task auto-created", !!task && task.orderId === order.id);
  ok("assigned to least-loaded delivery staff", task?.assignee === bea.email, task?.assignee);
  ok("due date set ~2 days", !!task?.dueAt
    && Math.abs(task.dueAt.getTime() - (Date.now() + 2 * DAY)) < 3600000);
  ok("assignee notified", await db.notification.count({
    where: { userId: bea.id, type: "delivery-assigned" },
  }) === 1);

  // Renewal reuses the open task and never overwrites the assignee.
  const renewal = await db.order.create({
    data: {
      userId: client.id, kind: "PLAN", itemSlug: "website", itemName: "Website",
      billing: "MONTHLY", amountPaise: 99900, status: "PENDING_PAYMENT",
    },
  });
  await activateOrder(renewal.id, "test", "pay_test_2");
  const tasks = await db.serviceTask.findMany({ where: { userId: client.id, service: "website" } });
  ok("renewal reuses open task, assignee kept",
    tasks.length === 1 && tasks[0].assignee === bea.email);

  // Re-activating a paid order creates nothing new.
  const again = await activateOrder(order.id, "test", "pay_test_1");
  ok("re-activate is idempotent", again.ok && again.already === true
    && await db.serviceTask.count({ where: { userId: client.id, service: "website" } }) === 1);

  console.log(`${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
