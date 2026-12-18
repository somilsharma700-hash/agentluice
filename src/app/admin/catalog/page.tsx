
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { adminPlanPriceAction, adminTemplateAction } from "@/lib/pdf-actions";
import { Badge, Card, Notice, Table, Th, Td, inputCls, btnGhost } from "@/components/ui";
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<Record<string,string>> }){
  await requireAdmin(); const sp = await searchParams;
  const [plans, templates] = await Promise.all([
    db.plan.findMany({ orderBy: { sortOrder: "asc" } }),
    db.template.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  return (<div>
    <h1 className="mt-6 font-display text-3xl font-medium tracking-tight">Plans & templates</h1>
    <p className="mt-1.5 max-w-2xl text-ink-soft">Prices are editable seed assumptions — the strategy PDF gives no prices. Change them here; the website updates immediately.</p>
    <div className="mt-4 space-y-3">{sp.notice && <Notice>{sp.notice}</Notice>}</div>
    <Card className="mt-6 p-5"><h2 className="font-display text-xl font-semibold">Plans (monthly / yearly)</h2>
      <Table className="mt-3"><thead><tr><Th>Plan</Th><Th>Monthly ₹</Th><Th>Yearly ₹</Th><Th>Active</Th><Th></Th></tr></thead><tbody>
        {plans.map(p=>(<tr key={p.id}><Td className="font-medium">{p.name}</Td>
          <Td colSpan={4}><form action={adminPlanPriceAction} className="flex flex-wrap items-center gap-2"><input type="hidden" name="slug" value={p.slug} />
            <input name="monthly" type="number" min="0" defaultValue={Math.round(p.monthlyPaise/100)} className={`${inputCls} w-28 py-1.5`} aria-label={`${p.name} monthly price in rupees`} />
            <input name="yearly" type="number" min="0" defaultValue={Math.round(p.yearlyPaise/100)} className={`${inputCls} w-28 py-1.5`} aria-label={`${p.name} yearly price in rupees`} />
            <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" name="active" defaultChecked={p.active} className="h-4 w-4" /> Active</label>
            <button className={btnGhost}>Save</button></form></Td></tr>))}
      </tbody></Table></Card>
    <Card className="mt-4 p-5"><h2 className="font-display text-xl font-semibold">Template library</h2>
      <Table className="mt-3"><thead><tr><Th>Template</Th><Th>Category</Th><Th>Tier</Th><Th>Price ₹</Th><Th>Active</Th><Th></Th></tr></thead><tbody>
        {templates.map(t=>(<tr key={t.id}><Td className="font-medium">{t.name}</Td><Td>{t.category}</Td>
          <Td colSpan={4}><form action={adminTemplateAction} className="flex flex-wrap items-center gap-2"><input type="hidden" name="slug" value={t.slug} />
            <select name="tier" defaultValue={t.tier} className="rounded-md border border-line-strong bg-surface px-2 py-1.5 text-sm"><option value="BASIC">Basic (included)</option><option value="PAID">Paid premium</option></select>
            <input name="price" type="number" min="0" defaultValue={Math.round(t.pricePaise/100)} className={`${inputCls} w-28 py-1.5`} aria-label={`${t.name} price in rupees`} />
            <span className="text-xs text-ink-soft">{t.tier==="PAID" ? rupees(t.pricePaise) : "Included"}</span>
            <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" name="active" defaultChecked={t.active} className="h-4 w-4" /> Active</label>
            <button className={btnGhost}>Save</button></form></Td></tr>))}
      </tbody></Table>
      <p className="mt-3 flex items-center gap-2 text-xs text-ink-soft"><Badge tone="inferred">Note</Badge> New templates are added in code for now; a visual template editor is a later phase.</p>
    </Card>
  </div>);
}
