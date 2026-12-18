
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { createSiteAction } from "@/lib/pdf-actions";
import { Badge, Card, Notice, inputCls, btnCls, buttonVariants } from "@/components/ui";
import { SitePreview, demoContent } from "@/components/site-preview";
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<Record<string,string>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const [templates, sites, purchases] = await Promise.all([
    db.template.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    db.site.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" }, include: { template: { select: { name: true, tier: true } } } }),
    db.templatePurchase.findMany({ where: { userId: user.id }, select: { templateId: true } }),
  ]);
  const owned = new Set(purchases.map(p=>p.templateId));
  const selected = templates.find(t=>t.slug===sp.template) ?? templates[0];
  return (
    <div>
      <h1 className="font-display text-3xl font-medium tracking-tight">Website builder</h1>
      <p className="mt-1.5 max-w-2xl leading-relaxed text-ink-soft">Step 1: choose a template. Step 2: add your business basics. Then use fixed prompt suggestions made for your template, review, refine and publish.</p>
      <div className="mt-4 space-y-3">{sp.error && <Notice tone="err">{sp.error}</Notice>}{sp.notice && <Notice>{sp.notice}</Notice>}</div>
      <Notice tone="warn">Test mode: generation uses labelled template-based draft copy until live AI is connected. No reviews or prices are invented.</Notice>

      {sites.length>0 && <Card className="mt-6 p-5"><h2 className="font-display text-xl font-semibold">Your websites</h2>
        <ul className="mt-3 space-y-2 text-sm">{sites.map(s=>(<li key={s.id} className="flex flex-wrap items-center gap-2"><Link href={`/dashboard/builder/${s.id}`} className="font-semibold text-accent-deep underline">{s.name}</Link><Badge tone={s.status==="PUBLISHED"?"verified":"neutral"}>{s.status}</Badge><span className="text-ink-soft">{s.template.name}</span>{s.subdomain && <Link href={`/site/${s.subdomain}`} className="text-accent-deep underline">View live</Link>}</li>))}</ul></Card>}

      <h2 className="mt-8 font-display text-xl font-semibold">1. Choose a template</h2>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        {templates.map(t=>(
          <div key={t.id} className={`rounded-lg border p-3 ${selected?.id===t.id ? "border-accent bg-accent-soft/40" : "border-line bg-surface"}`}>
            <SitePreview template={t} name="Your Business" services={"Service one\nService two"} content={demoContent(t)} demo />
            <p className="mt-2 flex flex-wrap items-center gap-2 text-sm font-semibold">{t.name}
              <Badge>{t.category}</Badge>
              <Badge tone={t.tier==="PAID"?"inferred":"verified"}>{t.tier==="PAID" ? (owned.has(t.id) ? "Paid · owned" : `Paid · ${rupees(t.pricePaise)}`) : "Included"}</Badge>
            </p>
            <Link href={`/dashboard/builder?template=${t.slug}`} className={`${buttonVariants({variant:selected?.id===t.id?"primary":"outline",size:"sm"})} mt-2`}>{selected?.id===t.id ? "Selected" : "Choose this template"}</Link>
          </div>
        ))}
      </div>

      {selected && (
        <Card className="mt-8 p-6">
          <h2 className="font-display text-xl font-semibold">2. Your business basics — {selected.name}</h2>
          <p className="mt-1 text-sm text-ink-soft">{selected.tier==="PAID" && !owned.has(selected.id) ? "Paid template: preview and build freely. Buying is needed only to publish (test-mode checkout)." : "This template is ready to use."}</p>
          <form action={createSiteAction} className="mt-4 grid gap-4 sm:grid-cols-2">
            <input type="hidden" name="template" value={selected.slug} />
            <div><label htmlFor="b-name" className="block text-sm font-semibold">Business name</label><input id="b-name" name="name" required className={`${inputCls} mt-1.5`} placeholder="For example: Sharma Salon" /></div>
            <div><label htmlFor="b-cat" className="block text-sm font-semibold">Business type</label><input id="b-cat" name="category" defaultValue={selected.category} className={`${inputCls} mt-1.5`} /></div>
            <div><label htmlFor="b-city" className="block text-sm font-semibold">City</label><input id="b-city" name="city" className={`${inputCls} mt-1.5`} placeholder="Jaipur" /></div>
            <div><label htmlFor="b-phone" className="block text-sm font-semibold">Phone</label><input id="b-phone" name="phone" className={`${inputCls} mt-1.5`} /></div>
            <div><label htmlFor="b-wa" className="block text-sm font-semibold">WhatsApp number</label><input id="b-wa" name="whatsapp" className={`${inputCls} mt-1.5`} /></div>
            <div className="sm:col-span-2"><label htmlFor="b-services" className="block text-sm font-semibold">Services, one per line <span className="font-normal text-ink-soft">(add prices only if you want them shown)</span></label><textarea id="b-services" name="services" rows={4} className={`${inputCls} mt-1.5`} placeholder={"Haircut\nHair colour\nFacial"} /></div>
            <div className="sm:col-span-2"><button className={btnCls}>Generate my website draft</button></div>
          </form>
        </Card>
      )}
    </div>
  );
}
