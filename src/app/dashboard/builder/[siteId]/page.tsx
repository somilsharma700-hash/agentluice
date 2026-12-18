import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db, safeJson } from "@/lib/db";
import { rupees, type Suggestion } from "@/lib/catalog";
import {
  applySuggestionsAction, saveSiteTextAction, saveSiteBasicsAction,
  publishSiteAction, unpublishSiteAction, buyTemplateAction,
} from "@/lib/pdf-actions";
import { isActive, HONEST } from "@/lib/status";
import { appUrl, aiCopyConfigured } from "@/lib/integrations";
import { Badge, Card, Notice, inputCls } from "@/components/ui";
import { IdemField, SubmitButton } from "@/components/client-bits";
import { SitePreview, type SiteContent } from "@/components/site-preview";
export const dynamic = "force-dynamic";
export default async function Page({
  params, searchParams,
}: { params: Promise<{ siteId: string }>; searchParams: Promise<Record<string, string>> }) {
  const user = await requireUser();
  const { siteId } = await params;
  const sp = await searchParams;
  const site = await db.site.findFirst({ where: { id: siteId, userId: user.id }, include: { template: true } });
  if (!site) notFound();
  const content = safeJson<SiteContent>(site!.content, {});
  const suggestions = safeJson<Suggestion[]>(site!.template.suggestions, []);
  const applied = safeJson<string[]>(site!.appliedSuggestions, []);
  const owned = site!.template.tier !== "PAID" ||
    !!(await db.templatePurchase.findUnique({ where: { userId_templateId: { userId: user.id, templateId: site!.templateId } } }));
  const websiteSub = await db.subscription.findFirst({ where: { userId: user.id, plan: { slug: "website" } } });
  const websiteActive = isActive(websiteSub);
  const blockNames = Object.keys(content.blocks ?? {});
  const published = site!.status === "PUBLISHED";
  return (
    <div>
      <p className="text-sm"><Link href="/dashboard/builder" className="font-semibold text-accent-deep underline">← Website builder</Link></p>
      <h1 className="mt-2 font-display text-3xl font-medium tracking-tight">{site!.name}</h1>
      <p className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-ink-soft">
        <span>{site!.template.name} template</span>
        <Badge tone={published ? "verified" : "neutral"}>{published ? "Published" : "Draft"}</Badge>
        {published && site!.subdomain && (
          <Link href={`/site/${site!.subdomain}`} className="font-semibold text-accent-deep underline">
            {appUrl().replace("https://", "")}/site/{site!.subdomain}
          </Link>
        )}
      </p>
      <div className="mt-4 space-y-3">
        {sp.error && <Notice tone="err">{sp.error}</Notice>}
        {sp.notice && <Notice>{sp.notice}</Notice>}
      </div>

      <h2 className="mt-8 font-display text-xl font-semibold">Preview</h2>
      <div className="mt-3">
        <SitePreview template={site!.template} name={site!.name} category={site!.category} city={site!.city}
          phone={site!.phone} whatsapp={site!.whatsapp} services={site!.services} content={content} />
      </div>
      {published && (
        <p className="mt-2 text-sm text-ink-soft">
          This preview is your draft. Your live website shows the last published version until you republish.
        </p>
      )}

      <Card className="mt-8 p-6">
        <h2 className="font-display text-xl font-semibold">Suggestion cards for {site!.template.name}</h2>
        <p className="mt-1 text-sm leading-relaxed text-ink-soft">
          Ready-made prompts made for this template. Each card says exactly what it changes.
          Applying cards never overwrites text you edited yourself.
        </p>
        <form action={applySuggestionsAction} className="mt-4">
          <input type="hidden" name="siteId" value={site!.id} />
          <div className="grid gap-3 sm:grid-cols-2">
            {suggestions.map((s) => (
              <label key={s.id} className="flex cursor-pointer gap-3 rounded-md border border-line bg-surface p-4 hover:border-accent">
                <input type="checkbox" name="suggestion" value={s.id} defaultChecked={applied.includes(s.id)} className="mt-1 h-4 w-4 shrink-0" />
                <span>
                  <span className="block text-sm font-semibold">{s.label}</span>
                  <span className="mt-1 block text-sm leading-relaxed text-ink-soft">{s.changes}</span>
                </span>
              </label>
            ))}
          </div>
          <SubmitButton className="mt-4" pendingLabel="Applying…">Apply suggestions</SubmitButton>
          {!aiCopyConfigured() && <p className="mt-2 text-sm text-ink-soft">{HONEST.draft}</p>}
        </form>
      </Card>

      <Card className="mt-4 p-6">
        <h2 className="font-display text-xl font-semibold">Review and refine</h2>
        <form action={saveSiteTextAction} className="mt-4 space-y-4">
          <input type="hidden" name="siteId" value={site!.id} />
          <div>
            <label htmlFor="s-head" className="block text-sm font-semibold">Headline</label>
            <input id="s-head" name="headline" defaultValue={content.headline || ""} className={`${inputCls} mt-1.5`} />
          </div>
          <div>
            <label htmlFor="s-about" className="block text-sm font-semibold">About</label>
            <textarea id="s-about" name="about" rows={4} defaultValue={content.about || ""} className={`${inputCls} mt-1.5`} />
          </div>
          <div>
            <label htmlFor="s-offers" className="block text-sm font-semibold">Offers <span className="font-normal text-ink-soft">(leave empty if you have none)</span></label>
            <input id="s-offers" name="offers" defaultValue={content.offers || ""} className={`${inputCls} mt-1.5`} placeholder="Your own offer, in your words" />
          </div>
          {blockNames.map((name) => (
            <div key={name}>
              <label htmlFor={`s-block-${name}`} className="block text-sm font-semibold">
                {name} <span className="font-normal text-ink-soft">(leave empty to hide this section)</span>
              </label>
              <textarea id={`s-block-${name}`} name={`block__${name}`} rows={3}
                defaultValue={content.blocks?.[name] || ""} className={`${inputCls} mt-1.5`}
                placeholder={`Describe ${name.toLowerCase()} in your words`} />
            </div>
          ))}
          <SubmitButton pendingLabel="Saving…">Save edits</SubmitButton>
        </form>
      </Card>

      <Card className="mt-4 p-6">
        <h2 className="font-display text-xl font-semibold">Business details</h2>
        <form action={saveSiteBasicsAction} className="mt-4 grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="siteId" value={site!.id} />
          <div>
            <label htmlFor="d-name" className="block text-sm font-semibold">Business name</label>
            <input id="d-name" name="name" required defaultValue={site!.name} className={`${inputCls} mt-1.5`} />
          </div>
          <div>
            <label htmlFor="d-cat" className="block text-sm font-semibold">Business type</label>
            <input id="d-cat" name="category" defaultValue={site!.category} className={`${inputCls} mt-1.5`} />
          </div>
          <div>
            <label htmlFor="d-city" className="block text-sm font-semibold">City</label>
            <input id="d-city" name="city" defaultValue={site!.city} className={`${inputCls} mt-1.5`} />
          </div>
          <div>
            <label htmlFor="d-phone" className="block text-sm font-semibold">Phone</label>
            <input id="d-phone" name="phone" type="tel" defaultValue={site!.phone} className={`${inputCls} mt-1.5`} />
          </div>
          <div>
            <label htmlFor="d-wa" className="block text-sm font-semibold">WhatsApp number</label>
            <input id="d-wa" name="whatsapp" type="tel" defaultValue={site!.whatsapp} className={`${inputCls} mt-1.5`} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="d-services" className="block text-sm font-semibold">Services, one per line</label>
            <textarea id="d-services" name="services" rows={4} defaultValue={site!.services} className={`${inputCls} mt-1.5`} />
          </div>
          <div className="sm:col-span-2">
            <SubmitButton pendingLabel="Saving…">Save business details</SubmitButton>
          </div>
        </form>
      </Card>

      <Card className="mt-4 p-6">
        <h2 className="font-display text-xl font-semibold">Publish</h2>
        <ul className="mt-3 space-y-2 text-sm leading-relaxed text-ink-soft">
          <li>
            Website plan: {websiteActive
              ? <Badge tone="verified">Active</Badge>
              : <>not active — <Link href="/checkout?plan=website&billing=MONTHLY" className="font-semibold text-accent-deep underline">choose the Website plan</Link></>}
          </li>
          <li>
            Template: {owned
              ? <Badge tone="verified">{site!.template.tier === "PAID" ? "Purchased" : "Included"}</Badge>
              : <>{site!.template.name} is a premium template ({rupees(site!.template.pricePaise)} one-time). Preview and build free; purchase to publish.</>}
          </li>
          <li>
            Address: publish on a Louis Agent address, or set up your own domain on the{" "}
            <Link href="/dashboard/domain" className="font-semibold text-accent-deep underline">Domain page</Link>.
          </li>
        </ul>
        <div className="mt-4 flex flex-wrap gap-3">
          {!owned && (
            <form action={buyTemplateAction}>
              <IdemField />
              <input type="hidden" name="template" value={site!.template.slug} />
              <input type="hidden" name="back" value={`/dashboard/builder/${site!.id}`} />
              <SubmitButton className="border border-line-strong bg-surface text-ink hover:border-accent" pendingLabel="Processing payment…">
                Buy template · {rupees(site!.template.pricePaise)}
              </SubmitButton>
            </form>
          )}
          <form action={publishSiteAction}>
            <input type="hidden" name="siteId" value={site!.id} />
            <SubmitButton pendingLabel="Publishing…">{published ? "Republish website" : "Publish website"}</SubmitButton>
          </form>
          {published && (
            <form action={unpublishSiteAction}>
              <input type="hidden" name="siteId" value={site!.id} />
              <SubmitButton className="border border-line-strong bg-surface text-ink hover:border-brick hover:text-brick" pendingLabel="Unpublishing…">
                Unpublish
              </SubmitButton>
            </form>
          )}
        </div>
      </Card>
    </div>
  );
}
