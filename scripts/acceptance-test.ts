// Production-readiness acceptance suite (workflows A–D, failure/recovery).
// Runs against a throwaway SQLite DB; never touches dev/production data.
// HTTP-level flows A/B/C are covered by pdf-flow-test + edge-test against a
// running server; this suite covers the logic those cannot reach:
// publish validation, media validation, job retry/dead-letter, version
// snapshots/restore data, notifications, health of the queue claim.
import { execSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";

const DB_FILE = "/tmp/louis-acceptance.db";
rmSync(DB_FILE, { force: true });
process.env.DATABASE_URL = `file:${DB_FILE}`;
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

async function main() {
  const { db } = await import("../src/lib/db");
  const { validateForPublish, snapshotSite } = await import("../src/lib/site-versions");
  const { validateMedia } = await import("../src/lib/media");
  const { enqueueJob, processJobs } = await import("../src/lib/jobs");
  const { notifyUser, unreadCount } = await import("../src/lib/notify");

  // --- Workflow C validation: placeholder / broken / unsafe links ---
  const good = { headline: "Glow Studio", about: "A salon in Jaipur.", offers: "", blocks: {} };
  ok("publish validation accepts clean content",
    validateForPublish(good, "Haircut", "9876543210", "").length === 0);
  ok("publish validation blocks placeholder",
    validateForPublish({ ...good, about: "Service one, service two" }, "Haircut", "9876543210", "").length > 0);
  ok("publish validation blocks broken link",
    validateForPublish({ ...good, about: "See https://nodot for details" }, "Haircut", "9876543210", "").length > 0);
  ok("publish validation blocks javascript link",
    validateForPublish({ ...good, about: "Click javascript:alert(1)" }, "Haircut", "9876543210", "").length > 0);
  ok("publish validation blocks missing phone/services",
    validateForPublish(good, "", "", "").length >= 2);

  // --- Media validation (Workflow D: unauthorized/invalid uploads) ---
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
  ok("media accepts real PNG", validateMedia("logo.png", "image/png", png).ok);
  ok("media rejects renamed executable",
    !validateMedia("logo.png", "image/png", new Uint8Array([0x4d, 0x5a, 0x90, 0x00])).ok);
  ok("media rejects SVG (script-bearing)", !validateMedia("x.svg", "image/svg+xml", png).ok);
  ok("media rejects oversize",
    !validateMedia("big.png", "image/png", new Uint8Array(600 * 1024)).ok);
  ok("media rejects mime mismatch", !validateMedia("logo.png", "image/jpeg", png).ok);

  // --- Seed minimal rows for versions/notifications/jobs ---
  const user = await db.user.create({
    data: { name: "Accept Owner", email: "accept@example.test", passwordHash: "x" },
  });
  const template = await db.template.create({
    data: { slug: "accept-tpl", name: "Accept", category: "Salon" },
  });
  const site = await db.site.create({
    data: {
      userId: user.id, templateId: template.id, name: "Glow Studio",
      category: "Salon", city: "Jaipur", phone: "9876543210",
      services: "Haircut", content: JSON.stringify(good),
    },
  });

  // --- Version snapshots: draft, edit, publish, restore data intact ---
  await db.$transaction((tx) => snapshotSite(tx, site, "DRAFT", "Created", user.email));
  const edited = { ...site, content: JSON.stringify({ ...good, headline: "Glow Studio Jaipur" }) };
  await db.$transaction((tx) => snapshotSite(tx, edited, "DRAFT", "Edited", user.email));
  await db.$transaction((tx) => snapshotSite(tx, edited, "PUBLISHED", "Published", user.email, edited.content, site.services));
  const versions = await db.siteVersion.findMany({ where: { siteId: site.id }, orderBy: { version: "asc" } });
  ok("version history has draft+draft+published", versions.length === 3 &&
    versions[2].kind === "PUBLISHED", JSON.stringify(versions.map((v) => [v.version, v.kind])));
  ok("first version content preserved (restore target)",
    JSON.parse(versions[0].content).headline === "Glow Studio");
  const after = await db.site.findUnique({ where: { id: site.id } });
  ok("draft/published version pointers updated",
    after!.draftVersion === 3 && after!.publishedVersion === 3);

  // --- Notifications ---
  await notifyUser(user.id, "order-paid", "Test payment complete: Website plan", "No money charged.", "/dashboard/orders");
  ok("notification stored + unread count", (await unreadCount(user.id)) === 1);
  await db.notification.updateMany({ where: { userId: user.id }, data: { readAt: new Date() } });
  ok("notification mark-read", (await unreadCount(user.id)) === 0);

  // --- Jobs: idempotent enqueue, success, retry backoff, dead-letter ---
  const id1 = await enqueueJob("TEAM_EMAIL", { subject: "T", text: "x" }, "accept-job-1");
  const id2 = await enqueueJob("TEAM_EMAIL", { subject: "T", text: "x" }, "accept-job-1");
  ok("job enqueue idempotent", !!id1 && id1 === id2);
  await processJobs(5);
  const j1 = await db.job.findUnique({ where: { id: id1! } });
  ok("job parked not consumed when email not configured",
    j1!.status === "QUEUED" && j1!.result === "park:not-configured" && j1!.attempts === 0,
    j1!.status + "/" + j1!.result + "/" + j1!.attempts);

  // AI job with no provider configured succeeds as skipped, never fake output
  const aiId = await enqueueJob("AI_DRAFT", { name: "Glow", category: "Salon" }, "accept-ai-1");
  await processJobs(5);
  const aiJob = await db.job.findUnique({ where: { id: aiId! } });
  ok("AI job without provider parks, never fake output",
    aiJob!.status === "QUEUED" && aiJob!.result === "park:not-configured");

  // Failing job: unknown kind retries then dead-letters
  const bad = await db.job.create({
    data: { kind: "NOPE", payload: "{}", maxAttempts: 2, idemKey: "accept-bad-1" },
  });
  await processJobs(5);
  let badNow = await db.job.findUnique({ where: { id: bad.id } });
  ok("failing job requeued with backoff", badNow!.status === "QUEUED" && badNow!.attempts === 1 &&
    badNow!.runAfter > new Date());
  await db.job.update({ where: { id: bad.id }, data: { runAfter: new Date(0) } });
  await processJobs(5);
  badNow = await db.job.findUnique({ where: { id: bad.id } });
  ok("failing job dead-letters after maxAttempts", badNow!.status === "DEAD" && badNow!.lastError.length > 0);

  // Stuck RUNNING reclaim (worker died mid-job)
  const stuck = await db.job.create({
    data: { kind: "TEAM_EMAIL", payload: JSON.stringify({ subject: "S", text: "x" }),
      status: "RUNNING", attempts: 1, idemKey: "accept-stuck-1" },
  });
  await db.$executeRaw`UPDATE "Job" SET "updatedAt" = datetime('now','-20 minutes') WHERE id = ${stuck.id}`;
  await processJobs(5);
  const stuckNow = await db.job.findUnique({ where: { id: stuck.id } });
  ok("stuck RUNNING job reclaimed to QUEUED", stuckNow!.status === "QUEUED", stuckNow!.status);

  // --- Delivery approval state guard data (Workflow B) ---
  const deliverable = await db.serviceDeliverable.create({
    data: { userId: user.id, service: "social", title: "Week 1 posts", status: "WAITING_APPROVAL" },
  });
  const decided = await db.serviceDeliverable.updateMany({
    where: { id: deliverable.id, userId: user.id, status: "WAITING_APPROVAL" },
    data: { status: "APPROVED", clientNote: "Looks good" },
  });
  const decidedAgain = await db.serviceDeliverable.updateMany({
    where: { id: deliverable.id, userId: user.id, status: "WAITING_APPROVAL" },
    data: { status: "CHANGES_REQUESTED" },
  });
  ok("approval decision applies once only", decided.count === 1 && decidedAgain.count === 0);

  // --- Cross-client isolation at data layer (Workflow D) ---
  const other = await db.user.create({
    data: { name: "Other", email: "other@example.test", passwordHash: "x" },
  });
  const leaked = await db.site.findFirst({ where: { id: site.id, userId: other.id } });
  const leakedNotif = await db.notification.findFirst({ where: { userId: other.id } });
  ok("cross-client site/notification access blocked", !leaked && !leakedNotif);

  // --- Test-payment labelling regression (real activation path) ---
  const { activateOrder } = await import("../src/lib/orders");
  const plan = await db.plan.create({
    data: { slug: "accept-plan", name: "Website", monthlyPaise: 99900, yearlyPaise: 999000 },
  });
  const order = await db.order.create({
    data: { userId: user.id, kind: "PLAN", itemSlug: plan.slug, itemName: "Website plan", amountPaise: 99900 },
  });
  await db.invoice.create({ data: { orderId: order.id, number: "LA-TEST-1", amountPaise: 99900 } });
  const act = await activateOrder(order.id, user.email, `test-${order.id}`, true);
  ok("activation returns fresh testMode", act.ok && act.order.testMode === true);
  const notif = await db.notification.findFirst({
    where: { userId: user.id, type: "order-paid" }, orderBy: { createdAt: "desc" },
  });
  ok("notification test copy honest (no payment taken)", !!notif &&
    /no payment taken/i.test(notif.title + notif.body) && !/payment received/i.test(notif.title), notif?.title);
  const emailJob = await db.job.findUnique({ where: { idemKey: `order-paid-email:${order.id}` } });
  ok("email job test copy honest", !!emailJob && /no payment taken/i.test(emailJob.payload) && !/payment received/i.test(emailJob.payload));
  const actAgain = await activateOrder(order.id, user.email, `test-${order.id}`, true);
  ok("activation idempotent", actAgain.ok && actAgain.already === true);

  // --- Audit-B: renewal refund scope + atomic dedupe + stale email expiry ---
  const { revokeOrderEntitlement } = await import("../src/lib/orders");
  // Renewal order extends period by a month; refunding it subtracts only
  // that month, earlier paid period keeps the subscription ACTIVE.
  const subBefore = await db.subscription.findUnique({ where: { userId_planId: { userId: user.id, planId: plan.id } } });
  const renewal = await db.order.create({
    data: { userId: user.id, kind: "PLAN", itemSlug: plan.slug, itemName: "Website plan", amountPaise: 99900, status: "PAID" },
  });
  const extended = new Date(subBefore!.currentPeriodEnd); extended.setMonth(extended.getMonth() + 1);
  await db.subscription.update({ where: { id: subBefore!.id }, data: { currentPeriodEnd: extended, orderId: renewal.id } });
  await db.$transaction(async (tx) => { await revokeOrderEntitlement(tx, renewal); });
  const subAfter = await db.subscription.findUnique({ where: { id: subBefore!.id } });
  ok("renewal refund keeps earlier period ACTIVE",
    subAfter!.status === "ACTIVE" && Math.abs(subAfter!.currentPeriodEnd.getTime() - subBefore!.currentPeriodEnd.getTime()) < 86400000,
    `${subAfter!.status} ${subAfter!.currentPeriodEnd}`);
  // Refunding the OLD order (not backing the subscription) changes nothing.
  await db.$transaction(async (tx) => { await revokeOrderEntitlement(tx, order); });
  const subAfterOld = await db.subscription.findUnique({ where: { id: subBefore!.id } });
  ok("old-order refund does not touch live subscription", subAfterOld!.status === "ACTIVE");
  // Atomic webhook receipt: second claim of same refund id fails.
  await db.webhookReceipt.create({ data: { provider: "razorpay", eventKey: "refund:accept-1" } });
  let dupFailed = false;
  try { await db.webhookReceipt.create({ data: { provider: "razorpay", eventKey: "refund:accept-1" } }); }
  catch { dupFailed = true; }
  ok("webhook receipt dedupe is unique-constrained", dupFailed);
  // Stale email job expires, never sends.
  const { expireStaleEmailJobs } = await import("../src/lib/jobs");
  const stale = await db.job.create({
    data: { kind: "USER_EMAIL", payload: JSON.stringify({ to: "a@b.test", subject: "old", text: "x" }), status: "QUEUED" },
  });
  await db.$executeRaw`UPDATE "Job" SET "createdAt" = datetime('now','-4 days') WHERE id = ${stale.id}`;
  const expiredCount = await expireStaleEmailJobs();
  const staleNow = await db.job.findUnique({ where: { id: stale.id } });
  ok("stale email job EXPIRED not sent", expiredCount >= 1 && staleNow!.status === "EXPIRED", staleNow!.status);

  console.log(`\n${passed} passed, ${failed} failed`);
  await db.$disconnect();
  process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
