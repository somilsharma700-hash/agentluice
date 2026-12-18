import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { payOrderAction } from "@/lib/actions";
import { inr, parseJson, serviceName } from "@/lib/core";
import { Notice, TestModeBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function CheckoutPay({
  params, searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ done?: string; failed?: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const order = await db.order.findFirst({
    where: { id, userId: user.id }, include: { invoice: true },
  });
  if (!order) notFound();
  const services = parseJson<string[]>(order!.includedServices, []);

  return (
    <div className="mx-auto max-w-xl py-10">
      <h1 className="font-display text-4xl font-black">Payment</h1>
      <div className="receipt mt-6 rounded-xl p-6">
        <p className="font-display text-xl font-black">{order!.label}</p>
        {services.length > 0 && (
          <p className="text-sm font-semibold text-teal-deep">
            Chalu hoga: {services.map(serviceName).join(" + ")}
          </p>
        )}
        <div className="mt-4 space-y-1 border-t border-dashed border-line pt-4 text-sm">
          <p className="flex justify-between"><span>Plan/Design</span><b>{inr(order!.planPaise)}</b></p>
          {order!.setupPaise > 0 && (
            <p className="flex justify-between"><span>Setup fee</span><b>{inr(order!.setupPaise)}</b></p>
          )}
          <p className="flex justify-between border-t border-dashed border-line pt-2 text-lg">
            <span>Total (GST ke saath)</span><b>{inr(order!.totalPaise)}</b>
          </p>
        </div>

        {order!.status === "PAID" ? (
          <div className="mt-6 space-y-4">
            <Notice>
              Payment ho gaya. {services.length > 0
                ? `${services.map(serviceName).join(", ")} chalu ho gaya hai.`
                : "Design tumhara ho gaya hai."}
              {order!.invoice && ` Bill number: ${order!.invoice.number}`}
            </Notice>
            <div className="flex flex-wrap gap-3">
              <Link href="/dashboard" className="rounded-full bg-ink px-6 py-3 font-bold text-paper">Mera Khata dekho</Link>
              {services.includes("website") && (
                <Link href="/dashboard/builder" className="rounded-full bg-brick px-6 py-3 font-bold text-white">
                  Website banao
                </Link>
              )}
              <Link href="/dashboard/billing" className="rounded-full border border-ink px-6 py-3 font-bold">Bill dekho</Link>
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            {sp.failed && <Notice tone="err">Payment nahi hua. Dobara koshish karo — do baar paisa nahi katega.</Notice>}
            <p><TestModeBadge>Test mode — Razorpay judne par asli payment yahin hoga</TestModeBadge></p>
            <form action={payOrderAction}>
              <input type="hidden" name="orderId" value={order!.id} />
              <input type="hidden" name="result" value="success" />
              <button className="w-full rounded-full bg-teal-deep px-6 py-3 font-bold text-white">
                Test payment safal karo — {inr(order!.totalPaise)}
              </button>
            </form>
            <form action={payOrderAction}>
              <input type="hidden" name="orderId" value={order!.id} />
              <input type="hidden" name="result" value="failure" />
              <button className="w-full rounded-full border border-line px-6 py-2.5 text-sm font-semibold">
                Test payment fail karke dekho
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
