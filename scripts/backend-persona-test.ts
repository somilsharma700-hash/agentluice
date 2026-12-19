// Doc59 backend slice tests: settings/GST, pending order, refund
// idempotency, renewal grace, invoice integrity, domain zero-order block.
// Throwaway SQLite DB; never touches dev/production data.
// Run: npx tsx scripts/backend-persona-test.ts
import { execSync } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";

const DB_FILE = "/tmp/louis-backend-persona.db";
rmSync(DB_FILE, { force: true });
process.env.DATABASE_URL = `file:${DB_FILE}`;
execSync("npx prisma db push --schema prisma/schema.prisma", {
  stdio: "pipe", env: { ...process.env },
});

let passed = 0, failed = 0;
const ok = (name: string, cond: boolean, extra = "") => {
  if (cond) { passed++; console.log("PASS", name); }
  else { failed++; console.log("FAIL", name, extra); }
};

async function main() {
  const { db } = await import("../src/lib/db");
  const settings = await import("../src/lib/settings");
  const orders = await import("../src/lib/orders");
  const renewals = await import("../src/lib/renewals");
  const { isActive, inGrace } = await import("../src/lib/status");

  /* ---- Settings validation: no fake GSTIN / identity ---- */
  const base = { ...settings.SETTING_DEFAULTS };
  ok("sample-format GSTIN accepted only if structurally valid",
    settings.isValidGstin("08ABCDE1234F1Z5") && !settings.isValidGstin("GSTIN123"));
  ok("invalid GSTIN rejected",
    !settings.validateSettings({ ...base, "legal.gstin": "FAKE123" }).ok);
  ok("GST enable without GSTIN/name/address rejected",
    !settings.validateSettings({ ...base, "tax.enabled": "1" }).ok);
  ok("GST enable with real-format identity accepted",
    settings.validateSettings({ ...base, "tax.enabled": "1",
      "legal.name": "Acme Services", "legal.address": "Jaipur",
      "legal.gstin": "08ABCDE1234F1Z5" }).ok);
  ok("bad contact email/phone rejected",
    !settings.validateSettings({ ...base, "contact.email": "nope" }).ok &&
    !settings.validateSettings({ ...base, "contact.whatsapp": "abc" }).ok);
  ok("grace days bounded 0-30",
    !settings.validateSettings({ ...base, "renewal.graceDays": "99" }).ok);

  /* ---- Tax math ---- */
  const excl = { ...base, "tax.enabled": "1", "tax.ratePercent": "18", "tax.inclusive": "0" };
  const t1 = settings.computeTax(100000, excl);
  ok("exclusive GST added on top", t1.subtotalPaise === 100000 && t1.taxPaise === 18000 && t1.totalPaise === 118000, JSON.stringify(t1));
  const incl = { ...excl, "tax.inclusive": "1" };
  const t2 = settings.computeTax(118000, incl);
  ok("inclusive GST split out, total unchanged",
    t2.totalPaise === 118000 && t2.subtotalPaise + t2.taxPaise === 118000 && t2.taxPaise === 18000, JSON.stringify(t2));
  const t3 = settings.computeTax(100000, base);
  ok("tax disabled = no tax line", t3.taxPaise === 0 && t3.totalPaise === 100000 && t3.taxLabel === "");

  /* ---- Seed user/plan ---- */
  const user = await db.user.create({ data: { name: "Test Owner", email: "bp@example.test", passwordHash: "x" } });
  const other = await db.user.create({ data: { name: "Other", email: "bp2@example.test", passwordHash: "x" } });
  const plan = await db.plan.create({ data: { slug: "website", name: "Website", monthlyPaise: 100000, yearlyPaise: 1000000 } });

  const mkOrder = async (over: Record<string, unknown> = {}) => {
    const o = await db.order.create({ data: {
      userId: user.id, kind: "PLAN", itemSlug: "website", itemName: "Website plan",
      billing: "MONTHLY", amountPaise: 118000, subtotalPaise: 100000,
      taxPaise: 18000, taxRateBps: 1800, status: "PENDING_PAYMENT", ...over,
    } });
    await db.invoice.create({ data: {
      orderId: o.id, number: `LA-TEST-${o.id.slice(-6)}`, amountPaise: o.amountPaise,
      subtotalPaise: 100000, taxPaise: 18000, taxRateBps: 1800, taxLabel: "GST",
      sellerName: "Acme Services", sellerGstin: "08ABCDE1234F1Z5", status: "ISSUED",
    } });
    return o;
  };

  /* ---- Pending cancel: ownership, idempotent, invoice void, sub cancel ---- */
  const p1 = await mkOrder();
  await db.subscription.create({ data: {
    userId: user.id, planId: plan.id, orderId: p1.id, status: "PENDING_PAYMENT",
    currentPeriodEnd: new Date(),
  } });
  ok("cancel by non-owner refused", !(await orders.cancelPendingOrder(p1.id, other.email, other.id)).ok);
  const c1 = await orders.cancelPendingOrder(p1.id, user.email, user.id);
  const c2 = await orders.cancelPendingOrder(p1.id, user.email, user.id);
  const p1After = await db.order.findUnique({ where: { id: p1.id }, include: { invoice: true } });
  const subAfter = await db.subscription.findUnique({ where: { userId_planId: { userId: user.id, planId: plan.id } } });
  ok("pending cancel voids invoice + cancels pending sub",
    c1.ok && p1After!.status === "CANCELLED" && p1After!.invoice!.status === "VOID" && subAfter!.status === "CANCELLED");
  ok("pending cancel idempotent", c2.ok && c2.already);

  /* ---- Activation: grace set, idempotent, zero refused ---- */
  const p2 = await mkOrder();
  const a1 = await orders.activateOrder(p2.id, user.email, "pay_TEST123");
  const a2 = await orders.activateOrder(p2.id, user.email, "pay_TEST123");
  const sub2 = await db.subscription.findUnique({ where: { userId_planId: { userId: user.id, planId: plan.id } } });
  ok("activation sets period + grace (default 7d)",
    a1.ok && !!sub2!.graceUntil &&
    Math.round((sub2!.graceUntil!.getTime() - sub2!.currentPeriodEnd.getTime()) / 86400000) === 7);
  ok("activation idempotent (already)", a2.ok && a2.already);
  const zero = await db.order.create({ data: {
    userId: user.id, kind: "DOMAIN", itemSlug: "x.example", itemName: "Domain",
    billing: "ONE_TIME", amountPaise: 0, status: "PENDING_PAYMENT",
  } });
  ok("zero-amount order cannot activate", !(await orders.activateOrder(zero.id, user.email)).ok);

  /* ---- Grace semantics ---- */
  const now = new Date();
  const graceSub = { status: "ACTIVE", currentPeriodEnd: new Date(now.getTime() - 86400000),
    graceUntil: new Date(now.getTime() + 6 * 86400000), cancelAtPeriodEnd: false };
  ok("service live during grace", isActive(graceSub, now) && inGrace(graceSub, now));
  ok("cancel-at-period-end gets no grace", !isActive({ ...graceSub, cancelAtPeriodEnd: true }, now));
  ok("after grace = inactive", !isActive({ ...graceSub, graceUntil: new Date(now.getTime() - 1000) }, now));

  /* ---- Refund: gateway success once, credit note, double blocked ---- */
  let gatewayCalls = 0;
  const gw = async () => { gatewayCalls++; return { id: "rfnd_TEST1" }; };
  const r1 = await orders.refundOrder(p2.id, "admin@example.test", gw);
  const r2 = await orders.refundOrder(p2.id, "admin@example.test", gw);
  const p2After = await db.order.findUnique({ where: { id: p2.id }, include: { invoice: true } });
  ok("refund succeeds once via gateway", r1.ok && !r1.already && gatewayCalls === 1);
  ok("second refund is already, gateway not called again", r2.ok && r2.already && gatewayCalls === 1);
  ok("invoice credited with credit note, not voided",
    p2After!.status === "REFUNDED" && p2After!.invoice!.status === "CREDITED" &&
    !!p2After!.invoice!.creditNoteNumber && p2After!.refundRef === "rfnd_TEST1");

  /* ---- Refund failure paths: definite releases, ambiguous holds claim ---- */
  const p3 = await mkOrder();
  await orders.activateOrder(p3.id, user.email, "pay_TEST456");
  const definite = async () => { throw Object.assign(new Error("400"), { definite: true }); };
  const rf = await orders.refundOrder(p3.id, "admin@example.test", definite);
  const p3a = await db.order.findUnique({ where: { id: p3.id } });
  ok("definite gateway failure: still PAID, claim released for retry",
    !rf.ok && rf.reason === "gateway-failed" && p3a!.status === "PAID" && p3a!.refundState === "FAILED");
  const ambiguous = async () => { throw new Error("network timeout"); };
  const ra = await orders.refundOrder(p3.id, "admin@example.test", ambiguous);
  const ra2 = await orders.refundOrder(p3.id, "admin@example.test", gw);
  const p3b = await db.order.findUnique({ where: { id: p3.id } });
  ok("ambiguous failure: in-progress, claim held, no fake success, retry blocked",
    !ra.ok && ra.reason === "gateway-unknown" && !ra2.ok && ra2.reason === "in-progress" &&
    p3b!.status === "PAID" && p3b!.refundState === "PROCESSING");

  /* ---- Invoice transition guard ---- */
  ok("invoice PAID requires paid order", !!orders.invoiceTransitionError("PENDING_PAYMENT", "ISSUED", "PAID"));
  ok("paid invoice cannot void", !!orders.invoiceTransitionError("PAID", "PAID", "VOID"));
  ok("credited invoice terminal", !!orders.invoiceTransitionError("REFUNDED", "CREDITED", "ISSUED"));
  ok("issued->void on unpaid allowed", orders.invoiceTransitionError("PENDING_PAYMENT", "ISSUED", "VOID") === null);

  /* ---- Renewal sweep: stage, dedupe, expiry, stale pending ---- */
  const DAY = 86400000;
  ok("stage 3d", renewals.renewalStage({ currentPeriodEnd: new Date(now.getTime() + 2 * DAY), graceUntil: null, cancelAtPeriodEnd: false }, now) === "3d");
  ok("stage grace", renewals.renewalStage({ currentPeriodEnd: new Date(now.getTime() - DAY), graceUntil: new Date(now.getTime() + 5 * DAY), cancelAtPeriodEnd: false }, now) === "grace");
  ok("stage expired after grace", renewals.renewalStage({ currentPeriodEnd: new Date(now.getTime() - 8 * DAY), graceUntil: new Date(now.getTime() - DAY), cancelAtPeriodEnd: false }, now) === "expired");
  ok("cancel-at-end: no pre-end nag", renewals.renewalStage({ currentPeriodEnd: new Date(now.getTime() + 2 * DAY), graceUntil: null, cancelAtPeriodEnd: true }, now) === null);

  const plan2 = await db.plan.create({ data: { slug: "whatsapp", name: "WhatsApp", monthlyPaise: 50000, yearlyPaise: 500000 } });
  await db.subscription.create({ data: {
    userId: user.id, planId: plan2.id, status: "ACTIVE",
    currentPeriodEnd: new Date(now.getTime() + 2 * DAY),
    graceUntil: new Date(now.getTime() + 9 * DAY),
  } });
  const staleOrder = await mkOrder();
  await db.order.update({ where: { id: staleOrder.id }, data: { createdAt: new Date(now.getTime() - 49 * 3600000) } });
  const sweep1 = await renewals.runRenewalSweep(now);
  const sweep2 = await renewals.runRenewalSweep(now);
  const notifs = await db.notification.count({ where: { userId: user.id, type: "renewal-3d" } });
  const staleAfter = await db.order.findUnique({ where: { id: staleOrder.id }, include: { invoice: true } });
  ok("sweep reminds once (deduped)", sweep1.reminded >= 1 && notifs === 1 && sweep2.reminded === 0,
    JSON.stringify({ sweep1, sweep2, notifs }));
  ok("sweep expires stale pending order + voids invoice",
    staleAfter!.status === "CANCELLED" && staleAfter!.invoice!.status === "VOID");

  // Grace expiry flips status EXPIRED exactly once
  await db.subscription.update({
    where: { userId_planId: { userId: user.id, planId: plan2.id } },
    data: { currentPeriodEnd: new Date(now.getTime() - 8 * DAY), graceUntil: new Date(now.getTime() - DAY), lastRenewalReminderKey: "" },
  });
  const sweep3 = await renewals.runRenewalSweep(now);
  const subExp = await db.subscription.findUnique({ where: { userId_planId: { userId: user.id, planId: plan2.id } } });
  ok("grace end expires subscription", sweep3.expired === 1 && subExp!.status === "EXPIRED");

  /* ---- Wiring assertions: domain, settings keys, MFA drill ---- */
  const pdf = readFileSync("src/lib/pdf-actions.ts", "utf8");
  ok("domain buy creates no order/invoice", !pdf.includes('makeOrder(tx, user.id, "DOMAIN"'));
  ok("pending resume/cancel actions exist",
    pdf.includes("resumePendingOrderAction") && pdf.includes("cancelPendingOrderAction"));
  ok("domain basic caps wired (10 total / 3 subdomains)",
    pdf.includes("domainCapReached") && pdf.includes("total >= 10") && pdf.includes("subs >= 3"));
  // Flow basics: period-end month clamp + exact paise display
  const jan31 = orders.addMonthsClamped(new Date(2027, 0, 31), 1);
  const feb29 = orders.addMonthsClamped(new Date(2028, 1, 29), 12);
  ok("addMonthsClamped 31Jan+1=28Feb, 29Feb+12=28Feb",
    jan31.getMonth() === 1 && jan31.getDate() === 28 &&
    feb29.getFullYear() === 2029 && feb29.getMonth() === 1 && feb29.getDate() === 28,
    `${jan31} ${feb29}`);
  const { rupees } = await import("../src/lib/catalog");
  ok("rupees exact paise, whole rupees clean",
    rupees(99900) === "₹999" && rupees(117882) === "₹1,178.82" && rupees(50) === "₹0.50",
    `${rupees(99900)} ${rupees(117882)} ${rupees(50)}`);
  const mig = readFileSync("prisma/migrations/20261219050000_backend_persona/migration.sql", "utf8");
  const migPg = readFileSync("prisma-postgres/migrations/20261219050000_backend_persona/migration.sql", "utf8");
  ok("both migrations present + legacy zero domain cleanup",
    mig.includes("AppSetting") && migPg.includes("AppSetting") &&
    mig.includes("'DOMAIN'") && migPg.includes("'DOMAIN'"));
  const mfaActions = readFileSync("src/lib/mfa-actions.ts", "utf8");
  ok("MFA recovery drill wired (non-consuming)",
    mfaActions.includes("mfaRecoveryDrillAction") && mfaActions.includes("mfaRecoveryDrillAt"));
  const cli = readFileSync("scripts/mfa-owner-recovery.ts", "utf8");
  ok("owner break-glass requires exact confirm + revokes sessions",
    cli.includes("CONFIRM_MFA_RESET") && cli.includes("session.deleteMany"));

  console.log(`\n${passed} passed, ${failed} failed`);
  await db.$disconnect();
  process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
