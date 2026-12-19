import { db, audit } from "@/lib/db";
import { razorpayVerifyWebhook, notifyTeam } from "@/lib/integrations";
import { activateOrder, finalizeFullRefundTx } from "@/lib/orders";

// Razorpay webhook: source of truth for payment once the gateway is
// connected. Signature-verified; activation is idempotent and conditional.
// Unmatched captured payments return 500 so Razorpay retries and the team
// is alerted — money must never be silently dropped.
export async function POST(req: Request) {
  // Stream with a hard cap: never buffer an unbounded body.
  const reader = req.body?.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  if (reader) {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > 262144) return new Response("too large", { status: 413 });
      chunks.push(value);
    }
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  const signature = req.headers.get("x-razorpay-signature") ?? "";
  if (!razorpayVerifyWebhook(raw, signature))
    return new Response("invalid signature", { status: 400 });
  let body: {
    event?: string;
    payload?: { payment?: { entity?: { id?: string; order_id?: string; amount?: number; currency?: string; status?: string } } };
  };
  try { body = JSON.parse(raw); } catch { return new Response("bad json", { status: 400 }); }

  if (body.event === "payment.captured" || body.event === "order.paid") {
    const payment = body.payload?.payment?.entity;
    const order = payment?.order_id
      ? await db.order.findUnique({ where: { gatewayOrderId: payment.order_id } })
      : null;
    if (!order || !payment?.id) {
      await audit("razorpay-webhook", "unmatched-captured-payment", payment?.id ?? "unknown");
      await notifyTeam("Unmatched Razorpay payment", `Captured payment ${payment?.id ?? "?"} did not match any order. Check Razorpay dashboard.`);
      return new Response("unmatched payment", { status: 500 });
    }
    if (payment.amount !== order.amountPaise || payment.currency !== "INR") {
      await audit("razorpay-webhook", "amount-mismatch", `${order.id} ${payment.amount} ${payment.currency}`);
      await notifyTeam("Razorpay amount mismatch", `Order ${order.id}: expected ${order.amountPaise} paise INR, got ${payment.amount} ${payment.currency}. Not activated.`);
      return new Response("amount mismatch", { status: 500 });
    }
    if (order.status === "PAID" && order.paymentRef && order.paymentRef !== payment.id) {
      await audit("razorpay-webhook", "double-charge-suspect", `${order.id} ${payment.id}`);
      await notifyTeam("Possible double charge", `Order ${order.id} was already paid (${order.paymentRef}) and another captured payment ${payment.id} arrived. Refund one from Razorpay.`);
      return new Response("ok");
    }
    const result = await activateOrder(order.id, "razorpay-webhook", payment.id);
    if (!result.ok) {
      await notifyTeam("Paid order could not activate", `Order ${order.id} paid via ${payment.id} but activation refused (${result.reason}). Refund or fix manually.`);
      return new Response("activation refused", { status: 500 });
    }
  }
  if (body.event === "refund.processed") {
    const refund = (body.payload as { refund?: { entity?: { id?: string; payment_id?: string; amount?: number } } } | undefined)?.refund?.entity;
    const paymentId = refund?.payment_id ?? body.payload?.payment?.entity?.id;
    // A refund without an id cannot be deduped, and without an amount
    // cannot be scoped: never revoke on either — alert and stop.
    if (!refund?.id || refund.amount === undefined || !(refund.amount > 0)) {
      await audit("razorpay-webhook", "refund-unusable", paymentId ?? "");
      await notifyTeam("Refund webhook missing id/amount", `Payment ${paymentId ?? "?"} refund event had no usable id/amount; access was NOT revoked. Check Razorpay.`);
      return new Response("ok");
    }
    const order = paymentId
      ? await db.order.findUnique({ where: { paymentRef: paymentId } })
      : null;
    if (!order || order.status !== "PAID") {
      // Still claim the receipt so a replay after a later state change
      // cannot apply this refund twice; unique key makes it atomic.
      await db.webhookReceipt.create({
        data: { provider: "razorpay", eventKey: `refund:${refund.id}` },
      }).catch(() => {});
      await audit("razorpay-webhook", body.event, paymentId ?? "");
      return new Response("ok");
    }
    const refundAmount = refund.amount;
    const refundId = refund.id;
    const cumulative = Math.min(order.amountPaise, order.refundedPaise + refundAmount);
    const isFull = cumulative >= order.amountPaise;
    // Atomic dedupe: the receipt row is created in the SAME transaction as
    // the refund application. A concurrent replay hits the unique
    // constraint, rolls back, and changes nothing.
    let applied = false;
    try {
      await db.$transaction(async (tx) => {
        await tx.webhookReceipt.create({
          data: { provider: "razorpay", eventKey: `refund:${refund.id}` },
        });
        const fresh = await tx.order.findUnique({ where: { id: order.id } });
        if (!fresh || fresh.status !== "PAID") return;
        const cum = Math.min(fresh.amountPaise, fresh.refundedPaise + refundAmount);
        if (cum < fresh.amountPaise) {
          await tx.order.updateMany({
            where: { id: fresh.id, status: "PAID" },
            data: { refundedPaise: cum },
          });
          await tx.invoice.updateMany({
            where: { orderId: fresh.id }, data: { refundedPaise: cum },
          });
        } else {
          // Same finalize as admin refund: credit note, not voided history.
          // Also settles a stuck refundState=PROCESSING claim.
          const appliedFull = await finalizeFullRefundTx(tx, fresh, refundId);
          if (!appliedFull) return;
        }
        applied = true;
      });
    } catch {
      // Unique-constraint replay (or tx failure): if the receipt exists the
      // refund was already applied exactly once — acknowledge. Otherwise
      // ask Razorpay to retry.
      const seen = await db.webhookReceipt.findUnique({
        where: { eventKey: `refund:${refund.id}` }, select: { id: true },
      }).catch(() => null);
      if (!seen) return new Response("refund apply failed", { status: 500 });
      return new Response("ok");
    }
    if (applied && !isFull) {
      await audit("razorpay-webhook", "partial-refund", `${order.id} ${cumulative}/${order.amountPaise}`);
      await notifyTeam("Partial refund — entitlement kept", `Order ${order.id} partially refunded (${cumulative} of ${order.amountPaise} paise). Access kept; review manually.`);
    } else if (applied) {
      await audit("razorpay-webhook", "refund-revoked", order.id);
      await notifyTeam("Refund processed — entitlement revoked", `Order ${order.id} refunded via Razorpay; service/template access was revoked automatically (renewal scope: only this order's period).`);
    }
  } else if (body.event === "payment.failed") {
    await audit("razorpay-webhook", body.event, body.payload?.payment?.entity?.id ?? "");
  }
  return new Response("ok");
}
