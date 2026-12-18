import { db } from "@/lib/db";
import { adminPlanPriceAction } from "@/lib/actions";
import { inputCls } from "@/components/ui";
export const dynamic = "force-dynamic";
export default async function AdminPlans() {
  const rows = await db.plan.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div className="mt-6"><h1 className="font-display text-3xl font-black">Plan aur bundle keemat</h1>
      <p className="mt-2 text-ink-soft">Mahina wali keemat GST ke saath rupaye me badlo. Saal wali apne aap multiplier se banegi.</p>
      <div className="mt-4 space-y-3">
        {rows.map((p) => (
          <form key={p.id} action={adminPlanPriceAction} className="receipt flex flex-wrap items-center gap-3 rounded-xl p-4">
            <input type="hidden" name="id" value={p.id} />
            <span className="min-w-48"><b>{p.name}</b> <span className="text-xs text-ink-soft">({p.kind}, yearly {p.yearlyMultiplier}x)</span></span>
            <input name="monthlyRupees" type="number" min="1" defaultValue={p.monthlyPaise / 100} className={`${inputCls} w-36`} />
            <span className="text-sm text-ink-soft">₹/mahina</span>
            <button className="rounded-full bg-ink px-4 py-2 font-bold text-paper">Save</button>
          </form>
        ))}
      </div>
    </div>
  );
}
