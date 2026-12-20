import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/rbac";
import Link from "next/link";
import { db, safeJson } from "@/lib/db";
import { rupees, monthlyEquivalent } from "@/lib/catalog";
import { adminPlanPriceAction, adminTemplateAction } from "@/lib/pdf-actions";
import { Badge, Notice, inputCls, btnGhost, Eyebrow, MetaLabel } from "@/components/ui";
import { StepUpField } from "@/components/mfa-bits";
import { AdminSearch } from "@/components/admin-controls";
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const admin = await requirePermission("catalog:view");
  const editable = can(admin.role, "catalog:edit");
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().toLowerCase().slice(0, 120);
  const [plans, templates] = await Promise.all([
    db.plan.findMany({ orderBy: { sortOrder: "asc" } }),
    db.template.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  const shownPlans = plans.filter((p) => !q || `${p.name} ${p.slug}`.toLowerCase().includes(q));
  const shownTemplates = templates.filter((t) => !q || `${t.name} ${t.slug} ${t.category}`.toLowerCase().includes(q));
  return (
    <div className="rise">
      <div className="mt-5 border-b border-line pb-4">
        <Eyebrow>Admin · Catalog</Eyebrow>
        <h1 className="display-md mt-2">Plans &amp; templates</h1>
        <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-ink-soft">
          Changes go live on the website immediately and are preserved across deploys.{editable ? "" : " View only for your role."}
        </p>
      </div>
      {sp.error && <div className="mt-4"><Notice tone="err">{sp.error}</Notice></div>}
      {sp.notice && <div className="mt-4"><Notice>{sp.notice}</Notice></div>}

      <div className="mt-4"><AdminSearch action="/admin/catalog" q={sp.q ?? ""} placeholder="Plan or template name…" /></div>
      {q && shownPlans.length === 0 && shownTemplates.length === 0 && (
        <p className="panel mt-4 p-5 text-sm text-ink-soft">No plan or template matches “{sp.q}”.</p>
      )}
      <h2 className="mt-8 flex items-baseline gap-2 text-[15px] font-semibold tracking-tight">Plans <span className="font-mono text-xs font-medium text-ink-faint tabular-nums">{plans.length}</span></h2>
      <div className="mt-3 space-y-4">
        {shownPlans.map((p) => (
          <details key={p.id} className="panel overflow-hidden">
            <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-2 px-4 py-3 text-[15px] font-semibold">
              {p.name}
              <Badge tone={p.active ? "active" : "neutral"}>{p.active ? "Selling" : "Hidden"}</Badge>
              <span className="ml-auto text-sm font-normal text-ink-soft tabular-nums">{rupees(p.monthlyPaise)}/month · {rupees(p.yearlyPaise)}/year</span>
            </summary>
            <form action={adminPlanPriceAction} className="space-y-3.5 border-t border-line p-4">
              <input type="hidden" name="slug" value={p.slug} />
              <p className="flex flex-wrap items-center gap-2 border-b border-line pb-3.5 text-[15px] font-semibold tracking-tight">
                {p.name}
                <Badge tone={p.active ? "active" : "neutral"}>{p.active ? "Selling" : "Hidden"}</Badge>
                <span className="ml-auto text-sm font-normal text-ink-soft tabular-nums">
                  {rupees(p.monthlyPaise)}/month · {rupees(p.yearlyPaise)}/year ({monthlyEquivalent(p.yearlyPaise)}/month billed yearly)
                </span>
              </p>
              <div className="flex flex-wrap items-end gap-3">
                <div>
                  <MetaLabel as="label" htmlFor={`m-${p.slug}`} className="block text-ink-soft">Monthly ₹</MetaLabel>
                  <input id={`m-${p.slug}`} name="monthly" type="number" min="1" max="100000" required
                    defaultValue={Math.round(p.monthlyPaise / 100)} className={`${inputCls} mt-1.5 w-32 py-1.5 tabular-nums`} />
                </div>
                <div>
                  <MetaLabel as="label" htmlFor={`y-${p.slug}`} className="block text-ink-soft">Yearly ₹</MetaLabel>
                  <input id={`y-${p.slug}`} name="yearly" type="number" min="1" max="1000000" required
                    defaultValue={Math.round(p.yearlyPaise / 100)} className={`${inputCls} mt-1.5 w-32 py-1.5 tabular-nums`} />
                </div>
                <label className="flex min-h-11 items-center gap-1.5 text-sm font-medium">
                  <input type="checkbox" name="active" defaultChecked={p.active} className="h-4 w-4 accent-[#2563eb]" /> Selling
                </label>
                {editable && <StepUpField id={`stepup-plan-${p.slug}`} />}
                <button className={btnGhost} disabled={!editable}>Save plan</button>
              </div>
              <div>
                <MetaLabel as="label" htmlFor={`tag-${p.slug}`} className="block text-ink-soft">Tagline</MetaLabel>
                <input id={`tag-${p.slug}`} name="tagline" defaultValue={p.tagline} className={`${inputCls} mt-1.5 py-1.5 text-sm`} />
              </div>
              <div>
                <MetaLabel as="label" htmlFor={`desc-${p.slug}`} className="block text-ink-soft">Description</MetaLabel>
                <textarea id={`desc-${p.slug}`} name="description" rows={2} defaultValue={p.description} className={`${inputCls} mt-1.5 py-1.5 text-sm`} />
              </div>
              <div>
                <MetaLabel as="label" htmlFor={`del-${p.slug}`} className="block text-ink-soft">
                  Deliverables — one per line, with quantities and caps
                </MetaLabel>
                <textarea id={`del-${p.slug}`} name="deliverables" rows={6} defaultValue={p.deliverables} className={`${inputCls} mt-1.5 py-1.5 text-sm`} />
              </div>
            </form>
          </details>
        ))}
      </div>

      <h2 className="mt-10 flex items-baseline gap-2 text-[15px] font-semibold tracking-tight">Template library <span className="font-mono text-xs font-medium text-ink-faint tabular-nums">{templates.length}</span></h2>
      <div className="mt-3 space-y-4">
        {shownTemplates.map((t) => (
          <details key={t.id} className="panel overflow-hidden">
            <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-2 px-4 py-3 text-[15px] font-semibold">
              {t.name}
              <Badge>{t.category}</Badge>
              <span className="ml-auto text-sm font-normal text-ink-soft">{t.tier === "PAID" ? `Premium · ${rupees(t.pricePaise)}` : "Included"}</span>
            </summary>
            <form action={adminTemplateAction} className="space-y-3.5 border-t border-line p-4">
              <input type="hidden" name="slug" value={t.slug} />
              <p className="flex flex-wrap items-center gap-2 border-b border-line pb-3.5 text-[15px] font-semibold tracking-tight">
                {t.name}
                <Badge>{t.category}</Badge>
                <Badge tone={t.tier === "PAID" ? "premium" : "active"}>
                  {t.tier === "PAID" ? `Premium · ${rupees(t.pricePaise)}` : "Included"}
                </Badge>
                <span className="ml-auto text-sm font-normal text-ink-soft tabular-nums">
                  {t.styleName} · {t.layout} layout · sections: {safeJson<string[]>(t.sections, []).join(", ")}
                </span>
              </p>
              <div className="flex flex-wrap items-end gap-3">
                <div>
                  <MetaLabel as="label" htmlFor={`tier-${t.slug}`} className="block text-ink-soft">Tier</MetaLabel>
                  <select id={`tier-${t.slug}`} name="tier" defaultValue={t.tier}
                    className="mt-1.5 rounded-md border border-line-strong bg-surface px-2 py-2 text-sm font-medium">
                    <option value="BASIC">Included</option>
                    <option value="PAID">Premium</option>
                  </select>
                </div>
                <div>
                  <MetaLabel as="label" htmlFor={`price-${t.slug}`} className="block text-ink-soft">Price ₹ (premium)</MetaLabel>
                  <input id={`price-${t.slug}`} name="price" type="number" min="0" max="100000"
                    defaultValue={Math.round(t.pricePaise / 100)} className={`${inputCls} mt-1.5 w-32 py-1.5 tabular-nums`} />
                </div>
                <label className="flex min-h-11 items-center gap-1.5 text-sm font-medium">
                  <input type="checkbox" name="active" defaultChecked={t.active} className="h-4 w-4 accent-[#2563eb]" /> Selling
                </label>
                {editable && <StepUpField id={`stepup-template-${t.slug}`} />}
                <button className={btnGhost} disabled={!editable}>Save template</button>
              </div>
              <div>
                <MetaLabel as="label" htmlFor={`tdesc-${t.slug}`} className="block text-ink-soft">Description</MetaLabel>
                <textarea id={`tdesc-${t.slug}`} name="description" rows={2} defaultValue={t.description} className={`${inputCls} mt-1.5 py-1.5 text-sm`} />
              </div>
            </form>
          </details>
        ))}
      </div>
    </div>
  );
}
