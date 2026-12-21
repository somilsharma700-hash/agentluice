import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/rbac";
import Link from "next/link";
import { db, safeJson } from "@/lib/db";
import { rupees, monthlyEquivalent } from "@/lib/catalog";
import { adminPlanPriceAction, adminTemplateAction, adminTemplateCreateAction } from "@/lib/pdf-actions";
import { Badge, Notice, inputCls, btnCls, btnGhost, Eyebrow, MetaLabel } from "@/components/ui";
// Compact category chips (40px tap target); btnCls/btnGhost are min-h-11.
const chipOn = "inline-flex min-h-10 items-center justify-center rounded-full bg-accent px-3 py-1 text-note font-semibold text-white";
const chipOff = "inline-flex min-h-10 items-center justify-center rounded-full border border-line-strong bg-surface px-3 py-1 text-note font-semibold text-ink hover:border-accent hover:text-accent-deep";
import { StepUpField } from "@/components/step-up-field";
import { PriceConfirmButton } from "./price-confirm-button";
import { AdminSearch } from "@/components/admin-controls";
export const metadata = { title: "Plans & templates — AgentLuice Admin" };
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
  const categories = [...new Set(templates.map((t) => t.category))];
  const cat = categories.includes(sp.cat ?? "") ? sp.cat : "";
  const shownTemplates = templates.filter((t) =>
    (!cat || t.category === cat) &&
    (!q || `${t.name} ${t.slug} ${t.category}`.toLowerCase().includes(q)));
  const catHref = (c: string) => {
    const params = new URLSearchParams();
    if (sp.q) params.set("q", sp.q);
    if (c) params.set("cat", c);
    const qs = params.toString();
    return `/admin/catalog${qs ? `?${qs}` : ""}#templates`;
  };
  return (
    <div className="rise">
      <div className="mt-1 border-b border-line pb-2">
        <Eyebrow>Admin · Catalogue</Eyebrow>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <h1 className="display-md">Catalogue</h1>
          <p className="min-w-0 truncate text-note text-ink-soft" title="Changes go live on the website immediately and are preserved across deploys.">
            Changes go live immediately and are preserved across deploys.{editable ? "" : " View only for your role."}
          </p>
        </div>
      </div>
      {sp.error && <div className="mt-3"><Notice tone="err">{sp.error}</Notice></div>}
      {sp.notice && <div className="mt-3"><Notice>{sp.notice}</Notice></div>}

      <div className="mt-2.5"><AdminSearch action="/admin/catalog" q={sp.q ?? ""} placeholder="Plan or template name…" /></div>
      {q && shownPlans.length === 0 && shownTemplates.length === 0 && (
        <p className="panel mt-2.5 p-3 text-sm text-ink-soft">No plan or template matches “{sp.q}”.</p>
      )}
      <h2 className="mt-3.5 flex items-baseline gap-2 text-body font-semibold tracking-tight">Plans <span className="font-mono text-xs font-medium text-ink-faint tabular-nums">{plans.length}</span></h2>
      <div className="mt-2 grid items-start gap-2.5 sm:grid-cols-2 xl:grid-cols-5">
        {shownPlans.map((p) => (
          <details key={p.id} className="panel min-w-0 overflow-hidden open:sm:col-span-2 open:xl:col-span-5">
            <summary className="flex min-h-11 cursor-pointer flex-col items-start gap-1 px-3 py-2.5">
              <span className="flex w-full min-w-0 items-center gap-2">
                <span className="min-w-0 flex-1 truncate text-body font-semibold" title={p.name}>{p.name}</span>
                <Badge tone={p.active ? "active" : "neutral"}>{p.active ? "Selling" : "Hidden"}</Badge>
              </span>
              <span className="text-sm font-semibold tabular-nums">{rupees(p.monthlyPaise)}<span className="font-normal text-ink-soft">/month</span></span>
              <span className="text-xs text-ink-soft tabular-nums">{rupees(p.yearlyPaise)}/year ({monthlyEquivalent(p.yearlyPaise)}/month billed yearly)</span>
              <span className="text-xs font-semibold text-accent-deep">{editable ? "Edit plan ↓" : "View plan ↓"}</span>
            </summary>
            <form action={adminPlanPriceAction} className="space-y-3 border-t border-line p-3.5">
              <input type="hidden" name="slug" value={p.slug} />
              <div className="flex flex-wrap items-end gap-2.5">
                <div>
                  <MetaLabel as="label" htmlFor={`m-${p.slug}`} className="block text-ink-soft">Monthly ₹</MetaLabel>
                  <input id={`m-${p.slug}`} name="monthly" type="number" min="1" max="100000" required
                    defaultValue={Math.round(p.monthlyPaise / 100)} className={`${inputCls} mt-1 min-h-10 w-32 px-2.5 py-1 tabular-nums`} />
                </div>
                <div>
                  <MetaLabel as="label" htmlFor={`y-${p.slug}`} className="block text-ink-soft">Yearly ₹</MetaLabel>
                  <input id={`y-${p.slug}`} name="yearly" type="number" min="1" max="1000000" required
                    defaultValue={Math.round(p.yearlyPaise / 100)} className={`${inputCls} mt-1 min-h-10 w-32 px-2.5 py-1 tabular-nums`} />
                </div>
                <label className="flex min-h-11 items-center gap-1.5 text-sm font-medium">
                  <input type="checkbox" name="active" defaultChecked={p.active} className="h-4 w-4 accent-accent" /> Selling
                </label>
                {editable && <StepUpField id={`stepup-plan-${p.slug}`} />}
                <PriceConfirmButton name={p.name} oldMonthly={Math.round(p.monthlyPaise / 100)} oldYearly={Math.round(p.yearlyPaise / 100)} className={btnGhost} disabled={!editable}>Save plan</PriceConfirmButton>
              </div>
              <div>
                <MetaLabel as="label" htmlFor={`tag-${p.slug}`} className="block text-ink-soft">Tagline</MetaLabel>
                <input id={`tag-${p.slug}`} name="tagline" defaultValue={p.tagline} className={`${inputCls} mt-1 min-h-10 px-2.5 py-1 text-sm`} />
              </div>
              <div>
                <MetaLabel as="label" htmlFor={`desc-${p.slug}`} className="block text-ink-soft">Description</MetaLabel>
                <textarea id={`desc-${p.slug}`} name="description" rows={2} defaultValue={p.description} className={`${inputCls} mt-1 min-h-10 px-2.5 py-1 text-sm`} />
              </div>
              <div>
                <MetaLabel as="label" htmlFor={`del-${p.slug}`} className="block text-ink-soft">
                  Deliverables — one per line, with quantities and caps
                </MetaLabel>
                <textarea id={`del-${p.slug}`} name="deliverables" rows={6} defaultValue={p.deliverables} className={`${inputCls} mt-1 min-h-10 px-2.5 py-1 text-sm`} />
              </div>
            </form>
          </details>
        ))}
      </div>

      <h2 id="templates" className="mt-6 flex scroll-mt-28 flex-wrap items-baseline gap-2 text-body font-semibold tracking-tight">
        Template library
        <span className="font-mono text-xs font-medium text-ink-faint tabular-nums">
          {cat || q ? `${shownTemplates.length} of ${templates.length}` : templates.length}
        </span>
        <span className="min-w-0 truncate text-xs font-normal text-ink-faint">Open one to edit it, or add a new template.</span>
      </h2>
      <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Template category">
        <Link href={catHref("")} aria-current={!cat ? "page" : undefined}
          className={!cat ? chipOn : chipOff}>All · {templates.length}</Link>
        {categories.map((c) => (
          <Link key={c} href={catHref(c)} aria-current={cat === c ? "page" : undefined}
            className={cat === c ? chipOn : chipOff}>
            {c} · {templates.filter((t) => t.category === c).length}
          </Link>
        ))}
      </div>

      {editable && (
        <details className="panel mt-2.5 overflow-hidden">
          <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-2 px-3 py-2 text-body font-semibold">
            + Add a template
            <span className="text-xs font-normal text-ink-faint">Name, category, price — sections copy from that category so the builder works at once.</span>
          </summary>
          <form action={adminTemplateCreateAction} className="space-y-3 border-t border-line p-3.5">
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-52 flex-1">
                <MetaLabel as="label" htmlFor="new-template-name" className="block text-ink-soft">Template name</MetaLabel>
                <input id="new-template-name" name="name" required minLength={2} maxLength={60}
                  placeholder="e.g. Salon Glow" className={`${inputCls} mt-1 min-h-10 px-2.5 py-1 text-sm`} />
              </div>
              <div className="min-w-44 flex-1">
                <MetaLabel as="label" htmlFor="new-template-category" className="block text-ink-soft">Category</MetaLabel>
                <input id="new-template-category" name="category" required minLength={2} maxLength={40}
                  list="template-categories" defaultValue={cat} placeholder="Pick or type a new category"
                  className={`${inputCls} mt-1 min-h-10 px-2.5 py-1 text-sm`} />
                <datalist id="template-categories">
                  {categories.map((c) => <option key={c} value={c} />)}
                </datalist>
              </div>
              <div>
                <MetaLabel as="label" htmlFor="new-template-tier" className="block text-ink-soft">Tier</MetaLabel>
                <select id="new-template-tier" name="tier" defaultValue="BASIC"
                  className="mt-1 min-h-10 rounded-lg border border-line-strong bg-surface px-2 py-1 text-sm font-medium">
                  <option value="BASIC">Included</option>
                  <option value="PAID">Premium</option>
                </select>
              </div>
              <div>
                <MetaLabel as="label" htmlFor="new-template-price" className="block text-ink-soft">Price ₹ (premium)</MetaLabel>
                <input id="new-template-price" name="price" type="number" min="0" max="100000" defaultValue={0}
                  className={`${inputCls} mt-1 min-h-10 w-32 px-2.5 py-1 tabular-nums`} />
              </div>
              <label className="flex min-h-11 items-center gap-1.5 text-sm font-medium">
                <input type="checkbox" name="active" defaultChecked className="h-4 w-4 accent-accent" /> Selling
              </label>
            </div>
            <div>
              <MetaLabel as="label" htmlFor="new-template-description" className="block text-ink-soft">Description</MetaLabel>
              <textarea id="new-template-description" name="description" rows={2} maxLength={400}
                placeholder="One line a client will read on the templates page."
                className={`${inputCls} mt-1 min-h-10 px-2.5 py-1 text-sm`} />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <StepUpField id="stepup-template-new" />
              <button className={btnCls}>Add template</button>
            </div>
          </form>
        </details>
      )}

      {shownTemplates.length === 0 && (
        <p className="panel mt-2.5 p-3 text-sm text-ink-soft">
          No templates{cat ? ` in ${cat}` : ""}{q ? ` match “${sp.q}”` : ""}.{" "}
          <Link href={catHref("")} className="font-semibold underline">Show all {templates.length} templates</Link>
          {editable ? " or add one above." : "."}
        </p>
      )}
      <div className="mt-2.5 grid items-start gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
        {shownTemplates.map((t) => (
          <details key={t.id} className="panel min-w-0 overflow-hidden open:sm:col-span-2 open:xl:col-span-3">
            <summary className="flex min-h-11 cursor-pointer flex-col items-start gap-1 px-3 py-2.5">
              <span className="flex w-full min-w-0 items-center gap-2">
                <span className="min-w-0 flex-1 truncate text-body font-semibold" title={t.name}>{t.name}</span>
                <span className="shrink-0 text-note font-semibold text-ink-soft">{t.tier === "PAID" ? `Premium · ${rupees(t.pricePaise)}` : "Included"}</span>
              </span>
              <span className="flex flex-wrap items-center gap-1.5">
                <Badge>{t.category}</Badge>
                {!t.active && <Badge tone="neutral">Hidden</Badge>}
                <span className="text-xs font-semibold text-accent-deep">{editable ? "Edit ↓" : "View ↓"}</span>
              </span>
            </summary>
            <form action={adminTemplateAction} className="space-y-3 border-t border-line p-3.5">
              <input type="hidden" name="slug" value={t.slug} />
              <p className="flex flex-wrap items-center gap-2 border-b border-line pb-2.5 text-body font-semibold tracking-tight">
                {t.name}
                <Badge>{t.category}</Badge>
                <Badge tone={t.tier === "PAID" ? "premium" : "active"}>
                  {t.tier === "PAID" ? `Premium · ${rupees(t.pricePaise)}` : "Included"}
                </Badge>
                <span className="ml-auto text-sm font-normal text-ink-soft tabular-nums">
                  {t.styleName} · {t.layout} layout · sections: {safeJson<string[]>(t.sections, []).join(", ")}
                </span>
                <Link href={`/templates/${t.slug}`} className="text-sm font-semibold underline">Preview</Link>
              </p>
              <div className="flex flex-wrap items-end gap-3">
                <div className="min-w-48 flex-1">
                  <MetaLabel as="label" htmlFor={`tname-${t.slug}`} className="block text-ink-soft">Name</MetaLabel>
                  <input id={`tname-${t.slug}`} name="name" required minLength={2} maxLength={60}
                    defaultValue={t.name} className={`${inputCls} mt-1 min-h-10 px-2.5 py-1 text-sm`} />
                </div>
                <div className="min-w-40 flex-1">
                  <MetaLabel as="label" htmlFor={`tcat-${t.slug}`} className="block text-ink-soft">Category</MetaLabel>
                  <input id={`tcat-${t.slug}`} name="category" required minLength={2} maxLength={40}
                    list="template-categories" defaultValue={t.category} className={`${inputCls} mt-1 min-h-10 px-2.5 py-1 text-sm`} />
                </div>
                <div>
                  <MetaLabel as="label" htmlFor={`tier-${t.slug}`} className="block text-ink-soft">Tier</MetaLabel>
                  <select id={`tier-${t.slug}`} name="tier" defaultValue={t.tier}
                    className="mt-1 min-h-10 rounded-lg border border-line-strong bg-surface px-2 py-1 text-sm font-medium">
                    <option value="BASIC">Included</option>
                    <option value="PAID">Premium</option>
                  </select>
                </div>
                <div>
                  <MetaLabel as="label" htmlFor={`price-${t.slug}`} className="block text-ink-soft">Price ₹ (premium)</MetaLabel>
                  <input id={`price-${t.slug}`} name="price" type="number" min="0" max="100000"
                    defaultValue={Math.round(t.pricePaise / 100)} className={`${inputCls} mt-1 min-h-10 w-32 px-2.5 py-1 tabular-nums`} />
                </div>
                <label className="flex min-h-11 items-center gap-1.5 text-sm font-medium">
                  <input type="checkbox" name="active" defaultChecked={t.active} className="h-4 w-4 accent-accent" /> Selling
                </label>
                {editable && <StepUpField id={`stepup-template-${t.slug}`} />}
                <PriceConfirmButton name={t.name} oldPrice={Math.round(t.pricePaise / 100)} className={btnGhost} disabled={!editable}>Save template</PriceConfirmButton>
              </div>
              <div>
                <MetaLabel as="label" htmlFor={`tdesc-${t.slug}`} className="block text-ink-soft">Description</MetaLabel>
                <textarea id={`tdesc-${t.slug}`} name="description" rows={2} defaultValue={t.description} className={`${inputCls} mt-1 min-h-10 px-2.5 py-1 text-sm`} />
              </div>
            </form>
          </details>
        ))}
      </div>
    </div>
  );
}
