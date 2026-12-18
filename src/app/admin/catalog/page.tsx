import { requireAdmin } from "@/lib/auth";
import { db, safeJson } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { adminPlanPriceAction, adminTemplateAction } from "@/lib/pdf-actions";
import { Badge, Card, Notice, inputCls, btnGhost } from "@/components/ui";
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const [plans, templates] = await Promise.all([
    db.plan.findMany({ orderBy: { sortOrder: "asc" } }),
    db.template.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  return (
    <div>
      <h1 className="mt-6 font-display text-3xl font-medium tracking-tight">Plans & templates</h1>
      <p className="mt-1.5 max-w-2xl text-ink-soft">
        Prices, deliverables and availability update the website immediately.
      </p>
      <div className="mt-4 space-y-3">
        {sp.error && <Notice tone="err">{sp.error}</Notice>}
        {sp.notice && <Notice>{sp.notice}</Notice>}
      </div>

      <h2 className="mt-8 font-display text-xl font-semibold">Plans</h2>
      <div className="mt-3 space-y-4">
        {plans.map((p) => (
          <Card key={p.id} className="p-5">
            <form action={adminPlanPriceAction} className="space-y-3">
              <input type="hidden" name="slug" value={p.slug} />
              <p className="flex flex-wrap items-center gap-2 font-semibold">
                {p.name}
                <Badge tone={p.active ? "verified" : "unknown"}>{p.active ? "Selling" : "Hidden"}</Badge>
                <span className="text-sm font-normal text-ink-soft">
                  {rupees(p.monthlyPaise)}/month · {rupees(p.yearlyPaise)}/year ({rupees(Math.round(p.yearlyPaise / 12))}/month billed yearly)
                </span>
              </p>
              <div className="flex flex-wrap items-end gap-3">
                <div>
                  <label htmlFor={`m-${p.slug}`} className="block text-xs font-semibold text-ink-soft">Monthly ₹</label>
                  <input id={`m-${p.slug}`} name="monthly" type="number" min="1" max="100000" required
                    defaultValue={Math.round(p.monthlyPaise / 100)} className={`${inputCls} mt-1 w-32 py-1.5`} />
                </div>
                <div>
                  <label htmlFor={`y-${p.slug}`} className="block text-xs font-semibold text-ink-soft">Yearly ₹</label>
                  <input id={`y-${p.slug}`} name="yearly" type="number" min="1" max="1000000" required
                    defaultValue={Math.round(p.yearlyPaise / 100)} className={`${inputCls} mt-1 w-32 py-1.5`} />
                </div>
                <label className="flex min-h-11 items-center gap-1.5 text-sm">
                  <input type="checkbox" name="active" defaultChecked={p.active} className="h-4 w-4" /> Selling
                </label>
                <button className={btnGhost}>Save plan</button>
              </div>
              <div>
                <label htmlFor={`tag-${p.slug}`} className="block text-xs font-semibold text-ink-soft">Tagline</label>
                <input id={`tag-${p.slug}`} name="tagline" defaultValue={p.tagline} className={`${inputCls} mt-1 py-1.5`} />
              </div>
              <div>
                <label htmlFor={`desc-${p.slug}`} className="block text-xs font-semibold text-ink-soft">Description</label>
                <textarea id={`desc-${p.slug}`} name="description" rows={2} defaultValue={p.description} className={`${inputCls} mt-1 py-1.5`} />
              </div>
              <div>
                <label htmlFor={`del-${p.slug}`} className="block text-xs font-semibold text-ink-soft">
                  Deliverables — one per line, with quantities and caps
                </label>
                <textarea id={`del-${p.slug}`} name="deliverables" rows={6} defaultValue={p.deliverables} className={`${inputCls} mt-1 py-1.5`} />
              </div>
            </form>
          </Card>
        ))}
      </div>

      <h2 className="mt-8 font-display text-xl font-semibold">Template library</h2>
      <div className="mt-3 space-y-4">
        {templates.map((t) => (
          <Card key={t.id} className="p-5">
            <form action={adminTemplateAction} className="space-y-3">
              <input type="hidden" name="slug" value={t.slug} />
              <p className="flex flex-wrap items-center gap-2 font-semibold">
                {t.name}
                <Badge>{t.category}</Badge>
                <Badge tone={t.tier === "PAID" ? "inferred" : "verified"}>
                  {t.tier === "PAID" ? `Premium · ${rupees(t.pricePaise)}` : "Included"}
                </Badge>
                <span className="text-sm font-normal text-ink-soft">
                  {t.styleName} · {t.layout} layout · sections: {safeJson<string[]>(t.sections, []).join(", ")}
                </span>
              </p>
              <div className="flex flex-wrap items-end gap-3">
                <div>
                  <label htmlFor={`tier-${t.slug}`} className="block text-xs font-semibold text-ink-soft">Tier</label>
                  <select id={`tier-${t.slug}`} name="tier" defaultValue={t.tier}
                    className="mt-1 rounded-md border border-line-strong bg-surface px-2 py-2 text-sm">
                    <option value="BASIC">Included</option>
                    <option value="PAID">Premium</option>
                  </select>
                </div>
                <div>
                  <label htmlFor={`price-${t.slug}`} className="block text-xs font-semibold text-ink-soft">Price ₹ (premium)</label>
                  <input id={`price-${t.slug}`} name="price" type="number" min="0" max="100000"
                    defaultValue={Math.round(t.pricePaise / 100)} className={`${inputCls} mt-1 w-32 py-1.5`} />
                </div>
                <label className="flex min-h-11 items-center gap-1.5 text-sm">
                  <input type="checkbox" name="active" defaultChecked={t.active} className="h-4 w-4" /> Selling
                </label>
                <button className={btnGhost}>Save template</button>
              </div>
              <div>
                <label htmlFor={`tdesc-${t.slug}`} className="block text-xs font-semibold text-ink-soft">Description</label>
                <textarea id={`tdesc-${t.slug}`} name="description" rows={2} defaultValue={t.description} className={`${inputCls} mt-1 py-1.5`} />
              </div>
            </form>
          </Card>
        ))}
      </div>
    </div>
  );
}
