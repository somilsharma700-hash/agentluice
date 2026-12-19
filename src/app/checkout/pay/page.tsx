import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser, safeNext } from "@/lib/auth";
import { rupees } from "@/lib/catalog";
import { razorpayConfigured, razorpayCreateOrder, razorpayKeyId } from "@/lib/integrations";
import { Check, ShieldCheck } from "lucide-react";
import { Notice } from "@/components/ui";
import { parseQueue, nextCheckoutPath } from "@/lib/checkout-queue";
import { RazorpayCheckout } from "./razorpay-checkout";
import { PaymentMarks } from "../payment-marks";
import { Suspense } from "react";
import { NoticeToast } from "@/components/library-bits";
export const dynamic = "force-dynamic";
export const metadata = { title: "Pay — Louis Agent" };
/** Checkout progress: Plan → Account → Payment. `current` is 1-based. */
function CheckoutSteps({ current }: { current: 1 | 2 | 3 }) {
  const steps = ["Choose plan", "Your account", "Payment"];
  return (
    <ol aria-label="Checkout progress" className="mt-5 flex items-center gap-2">
      {steps.map((stepLabel, i) => {
        const n = i + 1;
        const done = n < current;
        const active = n === current;
        return (
          <li key={stepLabel} className="flex items-center gap-2" aria-current={active ? "step" : undefined}>
            <span aria-hidden className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums ${done ? "bg-accent text-white" : active ? "bg-ink text-paper" : "border border-line-strong text-ink-faint"}`}>
              {done ? <Check size={12} /> : n}
            </span>
            <span className={`text-[13px] whitespace-nowrap ${active ? "font-semibold text-ink" : done ? "font-medium text-ink-soft" : "text-ink-faint"} ${active ? "" : "max-sm:hidden"}`}>{stepLabel}</span>
            {n < steps.length && <span aria-hidden className={`mx-1 h-px w-6 sm:w-10 ${done ? "bg-accent" : "bg-line-strong"}`} />}
          </li>
        );
      })}
    </ol>
  );
}


// Real gateway checkout. Only reachable once Razorpay keys are connected;
// until then checkout completes as a one-click test payment.
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const order = await db.order.findFirst({ where: { id: sp.order ?? "", userId: user.id } });
  if (!order) redirect("/dashboard/orders");
  const queue = parseQueue(sp.queue, order!.itemSlug);
  const billing = sp.billing === "YEARLY" ? "YEARLY" : "MONTHLY";
  if (order!.status === "PAID")
    redirect(nextCheckoutPath(queue, billing) ?? "/dashboard?notice=" + encodeURIComponent("Payment complete. Your service is active."));
  if (order!.status !== "PENDING_PAYMENT" || order!.amountPaise <= 0) redirect("/dashboard/orders");
  if (order!.createdAt < new Date(Date.now() - 48 * 3600000)) {
    const { cancelPendingOrder } = await import("@/lib/orders");
    await cancelPendingOrder(order!.id, user.email, user.id);
    redirect("/dashboard/orders?error=" + encodeURIComponent("That order expired after 48 hours. Please place it again at the current price."));
  }
  if (!razorpayConfigured()) redirect("/dashboard/orders");
  // Reuse the bound gateway order: minting a new one on every refresh
  // breaks the binding and strands payments already made in another tab.
  let razorpayOrderId = order!.gatewayOrderId ?? "";
  if (!razorpayOrderId) {
    try {
      razorpayOrderId = (await razorpayCreateOrder(order!.amountPaise, order!.id)) ?? "";
    } catch { /* shown below */ }
  }
  return (
    <div className="rise mx-auto max-w-md py-10 sm:py-14">
      <Suspense fallback={null}><NoticeToast /></Suspense>
      <p className="eyebrow">Checkout</p>
      <h1 className="display-md mt-2">Complete payment</h1>
      <p role="status" className="mt-3 rounded-xl border border-marigold/40 bg-warn-soft px-4 py-3 text-sm leading-relaxed text-marigold">
        <strong>Pending payment:</strong> this order is saved and awaiting payment. Your service activates
        only after payment succeeds — if you close this page, resume any time from Orders &amp; invoices.
      </p>
      <CheckoutSteps current={3} />
      <section className="panel mt-6 overflow-hidden">
        <div className="border-b border-line px-5 py-4">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-sm font-medium">{order!.itemName}</span>
            <span className="text-[26px] leading-none font-semibold tracking-tight tabular-nums">{rupees(order!.amountPaise)}</span>
          </div>
          {order!.taxPaise > 0 && (
            <dl className="mt-3 space-y-1 text-[13px] text-ink-soft tabular-nums">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{rupees(order!.subtotalPaise)}</dd></div>
              <div className="flex justify-between"><dt>GST @ {(order!.taxRateBps / 100).toString().replace(/\.0$/, "")}%</dt><dd>{rupees(order!.taxPaise)}</dd></div>
              <div className="flex justify-between font-semibold text-ink"><dt>Total payable</dt><dd>{rupees(order!.amountPaise)}</dd></div>
            </dl>
          )}
        </div>
        <div className="px-5 py-4">
          {razorpayOrderId ? (
            <RazorpayCheckout
              keyId={razorpayKeyId()}
              razorpayOrderId={razorpayOrderId}
              amountPaise={order!.amountPaise}
              orderId={order!.id}
              name={user.name}
              email={user.email}
              back={safeNext(sp.back)}
              queue={queue.join(",")}
              billing={billing}
            />
          ) : (
            <div className="space-y-3">
              <Notice tone="err">Payment could not be started — nothing was charged. Your order stays pending, so you can retry safely.</Notice>
              <p className="text-sm text-ink-soft">
                <a href={`/checkout/pay?order=${order!.id}`} className="font-semibold text-accent-deep underline underline-offset-2">Retry payment</a>
                {" · "}
                <a href="/dashboard/orders" className="font-semibold text-accent-deep underline underline-offset-2">Go to Orders &amp; invoices</a>
              </p>
            </div>
          )}
        </div>
      </section>
      <PaymentMarks configured />
      <p className="mt-4 flex items-start gap-2 text-[13px] leading-relaxed text-ink-soft">
        <ShieldCheck size={16} aria-hidden className="mt-0.5 shrink-0 text-accent" />
        <span>Payment is processed securely by Razorpay — your card details never touch Louis Agent. Your service activates and the invoice appears in your dashboard once payment is confirmed.</span>
      </p>
    </div>
  );
}
