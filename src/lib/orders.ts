// Order activation: one idempotent, transactional path used by the admin
// CRM (manual payment confirmation), Razorpay checkout verification and the
// Razorpay webhook. Kept out of the server-actions file so it can never be
// invoked directly from a browser.
import { db, emitEvent } from "./db";
import { isActive } from "./status";
import { notifyUser } from "./notify";
import { enqueueJob } from "./jobs";
import { getSettings, graceDaysOf, computeTax, sellerSnapshot, type BusinessSettings } from "./settings";
import { CART_ORDER_KIND, parseCartItemSlug } from "./checkout-queue";

/** Plan slugs an order buys: one for kind PLAN, the whole cart for
 *  kind PLAN_CART (itemSlug is the comma-joined cart). */
export const planSlugsOfOrder = (order: { kind: string; itemSlug: string }): string[] =>
  order.kind === CART_ORDER_KIND ? parseCartItemSlug(order.itemSlug)
  : order.kind === "PLAN" ? [order.itemSlug] : [];
import { can, STAFF_ROLES } from "./rbac";
import { pickAssignee, deliveryDueAt } from "./workflow";

/** Add months clamping to month-end (doc64 P2): raw setMonth(+1) turns
 *  31 Jan into 3 Mar and 29 Feb +12 into 1 Mar, silently shifting the
 *  paid period. 31 Jan +1 = 28/29 Feb; 29 Feb +12 = 28 Feb next year.
 *  Time-of-day preserved. Negative months clamp the same way, so a
 *  refund subtraction mirrors the activation addition. */
export function addMonthsClamped(base: Date, months: number): Date {
  const d = new Date(base);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, lastDay));
  return d;
}

/**
 * Mark an order paid and apply what it bought. Used by the admin CRM
 * (manual payment confirmation), the Razorpay checkout verification and the
 * Razorpay webhook — one path, idempotent, transactional.
 */
export type ActivateOrderOpts = {
  /** Offline channel (UPI | BANK_TRANSFER | CASH | CARD_OFFLINE | OTHER).
   *  Derived from paymentRef/testMode when omitted. */
  paymentMethod?: string;
  /** Offline reference (UTR, cheque no, ...). paymentRef stays the unique
   *  gateway/manual claim id and is never user-typed. */
  paymentReference?: string;
  /** When the money was actually received (offline backdating, validated
   *  by the caller). Defaults to now. */
  paidAt?: Date;
};

/** Paid order -> delivery task, auto-assigned to the least-loaded staff
 *  member who can work delivery (delivery:edit), due in 2 days. An
 *  existing open task for the service is reused (renewal): it only
 *  gains an assignee/due date when it has none — a human's assignment
 *  is never overwritten. No eligible staff = visibly Unassigned. */
async function ensureDeliveryTask(
  tx: Tx, userId: string, orderId: string, service: string,
) {
  const openTask = await tx.serviceTask.findFirst({
    where: { userId, service, status: { not: "LIVE" } },
    orderBy: { createdAt: "asc" },
  });
  if (openTask && openTask.assignee && openTask.dueAt) return openTask;
  const staff = (await tx.user.findMany({
    where: { role: { in: STAFF_ROLES }, disabled: false },
    select: { email: true, name: true, role: true },
  })).filter((u) => can(u.role, "delivery:edit"));
  const open = staff.length ? await tx.serviceTask.groupBy({
    by: ["assignee"],
    where: { assignee: { in: staff.map((s) => s.email) }, status: { not: "LIVE" } },
    _count: { assignee: true },
  }) : [];
  const counts = Object.fromEntries(open.map((r) => [r.assignee, r._count.assignee]));
  const assignee = openTask?.assignee || pickAssignee(staff, counts);
  if (openTask)
    return tx.serviceTask.update({
      where: { id: openTask.id },
      data: {
        ...(openTask.assignee ? {} : { assignee }),
        ...(openTask.dueAt ? {} : { dueAt: deliveryDueAt() }),
      },
    });
  return tx.serviceTask.create({
    data: { userId, orderId, service, assignee, dueAt: deliveryDueAt() },
  });
}

/** THE only mark-paid path: checkout verify, Razorpay webhook, admin
 *  Mark-paid and lead conversion all come through here. */
export async function activateOrder(
  orderId: string, actor: string, paymentRef = "", testMode = false,
  opts: ActivateOrderOpts = {},
) {
  const graceDays = graceDaysOf(await getSettings());
  let assignedTask: { assignee: string; service: string } | null = null;
  const result = await db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, include: { invoice: true } });
    if (!order) return { ok: false as const, reason: "not-found" };
    if (order.status === "PAID") return { ok: true as const, order, already: true };
    if (order.status === "CANCELLED" || order.status === "REFUNDED")
      return { ok: false as const, reason: order.status.toLowerCase() };
    // A zero-amount order is not a payment (legacy domain rows): never
    // activate it as "paid" and never let it mint a paid invoice.
    if (order.amountPaise <= 0) return { ok: false as const, reason: "zero-amount" };
    // Invoice integrity: a void/credited invoice cannot become paid.
    if (order.invoice && !["ISSUED", "PAID"].includes(order.invoice.status))
      return { ok: false as const, reason: `invoice-${order.invoice.status.toLowerCase()}` };
    // Conditional transition: webhook + checkout-verify racing on Postgres
    // can only win once; the loser sees count 0 and must not re-apply.
    const won = await tx.order.updateMany({
      where: { id: order.id, status: "PENDING_PAYMENT" },
      data: {
        status: "PAID", paymentRef: paymentRef || null, testMode,
        paymentMethod: opts.paymentMethod
          || (testMode ? "TEST" : paymentRef.startsWith("pay_") ? "RAZORPAY" : "MANUAL"),
        paymentReference: opts.paymentReference ?? order.paymentReference,
        paidAt: opts.paidAt ?? new Date(),
      },
    });
    if (won.count !== 1) return { ok: true as const, order, already: true };
    if (order.invoice)
      await tx.invoice.updateMany({
        where: { id: order.invoice.id, status: "ISSUED" }, data: { status: "PAID" },
      });
    // A lead-linked order converts the lead only now that payment is
    // real: a pending manual order leaves the lead at PROPOSAL. The
    // conditional update keeps convertedAt at the first paid order.
    if (order.leadId) {
      const flipped = await tx.lead.updateMany({
        where: { id: order.leadId, status: { not: "CONVERTED" } },
        data: { status: "CONVERTED", convertedAt: new Date(), userId: order.userId },
      });
      if (flipped.count === 1)
        await tx.auditLog.create({
          data: { actor, action: "lead-converted", detail: order.leadId },
        }).catch(() => {});
    }

    if (order.kind === "PLAN" || order.kind === CART_ORDER_KIND) {
      // Single plan or single-cart checkout: every plan in the order
      // activates in this same transaction — a cart never half-activates.
      for (const slug of planSlugsOfOrder(order)) {
      const plan = await tx.plan.findUnique({ where: { slug } });
      if (plan) {
        const existing = await tx.subscription.findUnique({
          where: { userId_planId: { userId: order.userId, planId: plan.id } },
        });
        // Early renewal extends from period end. Renewal inside grace
        // starts from payment day (full period, never an end in the past).
        const base = existing && isActive(existing) && existing.currentPeriodEnd > new Date()
          ? existing.currentPeriodEnd : new Date();
        const end = addMonthsClamped(base, order.billing === "YEARLY" ? 12 : 1);
        const graceUntil = new Date(end.getTime() + graceDays * 86400000);
        await tx.subscription.upsert({
          where: { userId_planId: { userId: order.userId, planId: plan.id } },
          update: { billing: order.billing, status: "ACTIVE", currentPeriodEnd: end, graceUntil, lastRenewalReminderKey: "", orderId: order.id, cancelAtPeriodEnd: false },
          create: { userId: order.userId, planId: plan.id, orderId: order.id, billing: order.billing, status: "ACTIVE", currentPeriodEnd: end, graceUntil },
        });
        assignedTask = await ensureDeliveryTask(tx, order.userId, order.id, plan.slug);
      }
      }
    } else if (order.kind === "TEMPLATE") {
      const t = await tx.template.findUnique({ where: { slug: order.itemSlug } });
      if (t)
        await tx.templatePurchase.upsert({
          where: { userId_templateId: { userId: order.userId, templateId: t.id } },
          update: { orderId: order.id },
          create: { userId: order.userId, templateId: t.id, orderId: order.id },
        });
    } else if (order.kind === "DOMAIN") {
      // Payment confirmed; registration itself is completed by the team /
      // registrar adapter. The domain stays visibly pending until then.
      await tx.domain.updateMany({
        where: { host: order.itemSlug, userId: order.userId, status: "PENDING_REGISTRATION" },
        data: { checkNote: "Payment confirmed. Registration in progress." },
      });
      assignedTask = await ensureDeliveryTask(tx, order.userId, order.id, "domain");
    }
    await tx.auditLog.create({
      data: { actor, action: "order-paid", detail: order.id },
    }).catch(() => {});
    // Return the FRESH row: callers read testMode for honest labelling and
    // must never see the pre-update value.
    const fresh = await tx.order.findUnique({ where: { id: order.id } });
    return { ok: true as const, order: fresh ?? { ...order, status: "PAID", testMode }, already: false };
  });
  if (result.ok && !result.already) {
    await emitEvent("payment", result.order.userId, result.order.kind);
    // Durable in-app notification + email job. Test orders must never
    // claim money moved: wording says no payment taken, Active for
    // testing. Real payment keeps the plain payment-received copy.
    const o = result.order;
    await notifyUser(o.userId, "order-paid",
      o.testMode ? `Test order complete - no payment taken: ${o.itemName}` : `Payment received: ${o.itemName}`,
      o.testMode
        ? "Your service is Active for testing. No money was taken; the test invoice is in Orders & invoices."
        : "Your service is active. The invoice is in Orders & invoices.",
      "/dashboard/orders");
    const buyer = await db.user.findUnique({ where: { id: o.userId }, select: { email: true } }).catch(() => null);
    if (buyer)
      await enqueueJob("USER_EMAIL", {
        to: buyer.email,
        subject: o.testMode
          ? `AgentLuice test order complete - no payment taken: ${o.itemName}`
          : `AgentLuice payment received: ${o.itemName}`,
        text: o.testMode
          ? "Order complete. No payment was taken on this page. Your service is Active in your AgentLuice dashboard."
          : "Payment received. Your service is active in your AgentLuice dashboard.",
      }, `order-paid-email:${o.id}`);
    // Tell the auto-assigned delivery owner (in-app; the task itself is
    // on the Delivery board and in their My Work queue).
    // Assigned inside the transaction closure; widen back from `never`.
    const deliveryOwner = (assignedTask as { assignee: string } | null)?.assignee;
    if (deliveryOwner) {
      const owner = await db.user.findUnique({
        where: { email: deliveryOwner }, select: { id: true },
      }).catch(() => null);
      if (owner)
        await notifyUser(owner.id, "delivery-assigned",
          `Delivery assigned: ${o.itemName}`,
          "A paid order created this delivery task for you. It is due in 2 days.",
          "/admin/delivery");
    }
  }
  return result;
}


type Tx = Parameters<Parameters<typeof db.$transaction>[0]>[0];

export async function nextInvoiceNumber(tx: Tx) {
  const c = await tx.counter.upsert({
    where: { id: "invoice" }, update: { value: { increment: 1 } },
    create: { id: "invoice", value: 1 },
  });
  return `AL-${new Date().getFullYear()}-${String(c.value).padStart(4, "0")}`;
}

export type CreateOrderOpts = {
  /** Checkout (true): reuse an existing pending order for the same item
   *  instead of creating a second one. Manual/lead conversion (false):
   *  always create the order the admin asked for — the caller guards
   *  duplicates with its own lead/idempotency checks. */
  reusePending: boolean;
  leadId?: string | null;
  source?: string; // CHECKOUT (default) | LEAD_CONVERSION
  createdBy?: string; // staff email for manual orders; "" for client checkout
};

/**
 * Create a PENDING_PAYMENT order + its ISSUED invoice in the caller's
 * transaction (extracted from pdf-actions makeOrder; checkout behaviour
 * unchanged). Price is always resolved server-side by the caller from
 * the catalogue — never from the browser. Payment is applied only via
 * activateOrder above.
 */
export async function createOrderTx(
  tx: Tx, userId: string, kind: string, itemSlug: string, itemName: string,
  billing: string, pricePaise: number, idemKey: string | null,
  settings: BusinessSettings, // fetched BEFORE the transaction by callers
  opts: CreateOrderOpts,
) {
  // Zero-amount "orders" are how fake domain invoices happened (doc59).
  // A domain request is a request, not an order — it never reaches here.
  if (pricePaise <= 0) throw new Error("zero-amount order refused");
  if (opts.reusePending) {
    // Parallel double-submit guard: reuse an existing pending order for
    // the same item instead of creating a second one (unique idemKey
    // only catches the same form; two tabs have different keys).
    const dup = await tx.order.findFirst({
      where: { userId, kind, itemSlug, billing, status: "PENDING_PAYMENT" },
      orderBy: { createdAt: "asc" },
    });
    if (dup) return dup;
  }
  const tax = computeTax(pricePaise, settings);
  const buyer = await tx.user.findUnique({
    where: { id: userId }, select: { name: true, email: true },
  });
  const order = await tx.order.create({
    data: {
      userId, kind, itemSlug, itemName, billing,
      amountPaise: tax.totalPaise, subtotalPaise: tax.subtotalPaise,
      taxPaise: tax.taxPaise, taxRateBps: tax.taxRateBps,
      status: "PENDING_PAYMENT", testMode: false, idemKey,
      leadId: opts.leadId ?? null,
      source: opts.source ?? "CHECKOUT",
      createdBy: opts.createdBy ?? "",
    },
  });
  await tx.invoice.create({
    data: {
      orderId: order.id, number: await nextInvoiceNumber(tx),
      amountPaise: tax.totalPaise, subtotalPaise: tax.subtotalPaise,
      taxPaise: tax.taxPaise, taxRateBps: tax.taxRateBps, taxLabel: tax.taxLabel,
      ...sellerSnapshot(settings),
      buyerName: buyer?.name ?? "", buyerEmail: buyer?.email ?? "",
      status: "ISSUED",
    },
  });
  return order;
}

/**
 * Revoke what a fully-refunded order bought — scoped to THIS order.
 * Renewal scope: if the subscription's current period was extended by this
 * order but an earlier paid period remains, only this order's period is
 * subtracted; the subscription stays ACTIVE until the earlier period ends.
 * Refunding an old order whose period already passed (subscription now
 * points at a newer order) never touches the live subscription.
 * Template scope: only the purchase row bought by this order is removed,
 * and sites unpublish only if no other purchase still entitles them.
 */
export async function revokeOrderEntitlement(
  tx: Tx,
  order: { id: string; userId: string; kind: string; itemSlug: string; billing: string },
) {
  if (order.kind === "TEMPLATE") {
    const purchases = await tx.templatePurchase.findMany({ where: { orderId: order.id } });
    await tx.templatePurchase.deleteMany({ where: { orderId: order.id } });
    for (const p of purchases) {
      const stillOwned = await tx.templatePurchase.findFirst({
        where: { userId: order.userId, templateId: p.templateId }, select: { id: true },
      });
      if (!stillOwned)
        await tx.site.updateMany({
          where: { userId: order.userId, templateId: p.templateId, status: "PUBLISHED" },
          data: { status: "DRAFT" },
        });
    }
  }
  if (order.kind === "PLAN" || order.kind === CART_ORDER_KIND) {
    // Refunding a cart order revokes every service it bought, each
    // scoped to this order exactly like a single-plan refund.
    for (const slug of planSlugsOfOrder(order)) {
    const plan = await tx.plan.findUnique({ where: { slug } });
    if (!plan) continue;
    const sub = await tx.subscription.findUnique({
      where: { userId_planId: { userId: order.userId, planId: plan.id } },
    });
    // Only the order that currently backs the subscription can revoke it.
    if (!sub || sub.orderId !== order.id) continue;
    const reducedEnd = addMonthsClamped(sub.currentPeriodEnd, order.billing === "YEARLY" ? -12 : -1);
    if (reducedEnd > new Date() && sub.status === "ACTIVE") {
      // Earlier paid period remains: keep service until it ends.
      await tx.subscription.update({
        where: { id: sub.id },
        data: { currentPeriodEnd: reducedEnd, graceUntil: reducedEnd, cancelAtPeriodEnd: true },
      });
    } else {
      await tx.subscription.update({
        where: { id: sub.id },
        data: { status: "CANCELLED", cancelAtPeriodEnd: false, graceUntil: null },
      });
    }
    }
  }
}

/* ---------- Pending order cancel (client + admin + expiry sweep) ---------- */

/** Cancel an unpaid order exactly once: invoice voided, a pending-payment
 *  subscription backed by this order cancelled. Idempotent; ownership is
 *  enforced when userId is given. Paid orders are refused (use refund). */
export async function cancelPendingOrder(orderId: string, actor: string, userId?: string) {
  return db.$transaction(async (tx) => {
    const order = await tx.order.findFirst({
      where: { id: orderId, ...(userId ? { userId } : {}) }, include: { invoice: true },
    });
    if (!order) return { ok: false as const, reason: "not-found" };
    if (order.status === "CANCELLED") return { ok: true as const, order, already: true };
    if (order.status !== "PENDING_PAYMENT")
      return { ok: false as const, reason: order.status.toLowerCase() };
    const won = await tx.order.updateMany({
      where: { id: order.id, status: "PENDING_PAYMENT" }, data: { status: "CANCELLED" },
    });
    if (won.count !== 1) return { ok: true as const, order, already: true };
    if (order.invoice)
      await tx.invoice.updateMany({
        where: { id: order.invoice.id, status: "ISSUED" }, data: { status: "VOID" },
      });
    await tx.subscription.updateMany({
      where: { orderId: order.id, status: "PENDING_PAYMENT" },
      data: { status: "CANCELLED", cancelAtPeriodEnd: false, graceUntil: null },
    });
    await tx.auditLog.create({
      data: { actor, action: "order-cancelled", detail: order.id },
    }).catch(() => {});
    return { ok: true as const, order: { ...order, status: "CANCELLED" }, already: false };
  });
}

/* ---------- Refund: claimed, idempotent, never fake success ---------- */

async function nextCreditNoteNumber(tx: Tx) {
  const c = await tx.counter.upsert({
    where: { id: "credit-note" }, update: { value: { increment: 1 } },
    create: { id: "credit-note", value: 1 },
  });
  return `CN-${new Date().getFullYear()}-${String(c.value).padStart(4, "0")}`;
}

/** Finalize a full refund inside a transaction: order REFUNDED, invoice
 *  CREDITED with a credit-note number (history kept, not voided),
 *  entitlement revoked. Shared by admin refund + Razorpay webhook. The
 *  caller must already hold the claim (refundState PROCESSING or webhook
 *  receipt); the conditional update makes a second finalize a no-op. */
export async function finalizeFullRefundTx(
  tx: Tx,
  order: { id: string; userId: string; kind: string; itemSlug: string; billing: string; amountPaise: number },
  refundRef: string | null,
) {
  const won = await tx.order.updateMany({
    where: { id: order.id, status: "PAID" },
    data: {
      status: "REFUNDED", refundedPaise: order.amountPaise,
      refundState: "DONE", ...(refundRef ? { refundRef } : {}),
    },
  });
  if (won.count !== 1) return false;
  const invoice = await tx.invoice.findUnique({ where: { orderId: order.id } });
  if (invoice && invoice.status !== "CREDITED")
    await tx.invoice.update({
      where: { id: invoice.id },
      data: {
        status: "CREDITED", refundedPaise: order.amountPaise,
        creditNoteNumber: invoice.creditNoteNumber ?? (await nextCreditNoteNumber(tx)),
        creditedAt: new Date(),
      },
    });
  await revokeOrderEntitlement(tx, order);
  return true;
}

export type RefundResult =
  | { ok: true; already: boolean; manual: boolean }
  | { ok: false; reason: "not-found" | "not-paid" | "in-progress" | "gateway-failed" | "gateway-unknown" };

/** Full refund with a pre-gateway claim. Double-clicks, a second admin and
 *  webhook replays cannot double-refund: only the claim holder calls the
 *  gateway. Definite gateway failure releases the claim (retry allowed);
 *  an ambiguous failure (network/timeout) keeps PROCESSING and reports
 *  in-progress — the webhook or gateway dashboard settles it, we never
 *  claim money was returned when we do not know. Manual/test refunds are
 *  bookkeeping only and flagged `manual` so callers label them honestly. */
export async function refundOrder(
  orderId: string, actor: string,
  gatewayRefund?: (paymentRef: string, amountPaise: number) => Promise<{ id: string } | null>,
): Promise<RefundResult> {
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) return { ok: false, reason: "not-found" };
  if (order.status === "REFUNDED") return { ok: true, already: true, manual: false };
  if (order.status !== "PAID") return { ok: false, reason: "not-paid" };
  if (order.refundState === "PROCESSING") return { ok: false, reason: "in-progress" };
  const claimed = await db.order.updateMany({
    where: { id: order.id, status: "PAID", refundState: { in: ["", "FAILED"] } },
    data: { refundState: "PROCESSING" },
  });
  if (claimed.count !== 1) {
    const fresh = await db.order.findUnique({ where: { id: order.id }, select: { status: true } });
    return fresh?.status === "REFUNDED"
      ? { ok: true, already: true, manual: false }
      : { ok: false, reason: "in-progress" };
  }
  const remaining = order.amountPaise - order.refundedPaise;
  let refundRef: string | null = null;
  let manual = true;
  if (gatewayRefund && order.paymentRef?.startsWith("pay_") && remaining > 0) {
    manual = false;
    try {
      const r = await gatewayRefund(order.paymentRef, remaining);
      refundRef = r?.id ?? null;
      if (!r) throw Object.assign(new Error("gateway not configured"), { definite: true });
    } catch (e) {
      if ((e as { definite?: boolean })?.definite) {
        await db.order.updateMany({
          where: { id: order.id, status: "PAID", refundState: "PROCESSING" },
          data: { refundState: "FAILED" },
        }).catch(() => {});
        return { ok: false, reason: "gateway-failed" };
      }
      return { ok: false, reason: "gateway-unknown" }; // claim kept on purpose
    }
  }
  const done = await db.$transaction(async (tx) => {
    const fresh = await tx.order.findUnique({ where: { id: order.id } });
    if (!fresh) return false;
    const applied = await finalizeFullRefundTx(tx, fresh, refundRef);
    if (applied)
      await tx.auditLog.create({
        data: { actor, action: manual ? "order-refunded-manual" : "order-refunded", detail: order.id },
      }).catch(() => {});
    return applied;
  });
  if (!done) {
    const fresh = await db.order.findUnique({ where: { id: order.id }, select: { status: true } });
    if (fresh?.status === "REFUNDED") return { ok: true, already: true, manual };
    return { ok: false, reason: "in-progress" };
  }
  await notifyUser(order.userId, "order-refunded",
    `Refund recorded: ${order.itemName}`,
    manual
      ? "This order is marked refunded and its service access has ended. If you paid offline, our team returns the money through the same channel."
      : "Your refund has been sent to your original payment method. Bank timelines vary; the credit note is in Orders & invoices.",
    "/dashboard/orders");
  return { ok: true, already: false, manual };
}

/** Invoice status state machine (admin edit). Money truth comes from the
 *  order, never from flipping an invoice: PAID requires a paid order, a
 *  paid invoice is credited via refund (never voided), void/credited are
 *  terminal. Returns an error string or null when allowed. */
export function invoiceTransitionError(
  orderStatus: string, from: string, to: string,
): string | null {
  if (from === to) return null;
  if (from === "VOID" || from === "CREDITED")
    return `A ${from.toLowerCase()} invoice cannot change status. Raise a new order instead.`;
  if (to === "PAID" && orderStatus !== "PAID")
    return "This invoice cannot be marked paid because the order is not paid. Use Mark paid & activate on the order so payment and service stay in step.";
  if (to === "VOID" && (from === "PAID" || orderStatus === "PAID"))
    return "A paid invoice cannot be voided. Refund the order instead — that issues a credit note and keeps the tax history.";
  if (to === "ISSUED" && from === "PAID")
    return "A paid invoice cannot go back to issued. Refund the order if the payment was reversed.";
  if (!["ISSUED", "PAID", "VOID"].includes(to)) return "Unknown invoice status.";
  return null;
}
