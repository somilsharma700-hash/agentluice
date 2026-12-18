import { db } from "@/lib/db";
import { razorpayVerifyWebhook } from "@/lib/integrations";
import { activateOrder } from "@/lib/orders";

// Razorpay webhook: source of truth for payment once the gateway is
// connected. Signature-verified; activation is idempotent.
export async function POST(req: Request) {
  const raw = await req.text();
  const signature = req.headers.get("x-razorpay-signature") ?? "";
  if (!razorpayVerifyWebhook(raw, signature))
    return new Response("invalid signature", { status: 400 });
  let body: { event?: string; payload?: { payment?: { entity?: { id?: string; order_id?: string; notes?: Record<string, string> } } } };
  try { body = JSON.parse(raw); } catch { return new Response("bad json", { status: 400 }); }
  if (body.event === "payment.captured" || body.event === "order.paid") {
    const payment = body.payload?.payment?.entity;
    // Our order id travels as the Razorpay receipt; match by paymentRef or
    // by the receipt stored when the gateway order was created.
    const receipt = payment?.notes?.receipt;
    const order = receipt
      ? await db.order.findUnique({ where: { id: receipt } })
      : null;
    if (order) await activateOrder(order.id, "razorpay-webhook", payment?.id ?? "");
  }
  return new Response("ok");
}
