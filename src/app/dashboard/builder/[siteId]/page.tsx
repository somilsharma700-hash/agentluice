
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { rupees, type Suggestion } from "@/lib/catalog";
import { applySuggestionsAction, saveSiteTextAction, publishSiteAction, buyTemplateAction } from "@/lib/pdf-actions";
import { Badge, Card, Notice, inputCls, btnCls, buttonVariants } from "@/components/ui";
import { SitePreview, type SiteContent } from "@/components/site-preview";
export const dynamic = "force-dynamic";
export default async function Page({ params, searchParams }: { params: Promise<{siteId:string}>; searchParams: Promise<Record<string,string>> }) {
  const user = await requireUser();
  const { siteId } = await params;
  const sp = await searchParams;
  const site = await db.site.findFirst({ where: { id: siteId, userId: user.id }, include: { template: true } });
  if (!site) notFound();
  const content = JSON.parse(site!.content || "{}") as SiteContent;
  const suggestions = JSON.parse(site!.template.suggestions) as Suggestion[];
  const applied = JSON.parse(site!.appliedSuggestions || "[]") as string[];
  const owned = site!.template.tier !== "PAID" || !!(await db.templatePurchase.findUnique({ where: { userId_templateId: { userId: user.id, templateId: site!.templateId } } }));
  const websiteActive = !!(await db.subscription.findFirst({ where: { userId: user.id, status: "ACTIVE", plan: { slug: "website" } } }));
  return (
    <div>
      <p className="text-sm"><Link href="/dashboard/builder" className="font-semibold text-accent-deep underline">← Website builder</Link></p>
      <h1 className="mt-2 font-display text-3xl font-medium tracking-tight">{site!.name}</h1>
      <p className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-ink-soft">
        <span>{site!.template.name} template</span>
        <Badge tone={site!.status==="PUBLISHED"?"verified":"neutral"}>{site!.status}</Badge>
        <span>Draft generated in {(site!.generationMs/1000).toFixed(2)}s in this preview (template-based test mode).</span>
        {site!.subdomain && <Link href={`/site/${site!.subdomain}`} className="font-semibold text-accent-deep underline">View live site</Link>}
      </p>
      <div className="mt-4 space-y-3">{sp.error && <Notice tone="err">{sp.error}</Notice>}{sp.notice && <Notice>{sp.notice}</Notice>}</div>

      <h2 className="mt-8 font-display text-xl font-semibold">Preview</h2>
      <div className="mt-3"><SitePreview template={site!.template} name={site!.name} category={site!.category} city={site!.city} phone={site!.phone} whatsapp={site!.whatsapp} services={site!.services} content={content} /></div>

      <Card className="mt-8 p-6">
        <h2 className="font-display text-xl font-semibold">Fixed prompt suggestions for {site!.template.name}</h2>
        <p className="mt-1 text-sm leading-relaxed text-ink-soft">Ready-made prompts guide the generation so the site stays true to this template. Each card says exactly what it changes.</p>
        <form action={applySuggestionsAction} className="mt-4">
          <input type="hidden" name="siteId" value={site!.id} />
          <div className="grid gap-3 sm:grid-cols-2">
            {suggestions.map(s=>(
              <label key={s.id} className="flex cursor-pointer gap-3 rounded-md border border-line bg-surface p-4 hover:border-accent">
                <input type="checkbox" name="suggestion" value={s.id} defaultChecked={applied.includes(s.id)} className="mt-1 h-4 w-4 shrink-0" />
                <span><span className="block text-sm font-semibold">{s.label}</span><span className="mt-1 block text-sm leading-relaxed text-ink-soft">{s.changes}</span></span>
              </label>
            ))}
          </div>
          <button className={`${btnCls} mt-4`}>Apply suggestions and regenerate</button>
        </form>
      </Card>

      <Card className="mt-4 p-6">
        <h2 className="font-display text-xl font-semibold">Review and refine</h2>
        <form action={saveSiteTextAction} className="mt-4 space-y-4">
          <input type="hidden" name="siteId" value={site!.id} />
          <div><label htmlFor="s-head" className="block text-sm font-semibold">Headline</label><input id="s-head" name="headline" defaultValue={content.headline || ""} className={`${inputCls} mt-1.5`} /></div>
          <div><label htmlFor="s-about" className="block text-sm font-semibold">About</label><textarea id="s-about" name="about" rows={4} defaultValue={content.about || ""} className={`${inputCls} mt-1.5`} /></div>
          <div><label htmlFor="s-offers" className="block text-sm font-semibold">Offers</label><input id="s-offers" name="offers" defaultValue={content.offers || ""} className={`${inputCls} mt-1.5`} placeholder="Your own offer, in your words" /></div>
          <button className={btnCls}>Save edits</button>
        </form>
      </Card>

      <Card className="mt-4 p-6">
        <h2 className="font-display text-xl font-semibold">Connect a domain and go live</h2>
        <div className="mt-3 space-y-3 text-sm leading-relaxed text-ink-soft">
          <p>Website plan: {websiteActive ? <Badge tone="verified">Active</Badge> : <>not Active yet — <Link href="/checkout?plan=website&billing=MONTHLY" className="font-semibold text-accent-deep underline">choose the Website plan</Link> (test-mode checkout).</>}</p>
          <p>Template: {owned ? <Badge tone="verified">Unlocked</Badge> : <>{site!.template.name} is a paid template ({rupees(site!.template.pricePaise)} one-time). Preview is free; buy it to publish.</>}</p>
          <p>Domain: publish instantly on a Louis Agent subdomain, or set up your own domain first on the <Link href="/dashboard/domain" className="font-semibold text-accent-deep underline">Domain page</Link>.</p>
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          {!owned && (
            <form action={buyTemplateAction}>
              <input type="hidden" name="template" value={site!.template.slug} />
              <input type="hidden" name="back" value={`/dashboard/builder/${site!.id}`} />
              <button className={buttonVariants({variant:"outline"})}>Buy template · {rupees(site!.template.pricePaise)} (test mode)</button>
            </form>
          )}
          <form action={publishSiteAction}>
            <input type="hidden" name="siteId" value={site!.id} />
            <button className={btnCls}>{site!.status==="PUBLISHED" ? "Republish website" : "Publish website"}</button>
          </form>
        </div>
      </Card>
    </div>
  );
}
