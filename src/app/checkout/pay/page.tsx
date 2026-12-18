import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser, safeNext } from "@/lib/auth";
import { rupees } from "@/lib/catalog";
import { razorpayConfigured, razorpayCreateOrder, razorpayKeyId } from "@/lib/integrations";
import { Card, Notice } from "@/components/ui";
import { RazorpayCheckout } from "./razorpay-checkout";
export const dynamic = "force-dynamic";
export const metadata = { title: "Pay — Louis Agent" };

// Real gateway checkout. Only reachable once Razorpay keys are connected;
// until then checkout completes as a one-click test payment.
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const order = await db.order.findFirst({ where: { id: sp.order ?? "", userId: user.id } });
  if (!order) redirect("/dashboard/orders");
  if (order!.status === "PAID") redirect("/dashboard?notice=" + encodeURIComponent("Payment complete. Your service is active."));
  if (!razorpayConfigured()) redirect("/dashboard/orders");
  let razorpayOrderId = "";
  try {
    razorpayOrderId = (await razorpayCreateOrder(order!.amountPaise, order!.id)) ?? "";
  } catch { /* shown below */ }
  return (
    <div className="mx-auto max-w-md py-12">
      <h1 className="font-display text-3xl font-medium tracking-tight">Complete payment</h1>
      <Card className="mt-5 p-6">
        <p className="flex items-center justify-between text-sm">
          <span className="font-medium">{order!.itemName}</span>
          <span className="font-display text-2xl font-semibold">{rupees(order!.amountPaise)}</span>
        </p>
        {razorpayOrderId ? (
          <RazorpayCheckout
            keyId={razorpayKeyId()}
            razorpayOrderId={razorpayOrderId}
            amountPaise={order!.amountPaise}
            orderId={order!.id}
            name={user.name}
            email={user.email}
            back={safeNext(sp.back)}
          />
        ) : (
          <div className="mt-4"><Notice tone="err">Payment could not be started. Please try again from your orders page, or contact support.</Notice></div>
        )}
      </Card>
    </div>
  );
}
