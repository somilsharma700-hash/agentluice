import { db } from "@/lib/db";
import { adminTemplatePriceAction } from "@/lib/actions";
import { inputCls } from "@/components/ui";
export const dynamic = "force-dynamic";
export default async function AdminTemplates() {
  const rows = await db.template.findMany({ orderBy: { pricePaise: "asc" } });
  return (
    <div className="mt-6"><h1 className="font-display text-3xl font-black">Design keemat</h1>
      <p className="mt-2 text-ink-soft">0 matlab free design.</p>
      <div className="mt-4 space-y-3">
        {rows.map((t) => (
          <form key={t.id} action={adminTemplatePriceAction} className="receipt flex flex-wrap items-center gap-3 rounded-xl p-4">
            <input type="hidden" name="id" value={t.id} />
            <span className="min-w-48"><b>{t.name}</b> <span className="text-xs text-ink-soft">({t.businessType})</span></span>
            <input name="priceRupees" type="number" min="0" defaultValue={t.pricePaise / 100} className={`${inputCls} w-36`} />
            <span className="text-sm text-ink-soft">₹ ek baar</span>
            <button className="rounded-full bg-ink px-4 py-2 font-bold text-paper">Save</button>
          </form>
        ))}
      </div>
    </div>
  );
}
