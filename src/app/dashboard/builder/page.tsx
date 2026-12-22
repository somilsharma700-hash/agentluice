import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, ChevronDown } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db, safeJson } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { createSiteAction } from "@/lib/pdf-actions";
import { duplicateSiteAction, deleteSiteDraftAction } from "@/lib/site-draft-actions";
import { ConfirmButton } from "@/components/admin-confirm";
import { HONEST } from "@/lib/status";
import { aiCopyConfigured } from "@/lib/integrations";
import { Badge, Notice, inputCls, MetaLabel } from "@/components/ui";
import { IdemField, SubmitButton } from "@/components/client-bits";
import { SitePreview, SAMPLE_PHOTO, TEMPLATE_PHOTO, demoContent, sampleServices, sampleBusiness } from "@/components/site-preview";
export const metadata = { title: "Website builder — AgentLuice" };
export const dynamic = "force-dynamic";

/* Only 8 sample photos exist for 12 templates, so templates in the same
   category share a photo. A different crop per template keeps the cards
   from looking like duplicates; the palette bar under each photo carries
   the template's own colour. Real per-template photos are an asset gap,
   not something code can invent. */
const CARD_CROP: Record<string, string> = {
  "salon-classic": "50% 30%", "men-grooming": "50% 75%",
  "restaurant-table": "50% 35%", "cafe-bakery": "50% 80%",
  "clinic-care": "50% 30%", "physio-wellness": "50% 75%",
  "local-services": "50% 35%", "home-cleaning-pro": "50% 80%",
};

function StepRail({ current }: { current: number }) {
  const steps = [
    { label: "Choose a template", short: "Template" },
    { label: "Your business basics", short: "Basics" },
    { label: "Suggestions, review and publish", short: "Publish" },
  ];
  return (
    <ol className="mt-4 flex flex-wrap items-center gap-x-1.5 gap-y-1.5 sm:mt-7 sm:gap-x-2 sm:gap-y-2" aria-label="Builder progress">
      {steps.map(({ label, short }, i) => {
        const n = i + 1;
        const state = n < current ? "done" : n === current ? "current" : "upcoming";
        return (
          <li key={label} className="flex items-center gap-2">
            <span aria-current={state === "current" ? "step" : undefined}
              className={`inline-flex items-center gap-1.5 rounded-full border py-1 pr-2.5 pl-1 text-xs font-semibold sm:gap-2 sm:py-1.5 sm:pr-3.5 sm:pl-1.5 sm:text-note ${
                state === "current"
                  ? "border-accent bg-accent text-white"
                  : state === "done"
                    ? "border-accent/40 bg-accent-soft text-accent-deep"
                    : "border-line bg-surface text-ink-faint"
              }`}>
              <span className={`flex h-5 w-5 items-center justify-center rounded-full font-mono text-micro font-semibold sm:h-6 sm:w-6 ${
                state === "current" ? "bg-white/20 text-white" : state === "done" ? "bg-accent text-white" : "bg-paper-deep text-ink-soft"
              }`}>
                {state === "done" ? <Check size={12} aria-hidden /> : n}
              </span>
              <span className="sm:hidden">{short}</span>
              <span className="hidden sm:inline">{label}</span>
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
  const categories = [...new Set(templates.map((t) => t.category))];
  const visibleTemplates = sp.category ? templates.filter((t) => t.category === sp.category) : templates;
  const selected = templates.find((t) => t.slug === sp.template) ?? visibleTemplates[0] ?? templates[0];
  return (
    <div>
      <h1 className="display-md">Website builder</h1>
      <p className="mt-1 text-body text-ink-soft sm:mt-1.5">
        Pick a template, add basics, publish.
      </p>
      <StepRail current={sp.template && selected?.slug === sp.template ? 2 : 1} />
      <div className="mt-5 space-y-3">
        {sp.error && <Notice tone="err">{sp.error}</Notice>}
        {sp.notice && <Notice>{sp.notice}</Notice>}
        {sp.template && selected?.slug === sp.template && (
          <p className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-line bg-accent-soft/60 px-4 py-3 text-sm" role="status">
            <span><strong className="font-semibold">{selected.name}</strong> is selected. Add your business basics to create your draft, or pick a different template below.</span>
            <a href="#business-basics" className="ml-auto inline-flex min-h-11 items-center gap-1.5 rounded-full bg-accent px-5 py-2.5 font-semibold text-white transition-colors hover:bg-accent-deep">
              Continue to business basics <ArrowRight size={14} aria-hidden />
            </a>
          </p>
        )}
      </div>

      {sites.length > 0 && (() => {
        const publishedSite = sites.find((x) => x.status === "PUBLISHED");
        const list = (
          <ul className="mt-3 divide-y divide-line border-y border-line sm:mt-4">
            {sites.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-sm sm:py-3.5">
                <span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${s.status === "PUBLISHED" ? "bg-success" : "bg-line-strong"}`} />
                <Link href={`/dashboard/builder/${s.id}`} className="font-display text-body font-semibold break-words text-ink tap-inline underline-offset-4 hover:underline">{s.name}</Link>
                <Badge tone={s.status === "PUBLISHED" ? "active" : "neutral"}>{s.status === "PUBLISHED" ? "Published" : "Draft"}</Badge>
                <span className="text-ink-soft">{s.template.name}</span>
                <span className="ml-auto flex flex-wrap items-center gap-x-1.5 gap-y-1 sm:gap-x-3">
                  {s.status === "PUBLISHED" && s.subdomain && (
                    <Link href={`/site/${s.subdomain}`} className="inline-flex min-h-11 items-center px-2 font-semibold text-accent-deep underline underline-offset-4">View live</Link>
                  )}
                  <Link href={`/dashboard/builder/${s.id}`} className="inline-flex min-h-11 items-center gap-1 rounded-full bg-accent px-4 font-semibold text-white transition-colors hover:bg-accent-deep">
                    Open <ArrowRight size={13} aria-hidden />
                  </Link>
                  <form action={duplicateSiteAction}>
                    <IdemField />
                    <input type="hidden" name="siteId" value={s.id} />
                    <button className="inline-flex min-h-11 items-center px-2 font-semibold text-accent-deep underline-offset-4 hover:underline"
                      aria-label={`Duplicate ${s.name} as a new draft`}>
                      Duplicate
                    </button>
                  </form>
                  {s.status !== "PUBLISHED" ? (
                    <form action={deleteSiteDraftAction}>
                      <input type="hidden" name="siteId" value={s.id} />
                      <ConfirmButton
                        className="inline-flex min-h-11 items-center px-2 font-medium text-danger/75 underline-offset-4 hover:text-danger hover:underline"
                        message={`Delete the draft "${s.name}"? Its text, services and photos will be permanently removed. This cannot be undone.`}>
                        Delete
                      </ConfirmButton>
                    </form>
                  ) : (
                    <span className="px-2 text-xs text-ink-faint">Unpublish to delete</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        );
        const heading = (
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="display-md">Your websites</h2>
            <p className="text-sm text-ink-soft">{sites.length} {sites.length === 1 ? "website" : "websites"}</p>
          </div>
        );
        /* Phone: with a published site the owner is usually here to build
           another one, so this panel collapses to one row and templates
           reach the first viewport. Draft-only owners keep it expanded —
           continuing the draft is their likely job. Laptop always shows
           the full panel (summary hidden, body forced visible). */
        /* M6 keyboard fix: a closed <details> hides its content from
           tab order + SR even when CSS forces it visible on desktop,
           so render phone-collapsible and desktop-expanded separately
           (display:none variant is excluded from tab/SR correctly). */
        return publishedSite ? (
          <>
          <details className="group panel mt-5 p-4 sm:hidden">
            <summary className="flex min-h-11 cursor-pointer list-none flex-wrap items-center gap-x-2.5 gap-y-1 [&::-webkit-details-marker]:hidden">
              <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-success" />
              <span className="font-display text-body font-semibold">Your websites · {sites.length}</span>
              <span className="min-w-0 text-sm break-words text-ink-soft">{publishedSite.name} is published</span>
              <ChevronDown size={16} aria-hidden className="ml-auto shrink-0 text-ink-faint transition-transform group-open:rotate-180" />
            </summary>
            <div className="mt-3 hidden group-open:block">
              {heading}
              {list}
            </div>
          </details>
          <section className="panel mt-5 hidden p-5 sm:block">
            {heading}
            {list}
          </section>
          </>
        ) : (
          <section className="panel mt-5 p-4 sm:p-5">
            {heading}
            {list}
          </section>
        );
      })()}

      <div className="mt-5 flex flex-wrap items-end justify-between gap-2">
        <h2 className="display-md"><span className="mr-2 font-mono text-sm font-semibold text-accent">01</span>Choose a template</h2>
        <p className="text-sm text-ink-soft">Included templates publish at no extra cost. Premium templates: build free, pay only if you publish with one — the price is shown before you choose.</p>
      </div>
      <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1 [mask-image:linear-gradient(to_right,black_92%,transparent)] [scrollbar-width:none] sm:mt-4 sm:flex-wrap sm:overflow-visible sm:pb-0 sm:[mask-image:none]" role="group" aria-label="Filter templates by business type">
        <Link href="/dashboard/builder" aria-current={!sp.category ? "page" : undefined} className={`inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full border px-3.5 py-2 text-note font-semibold ${!sp.category ? "border-accent bg-accent text-white" : "border-line-strong bg-surface text-ink-soft hover:border-accent"}`}>All · {templates.length}</Link>
        {categories.map((c) => (
          <Link key={c} href={`/dashboard/builder?category=${encodeURIComponent(c)}`} aria-current={sp.category === c ? "page" : undefined} className={`inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full border px-3.5 py-2 text-note font-semibold ${sp.category === c ? "border-accent bg-accent text-white" : "border-line-strong bg-surface text-ink-soft hover:border-accent"}`}>{c} · {templates.filter((t) => t.category === c).length}</Link>
        ))}
      </div>
      {visibleTemplates.length === 0 && (
        <div className="panel mt-4 px-6 py-6 text-center">
          <p className="display-md">No templates available right now.</p>
          <p className="mt-2 text-ink-soft">Your existing websites above are unaffected.</p>
          <Link href="/dashboard/support" className="mt-3 inline-flex min-h-11 items-center rounded-lg border border-line-strong px-3 text-note font-semibold text-accent-deep">Message our team</Link>
        </div>
      )}
      <div className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4" role="group" aria-label="Templates">
        {visibleTemplates.map((t) => {
          const isSelected = selected?.id === t.id;
          return (
            <Link
              key={t.id}
              href={`/dashboard/builder?template=${t.slug}${sp.category ? `&category=${encodeURIComponent(sp.category)}` : ""}#business-basics`}
              aria-current={isSelected ? "true" : undefined} aria-label={`${t.name} template${isSelected ? ", selected" : ""}`}
              className={`panel panel-hover block overflow-hidden ${isSelected ? "border-accent ring-2 ring-accent/30" : ""}`}
            >
              {(TEMPLATE_PHOTO[t.slug] ?? SAMPLE_PHOTO[t.category]) ? (
                <span className="relative block h-20 overflow-hidden sm:h-28">
                  <Image unoptimized src={TEMPLATE_PHOTO[t.slug] ?? SAMPLE_PHOTO[t.category]} alt={`${t.name} template — sample ${t.category} website photo`} fill sizes="(max-width: 640px) 50vw, 320px" className="object-cover" style={{ objectPosition: CARD_CROP[t.slug] ?? "50% 50%" }} />
                  <span className="absolute top-2 left-2 rounded-full bg-white/92 px-2 py-0.5 text-micro font-semibold tracking-wide text-ink-soft uppercase">Sample photo</span>
                  <span aria-hidden className="absolute inset-x-0 bottom-0 h-1" style={{ background: t.palette }} />
                </span>
              ) : (
                <span aria-hidden className="flex h-20 sm:h-28">
                  <span className="flex-[3]" style={{ background: t.palette }} />
                  <span className="flex-[2]" style={{ background: `color-mix(in srgb, ${t.palette} 45%, white)` }} />
                  <span className="flex-[2] border-b border-line" style={{ background: t.surface }} />
                </span>
              )}
              <span className="block p-3 sm:p-4">
                <span className="flex items-start justify-between gap-2">
                  <span className="font-display text-body leading-snug font-semibold">{t.name}</span>
                  {isSelected && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-micro font-semibold text-white">
                      <Check size={11} aria-hidden /> Selected
                    </span>
                  )}
                </span>
                <span className="mt-1 block min-h-10 text-note leading-snug break-words text-ink-soft">{t.category} · {t.styleName}</span>
                <span className="mt-2.5 block text-note font-semibold text-ink tabular-nums">
                  {t.tier === "PAID" ? (owned.has(t.id) ? "Premium · owned" : `Premium · ${rupees(t.pricePaise)} one-time`) : "Included with Website plan"}
                </span>
              </span>
            </Link>
          );
        })}
      </div>

      {selected && (
        <>
          <p className="mt-6 text-sm leading-relaxed">
            <strong className="font-semibold">{selected.name}</strong> preview below — sample text, replaced by your details.
            <span className="text-ink-soft"> Scroll inside the preview to see the full page, then continue below it.</span>
          </p>
          <div id="template-preview" className="browser-frame mt-4 scroll-mt-20 lg:scroll-mt-6">
            <div className="browser-bar">
              <span className="browser-dot" aria-hidden />
              <span className="browser-dot" aria-hidden />
              <span className="browser-dot" aria-hidden />
              <span className="browser-url">templates/{selected.slug}</span>
              <MetaLabel className="ml-auto hidden text-ink-faint sm:block">{selected.styleName}</MetaLabel>
            </div>
            <div className="preview-scroll max-h-[68vh] overflow-y-auto bg-paper-deep/50 p-3 sm:p-5" tabIndex={0} role="region" aria-label={`${selected.name} preview, scroll inside to see the full page`}>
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
            <a href="#business-basics" className="ml-auto inline-flex min-h-11 items-center gap-1.5 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-deep">
              Continue with {selected.name} <ArrowRight size={14} aria-hidden />
            </a>
          </div>

          <section id="business-basics" className="panel mt-5 scroll-mt-20 lg:scroll-mt-6 p-5">
            <h2 className="display-md"><span className="mr-2 font-mono text-sm font-semibold text-accent">02</span>Your business basics — {selected.name}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              {selected.tier === "PAID" && !owned.has(selected.id)
                ? "Premium template: build freely. Purchase is needed only to publish."
                : "This template is ready to use."}{" "}
              <a href="#template-preview" className="font-semibold text-accent-deep underline tap-inline underline-offset-4">
                See the {selected.name} preview or change template
              </a>
            </p>
            <form action={createSiteAction} className="mt-6 grid gap-5 sm:grid-cols-2">
              <IdemField />
              <input type="hidden" name="template" value={selected.slug} />
              <div>
                <label htmlFor="b-name" className="block text-sm font-semibold">Business name</label>
                {/* autoFocus only after an explicit template choice, so
                    choosing a template lands the owner in this form
                    instead of back at the top of the page. */}
                <input id="b-name" name="name" required minLength={2} maxLength={80}
                  defaultValue={(sp.name ?? "").trim().slice(0, 80)}
                  autoFocus={Boolean(sp.template && selected.slug === sp.template)}
                  className={`${inputCls} mt-1.5 scroll-mt-20 lg:scroll-mt-6`} placeholder="For example: Sharma Salon" />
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
                <input id="b-phone" name="phone" type="tel" autoComplete="tel" required maxLength={20}
                  pattern="[+0-9][0-9 ()-]{6,19}" title="Enter a valid phone number, for example +91 98765 43210"
                  placeholder="+91 98765 43210" className={`${inputCls} mt-1.5`} />
                <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">Shown on your website so customers can call you. Needed to publish.</p>
              </div>
              <div>
                <label htmlFor="b-wa" className="block text-sm font-semibold">WhatsApp number</label>
                <input id="b-wa" name="whatsapp" type="tel" autoComplete="tel" maxLength={20}
                  pattern="[+0-9][0-9 ()-]{6,19}" title="Enter a valid WhatsApp number, for example +91 98765 43210"
                  placeholder="Same as phone, if you use WhatsApp" className={`${inputCls} mt-1.5`} />
                <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">The booking button on your website opens a chat to this number.</p>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="b-services" className="block text-sm font-semibold">
                  Services, one per line <span className="font-normal text-ink-soft">(add prices only if you want them shown)</span>
                </label>
                <textarea id="b-services" name="services" rows={4} required maxLength={1200} className={`${inputCls} mt-1.5`} placeholder={"Haircut\nHair colour\nFacial"} />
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

      {/* B-14: after an explicit template choice, a phone Continue bar
          stays reachable while browsing templates/preview instead of
          forcing a scroll hunt for the basics form. Offset clears the
          dashboard bottom nav (pt-1.5 + min-h-14 + safe area); the
          spacer keeps the form's submit reachable above the bar at
          maximum scroll. */}
      {sp.template && selected?.slug === sp.template && (
        <>
          <div aria-hidden className="h-16 sm:hidden" />
          <div className="fixed inset-x-4 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-30 flex items-center gap-3 rounded-2xl border border-line bg-surface/95 p-2 pl-4 shadow-lift backdrop-blur sm:hidden">
            <p className="min-w-0 flex-1 truncate text-sm font-semibold">{selected.name} <span className="font-normal text-ink-soft">selected</span></p>
            <a href="#business-basics" className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-deep">
              Continue <ArrowRight size={14} aria-hidden />
            </a>
          </div>
        </>
      )}
    </div>
  );
}
