import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { fmtDate, inr, parseJson, serviceName } from "@/lib/core";
export const dynamic = "force-dynamic";
export default async function Billing() {
  const user = await requireUser();
  const [invoices, orders] = await Promise.all([
    db.invoice.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
    db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
  ]);
  return (
    <div className="mt-6">
      <h1 className="font-display text-3xl font-black">Bill aur order</h1>
      <h2 className="mt-6 font-display text-2xl font-black">Bill</h2>
      {invoices.length === 0 && <p className="mt-2 text-ink-soft">Abhi koi bill nahi — payment hote hi bill yahan aayega.</p>}
      <div className="mt-3 space-y-3">
        {invoices.map((inv) => (
          <article key={inv.id} className="receipt rounded-xl p-5 text-sm">
            <div className="flex flex-wrap justify-between gap-2">
              <b>{inv.number}</b><span>{fmtDate(inv.createdAt)}</span>
            </div>
            <p className="mt-1">{inv.label}</p>
            {parseJson<string[]>(inv.includedServices, []).length > 0 && (
              <p className="text-ink-soft">Shaamil: {parseJson<string[]>(inv.includedServices, []).map(serviceName).join(", ")}</p>
            )}
            <div className="mt-3 space-y-1 border-t border-dashed border-line pt-3">
              <p className="flex justify-between"><span>Keemat (GST se pehle)</span><span>{inr(inv.basePaise)}</span></p>
              <p className="flex justify-between"><span>CGST 9%</span><span>{inr(inv.cgstPaise)}</span></p>
              <p className="flex justify-between"><span>SGST 9%</span><span>{inr(inv.sgstPaise)}</span></p>
              <p className="flex justify-between text-base font-black"><span>Total</span><span>{inr(inv.totalPaise)}</span></p>
            </div>
            <p className="mt-2 text-xs text-ink-soft">GSTIN live hone par bill par jud jayega (abhi test mode).</p>
          </article>
        ))}
      </div>
      <h2 className="mt-8 font-display text-2xl font-black">Order</h2>
      <div className="mt-3 space-y-2">
        {orders.map((o) => (
          <div key={o.id} className="receipt flex flex-wrap justify-between gap-2 rounded-xl p-4 text-sm">
            <span><b>{o.label}</b> · {fmtDate(o.createdAt)}</span>
            <span>{inr(o.totalPaise)} · <b>{o.status}</b></span>
          </div>
        ))}
      </div>
    </div>
  );
}
