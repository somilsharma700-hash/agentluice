import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db, safeJson } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { createSiteAction } from "@/lib/pdf-actions";
import { HONEST } from "@/lib/status";
import { aiCopyConfigured } from "@/lib/integrations";
import { Badge, Notice, inputCls, Eyebrow, MetaLabel } from "@/components/ui";
import { IdemField, SubmitButton } from "@/components/client-bits";
import { SitePreview, SAMPLE_PHOTO, demoContent, sampleServices, sampleBusiness } from "@/components/site-preview";
export const dynamic = "force-dynamic";

function StepRail({ current }: { current: number }) {
  const steps = ["Choose a template", "Your business basics", "Suggestions, review and publish"];
  return (
    <ol className="mt-7 flex flex-wrap items-center gap-x-2 gap-y-2" aria-label="Builder progress">
      {steps.map((label, i) => {
        const n = i + 1;
        const state = n < current ? "done" : n === current ? "current" : "upcoming";
        return (
          <li key={label} className="flex items-center gap-2">
            <span aria-current={state === "current" ? "step" : undefined}
              className={`inline-flex items-center gap-2 rounded-full border py-1.5 pr-3.5 pl-1.5 text-[13px] font-semibold ${
                state === "current"
                  ? "border-accent bg-accent text-white"
                  : state === "done"
                    ? "border-accent/40 bg-accent-soft text-accent-deep"
                    : "border-line bg-surface text-ink-faint"
              }`}>
              <span className={`flex h-6 w-6 items-center justify-center rounded-full font-mono text-[11px] font-semibold ${
                state === "current" ? "bg-white/20 text-white" : state === "done" ? "bg-accent text-white" : "bg-paper-deep text-ink-soft"
              }`}>
                {state === "done" ? <Check size={12} aria-hidden /> : n}
              </span>
              {label}
            </span>
            {n < steps.length && <span aria-hidden className="hidden h-px w-5 bg-line-strong sm:block" />}
          </li>
        );
      })}
    </ol>
  );
}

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
      <Eyebrow>Louis Agent · Website</Eyebrow>
      <h1 className="display-lg mt-3">Website builder</h1>
      <p className="lede mt-3 max-w-2xl">
        Choose a template, add your business basics, then use the suggestion cards made for your template. Review, refine and publish.
      </p>
      <StepRail current={1} />
      <div className="mt-5 space-y-3">
        {sp.error && <Notice tone="err">{sp.error}</Notice>}
        {sp.notice && <Notice>{sp.notice}</Notice>}
      </div>

      {sites.length > 0 && (
        <section className="panel mt-8 p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="display-md">Your websites</h2>
            <p className="text-sm text-ink-soft">{sites.length} {sites.length === 1 ? "website" : "websites"}</p>
          </div>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {sites.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-3.5 text-sm">
                <span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${s.status === "PUBLISHED" ? "bg-accent" : "bg-line-strong"}`} />
                <Link href={`/dashboard/builder/${s.id}`} className="font-display text-[17px] font-semibold text-ink underline-offset-4 hover:underline">{s.name}</Link>
                <Badge tone={s.status === "PUBLISHED" ? "active" : "neutral"}>{s.status === "PUBLISHED" ? "Published" : "Draft"}</Badge>
                <span className="text-ink-soft">{s.template.name}</span>
                <span className="ml-auto flex items-center gap-4">
                  {s.status === "PUBLISHED" && s.subdomain && (
                    <Link href={`/site/${s.subdomain}`} className="font-semibold text-accent-deep underline underline-offset-4">View live</Link>
                  )}
                  <Link href={`/dashboard/builder/${s.id}`} className="inline-flex items-center gap-1 font-semibold text-accent-deep">
                    Open <ArrowRight size={13} aria-hidden />
                  </Link>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-10 flex flex-wrap items-end justify-between gap-2">
        <h2 className="display-md"><span className="mr-2 font-mono text-sm font-semibold text-accent">01</span>Choose a template</h2>
        <p className="text-sm text-ink-soft">Premium templates can be built with freely — payment is due only when you publish.</p>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4" role="group" aria-label="Templates">
        {templates.map((t) => {
          const isSelected = selected?.id === t.id;
          return (
            <Link
              key={t.id}
              href={`/dashboard/builder?template=${t.slug}`}
              aria-current={isSelected ? "page" : undefined}
              className={`panel panel-hover block overflow-hidden ${isSelected ? "border-accent ring-2 ring-accent/30" : ""}`}
            >
              {SAMPLE_PHOTO[t.category] ? (
                <span className="relative block h-28 overflow-hidden">
                  <Image src={SAMPLE_PHOTO[t.category]} alt="" fill sizes="(max-width: 640px) 100vw, 320px" className="object-cover" />
                  <span className="absolute top-2 right-2 rounded-full bg-black/50 px-2 py-0.5 font-mono text-[9px] font-semibold tracking-[0.14em] text-white uppercase">
                    Sample photo
                  </span>
                </span>
              ) : (
                <span aria-hidden className="flex h-28">
                  <span className="flex-[3]" style={{ background: t.palette }} />
                  <span className="flex-[2]" style={{ background: `color-mix(in srgb, ${t.palette} 45%, white)` }} />
                  <span className="flex-[2] border-b border-line" style={{ background: t.surface }} />
                </span>
              )}
              <span className="block p-4">
                <span className="flex items-start justify-between gap-2">
                  <span className="font-display text-[17px] leading-snug font-semibold">{t.name}</span>
                  {isSelected && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-white">
                      <Check size={11} aria-hidden /> Selected
                    </span>
                  )}
                </span>
                <span className="mt-1 block text-[13px] text-ink-soft">{t.category} · {t.styleName}</span>
                <span className="mt-2.5 block text-[13px] font-semibold text-ink tabular-nums">
                  {t.tier === "PAID" ? (owned.has(t.id) ? "Premium · owned" : `Premium · ${rupees(t.pricePaise)} one-time`) : "Included with Website plan"}
                </span>
              </span>
            </Link>
          );
        })}
      </div>

      {selected && (
        <>
          <div className="browser-frame mt-6">
            <div className="browser-bar">
              <span className="browser-dot" aria-hidden />
              <span className="browser-dot" aria-hidden />
              <span className="browser-dot" aria-hidden />
              <span className="browser-url">templates/{selected.slug}</span>
              <MetaLabel className="ml-auto hidden text-ink-faint sm:block">{selected.styleName}</MetaLabel>
            </div>
            <div className="bg-paper-deep/50 p-3 sm:p-5">
              <SitePreview template={selected} name={sampleBusiness(selected.category, selected.slug).name} services={sampleServices(selected.category, selected.slug)} content={demoContent(selected)} demo />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="font-display text-lg font-semibold">{selected.name}</span>
            <Badge>{selected.category}</Badge>
            <Badge tone={selected.tier === "PAID" ? "premium" : "active"}>
              {selected.tier === "PAID" ? (owned.has(selected.id) ? "Premium · owned" : `Premium · ${rupees(selected.pricePaise)} one-time`) : "Included with Website plan"}
            </Badge>
            <span className="text-ink-soft">
              {selected.description} Sections: {safeJson<string[]>(selected.sections, []).join(", ")}.
            </span>
          </div>

          <section className="panel mt-10 p-6 sm:p-8">
            <h2 className="display-md"><span className="mr-2 font-mono text-sm font-semibold text-accent">02</span>Your business basics — {selected.name}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              {selected.tier === "PAID" && !owned.has(selected.id)
                ? "Premium template: preview and build freely. Purchase is needed only to publish."
                : "This template is ready to use."}
            </p>
            <form action={createSiteAction} className="mt-6 grid gap-5 sm:grid-cols-2">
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
                <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">The booking button on your website opens a chat to this number.</p>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="b-services" className="block text-sm font-semibold">
                  Services, one per line <span className="font-normal text-ink-soft">(add prices only if you want them shown)</span>
                </label>
                <textarea id="b-services" name="services" rows={4} className={`${inputCls} mt-1.5`} placeholder={"Haircut\nHair colour\nFacial"} />
                <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">Write a price after a dash to show it on the site, for example: Haircut — ₹499</p>
              </div>
              <div className="flex flex-wrap items-center gap-4 border-t border-line pt-5 sm:col-span-2">
                <SubmitButton pendingLabel="Creating your draft…">Generate my website draft</SubmitButton>
                {!aiCopyConfigured() && <p className="max-w-md text-sm leading-relaxed text-ink-soft">{HONEST.draft}</p>}
              </div>
            </form>
          </section>
        </>
      )}
    </div>
  );
}
