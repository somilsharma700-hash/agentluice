import { db } from "@/lib/db";
import { fmtDate, inr } from "@/lib/core";
export const dynamic = "force-dynamic";
export default async function AdminOrders() {
  const rows = await db.order.findMany({ orderBy: { createdAt: "desc" }, include: { user: true } });
  return (
    <div className="mt-6"><h1 className="font-display text-3xl font-black">Orders</h1>
      <div className="mt-4 space-y-2">
        {rows.map((o) => (
          <div key={o.id} className="receipt flex flex-wrap justify-between gap-2 rounded-xl p-4 text-sm">
            <span><b>{o.label}</b> · {o.user.name} ({o.user.email}) · {fmtDate(o.createdAt)}</span>
            <span>{inr(o.totalPaise)} · <b>{o.status}</b>{o.paymentRef ? ` · ${o.paymentRef}` : ""}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
