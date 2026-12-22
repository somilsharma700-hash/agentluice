"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomBytes } from "crypto";
import { promises as dns } from "dns";
import { db, audit, emitEvent, safeJson, isPostgres } from "./db";
import { requireUser, requirePermission, clientIp, assertStepUp, hashPassword, hashToken } from "./auth";
import { can, isStaff, normalizeRole } from "./rbac";
import { isActive } from "./status";
import {
  activateOrder, cancelPendingOrder, refundOrder, invoiceTransitionError,
  createOrderTx, nextInvoiceNumber,
} from "./orders";
import { getSettings, computeTax, sellerSnapshot } from "./settings";
import { snapshotSite, validateForPublish, basicsOf } from "./site-versions";
import { notifyUser } from "./notify";
import { parseQueue, queueParam, nextCheckoutPath, CART_ORDER_KIND, cartSlugs, cartItemSlug, parseCartItemSlug, checkoutPath } from "./checkout-queue";
import { queueTeamEmail } from "./jobs";
import { indianMobile } from "./phone";
import {
  appUrl, aiDraftCopy, razorpayFetchPayment, razorpayVerifyPayment, registrarRegister, razorpayConfigured, razorpayRefund, testPaymentsAllowed, emailConfigured, sendEmail,
} from "./integrations";

// When an email provider is connected, money/publish/domain actions need a
// verified email (anti-impersonation + Sybil cost control). Until then the
// signup IP cap + global caps carry the risk, honestly.
function emailGate(user: { emailVerifiedAt: Date | null }, back: string) {
  if (emailConfigured() && !user.emailVerifiedAt)
    redirect(err(back, "Please verify your email first — we sent a link when you signed up. You can resend it from your dashboard."));
}

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const withParam = (p: string, k: string, m: string) => {
  const [path, hash] = p.split("#");
  return `${path}${path.includes("?") ? "&" : "?"}${k}=${encodeURIComponent(m)}${hash ? `#${hash}` : ""}`;
};
const err = (p: string, m: string) => withParam(p, "error", m);
const note = (p: string, m: string) => withParam(p, "notice", m);
const DEVA: Record<string, string> = { "अ":"a","आ":"aa","इ":"i","ई":"ee","उ":"u","ऊ":"oo","ए":"e","ऐ":"ai","ओ":"o","औ":"au","क":"k","ख":"kh","ग":"g","घ":"gh","ङ":"ng","च":"ch","छ":"chh","ज":"j","झ":"jh","ञ":"ny","ट":"t","ठ":"th","ड":"d","ढ":"dh","ण":"n","त":"t","थ":"th","द":"d","ध":"dh","न":"n","प":"p","फ":"ph","ब":"b","भ":"bh","म":"m","य":"y","र":"r","ल":"l","व":"v","श":"sh","ष":"sh","स":"s","ह":"h","ा":"a","ि":"i","ी":"ee","ु":"u","ू":"oo","े":"e","ै":"ai","ो":"o","ौ":"au","ं":"n","ँ":"n","ः":"h","्":"","०":"0","१":"1","२":"2","३":"3","४":"4","५":"5","६":"6","७":"7","८":"8","९":"9" };
const slugify = (s: string) => [...s].map((c) => DEVA[c] ?? c).join("").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
const RESERVED = new Set(["admin", "www", "api", "app", "support", "louis", "agentluice", "mail", "login", "signup", "dashboard", "plans", "templates", "checkout", "site", "geo", "builder", "contact", "faq", "terms", "privacy", "trust", "ads", "whatsapp", "social-media", "how-it-works",
  "billing", "pay", "payment", "secure", "account", "auth", "help", "status", "official", "agentluice", "agentluice", "verify", "reset", "register", "invoice", "internal", "staging", "demo", "team", "staff", "owner", "system", "root", "webmail", "ftp", "cdn", "assets", "static", "blog", "news", "careers", "legal", "security", "abuse", "postmaster", "noreply", "no-reply"]);
const isReservedSub = (sub: string) =>
  RESERVED.has(sub) || sub.includes("louis") || sub.includes("agentluice");
const idem = (fd: FormData) => {
  const v = str(fd, "idem");
  return /^[A-Za-z0-9-]{8,80}$/.test(v) ? v : null;
};
const HOST_RE = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/;
const cleanHost = (raw: string) =>
  raw.toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/\.$/, "");

/* ---------- Orders: transactional, idempotent, pending until paid ---------- */

/* ---------- Enquiry ---------- */

export async function inquiryAction(fd: FormData) {
  if (str(fd, "website")) redirect("/contact?sent=1"); // honeypot: silently drop bots
  const name = str(fd, "name").slice(0, 80), email = str(fd, "email").toLowerCase().slice(0, 160);
  if (fd.get("consent") !== "on")
    redirect(err("/contact", "Please tick the consent box so we may contact you about this enquiry."));
  if (name.length < 2 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
    redirect(err("/contact", "Please enter your name and a valid email."));
  const phoneRawIn = str(fd, "phone").trim();
  const phoneNorm = phoneRawIn ? indianMobile(phoneRawIn) : "";
  if (phoneRawIn && !phoneNorm)
    redirect(err("/contact", "Please enter a 10-digit mobile number starting with 6–9 (with or without +91)."));
  const key = idem(fd);
  if (key && (await db.lead.findFirst({ where: { idemKey: key, email } }))) redirect("/contact?sent=1");
  const since = new Date(Date.now() - 3600000);
  const ip = await clientIp();
  const [byEmail, recent] = await Promise.all([
    db.lead.count({ where: { email, createdAt: { gte: since } } }),
    db.event.count({ where: { type: "inquiry-ip", detail: ip, createdAt: { gte: since } } }),
  ]);
  if (byEmail >= 5 || (ip && recent >= 20))
    redirect(err("/contact", "Too many enquiries in the last hour. Please wait a little."));
  const interest = ["Website", "WhatsApp", "Social Media", "Ads", "GEO / AI", "General"].includes(str(fd, "interest"))
    ? str(fd, "interest") : "General";
  // Never auto-link by email alone: the sender has not proven they own it.
  const account = null;
  const lead = await db.lead.create({
    data: {
      name, email, userId: null, idemKey: key,
      phone: phoneNorm ?? "", business: str(fd, "business").slice(0, 120),
      interest, message: str(fd, "message").slice(0, 1000),
    },
  }).catch(async () => key ? db.lead.findFirst({ where: { idemKey: key, email } }) : null);
  if (!lead) redirect(err("/contact", "We could not save your enquiry. Please try again."));
  await audit("enquiry", "lead-create", lead!.id);
  await emitEvent("enquiry", undefined, interest);
  if (ip) await emitEvent("inquiry-ip", undefined, ip);
  await queueTeamEmail(`New enquiry: ${interest}`, `${name} (${email}) — ${str(fd, "business")}\n${str(fd, "message").slice(0, 500)}`);
  redirect("/contact?sent=1");
}

/* ---------- Checkout (plan / template) ---------- */


type CheckoutUser = Awaited<ReturnType<typeof requireUser>>;

/** Pending orders expire after 48h: no indefinite price lock. Cancel via
 *  the shared path so invoice + pending subscription stay in step. */
async function expireStalePending(user: CheckoutUser) {
  const stale = await db.order.findMany({
    where: { userId: user.id, status: "PENDING_PAYMENT", createdAt: { lt: new Date(Date.now() - 48 * 3600000) } },
    select: { id: true },
  }).catch(() => []);
  for (const o of stale) {
    const c = await cancelPendingOrder(o.id, user.email, user.id).catch(() => null);
    if (!c?.ok) redirect(err("/dashboard/orders", "An expired unpaid order could not be closed. Please cancel it in Orders & invoices, then try checkout again — nothing was charged."));
  }
}

/** A pending order (single or cart) that overlaps these slugs would
 *  double-sell a service if left alive beside a new checkout. One with
 *  a gateway order bound may be mid-payment in another tab: never
 *  cancel it from here — send the buyer to finish/cancel it first.
 *  The rest are superseded by the new checkout and cancelled. */
async function supersedeOverlappingPending(user: CheckoutUser, slugs: string[], exceptOrderId?: string) {
  const pending = await db.order.findMany({
    where: { userId: user.id, status: "PENDING_PAYMENT", kind: { in: ["PLAN", CART_ORDER_KIND] } },
  });
  for (const o of pending) {
    if (o.id === exceptOrderId) continue;
    const theirs = o.kind === CART_ORDER_KIND ? parseCartItemSlug(o.itemSlug) : [o.itemSlug];
    if (!theirs.some((slug) => slugs.includes(slug))) continue;
    if (o.gatewayOrderId)
      redirect(err("/dashboard/orders", "You already have an unpaid order for one of these services with payment started. Finish it with Pay now, or cancel it, then check out again — nothing extra was charged."));
    const c = await cancelPendingOrder(o.id, user.email, user.id).catch(() => null);
    if (!c?.ok) redirect(err("/dashboard/orders", "Your earlier unpaid order could not be closed, so no new order was placed. Cancel it in Orders & invoices, then try again — nothing was charged."));
  }
}

/**
 * Single-cart checkout: several plans, ONE confirm, one PLAN_CART
 * order, one payment, one invoice; activation (test, Razorpay verify,
 * webhook, admin mark-paid) turns every service Active together.
 * Idempotent on the form key exactly like single-plan checkout.
 * The sequential queue remains as the mode=sequential fallback.
 */
async function checkoutCartAction(user: CheckoutUser, slugs: string[], billing: string, fd: FormData) {
  const found = await db.plan.findMany({ where: { slug: { in: slugs }, active: true } });
  const plans = slugs.map((slug) => found.find((q) => q.slug === slug));
  if (plans.some((q) => !q))
    redirect(err("/plans", "One service in your selection is not available. Please review your selection and try again."));
  const cart = plans as NonNullable<(typeof plans)[number]>[];
  const itemSlug = cartItemSlug(slugs);
  const itemName = `${cart.map((q) => q.name).join(" + ")} plans`;
  const amount = cart.reduce((sum, q) => sum + (billing === "YEARLY" ? q.yearlyPaise : q.monthlyPaise), 0);
  const back = checkoutPath(slugs, billing);
  emailGate(user, back);
  let key = idem(fd);
  const replay = key ? await db.order.findFirst({ where: { idemKey: key, userId: user.id } }) : null;
  if (replay && (replay.kind !== CART_ORDER_KIND || replay.itemSlug !== itemSlug || replay.billing !== billing)) {
    key = null; // stale key from another checkout: never replay/skip this cart
  } else if (replay?.status === "PAID") {
    redirect(note("/dashboard/orders", "Your order is already received."));
  } else if (replay) {
    key = null; // same cart still pending: pending branch below completes it
  }
  await expireStalePending(user);
  const settings = await getSettings();
  const expectedPaise = computeTax(amount, settings).totalPaise;
  const pending = await db.order.findFirst({
    where: { userId: user.id, kind: CART_ORDER_KIND, itemSlug, billing, status: "PENDING_PAYMENT" },
  });
  if (pending && pending.amountPaise === expectedPaise) {
    if (razorpayConfigured()) redirect(`/checkout/pay?order=${pending.id}&billing=${billing}`);
    if (!testPaymentsAllowed())
      redirect(note("/dashboard/orders", "Your order is saved. Online payment is being connected — our team will confirm payment with you and activate your services."));
    const r = await activateOrder(pending.id, user.email, `test-${pending.id}`, true);
    if (!r.ok) redirect(err("/dashboard/orders", "This order could not be completed. Contact support — do not pay again."));
    redirect(note("/dashboard", `Order complete — no payment taken on this page. ${cart.map((q) => q.name).join(" + ")} are Active. Your invoice is in Orders & invoices.`));
  }
  if (pending) {
    if (pending.gatewayOrderId)
      redirect(err("/dashboard/orders", "You already have an unpaid order for these services with payment started. Finish it with Pay now, or cancel it, then check out again — nothing extra was charged."));
    const c = await cancelPendingOrder(pending.id, user.email, user.id).catch(() => null);
    if (!c?.ok) redirect(err("/dashboard/orders", "Your earlier unpaid order could not be closed, so no new order was placed. Cancel it in Orders & invoices, then try again — nothing was charged."));
  }
  await supersedeOverlappingPending(user, slugs);
  const order = await db.$transaction(async (tx) => {
    const o = await createOrderTx(tx, user.id, CART_ORDER_KIND, itemSlug, itemName, billing, amount, key, settings, { reusePending: true });
    for (const q of cart) {
      const existing = await tx.subscription.findUnique({
        where: { userId_planId: { userId: user.id, planId: q.id } },
      });
      if (!existing)
        await tx.subscription.create({
          data: { userId: user.id, planId: q.id, orderId: o.id, billing, status: "PENDING_PAYMENT", currentPeriodEnd: new Date() },
        });
      else if (!isActive(existing))
        await tx.subscription.update({
          where: { id: existing.id },
          data: { status: "PENDING_PAYMENT", billing, orderId: o.id, cancelAtPeriodEnd: false },
        });
      // An already-active service stays Active until the cart is paid;
      // activation then extends it from its current end date.
    }
    return o;
  }).catch(async () => (key ? db.order.findFirst({ where: { idemKey: key, userId: user.id, kind: CART_ORDER_KIND, itemSlug } }) : null));
  if (!order) redirect(err(back, "We could not place the order. Please try again."));
  await audit(user.email, "order-plan-cart", order!.id, user.id);
  await emitEvent("order", user.id, `${CART_ORDER_KIND}:${itemSlug}`);
  if (razorpayConfigured()) {
    await queueTeamEmail(`New order: ${itemName} ${billing.toLowerCase()}`, `${user.name} (${user.email}) started a cart checkout (${itemName}).`);
    redirect(`/checkout/pay?order=${order!.id}&billing=${billing}`);
  }
  if (!testPaymentsAllowed())
    redirect(note("/dashboard/orders", "Your order is saved. Online payment is being connected — our team will confirm payment with you and activate your services."));
  // Keys absent + explicit test payments: the fallback completes the
  // whole cart in one confirm, exactly as the gateway will.
  const activated = await activateOrder(order!.id, user.email, `test-${order!.id}`, true);
  if (!activated.ok)
    redirect(err(back, "This order could not be completed. Please try again — do not pay again."));
  await queueTeamEmail(`New test order (no payment taken): ${itemName} ${billing.toLowerCase()}`, `${user.name} (${user.email}) completed a test cart order for ${itemName}. No money was taken; services are Active for testing.`);
  redirect(note("/dashboard", `Order complete — no payment taken on this page. ${cart.map((q) => q.name).join(" + ")} are Active. Your invoice is in Orders & invoices.`));
}

export async function checkoutPlanAction(fd: FormData) {
  const user = await requireUser();
  const plan = await db.plan.findUnique({ where: { slug: str(fd, "plan") } });
  if (!plan || !plan.active) redirect(err("/plans", "That plan is not available."));
  const billing = str(fd, "billing") === "YEARLY" ? "YEARLY" : "MONTHLY";
  const amount = billing === "YEARLY" ? plan!.yearlyPaise : plan!.monthlyPaise;
  // Default: plan + queue is ONE cart, bought in a single confirm.
  // mode=sequential is the preserved queue fallback (one service at a
  // time, stop after any step). Slugs are re-validated server-side in
  // both paths, so a tampered cart/queue only buys real plans.
  const queue = parseQueue(str(fd, "queue"), plan!.slug);
  if (queue.length && str(fd, "mode") !== "sequential")
    return checkoutCartAction(user, cartSlugs(plan!.slug, queue), billing, fd);
  const nextStep = nextCheckoutPath(queue, billing);
  // Email gate returns to THIS checkout (queue intact), never /plans.
  emailGate(user, `/checkout?plan=${plan!.slug}&billing=${billing}${queueParam(queue)}`);
  let key = idem(fd);
  const replay = key ? await db.order.findFirst({ where: { idemKey: key, userId: user.id } }) : null;
  if (replay && (replay.kind !== "PLAN" || replay.itemSlug !== plan!.slug)) {
    // Stale idempotency key carried over from the previous queued
    // checkout step: it must not replay/skip this plan. Drop the key
    // and place this step's own order (unique [userId, idemKey]).
    key = null;
  } else if (replay?.status === "PAID") {
    redirect(nextStep ?? note("/dashboard/orders", "Your order is already received."));
  } else if (replay) {
    // Same plan still pending (double-click): fall through so the
    // pending branch below completes/pays it with the queue intact;
    // a fresh key avoids colliding with the pending order's key if
    // it has to be cancelled and re-placed.
    key = null;
  }
  await expireStalePending(user);
  const pending = await db.order.findFirst({
    where: { userId: user.id, kind: "PLAN", itemSlug: plan!.slug, status: "PENDING_PAYMENT" },
  });
  const settings = await getSettings();
  const expectedPaise = computeTax(amount, settings).totalPaise;
  // No pending loop: paying at checkout completes the SAME pending order
  // only when billing AND amount still match today's price/tax. A price
  // or tax change since the order was placed must never silently charge
  // the old amount under new checkout copy — cancel and re-place instead.
  if (pending && pending.billing === billing && pending.amountPaise === expectedPaise) {
    if (razorpayConfigured())
      redirect(`/checkout/pay?order=${pending.id}&billing=${billing}${queueParam(queue)}`);
    if (!testPaymentsAllowed())
      redirect(nextStep ?? note("/dashboard/orders", "Your order is saved. Online payment is being connected — our team will confirm payment with you and activate the service."));
    const r = await activateOrder(pending.id, user.email, `test-${pending.id}`, true);
    if (!r.ok) redirect(err("/dashboard/orders", "This order could not be completed. Contact support — do not pay again."));
    if (nextStep) redirect(nextStep);
    redirect(note("/dashboard", `Order complete — no payment taken on this page. ${plan!.name} is Active. Your invoice is in Orders & invoices.`));
  }
  if (pending) {
    const c = await cancelPendingOrder(pending.id, user.email, user.id).catch(() => null);
    if (!c?.ok) redirect(err("/dashboard/orders", "Your earlier unpaid order could not be closed, so no new order was placed. Cancel it in Orders & invoices, then try again — nothing was charged."));
  }
  // A pending cart containing this plan must not survive beside the
  // single purchase (paying it later would double-sell the service).
  await supersedeOverlappingPending(user, [plan!.slug], pending?.id);
  const existing = await db.subscription.findUnique({
    where: { userId_planId: { userId: user.id, planId: plan!.id } },
  });
  const renewing = isActive(existing);
  const order = await db.$transaction(async (tx) => {
    const o = await createOrderTx(tx, user.id, "PLAN", plan!.slug, `${plan!.name} plan`, billing, amount, key, settings, { reusePending: true });
    if (!existing)
      await tx.subscription.create({
        data: { userId: user.id, planId: plan!.id, orderId: o.id, billing, status: "PENDING_PAYMENT", currentPeriodEnd: new Date() },
      });
    else if (!renewing)
      await tx.subscription.update({
        where: { id: existing.id },
        data: { status: "PENDING_PAYMENT", billing, orderId: o.id, cancelAtPeriodEnd: false },
      });
    return o;
  }).catch(async () => (key ? db.order.findFirst({ where: { idemKey: key, userId: user.id, kind: "PLAN", itemSlug: plan!.slug } }) : null));
  if (!order) redirect(err("/plans", "We could not place the order. Please try again."));
  await audit(user.email, "order-plan", order!.id, user.id);
  await emitEvent("order", user.id, `PLAN:${plan!.slug}`);
  if (razorpayConfigured()) {
    await queueTeamEmail(`New order: ${plan!.name} ${billing.toLowerCase()}`, `${user.name} (${user.email}) started a ${plan!.name} checkout.`);
    redirect(`/checkout/pay?order=${order!.id}&billing=${billing}${queueParam(queue)}`);
  }
  if (!testPaymentsAllowed())
    redirect(nextStep ?? note("/dashboard/orders", "Your order is saved. Online payment is being connected — our team will confirm payment with you and activate the service."));
  // Payment gateway not connected yet: one-click test payment completes the
  // order end to end (paid -> Active -> invoice), exactly as the real
  // gateway will once connected. The checkout page carries the honest line.
  const activated = await activateOrder(order!.id, user.email, `test-${order!.id}`, true);
  if (!activated.ok)
    redirect(err(`/checkout?plan=${plan!.slug}&billing=${billing}${queueParam(queue)}`, "This order could not be completed. Please try again — do not pay again."));
  await queueTeamEmail(`New test order (no payment taken): ${plan!.name} ${billing.toLowerCase()}`, `${user.name} (${user.email}) completed a test order for ${plan!.name}. No money was taken; service is Active for testing.`);
  if (nextStep) redirect(nextStep);
  redirect(note("/dashboard",
    renewing
      ? `Order complete — no payment taken on this page. ${plan!.name} is extended from its current end date. Your invoice is in Orders & invoices.`
      : `Order complete — no payment taken on this page. ${plan!.name} is Active. Your invoice is in Orders & invoices.`));
}

export async function buyTemplateAction(fd: FormData) {
  const user = await requireUser();
  emailGate(user, "/templates");
  const t = await db.template.findUnique({ where: { slug: str(fd, "template") } });
  if (!t || !t.active) redirect(err("/templates", "That template is not available."));
  const backRaw = str(fd, "back");
  const back = backRaw.startsWith("/dashboard/") && !backRaw.startsWith("//") && !/[\u0000-\u0020\u007f\\]/.test(backRaw) ? backRaw : "/dashboard/builder";
  if (t!.tier !== "PAID") redirect(note(back, `${t!.name} is included with the Website plan.`));
  const owned = await db.templatePurchase.findUnique({
    where: { userId_templateId: { userId: user.id, templateId: t!.id } },
  });
  if (owned) redirect(note(back, `${t!.name} is already unlocked for your account.`));
  const key = idem(fd);
  if (key && (await db.order.findFirst({ where: { idemKey: key, userId: user.id } })))
    redirect(note(back, "Your template order is already received."));
  const pending = await db.order.findFirst({
    where: { userId: user.id, kind: "TEMPLATE", itemSlug: t!.slug, status: "PENDING_PAYMENT" },
  });
  const settings = await getSettings();
  if (pending && pending.amountPaise === computeTax(t!.pricePaise, settings).totalPaise)
    redirect(note("/dashboard/orders", `Your ${t!.name} order is awaiting payment. Use Pay now to resume it, or Cancel order to start again.`));
  if (pending) {
    const c = await cancelPendingOrder(pending.id, user.email, user.id).catch(() => null);
    if (!c?.ok) redirect(err("/dashboard/orders", "Your earlier unpaid template order could not be closed, so no new order was placed. Cancel it in Orders & invoices, then try again — nothing was charged."));
  }
  const order = await db.$transaction((tx) =>
    createOrderTx(tx, user.id, "TEMPLATE", t!.slug, `${t!.name} template`, "ONE_TIME", t!.pricePaise, key, settings, { reusePending: true })
  ).catch(async () => (key ? db.order.findFirst({ where: { idemKey: key, userId: user.id } }) : null));
  if (!order) redirect(err(back, "We could not place the order. Please try again."));
  await audit(user.email, "order-template", order!.id, user.id);
  await emitEvent("order", user.id, `TEMPLATE:${t!.slug}`);
  if (razorpayConfigured()) redirect(`/checkout/pay?order=${order!.id}&back=${encodeURIComponent(back)}`);
  if (!testPaymentsAllowed())
    redirect(note(back, "Your template order is saved. Online payment is being connected — our team will confirm payment and unlock it."));
  await activateOrder(order!.id, user.email, `test-${order!.id}`, true);
  await queueTeamEmail(`Template test order (no payment taken): ${t!.name}`, `${user.name} (${user.email}) completed a test order for ${t!.name}. No money was taken.`);
  redirect(note(back, `Order complete — no payment taken on this page. ${t!.name} is unlocked — you can publish with it now.`));
}

/** Razorpay checkout callback verification (active once keys are connected). */
export async function verifyRazorpayPaymentAction(fd: FormData) {
  const user = await requireUser();
  const order = await db.order.findFirst({ where: { id: str(fd, "orderId"), userId: user.id } });
  if (!order) redirect(err("/dashboard/orders", "Order not found."));
  if (order!.status !== "PENDING_PAYMENT")
    redirect(err("/dashboard/orders", "This order is not awaiting payment. If money was deducted, contact support."));
  // Signature must be for the gateway order created for THIS order — a
  // valid signature from a cheaper order must never unlock this one.
  const gatewayOrderId = str(fd, "razorpay_order_id");
  const paymentId = str(fd, "razorpay_payment_id");
  if (!order!.gatewayOrderId || gatewayOrderId !== order!.gatewayOrderId)
    redirect(err("/dashboard/orders", "Payment could not be verified. If money was deducted, contact support."));
  const ok = razorpayVerifyPayment(gatewayOrderId, paymentId, str(fd, "razorpay_signature"));
  if (!ok) redirect(err("/dashboard/orders", "Payment could not be verified. If money was deducted, contact support."));
  const payment = await razorpayFetchPayment(paymentId);
  if (!payment || payment.order_id !== gatewayOrderId || payment.amount !== order!.amountPaise
      || payment.currency !== "INR" || payment.status !== "captured")
    redirect(err("/dashboard/orders", "Payment amount could not be confirmed. If money was deducted, contact support."));
  const result = await activateOrder(order!.id, user.email, paymentId);
  if (!result.ok)
    redirect(err("/dashboard/orders", "Payment received but the order could not be activated. Contact support — do not pay again."));
  // Legacy single orders advance through their queue; a cart order
  // already bought every queued service, so it never re-queues them.
  const nextStep = order!.kind === CART_ORDER_KIND ? null : nextCheckoutPath(
    parseQueue(str(fd, "queue"), order!.itemSlug),
    str(fd, "billing") === "YEARLY" ? "YEARLY" : "MONTHLY");
  if (nextStep) redirect(nextStep);
  redirect(note("/dashboard", "Payment received. Your service is now active."));
}

export async function cancelSubscriptionAction(fd: FormData) {
  const user = await requireUser();
  const plan = await db.plan.findUnique({ where: { slug: str(fd, "plan") } });
  if (!plan) redirect(err("/dashboard", "Plan not found."));
  const sub = await db.subscription.findUnique({
    where: { userId_planId: { userId: user.id, planId: plan!.id } },
  });
  if (!sub) redirect(err("/dashboard", "You do not have this plan."));
  if (isActive(sub)) {
    await db.subscription.update({ where: { id: sub!.id }, data: { cancelAtPeriodEnd: true } });
    await audit(user.email, "subscription-cancel-scheduled", plan!.slug, user.id);
    redirect(note("/dashboard", sub!.currentPeriodEnd > new Date() ? `${plan!.name} will stay active until ${sub!.currentPeriodEnd.toLocaleDateString("en-IN")} and will not renew after that.` : `${plan!.name} has ended. You can restart it any time from Plans.`));
  }
  await db.subscription.update({
    where: { id: sub!.id },
    data: { status: "CANCELLED", cancelAtPeriodEnd: false, graceUntil: null },
  });
  const pendingOrders = await db.order.findMany({
    where: { userId: user.id, kind: "PLAN", itemSlug: plan!.slug, status: "PENDING_PAYMENT" },
    select: { id: true },
  });
  for (const o of pendingOrders) await cancelPendingOrder(o.id, user.email, user.id);
  await audit(user.email, "subscription-cancelled", plan!.slug, user.id);
  redirect(note("/dashboard", `${plan!.name} order cancelled. You can choose it again any time.`));
}

export async function resumeSubscriptionAction(fd: FormData) {
  const user = await requireUser();
  const plan = await db.plan.findUnique({ where: { slug: str(fd, "plan") } });
  if (!plan) redirect(err("/dashboard", "Plan not found."));
  await db.subscription.updateMany({
    where: { userId: user.id, planId: plan!.id, status: "ACTIVE" },
    data: { cancelAtPeriodEnd: false },
  });
  await audit(user.email, "subscription-resumed", plan!.slug, user.id);
  redirect(note("/dashboard", `${plan!.name} will continue as before.`));
}

/* ---------- Pending order resume / cancel (no dead end, doc59) ---------- */

/** Resume payment for an existing pending order from Orders & invoices. */
export async function resumePendingOrderAction(fd: FormData) {
  const user = await requireUser();
  const order = await db.order.findFirst({ where: { id: str(fd, "orderId"), userId: user.id } });
  if (!order) redirect(err("/dashboard/orders", "Order not found."));
  if (order!.status === "PAID")
    redirect(note("/dashboard/orders", order!.testMode
      ? "This test order is already complete - no payment was taken. Your service is Active for testing."
      : "This order is already paid. Your service is active."));
  if (order!.status !== "PENDING_PAYMENT")
    redirect(err("/dashboard/orders", "This order is no longer awaiting payment. Place a new order from Plans."));
  if (order!.amountPaise <= 0) {
    await cancelPendingOrder(order!.id, user.email, user.id);
    redirect(err("/dashboard/orders", "That was a zero-amount request, not a payable order, so it has been closed. No money was taken."));
  }
  if (order!.createdAt < new Date(Date.now() - 48 * 3600000)) {
    await cancelPendingOrder(order!.id, user.email, user.id);
    redirect(err("/dashboard/orders", "That order expired after 48 hours so the price stays honest. Please place it again at the current price."));
  }
  await audit(user.email, "order-resume", order!.id, user.id);
  if (razorpayConfigured()) redirect(`/checkout/pay?order=${order!.id}`);
  if (!testPaymentsAllowed())
    redirect(note("/dashboard/orders", "Your order is saved and still awaiting payment. Online payment is being connected — our team will confirm payment with you, or you can cancel the order below."));
  const r = await activateOrder(order!.id, user.email, `test-${order!.id}`, true);
  if (!r.ok) redirect(err("/dashboard/orders", "This order could not be completed. Contact support — do not pay again."));
  redirect(note("/dashboard", "Order complete — no payment taken on this page. Your service is Active."));
}

/** Cancel own unpaid order; invoice is voided, nothing is charged. */
export async function cancelPendingOrderAction(fd: FormData) {
  const user = await requireUser();
  const r = await cancelPendingOrder(str(fd, "orderId"), user.email, user.id);
  if (!r.ok)
    redirect(err("/dashboard/orders", r.reason === "not-found"
      ? "Order not found."
      : "Only an unpaid order can be cancelled. For a paid order, ask support about a refund."));
  redirect(note("/dashboard/orders", r.already
    ? "That order was already cancelled. Nothing was charged."
    : "Order cancelled. Nothing was charged, and its invoice has been voided."));
}

/* ---------- Domains ---------- */

async function claimDomain(
  userId: string, host: string, kind: string,
  data: { status: string; provider?: string; siteId?: string }
) {
  let existing = await db.domain.findUnique({ where: { host } });
  // Unverified claims expire after 7 days so squatters cannot block the
  // real owner forever.
  if (existing && existing.userId !== userId && existing.status !== "ACTIVE"
      && Date.now() - existing.createdAt.getTime() > 7 * 86400000) {
    await db.domain.deleteMany({ where: { id: existing.id, status: { not: "ACTIVE" } } }).catch(() => {});
    existing = await db.domain.findUnique({ where: { host } });
  }
  if (existing && existing.userId !== userId) return { ok: false as const };
  const token = existing?.verificationToken || randomBytes(12).toString("hex");
  if (existing) {
    // Ownership-constrained update: a race can never mutate another account.
    const r = await db.domain.updateMany({
      where: { host, userId },
      data: { kind, status: data.status, provider: data.provider ?? existing.provider, siteId: data.siteId ?? existing.siteId, verificationToken: token, createdAt: new Date() },
    });
    if (r.count === 0) return { ok: false as const };
    return { ok: true as const, domain: await db.domain.findUnique({ where: { host } }) };
  }
  try {
    const domain = await db.domain.create({
      data: { userId, host, kind, status: data.status, provider: data.provider ?? "", siteId: data.siteId, verificationToken: token },
    });
    return { ok: true as const, domain };
  } catch {
    const now = await db.domain.findUnique({ where: { host } });
    return now && now.userId === userId ? { ok: true as const, domain: now } : { ok: false as const };
  }
}

export async function domainAction(fd: FormData) {
  const user = await requireUser();
  emailGate(user, "/dashboard/domain");
  const kindRaw = str(fd, "kind");
  const kind = kindRaw === "BUY_TEST" ? "BUY" : kindRaw;
  if (!["SUBDOMAIN", "BUY", "OWN"].includes(kind))
    redirect(err("/dashboard/domain", "Choose one of the three domain options."));
  // Basic caps so one account cannot reserve names/domains without
  // limit: max 10 domains total, max 3 AgentLuice subdomains.
  // Re-saving a host already on the account never counts as new.
  const domainCapReached = async (host: string, kind: string) => {
    const mine = await db.domain.findUnique({ where: { host }, select: { userId: true } });
    if (mine?.userId === user.id) return false;
    const [total, subs] = await Promise.all([
      db.domain.count({ where: { userId: user.id } }),
      kind === "SUBDOMAIN"
        ? db.domain.count({ where: { userId: user.id, kind: "SUBDOMAIN" } })
        : Promise.resolve(0),
    ]);
    return total >= 10 || subs >= 3;
  };
  const { reserveCap } = await import("./ratelimit");
  if (!(await reserveCap(`domain:${user.id}`, 10, 3600000, true)))
    redirect(err("/dashboard/domain", "Too many domain changes in the last hour. Please wait a little."));
  const siteIdRaw = str(fd, "siteId");
  const site = siteIdRaw
    ? await db.site.findFirst({ where: { id: siteIdRaw, userId: user.id }, select: { id: true } })
    : null;

  if (kind === "SUBDOMAIN") {
    const sub = slugify(str(fd, "subdomain"));
    if (sub.length < 3 || isReservedSub(sub))
      redirect(err("/dashboard/domain", "Choose a name of at least 3 letters or numbers. Some names are reserved."));
    const host = `${sub}.agentluice.site`;
    if (await domainCapReached(host, kind))
      redirect(err("/dashboard/domain", "You have reached the limit of saved names for this account (3 AgentLuice names). Remove one below, or contact support to add more."));
    // One real address: a published website already has its address.
    // Saving a different name here would create a second, dead address
    // that confuses the owner — refuse and point at the live one.
    const publishedSite = await db.site.findFirst({
      where: { userId: user.id, status: "PUBLISHED", subdomain: { not: null } },
      select: { subdomain: true },
    });
    if (publishedSite?.subdomain && publishedSite.subdomain !== sub)
      redirect(err("/dashboard/domain",
        `Your website is already live at /site/${publishedSite.subdomain} — that is its one address. A second name would not serve your website, so it was not saved.`));
    if (publishedSite?.subdomain === sub)
      redirect(note("/dashboard/domain",
        `Your website is already live at ${appUrl()}/site/${sub}. Nothing changed.`));
    const siteTaken = await db.site.findUnique({ where: { subdomain: sub } });
    if (siteTaken && siteTaken.userId !== user.id)
      redirect(err("/dashboard/domain", "That name is already taken. Try another name."));
const claim = await claimDomain(user.id, host, kind, { status: "ACTIVE", siteId: site?.id });
    if (!claim.ok) redirect(err("/dashboard/domain", "That name is already taken. Try another name."));
    await audit(user.email, "domain-subdomain", host, user.id);
    await emitEvent("domain", user.id, "SUBDOMAIN");
    redirect(note("/dashboard/domain",
      `Preview name saved. Publish your website from the builder and it will be live at ${appUrl()}/site/${sub}. A separate subdomain address is not serving yet.`));
  }

  const host = cleanHost(str(fd, "domain"));
  if (!HOST_RE.test(host) || host.length > 253 || host.endsWith(".agentluice.site") || host === "agentluice.site")
    redirect(err("/dashboard/domain", "Enter a domain like yourbusiness.com or yourbusiness.co.in."));
  if (await domainCapReached(host, kind))
    redirect(err("/dashboard/domain", "Domain limit reached for this account (10 domains). Remove one below, or contact support to add more."));

  if (kind === "BUY") {
    // A domain request is NOT an order: no price is known until the team
    // confirms availability, so creating a Rs.0 order + invoice (the old
    // behaviour, doc59 P0) faked a purchase. Save the request only; when
    // the team confirms a real price, a real order is raised for payment
    // before registration. Idempotent: re-submitting the same host just
    // reports the existing request, no duplicate team email.
    const existing = await db.domain.findUnique({ where: { host } });
    const alreadyMine = existing?.userId === user.id && existing.kind === "BUY"
      && existing.status === "PENDING_REGISTRATION";
    const claim = await claimDomain(user.id, host, kind, { status: "PENDING_REGISTRATION", siteId: site?.id });
    if (!claim.ok) redirect(err("/dashboard/domain", "That domain is already connected to another account."));
    if (!alreadyMine) {
      await registrarRegister(host, user.email); // no-op until registrar connected
      await audit(user.email, "domain-buy-request", host, user.id);
      await emitEvent("domain", user.id, "BUY");
      await queueTeamEmail(`Domain registration requested: ${host}`, `${user.name} (${user.email}) asked us to register ${host} in their name. Confirm availability and price, then raise a real order for payment before registering.`);
    }
    redirect(note("/dashboard/domain",
      alreadyMine
        ? `Your request for ${host} is already saved. Our team will confirm availability and price here — no payment has been taken and no invoice raised yet.`
        : `Domain request saved for ${host}. Our team will confirm availability and price, then ask you to pay before registering it in your name. No payment has been taken yet.`));
  }

  // OWN domain
  const provider = ["Manual DNS", "Namecheap", "Cloudflare", "GoDaddy", "Other"].includes(str(fd, "provider"))
    ? str(fd, "provider") : "Manual DNS";
  const claim = await claimDomain(user.id, host, kind, { status: "PENDING_DNS", provider, siteId: site?.id });
  if (!claim.ok) redirect(err("/dashboard/domain", "That domain is already connected to another account."));
  await audit(user.email, "domain-connect-start", host, user.id);
  await emitEvent("domain", user.id, "OWN");
  redirect(note("/dashboard/domain",
    `Add the verification TXT record shown below for ${host}, then press Check connection. Custom-domain setup is assisted — our team confirms when your domain is serving your website.`));
}

export async function checkDomainAction(fd: FormData) {
  const user = await requireUser();
  const d = await db.domain.findFirst({ where: { id: str(fd, "id"), userId: user.id } });
  if (!d) redirect(err("/dashboard/domain", "Domain not found."));
  if (d!.kind !== "OWN")
    redirect(note("/dashboard/domain", "Only a connected own domain needs DNS verification."));
  if (d!.lastCheckedAt && Date.now() - d!.lastCheckedAt.getTime() < 60000)
    redirect(note("/dashboard/domain", "We checked just now. DNS changes can take a few hours to appear — please wait a little before checking again."));
  const host = d!.host;
  const token = d!.verificationToken;
  let verified = false;
  let found = "";
  const withTimeout = <T,>(p: Promise<T>, fallback: T) =>
    Promise.race([p.catch(() => fallback),
      new Promise<T>((r) => setTimeout(() => r(fallback), 3000))]);
  try {
    const txt = await withTimeout(dns.resolveTxt(host), [] as string[][]);
    const txtSub = await withTimeout(dns.resolveTxt(`_agentluice.${host}`), [] as string[][]);
    const allTxt = [...txt, ...txtSub].map((r) => r.join(""));
    // Only the per-account TXT token proves ownership. A shared CNAME
    // target does not (anyone can point a domain they do not own at us).
    if (token && allTxt.some((v) => v.includes(`agentluice-verify=${token}`))) verified = true;
    found = allTxt.length ? "Some DNS records were found, but not the verification record yet." : "No verification record was found yet.";
  } catch {
    found = "We could not read DNS for this domain yet.";
  }
  await db.domain.update({
    where: { id: d!.id },
    data: {
      lastCheckedAt: new Date(),
      // Re-check can downgrade: a sold/expired domain must not stay ACTIVE.
      status: verified ? "ACTIVE" : "PENDING_DNS",
      checkNote: verified ? "Ownership verified. Custom-domain setup is assisted — our team confirms when this domain is serving your website; your preview link stays live meanwhile." : found,
    },
  });
  await audit(user.email, verified ? "domain-verified" : "domain-check", host, user.id);
  redirect(note("/dashboard/domain", verified
    ? `${host} ownership is verified. Our team will help finish custom-domain setup and confirm when it is serving your website — your preview link stays live meanwhile.`
    : `Verification requested for ${host}. ${found} Add the TXT record below, wait for DNS to spread, and check again — or ask our team to verify it for you.`));
}

export async function deleteDomainAction(fd: FormData) {
  const user = await requireUser();
  const d = await db.domain.findFirst({ where: { id: str(fd, "id"), userId: user.id } });
  if (!d) redirect(err("/dashboard/domain", "Domain not found."));
  const sub = d!.host.replace(/\.agentluice\.site$/, "");
  const liveSite = d!.kind === "SUBDOMAIN"
    ? await db.site.findFirst({ where: { subdomain: sub, userId: user.id, status: "PUBLISHED" } })
    : null;
  if (liveSite)
    redirect(err("/dashboard/domain", "This name is used by your published website. Unpublish the website first, then remove the name."));
  await db.domain.delete({ where: { id: d!.id } });
  await audit(user.email, "domain-removed", d!.host, user.id);
  redirect(note("/dashboard/domain", `${d!.host} removed from your account.`));
}

/* ---------- Builder ---------- */

export type SiteContent = {
  headline: string; about: string; servicesIntro: string; offers: string;
  faq: { q: string; a: string }[]; cta: string;
  blocks: Record<string, string>; manual: string[]; priceList?: boolean; sectionOrder?: string[];
};
const EXTRA_SECTIONS = ["Memberships", "Packages", "Gallery", "Collections", "New arrivals", "Batches", "Trainers", "Plans", "Courses", "Treatments", "Menu highlights", "Bridal", "Timings & location", "Meet your doctor", "Demo class", "Free trial", "Service area"];

function generateContent(
  site: { name: string; category: string; city: string; services: string },
  effects: string[], templateSections: string[]
): SiteContent {
  const premium = effects.includes("premium"), friendly = effects.includes("friendly"), short = effects.includes("short");
  const place = site.city ? ` in ${site.city}` : "";
  const headline = premium
    ? `${site.name} — considered ${site.category.toLowerCase()}${place}`
    : friendly
      ? `Welcome to ${site.name}! Your neighbourhood ${site.category.toLowerCase()}${place}`
      : `${site.name} — ${site.category}${place}`;
  const about = short
    ? `${site.name} serves customers${place}. Call or message us on WhatsApp to book or ask a question.`
    : premium
      ? `${site.name} is a ${site.category.toLowerCase()}${place} built on careful work and honest advice. Tell us what you need, and we will guide you to the right option — no pressure, no invented promises.`
      : `${site.name} is a ${site.category.toLowerCase()}${place}. We keep things simple: clear services, honest guidance, and easy booking on call or WhatsApp.`;
  const blocks: Record<string, string> = {};
  for (const s of templateSections)
    if (EXTRA_SECTIONS.includes(s)) blocks[s] = "";
  for (const e of effects)
    if (e.startsWith("block:")) blocks[e.slice(6)] = blocks[e.slice(6)] ?? "";
  return {
    headline, about,
    servicesIntro: site.services ? "Our services" : "Ask us about our services",
    offers: "", // never placeholder text: empty until the owner writes an offer
    faq: effects.includes("faq") ? [
      { q: "How do I book?", a: "Call us or message us on WhatsApp. We will confirm your time." },
      { q: "Where are you located?", a: site.city ? `We are in ${site.city}. Call us for directions.` : "Call us for our address and directions." },
      { q: "What are your timings?", a: "Message us on WhatsApp for today's timings." },
    ] : [],
    cta: effects.includes("whatsapp") ? "Book on WhatsApp" : "Call to book",
    blocks, manual: [], priceList: effects.includes("pricelist"),
  };
}


/** AI draft copy with a per-user daily cap and a call log for cost control. */
async function draftCopy(userId: string, input: Parameters<typeof aiDraftCopy>[0]) {
  const since = new Date(Date.now() - 86400000);
  const [today, globalToday] = await Promise.all([
    db.aiCallLog.count({ where: { userId, kind: "BUILDER", createdAt: { gte: since } } }).catch(() => 0),
    db.aiCallLog.count({ where: { createdAt: { gte: since } } }).catch(() => 0),
  ]);
  const globalCap = Math.max(1, Number(process.env.AI_GLOBAL_DAILY_CAP ?? 500) || 500);
  if (today >= 50 || globalToday >= globalCap) return null;
  const { reserveCap } = await import("./ratelimit");
  if (!(await reserveCap(`ai-builder:${userId}`, 50, 86400000, true))) return null;
  if (!(await reserveCap("ai-global", globalCap, 86400000, true))) return null;
  const started = Date.now();
  const ai = await aiDraftCopy(input).catch(() => null);
  // Log failures too: a provider error can still cost money, and unlogged
  // failures would let retry loops bypass the cap.
  await db.aiCallLog.create({
    data: {
      userId, provider: "openai-compatible", model: process.env.AI_MODEL || "default",
      kind: "BUILDER", latencyMs: Date.now() - started, status: ai ? "SUCCESS" : "FAILED",
    },
  }).catch(() => {});
  return ai;
}

export async function createSiteAction(fd: FormData) {
  const user = await requireUser();
  const t = await db.template.findUnique({ where: { slug: str(fd, "template") } });
  if (!t || !t.active) redirect(err("/dashboard/builder", "Choose a template first."));
  const name = str(fd, "name").slice(0, 80);
  if (name.length < 2) redirect(err("/dashboard/builder", "Enter your business name."));
  const key = idem(fd);
  if (key) {
    const dup = await db.site.findFirst({ where: { idemKey: key, userId: user.id } });
    if (dup && dup.userId === user.id) redirect(`/dashboard/builder/${dup.id}`);
  }
  const recent = await db.site.count({
    where: { userId: user.id, createdAt: { gte: new Date(Date.now() - 3600000) } },
  });
  if (recent >= 10) redirect(err("/dashboard/builder", "You have created several websites in the last hour. Please wait a little."));
  const phoneIn = str(fd, "phone").trim(), whatsappIn = str(fd, "whatsapp").trim();
  if ((phoneIn && !indianMobile(phoneIn)) || (whatsappIn && !indianMobile(whatsappIn)))
    redirect(err("/dashboard/builder", "That contact number does not look right. Enter a 10-digit mobile number starting with 6-9 (with or without +91), or leave it blank for now."));
  const basics = {
    name, category: str(fd, "category").slice(0, 60) || t!.category,
    city: str(fd, "city").slice(0, 60), services: str(fd, "services").slice(0, 1200),
  };
  const content = generateContent(basics, [], safeJson<string[]>(t!.sections, []));
  const ai = await draftCopy(user.id, { ...basics, tone: "clear and warm" });
  if (ai) { content.headline = ai.headline; content.about = ai.about; }
  const site = await db.site.create({
    data: {
      userId: user.id, templateId: t!.id, name, category: basics.category, city: basics.city,
      phone: phoneIn ? indianMobile(phoneIn)! : "", whatsapp: whatsappIn ? indianMobile(whatsappIn)! : "",
      services: basics.services, content: JSON.stringify(content), idemKey: key,
    },
  }).catch(async () => (key ? db.site.findFirst({ where: { idemKey: key, userId: user.id } }) : null));
  if (!site) redirect(err("/dashboard/builder", "We could not create the website. Please try again."));
  // Version 1 snapshot (idempotent-ish: only when history is empty, so a
  // duplicate create returning the same site never double-snapshots).
  const existingVersions = await db.siteVersion.count({ where: { siteId: site!.id } });
  if (existingVersions === 0)
    await db.$transaction((tx) => snapshotSite(tx, site!, "DRAFT", "Created from template", user.email)).catch(() => {});
  await audit(user.email, "site-create", site!.id, user.id);
  await emitEvent("site-create", user.id, t!.slug);
  redirect(note(`/dashboard/builder/${site!.id}`, "Your draft website is ready. Pick the suggestion cards you like, review every line, then publish."));
}

export async function applySuggestionsAction(fd: FormData) {
  const user = await requireUser();
  const site = await db.site.findFirst({ where: { id: str(fd, "siteId"), userId: user.id }, include: { template: true } });
  if (!site) redirect(err("/dashboard/builder", "Website not found."));
  const picked = fd.getAll("suggestion").map(String);
  const all = safeJson<{ id: string; effect: string }[]>(site!.template.suggestions, []);
  const known = new Set(all.map((s) => s.id));
  if (picked.some((p) => !known.has(p)))
    redirect(err(`/dashboard/builder/${site!.id}`, "One of those suggestion cards is not part of this template. Please choose from the cards shown."));
  const previouslyApplied = safeJson<string[]>(site!.appliedSuggestions, []);
  const sameSelection =
    picked.length === previouslyApplied.length && picked.every((x) => previouslyApplied.includes(x));
  if (sameSelection)
    redirect(err(`/dashboard/builder/${site!.id}`,
      picked.length
        ? "No change — those suggestion cards are already applied. Pick a different combination, then apply."
        : "Pick at least one suggestion card first, then press Apply suggestions."));
  const effects = all.filter((s) => picked.includes(s.id)).map((s) => s.effect);
  const current = safeJson<SiteContent>(site!.content, generateContent(site!, [], []));
  const fresh = generateContent(site!, effects, safeJson<string[]>(site!.template.sections, []));
  // Manual edits are never wiped by regenerating.
  const manual = current.manual ?? [];
  // Keep blocks the owner actually wrote; an unpicked suggestion's
  // still-empty block must disappear instead of lingering as a section.
  const keptBlocks = Object.fromEntries(Object.entries(current.blocks ?? {}).filter(([, v]) => v.trim()));
  const merged: SiteContent = { ...fresh, manual, sectionOrder: current.sectionOrder, blocks: { ...fresh.blocks, ...keptBlocks } };
  for (const field of ["headline", "about", "offers"] as const)
    if (manual.includes(field)) merged[field] = current[field];
  if (!effects.includes("faq") && current.faq?.length && manual.includes("faq")) merged.faq = current.faq;
  const ai = await draftCopy(user.id, {
    name: site!.name, category: site!.category, city: site!.city, services: site!.services,
    tone: effects.includes("premium") ? "premium and calm" : effects.includes("friendly") ? "friendly and local" : "clear and warm",
  });
  if (ai) {
    if (!manual.includes("headline")) merged.headline = ai.headline;
    if (!manual.includes("about")) merged.about = ai.about;
  }
  await db.$transaction(async (tx) => {
    await tx.site.update({
      where: { id: site!.id },
      data: { content: JSON.stringify(merged), appliedSuggestions: JSON.stringify(picked) },
    });
    await snapshotSite(tx, { ...site!, content: JSON.stringify(merged), appliedSuggestions: JSON.stringify(picked) },
      "DRAFT", "Suggestion cards applied", user.email);
  });
  await audit(user.email, "site-suggestions", site!.id, user.id);
  redirect(note(`/dashboard/builder/${site!.id}`,
    manual.length
      ? "Suggestions applied. Your own edits were kept exactly as you wrote them."
      : "Suggestions applied. Review the preview below."));
}

export async function saveSiteTextAction(fd: FormData) {
  const user = await requireUser();
  const site = await db.site.findFirst({ where: { id: str(fd, "siteId"), userId: user.id } });
  if (!site) redirect(err("/dashboard/builder", "Website not found."));
  // Manual-save guard (same rule as autosave): a stale tab must not
  // overwrite newer edits from another tab.
  const base = Date.parse(str(fd, "baseUpdatedAt"));
  if (Number.isFinite(base) && site!.updatedAt.getTime() > base + 1000)
    redirect(err(`/dashboard/builder/${site!.id}`, "This draft changed in another tab, so your save was stopped to protect the newer edit. Refresh this page, review the latest text, then save again."));
  const content = safeJson<SiteContent>(site!.content, generateContent(site!, [], []));
  const headline = str(fd, "headline").slice(0, 160);
  const about = str(fd, "about").slice(0, 1200);
  if (!headline || !about)
    redirect(err(`/dashboard/builder/${site!.id}`, "Headline and about text cannot be empty."));
  content.headline = headline;
  content.about = about;
  content.offers = str(fd, "offers").slice(0, 400);
  content.blocks = content.blocks ?? {};
  for (const [k, v] of fd.entries())
    if (k.startsWith("block__") && EXTRA_SECTIONS.includes(k.slice(7)))
      content.blocks[k.slice(7)] = String(v).trim().slice(0, 800);
  if (JSON.stringify(content).length > 60000)
    redirect(err(`/dashboard/builder/${site!.id}`, "That text is too long. Please shorten the sections and save again."));
  content.manual = [...new Set([...(content.manual ?? []), "headline", "about", "offers"])];
  const savedText = await db.$transaction(async (tx) => {
    const upd = await tx.site.updateMany({ where: { id: site!.id, updatedAt: site!.updatedAt }, data: { content: JSON.stringify(content) } });
    if (upd.count !== 1) return false;
    await snapshotSite(tx, { ...site!, content: JSON.stringify(content) }, "DRAFT", "Text edited", user.email);
    return true;
  });
  if (!savedText)
    redirect(err(`/dashboard/builder/${site!.id}`, "This draft changed in another tab, so your save was stopped to protect the newer edit. Refresh this page, review the latest text, then save again."));
  await audit(user.email, "site-edit", site!.id, user.id);
  redirect(note(`/dashboard/builder/${site!.id}`,
    site!.status === "PUBLISHED"
      ? "Draft saved. Your live website still shows the published version — press Republish to update it."
      : "Your edits are saved."));
}


export async function reorderSectionAction(fd: FormData) {
  const user = await requireUser();
  const site = await db.site.findFirst({ where: { id: str(fd, "siteId"), userId: user.id }, include: { template: true } });
  if (!site) redirect(err("/dashboard/builder", "Website not found."));
  const back = `/dashboard/builder/${site!.id}`;
  const name = str(fd, "section");
  const dir = str(fd, "direction") === "up" ? -1 : 1;
  const templateSections = safeJson<string[]>(site!.template.sections, []).filter((x) => EXTRA_SECTIONS.includes(x));
  if (!templateSections.includes(name)) redirect(err(back, "That section is not part of this template."));
  const content = safeJson<SiteContent>(site!.content, generateContent(site!, [], []));
  const saved = (content.sectionOrder ?? []).filter((x, i, a) => templateSections.includes(x) && a.indexOf(x) === i);
  const order = [...saved, ...templateSections.filter((x) => !saved.includes(x))];
  const i = order.indexOf(name), j = i + dir;
  if (j < 0 || j >= order.length) redirect(note(back, `${name} is already ${dir < 0 ? "first" : "last"}.`));
  [order[i], order[j]] = [order[j], order[i]];
  content.sectionOrder = order;
  await db.$transaction(async (tx) => {
    await tx.site.update({ where: { id: site!.id }, data: { content: JSON.stringify(content) } });
    await snapshotSite(tx, { ...site!, content: JSON.stringify(content) }, "DRAFT", `Section moved: ${name}`, user.email);
  });
  await audit(user.email, "site-section-reorder", `${site!.id}:${name}`, user.id);
  redirect(note(back, `${name} moved ${dir < 0 ? "up" : "down"}. Preview updated; republish to make it live.`));
}

export async function saveSiteBasicsAction(fd: FormData) {
  const user = await requireUser();
  const site = await db.site.findFirst({ where: { id: str(fd, "siteId"), userId: user.id } });
  if (!site) redirect(err("/dashboard/builder", "Website not found."));
  const base = Date.parse(str(fd, "baseUpdatedAt"));
  if (Number.isFinite(base) && site!.updatedAt.getTime() > base + 1000)
    redirect(err(`/dashboard/builder/${site!.id}`, "This draft changed in another tab, so your save was stopped to protect the newer edit. Refresh this page, review the latest details, then save again."));
  const name = str(fd, "name").slice(0, 80);
  if (name.length < 2) redirect(err(`/dashboard/builder/${site!.id}`, "Enter your business name."));
  const phoneIn = str(fd, "phone").trim(), whatsappIn = str(fd, "whatsapp").trim();
  if ((phoneIn && !indianMobile(phoneIn)) || (whatsappIn && !indianMobile(whatsappIn)))
    redirect(err(`/dashboard/builder/${site!.id}`, "That contact number does not look right. Enter a 10-digit mobile number starting with 6-9 (with or without +91). Nothing was saved."));
  const basicsData = {
    name, category: str(fd, "category").slice(0, 60) || site!.category,
    city: str(fd, "city").slice(0, 60),
    phone: phoneIn ? indianMobile(phoneIn)! : "",
    whatsapp: whatsappIn ? indianMobile(whatsappIn)! : "",
    services: str(fd, "services").slice(0, 1200),
  };
  const savedBasics = await db.$transaction(async (tx) => {
    const upd = await tx.site.updateMany({ where: { id: site!.id, updatedAt: site!.updatedAt }, data: basicsData });
    if (upd.count !== 1) return false;
    await snapshotSite(tx, { ...site!, ...basicsData }, "DRAFT", "Business details edited", user.email);
    return true;
  });
  if (!savedBasics)
    redirect(err(`/dashboard/builder/${site!.id}`, "This draft changed in another tab, so your save was stopped to protect the newer edit. Refresh this page, review the latest details, then save again."));
  await audit(user.email, "site-basics-edit", site!.id, user.id);
  redirect(note(`/dashboard/builder/${site!.id}`, "Business details saved. Republish to update your live website."));
}

export async function publishSiteAction(fd: FormData) {
  const user = await requireUser();
  emailGate(user, "/dashboard/builder");
  const site = await db.site.findFirst({ where: { id: str(fd, "siteId"), userId: user.id }, include: { template: true } });
  if (!site) redirect(err("/dashboard/builder", "Website not found."));
  const back = `/dashboard/builder/${site!.id}`;
  // Template deactivation stops NEW selection/purchase only; a site
  // already built on it must keep publishing (no template-switch exists).
  if (site!.template.tier === "PAID") {
    const owned = await db.templatePurchase.findUnique({
      where: { userId_templateId: { userId: user.id, templateId: site!.templateId } },
    });
    if (!owned)
      redirect(err(back, `This is a premium template. Purchase ${site!.template.name} to publish — your preview and edits stay saved.`));
  }
  const sub = await db.subscription.findFirst({
    where: { userId: user.id, plan: { slug: "website" } },
  });
  if (!isActive(sub))
    redirect(err(back, "Publishing needs an active Website plan. Choose it on the Plans page."));
  const content = safeJson<SiteContent>(site!.content, generateContent(site!, [], []));
  const problems = validateForPublish(content, site!.services, site!.phone, site!.whatsapp);
  if (problems.length) redirect(err(back, problems[0]));
  // Republish with zero changes is not a success event — say so.
  if (site!.status === "PUBLISHED" && site!.subdomain) {
    const liveBasics = safeJson<{ name?: string; category?: string; city?: string; phone?: string; whatsapp?: string }>(site!.publishedBasics, {});
    const sameBasics =
      liveBasics.name === site!.name && liveBasics.category === site!.category &&
      liveBasics.city === site!.city && liveBasics.phone === site!.phone &&
      liveBasics.whatsapp === site!.whatsapp;
    const liveMedia = safeJson<string[]>(site!.publishedMedia, []);
    const readyMedia = await db.mediaAsset.findMany({
      where: { siteId: site!.id, userId: user.id, status: "READY" },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], take: 12, select: { id: true },
    });
    const sameMedia =
      readyMedia.length === liveMedia.length && readyMedia.every((m, i) => m.id === liveMedia[i]);
    if (site!.publishedContent === JSON.stringify(content) && site!.publishedServices === site!.services && sameBasics && sameMedia)
      redirect(err(back, "Already live — nothing changed since the last publish, so there is nothing to republish. Edit something first."));
  }

  let sub_ = site!.subdomain;
  const nameAvailable = async (candidate: string) => {
    if (isReservedSub(candidate) || candidate.length < 3) return false;
    const [s, d] = await Promise.all([
      db.site.findUnique({ where: { subdomain: candidate } }),
      db.domain.findUnique({ where: { host: `${candidate}.agentluice.site` } }),
    ]);
    return (!s || s.id === site!.id) && (!d || (d.userId === user.id && (!d.siteId || d.siteId === site!.id)));
  };
  if (sub_ && !(await nameAvailable(sub_))) sub_ = null;
  if (!sub_) {
    const reserved = await db.domain.findFirst({
      where: { userId: user.id, kind: "SUBDOMAIN", status: "ACTIVE" }, orderBy: { createdAt: "desc" },
    });
    const reservedSlug = reserved?.host.replace(/\.agentluice\.site$/, "");
    if (reservedSlug && (await nameAvailable(reservedSlug))) sub_ = reservedSlug;
  }
  if (!sub_) {
    const base = slugify(site!.name).length >= 3 ? slugify(site!.name) : "my-business";
    sub_ = base;
    for (let i = 2; !(await nameAvailable(sub_)); i++) sub_ = `${base}-${i}`;
  }
  const publishMedia = await db.mediaAsset.findMany({
    where: { siteId: site!.id, userId: user.id, status: "READY" },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], take: 12, select: { id: true },
  });
  const claim = await claimDomain(user.id, `${sub_}.agentluice.site`, "SUBDOMAIN", { status: "ACTIVE", siteId: site!.id });
  if (!claim.ok) redirect(err(back, "That website address was just taken. Press Publish again to get another address."));
  const publishedOk = await db.$transaction(async (tx) => {
    await tx.site.update({
      where: { id: site!.id },
      data: {
        status: "PUBLISHED", subdomain: sub_,
        publishedContent: JSON.stringify(content), publishedServices: site!.services,
        publishedMedia: JSON.stringify(publishMedia.map((m) => m.id)),
        publishedBasics: JSON.stringify({ name: site!.name, category: site!.category, city: site!.city, phone: site!.phone, whatsapp: site!.whatsapp }),
      },
    });
    await snapshotSite(tx, site!, "PUBLISHED", "Published", user.email, JSON.stringify(content), site!.services, {
      basics: JSON.stringify({ name: site!.name, category: site!.category, city: site!.city, phone: site!.phone, whatsapp: site!.whatsapp }),
      media: JSON.stringify(publishMedia.map((m) => m.id)),
    });
    return true;
  }).catch(() => false);
  if (!publishedOk) redirect(err(back, "Publishing did not complete. Your draft is saved — press Publish again."));
  await audit(user.email, "site-publish", site!.id, user.id);
  await emitEvent("publish", user.id, sub_!);
  redirect(note(back, `Published. Your website is live at ${appUrl()}/site/${sub_}.`));
}

export async function unpublishSiteAction(fd: FormData) {
  const user = await requireUser();
  const site = await db.site.findFirst({ where: { id: str(fd, "siteId"), userId: user.id } });
  if (!site) redirect(err("/dashboard/builder", "Website not found."));
  await db.site.update({ where: { id: site!.id }, data: { status: "DRAFT" } });
  await audit(user.email, "site-unpublish", site!.id, user.id);
  redirect(note(`/dashboard/builder/${site!.id}`, "Website unpublished. Your draft and preview-link name stay saved for you."));
}


/** Restore a version into the draft. Current draft is snapshotted first,
 *  so restore itself is undoable. Published site is untouched. */
export async function restoreSiteVersionAction(fd: FormData) {
  const user = await requireUser();
  const site = await db.site.findFirst({ where: { id: str(fd, "siteId"), userId: user.id } });
  if (!site) redirect(err("/dashboard/builder", "Website not found."));
  const back = `/dashboard/builder/${site!.id}`;
  const version = await db.siteVersion.findFirst({
    where: { id: str(fd, "versionId"), siteId: site!.id },
  });
  if (!version) redirect(err(back, "That version was not found."));
  const basics = basicsOf(version!.basics);
  await db.$transaction(async (tx) => {
    await snapshotSite(tx, site!, "DRAFT", `Before restoring version ${version!.version}`, user.email);
    await tx.site.update({
      where: { id: site!.id },
      data: {
        content: version!.content, services: version!.services,
        appliedSuggestions: version!.appliedSuggestions,
        name: basics.name || site!.name, category: basics.category || site!.category,
        city: basics.city ?? site!.city, phone: basics.phone ?? site!.phone,
        whatsapp: basics.whatsapp ?? site!.whatsapp,
      },
    });
    const restored = await tx.site.findUnique({ where: { id: site!.id } });
    await snapshotSite(tx, restored!, "DRAFT", `Restored version ${version!.version}`, user.email);
  });
  await audit(user.email, "site-version-restore", `${site!.id}:v${version!.version}`, user.id);
  redirect(note(back, `Version ${version!.version} restored to your draft. Your live website is unchanged until you republish.`));
}

/** Undo: restore the draft snapshot before the current one. */
export async function undoSiteAction(fd: FormData) {
  const user = await requireUser();
  const site = await db.site.findFirst({ where: { id: str(fd, "siteId"), userId: user.id } });
  if (!site) redirect(err("/dashboard/builder", "Website not found."));
  const back = `/dashboard/builder/${site!.id}`;
  const drafts = await db.siteVersion.findMany({
    where: { siteId: site!.id, kind: "DRAFT" }, orderBy: { version: "desc" }, take: 50,
  });
  if (drafts.length < 2) redirect(err(back, "Nothing to undo yet."));
  // Undo must walk backwards, not toggle: after "Undo to version T" the
  // next undo goes before T; after a redo it returns to the undo target.
  const latest = drafts[0];
  const undoMatch = latest.note.match(/^Undo to version (\d+)$/);
  const redoMatch = latest.note.match(/^Redo to version (\d+)$/);
  const target = undoMatch
    ? drafts.find((v) => v.version < Number(undoMatch[1]) && !/^(Before |Undo to |Redo to )/.test(v.note))
    : redoMatch
      ? drafts.find((v) => /^Undo to version \d+$/.test(v.note))
      : drafts[1];
  if (!target) redirect(err(back, "Nothing more to undo."));
  const basics = basicsOf(target.basics);
  await db.$transaction(async (tx) => {
    await snapshotSite(tx, site!, "DRAFT", "Before undo", user.email);
    await tx.site.update({
      where: { id: site!.id },
      data: {
        content: target.content, services: target.services,
        appliedSuggestions: target.appliedSuggestions,
        name: basics.name || site!.name, category: basics.category || site!.category,
        city: basics.city ?? site!.city, phone: basics.phone ?? site!.phone,
        whatsapp: basics.whatsapp ?? site!.whatsapp,
      },
    });
    const restored = await tx.site.findUnique({ where: { id: site!.id } });
    await snapshotSite(tx, restored!, "DRAFT", `Undo to version ${target.version}`, user.email);
  });
  await audit(user.email, "site-undo", `${site!.id}:v${target.version}`, user.id);
  redirect(note(back, "Undone. Your draft is back to the previous version."));
}

/** Redo: only straight after an undo. Restores the "Before undo"
 *  snapshot that undo saved, so redo never guesses. */
export async function redoSiteAction(fd: FormData) {
  const user = await requireUser();
  const site = await db.site.findFirst({ where: { id: str(fd, "siteId"), userId: user.id } });
  if (!site) redirect(err("/dashboard/builder", "Website not found."));
  const back = `/dashboard/builder/${site!.id}`;
  const drafts = await db.siteVersion.findMany({
    where: { siteId: site!.id, kind: "DRAFT" }, orderBy: { version: "desc" }, take: 5,
  });
  const latest = drafts[0];
  if (!latest || !/^Undo to version \d+$/.test(latest.note))
    redirect(err(back, "Nothing to redo. Redo works right after an undo."));
  const target = drafts.find((v) => v.version === latest.version - 1 && v.note === "Before undo") ?? drafts[1];
  if (!target) redirect(err(back, "Nothing to redo."));
  const basics = basicsOf(target!.basics);
  await db.$transaction(async (tx) => {
    await snapshotSite(tx, site!, "DRAFT", "Before redo", user.email);
    await tx.site.update({
      where: { id: site!.id },
      data: {
        content: target!.content, services: target!.services,
        appliedSuggestions: target!.appliedSuggestions,
        name: basics.name || site!.name, category: basics.category || site!.category,
        city: basics.city ?? site!.city, phone: basics.phone ?? site!.phone,
        whatsapp: basics.whatsapp ?? site!.whatsapp,
      },
    });
    const restored = await tx.site.findUnique({ where: { id: site!.id } });
    await snapshotSite(tx, restored!, "DRAFT", `Redo to version ${target!.version}`, user.email);
  });
  await audit(user.email, "site-redo", `${site!.id}:v${target!.version}`, user.id);
  redirect(note(back, "Redone. Your draft is back to the version before the undo."));
}

/** Publish rollback: make an earlier PUBLISHED snapshot live again.
 *  Requires the site to be currently published and the Website plan active
 *  (rollback must never resurrect a site whose plan has ended). */
export async function rollbackPublishAction(fd: FormData) {
  const user = await requireUser();
  const site = await db.site.findFirst({ where: { id: str(fd, "siteId"), userId: user.id } });
  if (!site) redirect(err("/dashboard/builder", "Website not found."));
  const back = `/dashboard/builder/${site!.id}`;
  if (site!.status !== "PUBLISHED") redirect(err(back, "Publish the website first; rollback applies to a live website."));
  const sub = await db.subscription.findFirst({ where: { userId: user.id, plan: { slug: "website" } } });
  if (!isActive(sub)) redirect(err(back, "Your Website plan is not active, so the live website cannot be changed."));
  const version = await db.siteVersion.findFirst({
    where: { id: str(fd, "versionId"), siteId: site!.id, kind: "PUBLISHED" },
  });
  if (!version) redirect(err(back, "That published version was not found."));
  const template = await db.template.findUnique({ where: { id: site!.templateId } });
  if (template?.tier === "PAID") {
    const owned = await db.templatePurchase.findUnique({
      where: { userId_templateId: { userId: user.id, templateId: site!.templateId } },
    });
    if (!owned) redirect(err(back, "This premium template is no longer unlocked for your account."));
  }
  // Live basics/media come from the version's publish snapshot. Legacy
  // versions (pre-migration) have basics backfilled; media was not recorded
  // per-version then, so publishedMedia='' keeps the current live media
  // instead of guessing which photos were live.
  const vBasics = basicsOf(version!.publishedBasics || version!.basics);
  const problems = validateForPublish(
    safeJson<SiteContent>(version!.content, generateContent(site!, [], [])),
    version!.services, vBasics.phone ?? site!.phone, vBasics.whatsapp ?? site!.whatsapp);
  if (problems.length) redirect(err(back, problems[0]));
  await db.$transaction(async (tx) => {
    await tx.site.update({
      where: { id: site!.id },
      data: {
        publishedContent: version!.content, publishedServices: version!.services,
        publishedVersion: version!.version,
        publishedBasics: version!.publishedBasics || version!.basics,
        ...(version!.publishedMedia ? { publishedMedia: version!.publishedMedia } : {}),
        // Draft basics (name/category/city/phone/whatsapp) are NOT touched:
        // rollback changes what is live, not the owner's work in progress.
      },
    });
    await tx.auditLog.create({
      data: { actor: user.email, action: "site-publish-rollback", detail: `${site!.id}:v${version!.version}`, actorId: user.id },
    }).catch(() => {});
  });
  redirect(note(back, `Live website rolled back to published version ${version!.version}.`));
}

export async function setPreviewModeAction(fd: FormData) {
  const user = await requireUser();
  const mode = str(fd, "mode") === "MOBILE" ? "MOBILE" : "DESKTOP";
  const r = await db.site.updateMany({
    where: { id: str(fd, "siteId"), userId: user.id }, data: { previewMode: mode },
  });
  if (r.count === 0) redirect(err("/dashboard/builder", "Website not found."));
  redirect(note(`/dashboard/builder/${str(fd, "siteId")}`, mode === "MOBILE" ? "Mobile preview." : "Desktop preview."));
}

/* ---------- Support + deliverable approvals ---------- */

export async function supportAction(fd: FormData) {
  const user = await requireUser();
  const subject = str(fd, "subject").slice(0, 120), body = str(fd, "body").slice(0, 2000);
  if (subject.length < 3 || body.length < 5)
    redirect(err("/dashboard/support", "Write a subject and a short message."));
  const key = idem(fd);
  if (key && (await db.supportTicket.findFirst({ where: { idemKey: key, userId: user.id } })))
    redirect(note("/dashboard/support", "Your message is already with our team."));
  const recent = await db.supportTicket.count({
    where: { userId: user.id, createdAt: { gte: new Date(Date.now() - 3600000) } },
  });
  if (recent >= 10) redirect(err("/dashboard/support", "You have sent several messages in the last hour. Please wait a little."));
  const ticket = await db.supportTicket.create({
    data: { userId: user.id, subject, body, idemKey: key },
  }).catch(async () => (key ? db.supportTicket.findFirst({ where: { idemKey: key, userId: user.id } }) : null));
  if (!ticket) redirect(err("/dashboard/support", "We could not send your message. Please try again."));
  await audit(user.email, "support-create", ticket!.id, user.id);
  await emitEvent("support", user.id, subject.slice(0, 60));
  await queueTeamEmail(`Support: ${subject}`, `${user.name} (${user.email})\n${body.slice(0, 500)}`);
  redirect(note("/dashboard/support", "Your message reached our team. Replies appear here."));
}

export async function supportReplyAction(fd: FormData) {
  const user = await requireUser();
  const ticket = await db.supportTicket.findFirst({ where: { id: str(fd, "id"), userId: user.id } });
  if (!ticket) redirect(err("/dashboard/support", "Ticket not found."));
  const body = str(fd, "body").slice(0, 2000);
  if (body.length < 2) redirect(err("/dashboard/support", "Write a reply first."));
  const recentReplies = await db.supportReply.count({
    where: { authorId: user.id, createdAt: { gte: new Date(Date.now() - 3600000) } },
  }).catch(() => 0);
  if (recentReplies >= 30) redirect(err("/dashboard/support", "You have sent many replies in the last hour. Please wait a little."));
  await db.$transaction([
    db.supportReply.create({ data: { ticketId: ticket!.id, authorId: user.id, authorRole: "CLIENT", body } }),
    db.supportTicket.update({ where: { id: ticket!.id }, data: { status: "OPEN" } }),
  ]);
  await audit(user.email, "support-reply", ticket!.id, user.id);
  redirect(note("/dashboard/support", "Reply sent to our team."));
}

export async function approveDeliverableAction(fd: FormData) {
  const user = await requireUser();
  const d = await db.serviceDeliverable.findFirst({ where: { id: str(fd, "id"), userId: user.id } });
  if (!d) redirect(err("/dashboard", "Deliverable not found."));
  const rawDecision = str(fd, "decision");
  if (!["APPROVE", "CHANGES"].includes(rawDecision))
    redirect(err(`/dashboard/service/${d!.service}`, "Choose Approve or Request changes."));
  const decision = rawDecision === "CHANGES" ? "CHANGES_REQUESTED" : "APPROVED";
  const decided = await db.serviceDeliverable.updateMany({
    where: { id: d!.id, userId: user.id, status: "WAITING_APPROVAL" },
    data: { status: decision, clientNote: str(fd, "note").slice(0, 500) },
  });
  if (decided.count === 0)
    redirect(note(`/dashboard/service/${d!.service}`, "This item is not waiting for your approval any more."));
  await audit(user.email, "deliverable-decision", `${d!.id}:${decision}`, user.id);
  await queueTeamEmail(`Deliverable ${decision === "APPROVED" ? "approved" : "changes requested"}: ${d!.title}`,
    `${user.name} (${user.email}) ${decision === "APPROVED" ? "approved" : "requested changes on"} "${d!.title}" (${d!.service}).`);
  redirect(note(`/dashboard/service/${d!.service}`,
    decision === "APPROVED" ? "Approved. Our team will publish it." : "Changes requested. Our team will update it and send it back for approval."));
}

/* ---------- Admin ---------- */

const allow = (v: string, list: string[], fallback: string) => (list.includes(v) ? v : fallback);

export async function adminLeadStatusAction(fd: FormData) {
  const admin = await requirePermission("leads:edit");
  const lead = await db.lead.findUnique({ where: { id: str(fd, "id") } });
  const backRaw = str(fd, "back");
  const back = backRaw.startsWith("/admin/") && !backRaw.startsWith("//") ? backRaw : "/admin/crm";
  if (!lead) redirect(err(back, "Lead not found."));
  const requested = str(fd, "status");
  // CONVERTED is a money fact, not a dropdown choice: only a paid
  // lead-linked order sets it (activateOrder). Manual attempts and
  // downgrades of a converted lead are refused, nothing is saved.
  if (requested === "CONVERTED" && lead!.status !== "CONVERTED")
    redirect(err(back, "A lead becomes Converted only when its order is paid. Use Convert to client on the lead page to create the client, order and invoice."));
  if (lead!.status === "CONVERTED" && requested && requested !== "CONVERTED")
    redirect(err(back, "This lead is already converted with a paid order, so its status cannot be moved back."));
  await db.lead.update({
    where: { id: lead!.id },
    data: {
      status: allow(requested, ["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL", "LOST"], lead!.status),
      source: str(fd, "source").slice(0, 60) || lead!.source,
      followUpAt: str(fd, "followUpAt") && !Number.isNaN(Date.parse(str(fd, "followUpAt"))) ? new Date(str(fd, "followUpAt")) : null,
      assignee: str(fd, "assignee").slice(0, 60), notes: str(fd, "notes").slice(0, 500),
    },
  });
  await audit(admin.email, "lead-update", lead!.id, admin.id);
  revalidatePath("/admin/crm"); revalidatePath(`/admin/crm/leads/${lead!.id}`);
  redirect(note(back, "Lead updated."));
}

/* ---------- Lead conversion: lead -> client -> order -> invoice ---------- */

const PAYMENT_METHODS = ["UPI", "BANK_TRANSFER", "CASH", "CARD_OFFLINE", "OTHER"] as const;

/**
 * Convert a lead into a client with a real order + invoice (manual /
 * offline sale). Rules, enforced server-side:
 * - OWNER/ADMIN only: conversion creates a client account, so MANAGER /
 *   SALES (who work leads daily) cannot do it.
 * - Catalogue price only, resolved here from the Plan row. There is no
 *   custom-price field: a discount is a pricing decision for later,
 *   with step-up + reason + audit, not a silent form value.
 * - Paid offline = money claimed: refunds:approve + step-up, exactly
 *   like Mark paid. Activation goes through activateOrder, the only
 *   mark-paid path.
 * - Honest states: the lead becomes CONVERTED (convertedAt set) only
 *   when the order is paid. A pending order leaves the lead at
 *   PROPOSAL with the client linked and the pending order visible.
 * - New client accounts get a random unusable password; the client
 *   claims the account via a single-use reset link emailed to them.
 *   Staff never know or choose the client's password. An existing
 *   client account with the lead's email is linked, never duplicated;
 *   a staff email is hard-blocked.
 */
export async function adminConvertLeadAction(fd: FormData) {
  const admin = await requirePermission("leads:edit");
  const leadId = str(fd, "id");
  const back = `/admin/crm/leads/${leadId}`;
  if (!["OWNER", "ADMIN"].includes(normalizeRole(admin.role)))
    redirect(err(back, "Only the Owner or an Admin can convert a lead into a client account. Ask them to run the conversion from this page."));
  const lead = await db.lead.findUnique({ where: { id: leadId } });
  if (!lead) redirect(err("/admin/crm?tab=leads", "Lead not found."));
  const plan = await db.plan.findUnique({ where: { slug: str(fd, "plan") } });
  if (!plan || !plan.active) redirect(err(back, "Choose an active plan to convert this lead."));
  const billing = str(fd, "billing") === "YEARLY" ? "YEARLY" : "MONTHLY";
  const amount = billing === "YEARLY" ? plan!.yearlyPaise : plan!.monthlyPaise;
  const paidOffline = str(fd, "paymentMode") === "PAID_OFFLINE";
  const paymentMethod = allow(str(fd, "paymentMethod"), [...PAYMENT_METHODS], "UPI");
  const paymentReference = str(fd, "paymentReference").slice(0, 80);
  let paidAt: Date | undefined;
  if (paidOffline && str(fd, "paidAt")) {
    const parsed = new Date(`${str(fd, "paidAt")}T12:00:00Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.getTime() > Date.now() + 86400000
        || parsed.getTime() < Date.now() - 366 * 86400000)
      redirect(err(back, "Payment date must be within the last year and not in the future."));
    paidAt = parsed;
  }
  if (paidOffline && ["UPI", "BANK_TRANSFER", "CARD_OFFLINE"].includes(paymentMethod) && !paymentReference)
    redirect(err(back, "Add the payment reference (UTR / transaction id) so this offline payment can be traced."));
  const key = idem(fd);

  // Double-submit / retry: the same form key returns the same order.
  const replay = key
    ? await db.order.findFirst({ where: { leadId: lead!.id, idemKey: key }, include: { invoice: true } })
    : null;
  if (replay && replay.status === "PAID")
    redirect(note(back, "Already converted — this order is paid and the service is active. Nothing was charged or created twice."));
  if (replay && replay.status === "PENDING_PAYMENT" && !paidOffline)
    redirect(note(back, "This conversion order is already created and awaiting payment. Mark it paid below when the money arrives."));
  if (lead!.status === "CONVERTED")
    redirect(err(back, "This lead is already converted. Open the client profile for new orders or renewals."));
  const pendingExisting = replay ?? await db.order.findFirst({
    where: { leadId: lead!.id, status: "PENDING_PAYMENT" }, include: { invoice: true },
  });
  if (pendingExisting && !replay)
    redirect(err(back, "A pending order already exists for this lead. Mark it paid or cancel it below before creating another."));

  if (paidOffline) {
    if (!can(admin.role, "refunds:approve"))
      redirect(err(back, "You do not have permission to record an offline payment."));
    await assertStepUp(admin, fd, back);
  }

  // Retry of a paid-offline submit whose activation did not complete:
  // the order exists, so just run the one mark-paid path again.
  if (replay && replay.status === "PENDING_PAYMENT" && paidOffline) {
    const r = await activateOrder(replay.id, admin.email, `manual-${replay.id}`, false,
      { paymentMethod, paymentReference, paidAt });
    if (!r.ok) redirect(err(back, `This order is ${r.reason} and cannot be marked paid.`));
    revalidatePath("/admin/crm"); revalidatePath(back);
    redirect(note(back, "Offline payment recorded. The lead is converted and the service is active for the client."));
  }

  const email = lead!.email.toLowerCase();
  const settings = await getSettings();
  // Random unusable password + single-use claim token, prepared before
  // the transaction (bcrypt is slow); used only if a new account is made.
  const claimToken = randomBytes(32).toString("hex");
  const unusableHash = await hashPassword(randomBytes(32).toString("hex"));

  type ConvertResult = {
    orderId: string; userId: string; createdUser: boolean; invoiceNumber: string;
  };
  let result: ConvertResult;
  try {
    result = await db.$transaction(async (tx) => {
      // Serialize conversions of the same lead on Postgres; SQLite write
      // transactions already serialize. Checks below then cannot race.
      if (isPostgres)
        await tx.$queryRaw`SELECT "id" FROM "Lead" WHERE "id" = ${lead!.id} FOR UPDATE`;
      const freshLead = await tx.lead.findUnique({ where: { id: lead!.id } });
      if (!freshLead) throw new Error("lead-gone");
      if (freshLead.status === "CONVERTED") throw new Error("already-converted");
      const pending = await tx.order.findFirst({
        where: { leadId: freshLead.id, status: "PENDING_PAYMENT" }, select: { id: true },
      });
      if (pending) throw new Error("pending-exists");

      // Resolve-or-create the client account.
      const byEmail = await tx.user.findUnique({ where: { email } });
      const byLink = freshLead.userId
        ? await tx.user.findUnique({ where: { id: freshLead.userId } }) : null;
      if (byEmail && byLink && byEmail.id !== byLink.id) throw new Error("account-mismatch");
      const existing = byLink ?? byEmail;
      if (existing && isStaff(existing.role)) throw new Error("staff-email");
      if (existing && existing.disabled) throw new Error("account-disabled");
      let userId: string;
      let createdUser = false;
      if (existing) {
        userId = existing.id;
      } else {
        const created = await tx.user.create({
          data: {
            name: freshLead.name, email, phone: freshLead.phone || null,
            role: "CLIENT", passwordHash: unusableHash, mustChangePassword: true,
          },
        });
        userId = created.id;
        createdUser = true;
        // Single-use claim link (7 days: a manual sale may be claimed
        // after the weekend; the token is hashed, never stored raw).
        await tx.passwordReset.create({
          data: {
            userId, tokenHash: hashToken(claimToken),
            expiresAt: new Date(Date.now() + 7 * 86400000),
          },
        });
      }

      // Claim the lead conditionally: a concurrent conversion that
      // already moved it rolls this whole transaction back.
      const claimed = await tx.lead.updateMany({
        where: { id: freshLead.id, status: { not: "CONVERTED" }, convertedAt: null },
        data: { userId, status: "PROPOSAL" },
      });
      if (claimed.count !== 1) throw new Error("already-converted");

      const order = await createOrderTx(
        tx, userId, "PLAN", plan!.slug, `${plan!.name} plan`, billing, amount,
        key, settings,
        { reusePending: false, leadId: freshLead.id, source: "LEAD_CONVERSION", createdBy: admin.email },
      );
      const invoice = await tx.invoice.findUnique({
        where: { orderId: order.id }, select: { number: true },
      });
      // Pending subscription mirrors checkout; an active subscription
      // (renewal/extension sale) is left alone until payment lands.
      const sub = await tx.subscription.findUnique({
        where: { userId_planId: { userId, planId: plan!.id } },
      });
      if (!sub)
        await tx.subscription.create({
          data: { userId, planId: plan!.id, orderId: order.id, billing, status: "PENDING_PAYMENT", currentPeriodEnd: new Date() },
        });
      else if (!isActive(sub))
        await tx.subscription.update({
          where: { id: sub.id },
          data: { status: "PENDING_PAYMENT", billing, orderId: order.id, cancelAtPeriodEnd: false },
        });
      await tx.auditLog.create({
        data: {
          actor: admin.email, actorId: admin.id,
          action: createdUser ? "lead-client-created" : "lead-client-linked",
          detail: freshLead.id,
        },
      });
      await tx.auditLog.create({
        data: {
          actor: admin.email, actorId: admin.id,
          action: paidOffline ? "lead-order-created-paid-offline" : "lead-order-created-pending",
          detail: freshLead.id,
        },
      });
      return { orderId: order.id, userId, createdUser, invoiceNumber: invoice?.number ?? "" };
    });
  } catch (e) {
    const code = e instanceof Error ? e.message : "";
    const messages: Record<string, string> = {
      "already-converted": "This lead is already converted. Refresh to see the client and order.",
      "pending-exists": "A pending order already exists for this lead. Mark it paid or cancel it below before creating another.",
      "staff-email": "This lead's email belongs to a staff account, so it cannot become a client. Correct the lead email first.",
      "account-disabled": "A disabled client account exists for this email. Enable it from Admin, Users before converting.",
      "account-mismatch": "This lead is linked to a different account than its email. Fix the link before converting.",
      "lead-gone": "Lead not found.",
    };
    if (messages[code]) redirect(err(back, messages[code]));
    // Unique email/idem race with another lead: nothing was half-created
    // (the transaction rolled back); a retry links the now-existing account.
    redirect(err(back, "Conversion could not be completed and nothing was created. Please try again."));
  }

  await emitEvent("order", result!.userId, `LEAD:${plan!.slug}`);
  let claimNote = "";
  if (result!.createdUser) {
    const sent = emailConfigured()
      ? await sendEmail(email, "Your AgentLuice account is ready",
          `Welcome to AgentLuice. Set your password and open your dashboard with this single-use link (valid 7 days):\n${appUrl()}/reset/${claimToken}\n\nNobody on our team knows your password. If you did not expect this, ignore this email.`).catch(() => false)
      : false;
    claimNote = sent
      ? " A single-use account claim link was emailed to the client."
      : " Email is not connected, so no claim link was sent: the client can use Forgot password once email is connected, or the Owner can set a temporary password from Admin, Users.";
  }
  if (paidOffline) {
    const r = await activateOrder(result!.orderId, admin.email, `manual-${result!.orderId}`, false,
      { paymentMethod, paymentReference, paidAt });
    revalidatePath("/admin/crm"); revalidatePath(back);
    if (!r.ok)
      redirect(err(back, `Client, order and invoice ${result!.invoiceNumber} were created, but marking paid failed (${r.reason}). The lead stays at Proposal; use Mark paid below to finish. Nothing was charged twice.${claimNote}`));
    redirect(note(back, `Converted. Offline payment recorded, invoice ${result!.invoiceNumber} is paid and ${plan!.name} is active for the client.${claimNote}`));
  }
  await notifyUser(result!.userId, "order-pending",
    `Order created: ${plan!.name} plan`,
    `Invoice ${result!.invoiceNumber} is awaiting payment. Your service starts once payment is confirmed.`,
    "/dashboard/orders");
  revalidatePath("/admin/crm"); revalidatePath(back);
  redirect(note(back, `Client account ${result!.createdUser ? "created" : "linked"} and invoice ${result!.invoiceNumber} raised. The lead stays at Proposal until payment is confirmed, then it becomes Converted.${claimNote}`));
}

export async function adminTaskStatusAction(fd: FormData) {
  const admin = await requirePermission("delivery:edit");
  const task = await db.serviceTask.findUnique({ where: { id: str(fd, "id") } });
  if (!task) redirect(err("/admin/crm", "Service task not found."));
  const newStatus = allow(str(fd, "status"), ["SETUP", "IN_PROGRESS", "WAITING_CLIENT", "LIVE"], task!.status);
  const dueRaw = str(fd, "dueAt");
  const dueAt = dueRaw && !Number.isNaN(Date.parse(dueRaw)) ? new Date(dueRaw) : task!.dueAt;
  await db.serviceTask.update({
    where: { id: task!.id },
    data: {
      status: newStatus,
      assignee: str(fd, "assignee").slice(0, 60),
      deliveryMode: allow(str(fd, "deliveryMode"), ["TEAM", "OWNER", "PARTNER", "SELF_SERVE"], task!.deliveryMode),
      note: str(fd, "note").slice(0, 500), dueAt,
    },
  });
  await audit(admin.email, "service-task-update", task!.id, admin.id);
  if (newStatus !== task!.status)
    await notifyUser(task!.userId, "service-status", `Your ${task!.service} service: ${newStatus.replaceAll("_", " ").toLowerCase()}`,
      str(fd, "note").slice(0, 300), `/dashboard/service/${task!.service}`);
  redirect(note("/admin/crm", "Service status updated. The client sees this in their dashboard."));
}

export async function adminOrderAction(fd: FormData) {
  const admin = await requirePermission(["REFUND", "MARK_PAID"].includes(str(fd, "action")) ? "refunds:approve" : "orders:edit");
  // Refund (money out) and Mark-paid (money claimed) both need step-up
  // password re-auth (5-minute window).
  const backRaw = str(fd, "back");
  const back = backRaw.startsWith("/admin/") && !backRaw.startsWith("//") ? backRaw : "/admin/crm";
  if (["REFUND", "MARK_PAID"].includes(str(fd, "action"))) await assertStepUp(admin, fd, back);
  const order = await db.order.findUnique({ where: { id: str(fd, "orderId") }, include: { invoice: true } });
  if (!order) redirect(err(back, "Order not found."));
  const action = str(fd, "action");
  if (action === "MARK_PAID") {
    if (order!.status === "PAID")
      redirect(note(back, "Already paid — nothing changed. The service is active."));
    if (order!.amountPaise <= 0)
      redirect(err(back, "A zero-amount request cannot be marked paid. Confirm a real price and raise a real order first."));
    // Optional offline details from the lead/client page; the CRM row
    // form sends none and keeps the plain manual confirmation.
    const paymentMethod = allow(str(fd, "paymentMethod"), [...PAYMENT_METHODS], "");
    const paymentReference = str(fd, "paymentReference").slice(0, 80);
    let paidAt: Date | undefined;
    if (str(fd, "paidAt")) {
      const parsed = new Date(`${str(fd, "paidAt")}T12:00:00Z`);
      if (Number.isNaN(parsed.getTime()) || parsed.getTime() > Date.now() + 86400000
          || parsed.getTime() < Date.now() - 366 * 86400000)
        redirect(err(back, "Payment date must be within the last year and not in the future."));
      paidAt = parsed;
    }
    const r = await activateOrder(order!.id, admin.email, `manual-${order!.id}`, false,
      { paymentMethod: paymentMethod || undefined, paymentReference: paymentReference || undefined, paidAt });
    if (!r.ok) redirect(err(back, `This order is ${r.reason} and cannot be marked paid.`));
    redirect(note(back, order!.leadId ? "Payment confirmed. The lead is converted and the service is now active for the client." : "Payment confirmed. The service is now active for the client."));
  }
  if (action === "CANCEL") {
    const r = await cancelPendingOrder(order!.id, admin.email);
    if (!r.ok) redirect(err(back, "Only an unpaid order can be cancelled. Use Refund for a paid order."));
    redirect(note(back, r.already ? "Already cancelled — nothing changed." : "Order cancelled and its invoice voided. The client sees the updated status."));
  }
  if (action === "REFUND") {
    // Claimed + idempotent core (lib/orders): gateway money first, credit
    // note on the invoice, entitlement revoked once. Ambiguous gateway
    // outcomes report in-progress instead of fake success.
    const r = await refundOrder(order!.id, admin.email,
      razorpayConfigured() ? (paymentRef, amount) => razorpayRefund(paymentRef, amount) : undefined);
    if (!r.ok) {
      if (r.reason === "in-progress" || r.reason === "gateway-unknown")
        redirect(err(back, "A refund for this order is already in progress or its gateway result is not confirmed yet. Nothing new was sent — check the Razorpay dashboard / wait for the webhook before trying again."));
      if (r.reason === "gateway-failed")
        redirect(err(back, "Razorpay refund failed — nothing was changed and access was not revoked. Check the Razorpay dashboard and try again."));
      redirect(err(back, "Only a paid order can be refunded."));
    }
    redirect(note(back, r.already
      ? "Already refunded — no second refund was sent."
      : r.manual
        ? "Refund recorded and access revoked; a credit note was issued. No gateway payment existed (test/offline), so return any offline money through the same channel."
        : "Refund sent to the original payment method, access revoked, credit note issued."));
  }
  redirect(err(back, "Unknown order action."));
}

export async function adminInvoiceAction(fd: FormData) {
  const admin = await requirePermission("invoices:edit");
  const order = await db.order.findUnique({ where: { id: str(fd, "orderId") }, include: { invoice: true } });
  if (!order) redirect(err("/admin/crm", "Order not found."));
  if (!order!.invoice) {
    if (["CANCELLED", "REFUNDED"].includes(order!.status) || order!.amountPaise <= 0)
      redirect(err("/admin/crm", "No invoice can be raised for a cancelled, refunded or zero-amount order."));
    const settings = await getSettings();
    const buyer = await db.user.findUnique({
      where: { id: order!.userId }, select: { name: true, email: true },
    });
    await db.$transaction(async (tx) => {
      await tx.invoice.create({
        data: {
          orderId: order!.id, number: await nextInvoiceNumber(tx),
          amountPaise: order!.amountPaise,
          subtotalPaise: order!.subtotalPaise || order!.amountPaise,
          taxPaise: order!.taxPaise, taxRateBps: order!.taxRateBps,
          taxLabel: order!.taxPaise > 0 ? settings["tax.label"] || "GST" : "",
          ...sellerSnapshot(settings),
          buyerName: buyer?.name ?? "", buyerEmail: buyer?.email ?? "",
          status: order!.status === "PAID" ? "PAID" : "ISSUED",
        },
      });
    }).catch(() => null); // unique orderId: concurrent raise = already exists
    await audit(admin.email, "invoice-create", order!.id, admin.id);
    redirect(note("/admin/crm", "Invoice raised from the order totals."));
  }
  const to = allow(str(fd, "status"), ["ISSUED", "PAID", "VOID"], order!.invoice.status);
  const problem = invoiceTransitionError(order!.status, order!.invoice.status, to);
  if (problem) redirect(err("/admin/crm", problem));
  if (to !== order!.invoice.status) {
    const won = await db.invoice.updateMany({
      where: { id: order!.invoice.id, status: order!.invoice.status }, data: { status: to },
    });
    if (won.count !== 1)
      redirect(err("/admin/crm", "This invoice just changed. Refresh and check its status before editing again."));
  }
  await audit(admin.email, "invoice-update", order!.id, admin.id);
  redirect(note("/admin/crm", "Invoice updated."));
}

export async function adminDomainAction(fd: FormData) {
  const admin = await requirePermission("domains:edit");
  const d = await db.domain.findUnique({ where: { id: str(fd, "id") } });
  if (!d) redirect(err("/admin/crm", "Domain not found."));
  const action = str(fd, "action");
  if (action === "DELETE") {
    await requirePermission("domains:delete");
    await db.domain.delete({ where: { id: d!.id } });
    await audit(admin.email, "domain-deleted", d!.host, admin.id);
    redirect(note("/admin/crm", `${d!.host} released.`));
  }
  const status = allow(action, ["ACTIVE", "PENDING_DNS", "PENDING_REGISTRATION", "FAILED"], d!.status);
  await db.domain.update({ where: { id: d!.id }, data: { status, checkNote: str(fd, "note").slice(0, 300) || d!.checkNote } });
  await audit(admin.email, "domain-status", `${d!.host}:${status}`, admin.id);
  redirect(note("/admin/crm", `${d!.host} is now ${status.replaceAll("_", " ").toLowerCase()}.`));
}

// Preview link: only a real https URL the client can open. Empty = none.
// Returns null for an invalid link so the caller can refuse, never store junk.
function cleanPreviewUrl(raw: string): string | null {
  const v = raw.trim().slice(0, 500);
  if (!v) return "";
  try {
    const u = new URL(v);
    if (u.protocol !== "https:" || u.username || u.password) return null;
    return u.toString();
  } catch { return null; }
}

export async function adminDeliverableAction(fd: FormData) {
  const admin = await requirePermission("delivery:edit");
  const id = str(fd, "id");
  if (id) {
    const d = await db.serviceDeliverable.findUnique({ where: { id } });
    if (!d) redirect(err("/admin/crm", "Deliverable not found."));
    const nextStatus = allow(str(fd, "status"),
      ["QUEUED", "IN_PROGRESS", "WAITING_APPROVAL", "CHANGES_REQUESTED", "APPROVED", "DELIVERED"], d!.status);
    // State machine: APPROVED/CHANGES_REQUESTED are client decisions;
    // DELIVERED only from APPROVED; approved work cannot be edited or
    // reopened by admin (client approved X, delivered must be X).
    const TRANSITIONS: Record<string, string[]> = {
      QUEUED: ["QUEUED", "IN_PROGRESS", "WAITING_APPROVAL"],
      IN_PROGRESS: ["QUEUED", "IN_PROGRESS", "WAITING_APPROVAL"],
      WAITING_APPROVAL: ["IN_PROGRESS", "WAITING_APPROVAL"],
      CHANGES_REQUESTED: ["CHANGES_REQUESTED", "IN_PROGRESS", "WAITING_APPROVAL"],
      APPROVED: ["APPROVED", "DELIVERED"],
      DELIVERED: ["DELIVERED"],
    };
    if (!(TRANSITIONS[d!.status] ?? []).includes(nextStatus))
      redirect(err("/admin/crm", `A deliverable that is ${d!.status.replaceAll("_", " ").toLowerCase()} cannot move to ${nextStatus.replaceAll("_", " ").toLowerCase()}.`));
    const locked = d!.status === "APPROVED" || d!.status === "DELIVERED";
    // Forms without the field (status-only saves) keep the stored link.
    const previewUrl = fd.has("previewUrl") ? cleanPreviewUrl(str(fd, "previewUrl")) : d!.previewUrl;
    if (previewUrl === null)
      redirect(err("/admin/crm", "Preview link must be a full https:// address. Nothing was changed."));
    const dueRaw = str(fd, "dueAt");
    const updated = await db.serviceDeliverable.updateMany({
      where: { id, status: d!.status },
      data: {
        status: nextStatus,
        title: locked ? d!.title : str(fd, "title").slice(0, 160) || d!.title,
        note: locked ? d!.note : str(fd, "note").slice(0, 500),
        previewUrl: locked ? d!.previewUrl : previewUrl!,
        assignee: str(fd, "assignee").slice(0, 60),
        dueAt: dueRaw && !Number.isNaN(Date.parse(dueRaw)) ? new Date(dueRaw) : d!.dueAt,
      },
    });
    if (updated.count === 0)
      redirect(err("/admin/crm", "This deliverable just changed (the client may have decided). Refresh and try again."));
    await audit(admin.email, "deliverable-update", id, admin.id);
    if (nextStatus === "WAITING_APPROVAL" && d!.status !== "WAITING_APPROVAL")
      await notifyUser(d!.userId, "approval-requested", `Approval needed: ${d!.title}`,
        "Review it on your service page and approve or request changes.", `/dashboard/service/${d!.service}`);
    redirect(note("/admin/crm", "Deliverable updated. The client sees it on their service page."));
  }
  const userId = str(fd, "userId");
  const service = allow(str(fd, "service"), ["website", "whatsapp", "social", "ads", "geo"], "");
  const title = str(fd, "title").slice(0, 160);
  const client = userId ? await db.user.findUnique({ where: { id: userId }, select: { id: true } }) : null;
  if (!client || !service || title.length < 3)
    redirect(err("/admin/crm", "Choose a client, a service, and a deliverable title."));
  const openTask = await db.serviceTask.findFirst({
    where: { userId, service, status: { not: "LIVE" } }, orderBy: { createdAt: "desc" }, select: { id: true },
  });
  const dueRaw = str(fd, "dueAt");
  const previewUrl = cleanPreviewUrl(str(fd, "previewUrl"));
  if (previewUrl === null)
    redirect(err("/admin/crm", "Preview link must be a full https:// address. Nothing was added."));
  const d = await db.serviceDeliverable.create({
    data: {
      userId, service, title, note: str(fd, "note").slice(0, 500), previewUrl: previewUrl!,
      taskId: openTask?.id ?? null, assignee: str(fd, "assignee").slice(0, 60),
      dueAt: dueRaw && !Number.isNaN(Date.parse(dueRaw)) ? new Date(dueRaw) : null,
      status: allow(str(fd, "status"), ["QUEUED", "IN_PROGRESS", "WAITING_APPROVAL"], "QUEUED"),
    },
  });
  await audit(admin.email, "deliverable-create", d.id, admin.id);
  if (d.status === "WAITING_APPROVAL")
    await notifyUser(userId, "approval-requested", `Approval needed: ${title}`,
      "Review it on your service page and approve or request changes.", `/dashboard/service/${service}`);
  redirect(note("/admin/crm", "Deliverable added to the client's service page."));
}

const priceRupees = (fd: FormData, k: string) => {
  const n = Number(fd.get(k));
  return Number.isFinite(n) ? Math.round(n) : NaN;
};

export async function adminPlanPriceAction(fd: FormData) {
  const admin = await requirePermission("catalog:edit");
  await assertStepUp(admin, fd, "/admin/catalog"); // price edit = step-up
  const plan = await db.plan.findUnique({ where: { slug: str(fd, "slug") } });
  if (!plan) redirect(err("/admin/catalog", "Plan not found."));
  const monthly = priceRupees(fd, "monthly"), yearly = priceRupees(fd, "yearly");
  if (!(monthly >= 1 && monthly <= 100000) || !(yearly >= 1 && yearly <= 1000000))
    redirect(err("/admin/catalog", "Prices must be between ₹1 and ₹1,00,000 a month. Nothing was changed."));
  await db.plan.update({
    where: { slug: plan!.slug },
    data: {
      monthlyPaise: monthly * 100, yearlyPaise: yearly * 100,
      active: fd.get("active") === "on",
      tagline: str(fd, "tagline").slice(0, 160) || plan!.tagline,
      description: str(fd, "description").slice(0, 600) || plan!.description,
      deliverables: str(fd, "deliverables").slice(0, 2000),
    },
  });
  await audit(admin.email, "plan-edit", plan!.slug, admin.id);
  revalidatePath("/", "layout"); revalidatePath("/admin/catalog");
  redirect(note("/admin/catalog", "Plan updated. The website shows the new price and deliverables immediately."));
}

export async function adminTemplateAction(fd: FormData) {
  const admin = await requirePermission("catalog:edit");
  await assertStepUp(admin, fd, "/admin/catalog"); // price/tier edit = step-up
  const t = await db.template.findUnique({ where: { slug: str(fd, "slug") } });
  if (!t) redirect(err("/admin/catalog", "Template not found."));
  const price = priceRupees(fd, "price");
  const tier = str(fd, "tier") === "PAID" ? "PAID" : "BASIC";
  if (!(price >= 0 && price <= 100000) || (tier === "PAID" && price < 1))
    redirect(err("/admin/catalog", "A premium template needs a price of at least ₹1 (maximum ₹1,00,000). Nothing was changed."));
  const name = str(fd, "name").slice(0, 60);
  const category = str(fd, "category").slice(0, 40);
  if (name.length < 2 || category.length < 2)
    redirect(err("/admin/catalog", "Template name and category need at least 2 characters. Nothing was changed."));
  await db.template.update({
    where: { slug: t!.slug },
    data: {
      name, category,
      pricePaise: tier === "PAID" ? price * 100 : 0, tier,
      active: fd.get("active") === "on",
      description: str(fd, "description").slice(0, 400) || t!.description,
    },
  });
  await audit(admin.email, "template-edit", t!.slug, admin.id);
  revalidatePath("/", "layout"); revalidatePath("/admin/catalog");
  redirect(note(`/admin/catalog?cat=${encodeURIComponent(category)}#templates`, "Template updated. The website shows the change immediately."));
}

/** Add a template to the library. Sections/suggestions/palette are copied
 *  from the first template in the same category (else the first overall) so
 *  the builder works with it immediately; admin then edits price/tier/copy. */
export async function adminTemplateCreateAction(fd: FormData) {
  const admin = await requirePermission("catalog:edit");
  await assertStepUp(admin, fd, "/admin/catalog");
  const name = str(fd, "name").slice(0, 60);
  const category = str(fd, "category").slice(0, 40);
  const tier = str(fd, "tier") === "PAID" ? "PAID" : "BASIC";
  const price = priceRupees(fd, "price");
  if (name.length < 2 || category.length < 2)
    redirect(err("/admin/catalog#templates", "Template name and category need at least 2 characters. Nothing was added."));
  if (!(price >= 0 && price <= 100000) || (tier === "PAID" && price < 1))
    redirect(err("/admin/catalog#templates", "A premium template needs a price of at least ₹1 (maximum ₹1,00,000). Nothing was added."));
  let slug = slugify(name);
  if (!slug || isReservedSub(slug)) slug = `template-${slug || "new"}`;
  const taken = new Set((await db.template.findMany({ select: { slug: true } })).map((x) => x.slug));
  if (taken.has(slug)) { let n = 2; while (taken.has(`${slug}-${n}`)) n++; slug = `${slug}-${n}`; }
  const base =
    (await db.template.findFirst({ where: { category }, orderBy: { sortOrder: "asc" } })) ??
    (await db.template.findFirst({ orderBy: { sortOrder: "asc" } }));
  const last = await db.template.findFirst({ orderBy: { sortOrder: "desc" }, select: { sortOrder: true } });
  const created = await db.template.create({
    data: {
      slug, name, category, tier,
      pricePaise: tier === "PAID" ? price * 100 : 0,
      description: str(fd, "description").slice(0, 400),
      palette: base?.palette ?? "#2563eb", surface: base?.surface ?? "#ffffff",
      styleName: base?.styleName ?? "Clean", layout: base?.layout ?? "classic",
      sections: base?.sections ?? "[]", suggestions: base?.suggestions ?? "[]",
      sortOrder: (last?.sortOrder ?? 0) + 1,
      active: fd.get("active") === "on",
    },
  });
  await audit(admin.email, "template-create", created.slug, admin.id);
  revalidatePath("/", "layout"); revalidatePath("/admin/catalog");
  redirect(note(`/admin/catalog?cat=${encodeURIComponent(category)}#templates`,
    `Template “${name}” added${created.active ? " and selling" : " (hidden until you switch Selling on)"}.`));
}

/** Requeue a dead-letter job after fixing the cause. audit:approve =
    Owner/Admin only — re-sending email/AI jobs is not any-staff work. */
export async function adminRequeueJobAction(fd: FormData) {
  const admin = await requirePermission("audit:approve");
  const r = await db.job.updateMany({
    where: { id: str(fd, "id"), status: "DEAD" },
    data: { status: "QUEUED", attempts: 0, runAfter: new Date(), lastError: "" },
  });
  await audit(admin.email, "job-requeue", str(fd, "id"), admin.id);
  redirect(note("/admin/audit", r.count ? "Job requeued. It will run on the next cron or action." : "That job is not in the dead-letter list any more."));
}

/* ---------- Profile settings (name + phone; email is the login id) ---------- */
export async function updateProfileAction(fd: FormData) {
  const user = await requireUser();
  const name = str(fd, "name").slice(0, 80);
  const phoneInput = str(fd, "phone").replace(/[\s()-]/g, "");
  // Masked placeholder (contains X) is never a real number: keep existing.
  const phoneRaw = /x/i.test(phoneInput) ? (await db.user.findUnique({ where: { id: user.id }, select: { phone: true } }))?.phone ?? "" : phoneInput;
  if (name.length < 2) redirect(err("/dashboard/security", "Please enter your name (at least 2 characters)."));
  if (phoneRaw && !/^\+?\d{10,15}$/.test(phoneRaw))
    redirect(err("/dashboard/security", "That phone number does not look right. Use 10–15 digits, with country code if outside India."));
  await db.user.update({ where: { id: user.id }, data: { name, phone: phoneRaw || null } });
  await audit(user.email, "profile-updated", name, user.id);
  revalidatePath("/dashboard");
  redirect(note("/dashboard/security", "Profile saved."));
}
