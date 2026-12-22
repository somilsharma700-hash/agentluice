// Single-cart checkout + Razorpay-ready guards.
// Unit: cart/queue helpers, key-placeholder handling, order-creation
// guards, HMAC signature verification (fail closed).
// DB (throwaway SQLite): a PLAN_CART order activates every service in
// one transaction, re-activation is idempotent, refund revokes the
// whole cart, pending-cart cancel cancels its subscriptions, and the
// single-plan path still works. No network: gateway calls are only
// exercised up to the guards that run before any fetch.
import { execSync } from "node:child_process";
import { createHmac } from "node:crypto";
import { existsSync, readFileSync, rmSync } from "node:fs";

const DB_FILE = "/tmp/agentluice-cart-test.db";
rmSync(DB_FILE, { force: true });
process.env.DATABASE_URL = `file:${DB_FILE}`;
delete process.env.RAZORPAY_KEY_ID;
delete process.env.RAZORPAY_KEY_SECRET;
delete process.env.RAZORPAY_WEBHOOK_SECRET;

// Schema: prefer the seeded preview DB shape (acceptance-test pattern),
// else replay the committed SQLite migrations. Then apply the cart
// migration itself, so the migration SQL is exercised either way.
if (existsSync("prisma/preview-seed.db")) {
  execSync(`sqlite3 prisma/preview-seed.db .schema | sqlite3 ${DB_FILE}`, { stdio: "pipe" });
} else {
  const dirs = execSync("ls prisma/migrations", { encoding: "utf8" }).trim().split("\n")
    .filter((d) => /^\d+_/.test(d) && !d.includes("plan_cart")).sort();
  for (const d of dirs)
    execSync(`sqlite3 ${DB_FILE} < prisma/migrations/${d}/migration.sql`, { stdio: "pipe" });
}
execSync(`sqlite3 ${DB_FILE} < prisma/migrations/20261222010000_plan_cart_checkout/migration.sql`,
  { stdio: "pipe" });

let passed = 0, failed = 0;
const ok = (name: string, cond: boolean, extra = "") => {
  if (cond) { passed++; console.log("PASS", name); }
  else { failed++; console.log("FAIL", name, extra); }
};

async function main() {
  const {
    parseQueue, nextCheckoutPath, cartSlugs, cartItemSlug, parseCartItemSlug,
    checkoutPath, CART_ORDER_KIND,
  } = await import("../src/lib/checkout-queue");
  const rz = await import("../src/lib/integrations");

  /* ---------- cart / queue helpers ---------- */
  ok("cart slugs = first + queue, deduped",
    cartSlugs("website", ["whatsapp", "website", "social"]).join() === "website,whatsapp,social");
  ok("cart itemSlug round-trips",
    parseCartItemSlug(cartItemSlug(["website", "ads"])).join() === "website,ads");
  ok("single slug parses as one-item cart", parseCartItemSlug("website").join() === "website");
  ok("queue fallback path unchanged",
    nextCheckoutPath(["ads", "geo"], "YEARLY") === "/checkout?plan=ads&billing=YEARLY&queue=geo");
  ok("cart checkout path", checkoutPath(["website", "ads"], "MONTHLY")
    === "/checkout?plan=website&billing=MONTHLY&queue=ads");
  ok("sequential fallback path", checkoutPath(["website", "ads"], "MONTHLY", { sequential: true })
    === "/checkout?plan=website&billing=MONTHLY&queue=ads&mode=sequential");
  ok("removing first cart item promotes next",
    checkoutPath(["ads", "geo"], "MONTHLY") === "/checkout?plan=ads&billing=MONTHLY&queue=geo");
  ok("queue parser still drops junk", parseQueue("website,../etc,WEBSITE").join() === "website");

  /* ---------- Razorpay: absent / placeholder / partial keys ---------- */
  ok("no keys -> not configured", !rz.razorpayConfigured() && !rz.razorpayWebhookConfigured());
  ok("no keys -> order creation returns null (test fallback territory)",
    (await rz.razorpayCreateOrder(99900, "order123")) === null);
  process.env.RAZORPAY_KEY_ID = "rzp_test_xxxxxxxx";
  process.env.RAZORPAY_KEY_SECRET = "placeholder-secret-value";
  ok("placeholder keys -> not configured", !rz.razorpayConfigured());
  process.env.RAZORPAY_KEY_ID = "rzp_test_1234567890abcd";
  delete process.env.RAZORPAY_KEY_SECRET;
  ok("partial keys -> not configured", !rz.razorpayConfigured());
  process.env.RAZORPAY_KEY_SECRET = "testsecret0123456789abcdef";
  ok("test keys -> configured (rehearsal mode)", rz.razorpayConfigured());

  /* ---------- order-creation guards (throw before any fetch) ---------- */
  for (const [label, amount, receipt] of [
    ["zero amount", 0, "order123"], ["below ₹1 minimum", 99, "order123"],
    ["non-integer amount", 999.5, "order123"], ["absurd amount", 999_000_000, "order123"],
    ["bad receipt", 99900, "../etc/passwd"], ["overlong receipt", 99900, "x".repeat(41)],
  ] as const) {
    let threw = false;
    try { await rz.razorpayCreateOrder(amount, receipt); } catch { threw = true; }
    ok(`order guard refuses ${label}`, threw);
  }

  /* ---------- signatures: HMAC, fail closed ---------- */
  const paySig = createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update("order_123456|pay_123456").digest("hex");
  ok("payment signature verifies", rz.razorpayVerifyPayment("order_123456", "pay_123456", paySig));
  ok("payment signature rejects wrong payment",
    !rz.razorpayVerifyPayment("order_123456", "pay_999999", paySig));
  ok("payment signature rejects malformed ids",
    !rz.razorpayVerifyPayment("order123", "pay_123456", paySig));
  const body = JSON.stringify({ event: "payment.captured" });
  const hookSig = createHmac("sha256", "whsec-test-value").update(body).digest("hex");
  ok("webhook fails closed without secret", !rz.razorpayVerifyWebhook(body, hookSig));
  process.env.RAZORPAY_WEBHOOK_SECRET = "whsec-test-value";
  ok("webhook signature verifies", rz.razorpayVerifyWebhook(body, hookSig));
  ok("webhook rejects tampered body", !rz.razorpayVerifyWebhook(body + " ", hookSig));
  ok("webhook rejects empty body/signature",
    !rz.razorpayVerifyWebhook("", hookSig) && !rz.razorpayVerifyWebhook(body, ""));

  /* ---------- test-payment fallback gate ---------- */
  process.env.ALLOW_TEST_PAYMENTS = "1";
  delete process.env.ALLOW_TEST_PAYMENTS_UNTIL;
  ok("explicit test payments allowed", rz.testPaymentsAllowed());
  process.env.ALLOW_TEST_PAYMENTS = "";
  const prevEnv = process.env.NODE_ENV;
  (process.env as Record<string, string | undefined>).NODE_ENV = "production";
  ok("production without explicit flag: no free activation", !rz.testPaymentsAllowed());
  (process.env as Record<string, string | undefined>).NODE_ENV = prevEnv;
  delete process.env.RAZORPAY_KEY_ID;
  delete process.env.RAZORPAY_KEY_SECRET;
  delete process.env.RAZORPAY_WEBHOOK_SECRET;

  /* ---------- DB: cart order lifecycle ---------- */
  const { db } = await import("../src/lib/db");
  const { activateOrder, cancelPendingOrder, refundOrder, createOrderTx } =
    await import("../src/lib/orders");
  const { getSettings } = await import("../src/lib/settings");
  const settings = await getSettings();
  const user = await db.user.create({
    data: { name: "Cart Buyer", email: "cart@example.test", passwordHash: "x" },
  });
  const planRows: { id: string; slug: string; name: string; monthlyPaise: number }[] = [];
  for (const [slug, name, monthlyPaise] of [
    ["website", "Website", 99900], ["whatsapp", "WhatsApp", 149900], ["social", "Social Media", 499900],
  ] as const)
    planRows.push(await db.plan.create({
      data: { slug, name, monthlyPaise, yearlyPaise: monthlyPaise * 10 },
    }));
  const total = planRows.reduce((s, q) => s + q.monthlyPaise, 0);

  // One cart order + pending subscriptions sharing it (unique dropped).
  const cartOrder = await db.$transaction(async (tx) => {
    const o = await createOrderTx(tx, user.id, CART_ORDER_KIND,
      "website,whatsapp,social", "Website + WhatsApp + Social Media plans",
      "MONTHLY", total, "cart-test-key-1", settings, { reusePending: true });
    for (const q of planRows)
      await tx.subscription.create({
        data: { userId: user.id, planId: q.id, orderId: o.id, billing: "MONTHLY", status: "PENDING_PAYMENT", currentPeriodEnd: new Date() },
      });
    return o;
  });
  ok("cart order total = sum of plans", cartOrder.amountPaise === total, String(cartOrder.amountPaise));
  ok("cart subscriptions share the one order",
    (await db.subscription.count({ where: { orderId: cartOrder.id } })) === 3);

  const act = await activateOrder(cartOrder.id, user.email, `test-${cartOrder.id}`, true);
  ok("cart activation ok (test-mode fallback)", act.ok && !act.already);
  const subs = await db.subscription.findMany({ where: { userId: user.id } });
  ok("all cart services Active together",
    subs.length === 3 && subs.every((s) => s.status === "ACTIVE" && s.orderId === cartOrder.id));
  const endBefore = subs.map((s) => s.currentPeriodEnd.getTime()).join();
  const again = await activateOrder(cartOrder.id, user.email, `test-${cartOrder.id}`, true);
  const subs2 = await db.subscription.findMany({ where: { userId: user.id } });
  ok("re-activation idempotent (no double extension)",
    again.ok && again.already && subs2.map((s) => s.currentPeriodEnd.getTime()).join() === endBefore);
  ok("one invoice, paid", (await db.invoice.count({ where: { orderId: cartOrder.id, status: "PAID" } })) === 1);
  ok("service task per cart service",
    (await db.serviceTask.count({ where: { orderId: cartOrder.id } })) === 3);

  const refund = await refundOrder(cartOrder.id, "admin@example.test");
  const subs3 = await db.subscription.findMany({ where: { userId: user.id } });
  ok("cart refund revokes every service",
    refund.ok && subs3.every((s) => s.status === "CANCELLED"));
  ok("cart invoice credited, not voided",
    (await db.invoice.count({ where: { orderId: cartOrder.id, status: "CREDITED" } })) === 1);

  // Single-plan regression + pending cart cancel.
  const single = await db.$transaction((tx) =>
    createOrderTx(tx, user.id, "PLAN", "website", "Website plan", "MONTHLY",
      99900, "single-test-key-1", settings, { reusePending: true }));
  const actSingle = await activateOrder(single.id, user.email, `test-${single.id}`, true);
  const webSub = await db.subscription.findUnique({
    where: { userId_planId: { userId: user.id, planId: planRows[0].id } },
  });
  ok("single-plan order still activates", actSingle.ok && webSub?.status === "ACTIVE");

  const pendingCart = await db.$transaction(async (tx) => {
    const o = await createOrderTx(tx, user.id, CART_ORDER_KIND,
      "whatsapp,social", "WhatsApp + Social Media plans", "MONTHLY",
      149900 + 499900, "cart-test-key-2", settings, { reusePending: true });
    for (const q of planRows.slice(1))
      await tx.subscription.update({
        where: { userId_planId: { userId: user.id, planId: q.id } },
        data: { status: "PENDING_PAYMENT", orderId: o.id },
      });
    return o;
  });
  const cancelled = await cancelPendingOrder(pendingCart.id, user.email, user.id);
  const subs4 = await db.subscription.findMany({
    where: { userId: user.id, planId: { in: planRows.slice(1).map((q) => q.id) } },
  });
  ok("pending cart cancel cancels its subscriptions",
    cancelled.ok && subs4.every((s) => s.status === "CANCELLED"));
  ok("cancelled cart invoice voided",
    (await db.invoice.count({ where: { orderId: pendingCart.id, status: "VOID" } })) === 1);

  // Static guards: one-confirm wiring + fallback preserved in source.
  const actions = readFileSync("src/lib/pdf-actions.ts", "utf8");
  ok("checkout defaults to cart, sequential is explicit fallback",
    actions.includes('str(fd, "mode") !== "sequential"') && actions.includes("checkoutCartAction"));
  const webhook = readFileSync("src/app/api/webhooks/razorpay/route.ts", "utf8");
  ok("webhook signature-verified before activation",
    webhook.indexOf("razorpayVerifyWebhook") < webhook.indexOf("activateOrder"));

  console.log(`${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
