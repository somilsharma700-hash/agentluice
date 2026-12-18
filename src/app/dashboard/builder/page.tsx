import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db, safeJson } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { createSiteAction } from "@/lib/pdf-actions";
import { HONEST } from "@/lib/status";
import { aiCopyConfigured } from "@/lib/integrations";
import { Badge, Card, Notice, inputCls, buttonVariants } from "@/components/ui";
import { IdemField, SubmitButton } from "@/components/client-bits";
import { SitePreview, demoContent, sampleServices, sampleBusiness } from "@/components/site-preview";
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const [templates, sites, purchases] = await Promise.all([
    db.template.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    db.site.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" }, include: { template: { select: { name: true, tier: true } } } }),
    db.templatePurchase.findMany({ where: { userId: user.id }, select: { templateId: true } }),
  ]);
  const owned = new Set(purchases.map((p) => p.templateId));
  const selected = templates.find((t) => t.slug === sp.template) ?? templates[0];
  return (
    <div>
      <h1 className="font-display text-3xl font-medium tracking-tight">Website builder</h1>
      <p className="mt-1.5 max-w-2xl leading-relaxed text-ink-soft">
        Choose a template, add your business basics, then use the suggestion cards made for your template. Review, refine and publish.
      </p>
      <div className="mt-4 space-y-3">
        {sp.error && <Notice tone="err">{sp.error}</Notice>}
        {sp.notice && <Notice>{sp.notice}</Notice>}
      </div>

      {sites.length > 0 && (
        <Card className="mt-6 p-5">
          <h2 className="font-display text-xl font-semibold">Your websites</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {sites.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-2">
                <Link href={`/dashboard/builder/${s.id}`} className="font-semibold text-accent-deep underline">{s.name}</Link>
                <Badge tone={s.status === "PUBLISHED" ? "verified" : "neutral"}>{s.status === "PUBLISHED" ? "Published" : "Draft"}</Badge>
                <span className="text-ink-soft">{s.template.name}</span>
                {s.status === "PUBLISHED" && s.subdomain && <Link href={`/site/${s.subdomain}`} className="text-accent-deep underline">View live</Link>}
              </li>
            ))}
          </ul>
        </Card>
      )}

      <h2 className="mt-8 font-display text-xl font-semibold">1. Choose a template</h2>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Templates">
        {templates.map((t) => (
          <Link
            key={t.id}
            href={`/dashboard/builder?template=${t.slug}`}
            aria-current={selected?.id === t.id ? "page" : undefined}
            className={buttonVariants({ variant: selected?.id === t.id ? "primary" : "outline", size: "sm" })}
          >
            {t.name}{t.tier === "PAID" ? (owned.has(t.id) ? " · owned" : ` · ${rupees(t.pricePaise)}`) : " · included"}
          </Link>
        ))}
      </div>

      {selected && (
        <>
          <div className="mt-4">
            <SitePreview template={selected} name={sampleBusiness(selected.category).name} services={sampleServices(selected.category)} content={demoContent(selected)} demo />
            <p className="mt-2 flex flex-wrap items-center gap-2 text-sm">
              <span className="font-semibold">{selected.name}</span>
              <Badge>{selected.category}</Badge>
              <Badge tone={selected.tier === "PAID" ? "inferred" : "verified"}>
                {selected.tier === "PAID" ? (owned.has(selected.id) ? "Premium · owned" : `Premium · ${rupees(selected.pricePaise)} one-time`) : "Included with Website plan"}
              </Badge>
              <span className="text-ink-soft">
                {selected.description} Sections: {safeJson<string[]>(selected.sections, []).join(", ")}.
              </span>
            </p>
          </div>

          <Card className="mt-8 p-6">
            <h2 className="font-display text-xl font-semibold">2. Your business basics — {selected.name}</h2>
            <p className="mt-1 text-sm text-ink-soft">
              {selected.tier === "PAID" && !owned.has(selected.id)
                ? "Premium template: preview and build freely. Purchase is needed only to publish."
                : "This template is ready to use."}
            </p>
            <form action={createSiteAction} className="mt-4 grid gap-4 sm:grid-cols-2">
              <IdemField />
              <input type="hidden" name="template" value={selected.slug} />
              <div>
                <label htmlFor="b-name" className="block text-sm font-semibold">Business name</label>
                <input id="b-name" name="name" required className={`${inputCls} mt-1.5`} placeholder="For example: Sharma Salon" />
              </div>
              <div>
                <label htmlFor="b-cat" className="block text-sm font-semibold">Business type</label>
                <input id="b-cat" name="category" defaultValue={selected.category} className={`${inputCls} mt-1.5`} />
              </div>
              <div>
                <label htmlFor="b-city" className="block text-sm font-semibold">City</label>
                <input id="b-city" name="city" className={`${inputCls} mt-1.5`} placeholder="Jaipur" />
              </div>
              <div>
                <label htmlFor="b-phone" className="block text-sm font-semibold">Phone</label>
                <input id="b-phone" name="phone" type="tel" autoComplete="tel" className={`${inputCls} mt-1.5`} />
              </div>
              <div>
                <label htmlFor="b-wa" className="block text-sm font-semibold">WhatsApp number</label>
                <input id="b-wa" name="whatsapp" type="tel" autoComplete="tel" className={`${inputCls} mt-1.5`} />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="b-services" className="block text-sm font-semibold">
                  Services, one per line <span className="font-normal text-ink-soft">(add prices only if you want them shown)</span>
                </label>
                <textarea id="b-services" name="services" rows={4} className={`${inputCls} mt-1.5`} placeholder={"Haircut\nHair colour\nFacial"} />
              </div>
              <div className="sm:col-span-2">
                <SubmitButton pendingLabel="Creating your draft…">Generate my website draft</SubmitButton>
                {!aiCopyConfigured() && <p className="mt-2 text-sm text-ink-soft">{HONEST.draft}</p>}
              </div>
            </form>
          </Card>
        </>
      )}
    </div>
  );
}
