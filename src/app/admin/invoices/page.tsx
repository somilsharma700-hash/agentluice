import { db } from "@/lib/db";
import { fmtDate, inr } from "@/lib/core";
export const dynamic = "force-dynamic";
export default async function AdminInvoices() {
  const rows = await db.invoice.findMany({ orderBy: { createdAt: "desc" }, include: { user: true } });
  return (
    <div className="mt-6"><h1 className="font-display text-3xl font-black">Invoices</h1>
      <div className="mt-4 space-y-2">
        {rows.map((inv) => (
          <div key={inv.id} className="receipt flex flex-wrap justify-between gap-2 rounded-xl p-4 text-sm">
            <span><b>{inv.number}</b> · {inv.label} · {inv.user.email} · {fmtDate(inv.createdAt)}</span>
            <span>Base {inr(inv.basePaise)} + GST {inr(inv.cgstPaise + inv.sgstPaise)} = <b>{inr(inv.totalPaise)}</b></span>
          </div>
        ))}
      </div>
    </div>
  );
}
