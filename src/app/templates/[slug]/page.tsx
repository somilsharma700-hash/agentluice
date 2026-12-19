import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Lock } from "lucide-react";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { currentUser } from "@/lib/auth";
import { Badge, Eyebrow, MetaLabel, SectionHeading, buttonVariants } from "@/components/ui";
import { SitePreviewThumb, demoContent, sampleBusiness, sampleServices } from "@/components/site-preview";
import { PreviewStage } from "./preview-stage";
import { TemplateStickyCta } from "./sticky-cta";
import { loadPublicSettings, payablePaise } from "@/components/buyer-trust";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 60;

async function getTemplate(slug: string) {
  const t = await db.template.findUnique({ where: { slug } });
  return t && t.active ? t : null;
}

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> },
): Promise<Metadata> {
  const { slug } = await params;
  const t = await getTemplate(slug);
  if (!t) return { title: "Template not found — Agent Louis" };
  return pageMetadata({
    title: `${t.name} template for ${t.category} — Agent Louis`,
    description: `${t.description} ${t.tier === "PAID" ? `Premium template, ${rupees(t.pricePaise)} one-time, paid only when you publish.` : "Included with the Website plan."} See it in full, then build with your own details.`,
    path: `/templates/${t.slug}`,
  });
}

/* What the owner actually fills in per section — no invented features. */
const SECTION_NOTES: Record<string, string> = {
  Hero: "Your business name, one clear headline and the main call or WhatsApp button.",
  About: "A short introduction in your own words — who you are and where you are.",
  Services: "Your services with the prices you choose to show.",
  Treatments: "Your treatments with the prices you choose to show.",
  "Menu highlights": "The dishes you want people to see first, with your prices.",
  Collections: "Your collections or ranges, described in your words, with WhatsApp ordering.",
  Courses: "Your courses and who each one is for.",
  Batches: "Batch timings you set, so enquiries come ready to join.",
  Plans: "Your membership plans and prices.",
  Trainers: "Your trainers, introduced by name.",
  Memberships: "Membership options and what each one includes.",
  Packages: "Bundled packages with your prices.",
  Gallery: "Photos you upload of your work, space or products.",
  Offers: "An offer you write yourself, with your own dates. Nothing is invented for you.",
  FAQ: "Questions customers usually ask, answered with details you gave.",
  Contact: "Your phone, WhatsApp, address and timings.",
  Bridal: "Bridal and occasion packages, with trial and booking details you set.",
  "Timings & location": "Opening hours and directions, so customers know when to come.",
  "Meet your doctor": "Your doctor's name, qualifications and experience, in your words.",
  "Trial class": "How a new student books a free trial class with you.",
  "New arrivals": "The latest pieces in store, updated as stock changes.",
  "Free trial": "How a new member books a trial session with you.",
  "Service area": "The neighbourhoods you cover for home visits.",
};

function parseList<T>(raw: string): T[] {
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export default async function TemplateDetail(
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const t = await getTemplate(slug);
  if (!t) notFound();

  const [user, all, websitePlan, settings] = await Promise.all([
    currentUser(),
    db.template.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    db.plan.findUnique({ where: { slug: "website" } }),
    loadPublicSettings(),
  ]);
  const firstMonthPaise = websitePlan
    ? payablePaise(websitePlan.monthlyPaise, settings) + (t.tier === "PAID" ? payablePaise(t.pricePaise, settings) : 0)
    : 0;
  const premium = t.tier === "PAID";
  const sections = parseList<string>(t.sections);
  const suggestions = parseList<{ id: string; label: string; changes: string }>(t.suggestions);
  const related = [
    ...all.filter((x) => x.id !== t.id && x.category === t.category),
    ...all.filter((x) => x.id !== t.id && x.category !== t.category),
  ].slice(0, 3);
  // Premium must read as visibly more than the included template in the
  // same trade — name the extra sections instead of asking for trust.
  const includedSibling = premium
    ? all.find((x) => x.category === t.category && x.tier !== "PAID")
    : undefined;
  const extraSections = includedSibling
    ? sections.filter((x) => !parseList<string>(includedSibling.sections).includes(x))
    : [];
  const buildHref = user
    ? `/dashboard/builder?template=${t.slug}`
    : `/signup?next=${encodeURIComponent(`/dashboard/builder?template=${t.slug}`)}`;

  return (
    <div className="py-6 pb-28 sm:py-10 lg:pb-14">
      <Link href="/templates" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-accent-deep underline-offset-4 hover:underline">
        <ArrowLeft size={15} aria-hidden /> All templates
      </Link>

      {/* ---------- Header: name, tier, price, try-before-buy ---------- */}
      <div className="mt-4 grid items-start gap-5 md:grid-cols-12 md:gap-8">
        <div className="rise md:col-span-7 lg:col-span-8">
          <Eyebrow rule>{t.category} · {t.styleName}</Eyebrow>
          <h1 className="display-xl mt-4">{t.name}</h1>
          <p className="lede mt-4 max-w-2xl">{t.description}</p>
          <div className="mt-5 flex flex-wrap gap-1.5">
            <Badge>{t.category}</Badge>
            <Badge tone={premium ? "premium" : "active"}>
              {premium ? `Premium · ${rupees(t.pricePaise)} one-time` : "Included with Website plan"}
            </Badge>
            <Badge tone="neutral">One-page website · {sections.length} sections</Badge>
          </div>
        </div>
        <div className="rise rise-1 panel card-pad md:col-span-5 lg:col-span-4">
          <MetaLabel>Template price</MetaLabel>
          <p className="mt-2">
            <span className="text-4xl font-bold tracking-tight tabular-nums">
              {premium ? rupees(t.pricePaise) : "Included"}
            </span>{" "}
            <span className="text-ink-soft">{premium ? "one-time" : "with the Website plan"}</span>
          </p>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            {premium
              ? "Build with your own details first. You pay for this template only when you are ready to publish — not to try it."
              : "No separate template fee. Build now; publishing runs on the Website plan."}
          </p>
          {websitePlan && (
            <>
            <dl className="mt-4 hidden space-y-2 border-t border-line pt-4 text-sm text-ink-soft md:block">
              <div className="flex items-baseline justify-between gap-3">
                <dt>Template</dt>
                <dd className="font-semibold text-ink tabular-nums">{premium ? `${rupees(t.pricePaise)} one-time at publish` : "Included"}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt>Website plan</dt>
                <dd className="font-semibold text-ink tabular-nums">{rupees(payablePaise(websitePlan.monthlyPaise, settings))}/month · {rupees(payablePaise(websitePlan.yearlyPaise, settings))}/year</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 border-t border-line pt-2">
                <dt className="font-semibold text-ink">First month total</dt>
                <dd className="font-bold text-ink tabular-nums">{rupees(firstMonthPaise)}</dd>
              </div>
            </dl>
            <p className="mt-2 hidden text-[13px] leading-relaxed text-ink-soft md:block">
              After that, only the Website plan renews — manually, with no auto-charge.
            </p>
            </>
          )}
          <Link href={buildHref} className={`${buttonVariants({ size: "lg" })} mt-5 w-full`}>
            Try it with your details <ArrowRight size={16} aria-hidden />
          </Link>
          <Link href="/plans" className="mt-1 hidden min-h-11 md:flex items-center justify-center text-center text-sm font-semibold text-accent-deep underline underline-offset-4">
            See Website plan pricing
          </Link>
        </div>
      </div>

      {premium && (
        <section aria-label={`What ${t.name} adds`} className="panel mt-6 px-5 py-5 sm:px-6">
          <h2 className="font-display text-lg font-semibold">What the premium template adds</h2>
          <ul className="mt-3 grid gap-2 text-sm leading-relaxed text-ink-soft sm:grid-cols-2">
            <li className="flex gap-2.5"><Check size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden />
              <span><strong className="font-semibold text-ink">{t.styleName} layout</strong> — a different page structure, not a recolour{includedSibling ? ` of ${includedSibling.name}` : ""}.</span></li>
            {extraSections.length > 0 && (
              <li className="flex gap-2.5"><Check size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden />
                <span><strong className="font-semibold text-ink">Extra sections:</strong> {extraSections.join(", ")}.</span></li>
            )}
            <li className="flex gap-2.5"><Check size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden />
              <span><strong className="font-semibold text-ink">{sections.length} sections</strong> on one page, each filled with your own details in the builder.</span></li>
            <li className="flex gap-2.5"><Check size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden />
              <span>Try it free with your details — the {rupees(t.pricePaise)} is paid <strong className="font-semibold text-ink">once, only when you publish</strong>.</span></li>
          </ul>
          {includedSibling && (
            <p className="mt-3 text-sm text-ink-soft">
              Prefer the included option?{" "}
              <Link href={`/templates/${includedSibling.slug}`} className="font-semibold text-accent-deep underline underline-offset-4">
                See {includedSibling.name}
              </Link>{" "}— it comes with the Website plan.
            </p>
          )}
        </section>
      )}

      {/* ---------- Big preview ---------- */}
      <div className="rise rise-2 mt-6 md:mt-10">
        <PreviewStage template={{ palette: t.palette, surface: t.surface, name: t.name, category: t.category, layout: t.layout, sections: t.sections, slug: t.slug }} />
      </div>

      {/* ---------- Sections + licence ---------- */}
      <div className="mt-section grid gap-12 md:grid-cols-12 md:gap-8 lg:gap-12">
        <section className="md:col-span-7">
          <SectionHeading index="01" title="Sections on the page" />
          <ol className="mt-2">
            {sections.map((s, i) => (
              <li key={s} className="flex items-baseline gap-4 border-b border-line py-4">
                <span className="section-index">{String(i + 1).padStart(2, "0")}</span>
                <span>
                  <span className="block font-semibold">{s}</span>
                  <span className="mt-0.5 block text-sm leading-relaxed text-ink-soft">
                    {SECTION_NOTES[s] ?? "Filled with your own business details in the builder."}
                  </span>
                </span>
              </li>
            ))}
          </ol>

          {suggestions.length > 0 && (
            <>
              <div className="mt-12">
                <SectionHeading index="02" title="Suggestion cards in the builder" />
              </div>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-soft">
                Fixed suggestions for this template — each shows what it changes before you apply it.
              </p>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {suggestions.map((s) => (
                  <li key={s.id} className="panel p-4">
                    <p className="font-semibold">{s.label}</p>
                    <p className="mt-1 text-sm leading-relaxed text-ink-soft">{s.changes}</p>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <aside className="md:col-span-5">
          <div className="panel card-pad md:sticky md:top-24">
            <Eyebrow>{premium ? "Premium licence" : "Included licence"}</Eyebrow>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-ink-soft">
              {(premium
                ? [
                    "Licensed for one business website on your account.",
                    "Bought once — it stays available on your account permanently.",
                  ]
                : [
                    "Licensed for one business website on your account while you use Agent Louis.",
                    "Premium templates remain available later if you want a different layout.",
                  ]
              ).map((x) => (
                <li key={x} className="flex gap-2.5">
                  <Check size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden />
                  <span>{x}</span>
                </li>
              ))}
            </ul>
            <p className="mt-5 flex gap-2.5 border-t border-line pt-4 text-sm leading-relaxed text-ink-soft">
              <Lock size={16} className="mt-0.5 shrink-0 text-brass" aria-hidden />
              Your draft stays private until you publish. The words and prices shown here are
              replaced by your own details — they are never published as yours.
            </p>
            <Link href={buildHref} className={`${buttonVariants({ size: "lg" })} mt-6 w-full`}>
              Start building — free to try <ArrowRight size={16} aria-hidden />
            </Link>
          </div>
        </aside>
      </div>

      {/* ---------- Related ---------- */}
      {related.length > 0 && (
        <section className="mt-section">
          <SectionHeading index={suggestions.length > 0 ? "03" : "02"} title="More templates to compare" />
          <div className="mt-8 grid gap-8 sm:grid-cols-2 md:grid-cols-3 md:gap-5 lg:gap-8">
            {related.map((r) => (
              <article key={r.id} className="group">
                <Link href={`/templates/${r.slug}`} className="block" aria-label={`View ${r.name} template details`}>
                  <div className="browser-frame transition duration-300 group-hover:-translate-y-1 group-hover:shadow-[var(--shadow-lift)]">
                    <div className="browser-bar">
                      <span className="browser-dot" aria-hidden />
                      <span className="browser-dot" aria-hidden />
                      <span className="browser-dot" aria-hidden />
                      <span className="browser-url">{r.name}</span>
                    </div>
                    <div className="bg-paper-deep/50 p-3">
                      <SitePreviewThumb template={r} name={sampleBusiness(r.category, r.slug).name} services={sampleServices(r.category, r.slug)} content={demoContent(r)} />
                    </div>
                  </div>
                  <h3 className="display-md mt-4">{r.name}</h3>
                </Link>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Badge>{r.category}</Badge>
                  <Badge tone={r.tier === "PAID" ? "premium" : "active"}>
                    {r.tier === "PAID" ? `Premium · ${rupees(r.pricePaise)} one-time` : "Included"}
                  </Badge>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{r.description}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      <TemplateStickyCta
        name={t.name}
        priceLine={premium
          ? `${rupees(t.pricePaise)} one-time at publish${websitePlan ? ` · first month ${rupees(firstMonthPaise)}` : ""}`
          : `Included with Website plan${websitePlan ? ` · ${rupees(payablePaise(websitePlan.monthlyPaise, settings))}/month` : ""}`}
        buildHref={buildHref}
      />
    </div>
  );
}
