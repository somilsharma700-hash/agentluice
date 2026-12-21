import Link from "next/link";
import { ArrowRight, Check, Globe, MessageCircle, Megaphone, Plus, Search, Share2 } from "lucide-react";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { SitePreviewThumb, demoContent, sampleServices, sampleBusiness } from "@/components/site-preview";
import { BuyerTrust } from "@/components/buyer-trust";
import { PlanCta } from "@/components/plan-cta";
import { displayPlanName } from "@/lib/plan-name";
import { pageMetadata, organizationJsonLd } from "@/lib/seo";
import { JsonLd } from "@/components/json-ld";
export const revalidate = 60;
export const metadata = pageMetadata({
  title: "AgentLuice — Website, WhatsApp, Social Media and Ads for local businesses",
  description: "For salons, restaurants, gyms, clinics and local shops in India. Website from ₹999/month, WhatsApp, social media and ads from one dashboard. Monthly or yearly, cancel anytime.",
  path: "/",
  ogTitle: "AgentLuice — your business online, from ₹999/month",
  ogDescription: "Website, WhatsApp, Social Media and Ads for Indian local businesses, managed from one dashboard.",
});

/* Home — corrected concept-01 (Milestone 2, Slice B):
   1 Hero: product + ₹999 anchor + real template render (Example)
   2 ONE merged services+pricing band: each service appears once,
     with its price, specific inclusions and one buy action
   3 Real template renders (Example-labelled), builder door
   4 How it works (4 steps)
   5 Clear rules + honest contact block, FAQ, final CTA
   Prices/inclusions come from the catalogue/DB (Website ₹999,
   WhatsApp ₹1,499, Social ₹4,999, Ads ₹5,999, Google & AI listing
   (GEO) ₹1,499 /month, yearly = 10x) — never hard-coded here, so the
   page can never disagree with checkout. No fake proof: no invented
   reviews, customers, ratings or results anywhere. Phone order =
   decision order: price and proof before detail. */

const serviceIcon: Record<string, typeof Globe> = {
  website: Globe,
  whatsapp: MessageCircle,
  social: Share2,
  ads: Megaphone,
  geo: Search,
};
const serviceHref: Record<string, string> = {
  website: "/builder",
  whatsapp: "/whatsapp",
  social: "/social-media",
  ads: "/ads",
  geo: "/geo",
};
/* Plain-first naming (B-09): GEO never leads as bare jargon. */
const servicePlain: Record<string, string> = {
  website: "Your website, with call and WhatsApp buttons.",
  whatsapp: "Bookings and enquiries on your WhatsApp number.",
  social: "Instagram and Facebook posts, approved by you.",
  ads: "Local ads on Meta or Google, set up by our team.",
  geo: "Your name, address, phone and services correct on Google and in AI answers.",
};
/* Which catalogue deliverable lines lead each card — the specific,
   countable inclusions a buyer can value (catalog.ts truth, read from
   the DB row; indices only choose order, text is never rewritten). */
const inclusionLead: Record<string, number[]> = {
  website: [0, 4, 2, 3], // 1 website · up to 4 edits · domain · call/WhatsApp buttons
  whatsapp: [1, 2, 0, 4], // catalogue of 20 · up to 10 quick replies · profile · monthly summary
  social: [0, 1, 3, 4], // 12 posts · 4 reels · your approval · monthly summary
  ads: [0, 2, 3, 4], // 1 campaign · up to 4 creatives · weekly check · monthly summary
  geo: [0, 1, 4, 5], // audit · corrections · monthly check · no ranking promised
};
/* Reference order, whatever order the DB returns. */
const planOrder = ["website", "whatsapp", "social", "ads", "geo"];

const steps: [string, string][] = [
  ["Pick one service to start", "Most businesses start with the Website plan. Monthly or yearly — add WhatsApp, posts or ads later, only if you want them."],
  ["Add your details", "Choose a template and add your services, prices and photos."],
  ["Approve everything", "For posts and ads, our team prepares the work and nothing goes live without your approval."],
  ["Share your link, manage in one dashboard", "Your website link goes on your Google profile, Instagram and shop board. Services you have bought show Active; the rest show Upgrade."],
];

const homeFaqs: [string, string][] = [
  ["I already have Instagram. Why do I need a website?", "Instagram shows your photos. A website shows your services, prices, timings and location in one link that anyone can open — including customers who find you on Google and do not use Instagram."],
  ["Can I start with just one service?", "Yes. Buy one plan, it shows Active in your dashboard, and you can add the others whenever you are ready. Nothing is bundled by force."],
  ["What extra costs can come later?", "Only these, and each is shown before you pay: a premium template if you choose one (one-time, at publish), your domain registration fee, ad spend paid to Meta or Google, and WhatsApp message charges where they apply."],
  ["Who owns my domain and website content?", "You do. A domain we register for you is set up in your name, and your business details, photos and prices stay yours."],
  ["What happens if I stop paying?", "Your plan stays active until the end of the period you paid for. Nothing is charged automatically. Renew from your dashboard if you want to continue, or let it end."],
  ["Do you promise more customers or Google ranking?", "No, and you should not trust anyone who does. We promise the work listed in your plan — a live website, set-up WhatsApp, posts and ads delivered on schedule — with prices shown before you pay."],
];

const btnPrimary = "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent px-6 text-body font-semibold text-white transition hover:bg-accent-deep sm:w-auto";
const btnGhost = "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent-soft px-6 text-body font-semibold text-accent-deep transition hover:bg-accent-border sm:w-auto";
const sectionLink = "inline-flex min-h-11 items-center gap-1 text-note font-semibold text-accent-deep hover:underline";
const chip = "inline-flex w-fit max-w-full items-center rounded-full border border-accent-border bg-accent-soft px-3 py-1 text-micro font-bold tracking-[0.08em] text-accent-deep uppercase";
const iconWrap = "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-accent-border bg-accent-soft text-accent-deep";
const card = "rounded-2xl border border-line bg-surface shadow-sm";

function SectionHead({ title, sub, href, linkLabel }: { title: string; sub: string; href?: string; linkLabel?: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
      <div className="max-w-2xl">
        <h2 className="display-lg">{title}</h2>
        <p className="mt-1.5 text-body leading-relaxed text-ink-soft">{sub}</p>
      </div>
      {href && linkLabel && (
        <Link href={href} className={sectionLink}>{linkLabel} <ArrowRight size={14} aria-hidden /></Link>
      )}
    </div>
  );
}

function inclusions(slug: string, deliverables: string): string[] {
  const lines = deliverables.split("\n").map((x) => x.trim()).filter((x) => x && !/^not included/i.test(x));
  const lead = (inclusionLead[slug] ?? [])
    .map((i) => lines[i])
    .filter((x): x is string => Boolean(x));
  const rest = lines.filter((x) => !lead.includes(x));
  return [...lead, ...rest].slice(0, 4);
}

export default async function Home() {
  const [plans, templates] = await Promise.all([
    db.plan.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    db.template.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  const orderedPlans = [...plans].sort(
    (a, b) => planOrder.indexOf(a.slug) - planOrder.indexOf(b.slug),
  );
  const preferred = ["salon-classic", "restaurant-table", "gym-strength"]
    .map((slug) => templates.find((t) => t.slug === slug))
    .filter((t): t is (typeof templates)[number] => Boolean(t));
  const heroTemplate = preferred[0] ?? templates[0] ?? null;
  const strip = [...preferred.slice(1), ...templates.filter((t) => t.id !== heroTemplate?.id && !preferred.some((x) => x.id === t.id))]
    .filter((t, i, a) => a.findIndex((x) => x.category === t.category) === i)
    .slice(0, 3);
  const websitePlan = plans.find((p) => p.slug === "website") ?? plans[0] ?? null;
  const startPrice = websitePlan ? rupees(websitePlan.monthlyPaise) : "₹999";

  return (
    <div className="bg-surface text-ink">
      <JsonLd data={organizationJsonLd()} />

      {/* ---------- 1. Hero: product + price + real proof in 5 seconds ---------- */}
      <section className="pub-hero px-4 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-6xl items-center gap-7 pt-7 pb-9 sm:pt-10 lg:grid-cols-2 lg:gap-12 lg:pb-12">
          <div>
            <p className={chip}>For local businesses in India</p>
            <h1 className="display-xl mt-4">
              Your business online — website, WhatsApp, posts and ads.
            </h1>
            <p className="mt-4 max-w-lg text-body leading-relaxed text-ink-soft">
              For salons, restaurants, gyms, clinics and local shops in India.
              Start with a website from{" "}
              <strong className="font-semibold whitespace-nowrap text-ink">{startPrice}/month</strong>,
              add the rest later — five services, each priced separately, managed
              from one dashboard.
            </p>
            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <Link href="#plans-and-prices" className={btnPrimary}>See plans and prices <ArrowRight size={16} aria-hidden /></Link>
              <Link href="/templates" className={btnGhost}>See website templates</Link>
            </div>
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-note font-medium text-ink-soft">
              {["Monthly or yearly", "Cancel anytime", "Domain in your name", "You approve before anything goes live"].map((x) => (
                <li key={x} className="inline-flex items-center gap-1.5">
                  <Check size={14} aria-hidden className="text-success" />{x}
                </li>
              ))}
            </ul>
          </div>

          {/* Real product, not stock: an actual template render, labelled
              Example, plus how the dashboard reads after purchase — all
              five services, so the count can never contradict the rows. */}
          <div>
            {heroTemplate && (
              <Link href={`/templates/${heroTemplate.slug}`} className="group block">
                <div className={`${card} overflow-hidden p-2.5`}>
                  <SitePreviewThumb priority template={heroTemplate} name={sampleBusiness(heroTemplate.category, heroTemplate.slug).name} services={sampleServices(heroTemplate.category, heroTemplate.slug)} content={demoContent(heroTemplate)} />
                </div>
                <p className="mt-2.5 flex flex-wrap items-center gap-x-2 text-note text-ink-faint">
                  <span className="font-semibold text-ink">Example: {heroTemplate.name} template</span>
                  <span aria-hidden>·</span>
                  <span>{heroTemplate.tier === "PAID" ? `Premium, ${rupees(heroTemplate.pricePaise)} one-time` : "Included with the Website plan"}</span>
                  <span className="font-semibold text-accent-deep">See it full size →</span>
                </p>
              </Link>
            )}
            <div className={`${card} mt-3 px-4 py-3`}>
              <p className="text-note leading-relaxed text-ink-soft">
                <span className="font-semibold text-ink">Example dashboard — 1 of 5 active.</span>{" "}
                After you buy, you always see what you own and what you can add:
              </p>
              <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Example: Website active, other services available as upgrades">
                {orderedPlans.map((p) => (
                  <li key={p.id} className={p.slug === "website"
                    ? "rounded-full bg-success-soft px-2.5 py-1 text-xs font-semibold text-success"
                    : "rounded-full bg-paper px-2.5 py-1 text-xs font-medium text-ink-soft"}>
                    {displayPlanName(p.name)} — {p.slug === "website" ? "Active" : "Upgrade"}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-note">
                <Link href="/site/demo" className="inline-flex min-h-11 items-center font-semibold text-accent-deep hover:underline">See a demo website →</Link>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- 2. Services + pricing, merged: one home per price/action ---------- */}
      <section id="plans-and-prices" className="scroll-mt-24 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl py-10 lg:py-12">
          <SectionHead
            title="Services and prices"
            sub="Five services, each priced separately — start with one, you never have to buy all five. Yearly is 10× the monthly price. Our team does the setup and delivery; you approve before anything goes live."
            href="/plans"
            linkLabel="Full plans and inclusions"
          />
          <ul className="mt-6 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
            {orderedPlans.map((p) => {
              const Icon = serviceIcon[p.slug] ?? Globe;
              const included = inclusions(p.slug, p.deliverables);
              const startHere = p.slug === "website";
              return (
                <li key={p.id} className={`${card} flex h-full flex-col px-4 py-5 ${startHere ? "border-accent-border" : ""}`}>
                  <span className="flex items-center justify-between gap-2">
                    <span className={iconWrap}><Icon size={18} aria-hidden /></span>
                    {startHere && <span className="rounded-full bg-accent px-2 py-0.5 text-micro font-semibold whitespace-nowrap text-white">Start here</span>}
                  </span>
                  <h3 className="mt-3 text-body font-bold">{displayPlanName(p.name)}</h3>
                  <p className="mt-1 text-note leading-snug text-ink-soft">{servicePlain[p.slug] ?? p.tagline}</p>
                  <p className="display-md mt-3 whitespace-nowrap tabular-nums">
                    {rupees(p.monthlyPaise)}<span className="text-note font-medium text-ink-faint">/month</span>
                  </p>
                  {included.length > 0 && (
                    <ul className="mt-3.5 space-y-1.5 text-note leading-snug text-ink-soft">
                      {included.map((x) => (
                        <li key={x} className="flex items-start gap-1.5">
                          <Check size={14} aria-hidden className="mt-0.5 shrink-0 text-success" />
                          <span>{x}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="mt-auto pt-4">
                    <PlanCta
                      checkoutPath={`/checkout?plan=${p.slug}&billing=MONTHLY`}
                      planName={p.name}
                      className={startHere
                        ? "inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-accent px-4 text-note font-semibold text-white transition hover:bg-accent-deep"
                        : "inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-line-strong bg-surface px-4 text-note font-semibold text-ink transition hover:border-accent hover:text-accent-deep"}
                    />
                    <Link
                      href={serviceHref[p.slug] ?? "/plans"}
                      aria-label={`${displayPlanName(p.name)} — see what is included`}
                      className="mt-1 inline-flex min-h-11 w-full items-center justify-center text-note font-semibold text-accent-deep hover:underline"
                    >
                      What is included →
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 flex flex-wrap items-center gap-x-2 text-note leading-relaxed text-ink-faint">
            <span>Extra costs, only where they apply and always shown before payment: domain registration, ad spend paid to Meta or Google, and WhatsApp message charges. Nothing is charged automatically.</span>
            <Link href="/contact" className="inline-flex min-h-11 items-center font-semibold whitespace-nowrap text-accent-deep hover:underline">Talk to us first — no obligation to buy →</Link>
          </p>
        </div>
      </section>

      {/* ---------- 3. Real template renders + the one builder door ---------- */}
      <section className="border-y border-line bg-paper px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl py-10 lg:py-12">
          <SectionHead
            title="Ready-to-use templates"
            sub="Real templates from the library, shown with example business details. Pick one for your trade, add your own services and prices, and publish. Included templates come with the Website plan; premium templates are one-time, paid only when you publish."
            href="/templates"
            linkLabel="View all templates"
          />
          <p className="mt-3 text-note font-medium text-ink-faint md:hidden">Swipe to see more templates →</p>
          <div className="-mx-4 mt-2 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:-mx-6 sm:px-6 md:mx-0 md:mt-5 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0 md:pb-0">
            {strip.map((t) => (
              <article key={t.id} className="w-[82%] shrink-0 snap-start sm:w-[46%] md:w-auto">
                <Link href={`/templates/${t.slug}`} className="group block">
                  <div className={`${card} overflow-hidden p-2.5`}>
                    <SitePreviewThumb template={t} name={sampleBusiness(t.category, t.slug).name} services={sampleServices(t.category, t.slug)} content={demoContent(t)} />
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-note">
                    <span className="font-bold">Example: {t.name}</span>
                    <span className={t.tier === "PAID" ? "rounded-full bg-warn-soft px-2.5 py-0.5 text-xs font-semibold text-warn" : "rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-accent-deep"}>
                      {t.tier === "PAID" ? `Premium · ${rupees(t.pricePaise)} one-time` : "Included with Website plan"}
                    </span>
                    <span className="text-ink-faint">{t.category}</span>
                  </div>
                </Link>
              </article>
            ))}
          </div>
          <div className="mt-6 grid items-center gap-5 rounded-2xl bg-accent-deep px-6 py-7 text-white sm:px-8 lg:grid-cols-[1.3fr_1fr]">
            <div>
              <p className="inline-flex w-fit max-w-full items-center rounded-full border border-white/30 bg-white/10 px-3 py-1 text-micro font-bold tracking-[0.08em] text-white uppercase">Website builder</p>
              <h3 className="display-md mt-3">Build it yourself, review it, then publish</h3>
              <p className="mt-2 max-w-xl text-body leading-relaxed text-accent-soft">
                Start from a designed template for your trade, add your services,
                prices and photos, then review the draft before it goes live.
                A chat tool can write words for you — it cannot publish your site,
                set up your domain and WhatsApp, or deliver your posts every month.
                That is the work this plan covers.
              </p>
            </div>
            <div className="lg:justify-self-end">
              <Link href="/builder" className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-surface px-6 text-body font-semibold text-accent-deep transition hover:bg-accent-soft sm:w-auto">Try the website builder <ArrowRight size={16} aria-hidden /></Link>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- 4. How it works: 4 steps in one row card ---------- */}
      <section className="px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl py-10 lg:py-12">
          <div className="text-center">
            <h2 className="display-lg">How it works</h2>
            <p className="mx-auto mt-1.5 max-w-xl text-body leading-relaxed text-ink-soft">
              You approve everything before it goes live — your website, your posts, your ads.
            </p>
          </div>
          <ol className="mt-6 grid divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-sm sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
            {steps.map(([t, b], i) => (
              <li key={t} className="px-5 py-5 lg:text-center">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-body font-bold text-white lg:mx-auto">{i + 1}</span>
                <h3 className="mt-3 text-body font-bold">{t}</h3>
                <p className="mt-1 text-note leading-relaxed text-ink-soft">{b}</p>
              </li>
            ))}
          </ol>
          <p className="mt-2 text-center">
            <Link href="/how-it-works" className={sectionLink}>Full walkthrough <ArrowRight size={14} aria-hidden /></Link>
          </p>
        </div>
      </section>

      {/* ---------- 5a. Clear rules + honest contact door (before FAQ) ---------- */}
      <section className="border-y border-line bg-paper px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl py-10 lg:py-12">
          <SectionHead
            title="Clear rules, before you pay"
            sub="We are a new company, so we will not show you invented reviews or customer numbers. Judge us by the templates above, the prices on this page, and these rules."
          />
          <ul className="mt-6 grid gap-3.5 text-body sm:grid-cols-2">
            {[
              ["Your domain stays yours", "Registered in your name. You can take it with you if you leave."],
              ["Prices before payment", "Plan price, yearly price and every extra cost are shown before you confirm an order."],
              ["You approve before anything goes live", "Website content, social posts and ads wait for your approval."],
              ["No automatic charges", "Nothing is charged on its own. Renewal happens only when you choose it in your dashboard."],
            ].map(([t, b]) => (
              <li key={t} className={`${card} flex gap-3 p-5`}>
                <Check size={16} aria-hidden className="mt-0.5 shrink-0 text-success" />
                <span>
                  <strong className="block font-bold">{t}</strong>
                  <span className="mt-0.5 block leading-relaxed text-ink-soft">{b}</span>
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-5"><BuyerTrust /></div>
        </div>
      </section>

      {/* ---------- 5b. FAQ ---------- */}
      <section className="px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl py-10 lg:py-12">
          <SectionHead
            title="Common questions"
            sub="The questions business owners ask us first, answered plainly."
            href="/faq"
            linkLabel="All questions"
          />
          <div className="mt-5 grid items-start gap-3 md:grid-cols-2">
            {homeFaqs.map(([q, a]) => (
              <details key={q} className="group rounded-2xl border border-line bg-surface px-5">
                <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-4 py-3.5 text-body font-semibold">
                  {q}
                  <Plus size={16} aria-hidden className="shrink-0 text-accent-deep transition-transform group-open:rotate-45" />
                </summary>
                <p className="pb-5 text-body leading-relaxed text-ink-soft">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- 5c. Final CTA: one buy door, one enquiry door ---------- */}
      <section className="px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl pb-12 lg:pb-16">
          <div className="rounded-2xl border border-accent-border bg-accent-soft px-6 py-10 text-center sm:px-10 lg:py-12">
            <h2 className="display-lg mx-auto max-w-2xl">
              Start with your website. Add WhatsApp, posts and ads when you are ready.
            </h2>
            <p className="mx-auto mt-2.5 max-w-xl text-body leading-relaxed text-ink-soft">
              Monthly or yearly, priced in the services list above.
              Purchased services show Active in your dashboard — one dashboard for everything.
            </p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/plans" className={btnPrimary}>See full plans and inclusions <ArrowRight size={16} aria-hidden /></Link>
              <Link href="/contact" className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-surface px-6 text-body font-semibold text-accent-deep transition hover:bg-accent-border sm:w-auto">Send an enquiry</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
