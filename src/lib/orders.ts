// Order activation: one idempotent, transactional path used by the admin
// CRM (manual payment confirmation), Razorpay checkout verification and the
// Razorpay webhook. Kept out of the server-actions file so it can never be
// invoked directly from a browser.
import { db, emitEvent } from "./db";
import { isActive } from "./status";

/**
 * Mark an order paid and apply what it bought. Used by the admin CRM
 * (manual payment confirmation), the Razorpay checkout verification and the
 * Razorpay webhook — one path, idempotent, transactional.
 */
export async function activateOrder(orderId: string, actor: string, paymentRef = "") {
  const result = await db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, include: { invoice: true } });
    if (!order) return { ok: false as const, reason: "not-found" };
    if (order.status === "PAID") return { ok: true as const, order, already: true };
    if (order.status === "CANCELLED" || order.status === "REFUNDED")
      return { ok: false as const, reason: order.status.toLowerCase() };
    await tx.order.update({ where: { id: order.id }, data: { status: "PAID", paymentRef } });
    if (order.invoice)
      await tx.invoice.update({ where: { id: order.invoice.id }, data: { status: "PAID" } });

    if (order.kind === "PLAN") {
      const plan = await tx.plan.findUnique({ where: { slug: order.itemSlug } });
      if (plan) {
        const existing = await tx.subscription.findUnique({
          where: { userId_planId: { userId: order.userId, planId: plan.id } },
        });
        // Renewal extends from the current period end, never from today.
        const base = existing && isActive(existing) ? existing.currentPeriodEnd : new Date();
        const end = new Date(base);
        end.setMonth(end.getMonth() + (order.billing === "YEARLY" ? 12 : 1));
        await tx.subscription.upsert({
          where: { userId_planId: { userId: order.userId, planId: plan.id } },
          update: { billing: order.billing, status: "ACTIVE", currentPeriodEnd: end, orderId: order.id, cancelAtPeriodEnd: false },
          create: { userId: order.userId, planId: plan.id, orderId: order.id, billing: order.billing, status: "ACTIVE", currentPeriodEnd: end },
        });
        const openTask = await tx.serviceTask.findFirst({
          where: { userId: order.userId, service: plan.slug, status: { not: "LIVE" } },
        });
        if (!openTask)
          await tx.serviceTask.create({ data: { userId: order.userId, orderId: order.id, service: plan.slug } });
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
    }
    await tx.auditLog.create({
      data: { actor, action: "order-paid", detail: order.id },
    }).catch(() => {});
    return { ok: true as const, order, already: false };
  });
  if (result.ok && !result.already) await emitEvent("payment", result.order.userId, result.order.kind);
  return result;
}

