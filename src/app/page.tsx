import Link from "next/link";
import { ArrowRight, Check, Globe, MessageCircle, Megaphone, Plus, Search, Share2 } from "lucide-react";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { SitePreviewThumb, demoContent, sampleServices, sampleBusiness } from "@/components/site-preview";
import { BuyerTrust } from "@/components/buyer-trust";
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

/* Home — arranged like the reference photo (placement/density only),
   in AgentLuice's own blue/white (#2563eb family):
   1 Hero (copy left, real template preview right)
   2 One horizontal band card, 5 services divided
   3 Complete solutions (text left, checklist card right)
   4 Plans & Pricing (centred, 5 compact price cards)
   5 Ready-to-use templates row
   6 Builder band (deep blue)
   7 How it works (4 steps in one row card)
   8 Clear rules + contact, FAQ, final CTA
   Prices come from the catalogue/DB (Website ₹999, WhatsApp ₹1,499,
   Social ₹4,999, Ads ₹5,999, GEO ₹1,499 /month, yearly = 10x) — never
   hard-coded here, so the page can never disagree with checkout.
   No fake proof: no invented reviews, customers or results anywhere. */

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
const servicePlain: Record<string, string> = {
  website: "Your website, with call and WhatsApp buttons.",
  whatsapp: "Bookings and enquiries on your WhatsApp number.",
  social: "Instagram and Facebook posts, approved by you.",
  ads: "Local ads on Meta or Google, set up by our team.",
  geo: "Correct details for search and AI tools.",
};
/* Reference order, whatever order the DB returns. */
const planOrder = ["website", "whatsapp", "social", "ads", "geo"];

/* Checklist rows reuse the plain service copy above — no new claims. */
const solutions: [string, string][] = [
  ["Build your presence", servicePlain.website],
  ["Generate leads", servicePlain.whatsapp],
  ["Automate communication", "WhatsApp Business profile setup on your number."],
  ["Run growth campaigns", servicePlain.ads],
  ["Get found with GEO / AI", servicePlain.geo],
];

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

const btnPrimary = "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#2563eb] px-6 text-[15px] font-semibold text-white transition hover:bg-[#1d4ed8] sm:w-auto";
const btnGhost = "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#eff6ff] px-6 text-[15px] font-semibold text-[#2563eb] transition hover:bg-[#dbeafe] sm:w-auto";
const sectionLink = "inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-[#2563eb] hover:underline";
/* Chip hugs its text — pub-chip alone is a block and stretched full-width. */
const chip = "inline-flex w-fit max-w-full items-center rounded-full border border-[#bfdbfe] bg-[#eff6ff] px-3 py-1 text-[11px] font-bold tracking-[0.08em] text-[#2563eb] uppercase";
const iconWrap = "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#bfdbfe] bg-[#eff6ff] text-[#2563eb]";

function SectionHead({ title, sub, href, linkLabel }: { title: string; sub: string; href?: string; linkLabel?: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-2">
      <div className="max-w-2xl">
        <h2 className="text-[24px] leading-tight font-bold tracking-tight sm:text-[28px]">{title}</h2>
        <p className="mt-1.5 text-[15px] leading-relaxed text-[#475569]">{sub}</p>
      </div>
      {href && linkLabel && (
        <Link href={href} className={sectionLink}>{linkLabel} <ArrowRight size={14} aria-hidden /></Link>
      )}
    </div>
  );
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
    <div className="bg-white text-[#0b1220]">
      <JsonLd data={organizationJsonLd()} />

      {/* ---------- 1. Hero: eyebrow + headline + sub + 2 CTAs | preview card ---------- */}
      <section className="pub-hero px-4 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-6xl items-center gap-7 pt-7 pb-9 sm:pt-10 lg:grid-cols-2 lg:gap-12 lg:pb-12">
          <div>
            <p className={chip}>For local businesses in India</p>
            <h1 className="mt-4 text-[34px] leading-[1.12] font-bold tracking-[-1.2px] sm:text-[48px] sm:leading-[1.06]">
              Your business online — website, WhatsApp, posts and ads.
            </h1>
            <p className="mt-4 max-w-lg text-[16px] leading-relaxed text-[#475569]">
              For salons, restaurants, gyms, clinics and local shops in India.
              Start with a website from{" "}
              <strong className="font-semibold whitespace-nowrap text-[#0b1220]">{startPrice}/month</strong>,
              add the rest later from one dashboard.
            </p>
            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <Link href="/plans" className={btnPrimary}>See plans and prices <ArrowRight size={17} aria-hidden /></Link>
              <Link href="/templates" className={btnGhost}>See website templates</Link>
            </div>
            <p className="mt-1.5 text-sm"><Link href="/site/demo" className="inline-flex min-h-11 items-center font-semibold text-[#2563eb] hover:underline">See a demo website →</Link></p>
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] font-medium text-[#475569]">
              {["Monthly or yearly", "Cancel anytime", "Domain in your name"].map((x) => (
                <li key={x} className="inline-flex items-center gap-1.5">
                  <Check size={14} aria-hidden className="text-[#2563eb]" />{x}
                </li>
              ))}
            </ul>
          </div>

          {/* Real product, not stock: an actual template + how the
              dashboard reads after purchase (labelled as an example). */}
          <div>
            {heroTemplate && (
              <Link href={`/templates/${heroTemplate.slug}`} className="group block">
                <div className="pub-card pub-card-hover overflow-hidden p-2.5">
                  <SitePreviewThumb priority template={heroTemplate} name={sampleBusiness(heroTemplate.category, heroTemplate.slug).name} services={sampleServices(heroTemplate.category, heroTemplate.slug)} content={demoContent(heroTemplate)} />
                </div>
                <p className="mt-2.5 flex flex-wrap items-center gap-x-2 text-[13px] text-[#64748b]">
                  <span className="font-semibold text-[#0b1220]">Example: {heroTemplate.name} template</span>
                  <span>·</span>
                  <span>{heroTemplate.tier === "PAID" ? `Premium, ${rupees(heroTemplate.pricePaise)} one-time` : "Included with the Website plan"}</span>
                  <span className="font-semibold text-[#2563eb]">See it full size →</span>
                </p>
              </Link>
            )}
            <p className="pub-card mt-3 px-4 py-3 text-sm leading-relaxed text-[#475569]">
              After you buy, your dashboard is simple:{" "}
              <strong className="font-semibold text-[#2563eb]">Website — Active</strong>,{" "}
              <strong className="font-semibold text-[#2563eb]">WhatsApp — Upgrade</strong>.
              You always see what you own and what you can add.
            </p>
          </div>
        </div>
      </section>

      {/* ---------- 2. One band card, 5 services divided ---------- */}
      <section className="px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl pb-10 lg:pb-12">
          <h2 className="sr-only">What you can buy</h2>
          <ul className="grid divide-y divide-[#e2e8f0] overflow-hidden rounded-3xl border border-[#dbeafe] bg-white shadow-[0_18px_44px_-24px_rgba(37,99,235,0.35)] lg:grid-cols-5 lg:divide-x lg:divide-y-0">
            {orderedPlans.map((p) => {
              const Icon = serviceIcon[p.slug] ?? Globe;
              return (
                <li key={p.id}>
                  <Link
                    href={serviceHref[p.slug] ?? "/plans"}
                    aria-label={`${p.name} — see what is included`}
                    className="flex min-h-11 items-center gap-3.5 px-5 py-4 transition hover:bg-[#f8fafc] lg:h-full lg:flex-col lg:items-center lg:gap-2 lg:px-4 lg:py-6 lg:text-center"
                  >
                    <span className={iconWrap}><Icon size={19} aria-hidden /></span>
                    <span className="min-w-0 flex-1 lg:flex-none">
                      <span className="flex flex-wrap items-center gap-2 lg:justify-center">
                        <span className="font-bold">{p.name}</span>
                        {p.slug === "website" && <span className="rounded-full bg-[#2563eb] px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap text-white">Start here</span>}
                      </span>
                      <span className="mt-0.5 block text-[13px] leading-snug text-[#475569]">{servicePlain[p.slug] ?? p.tagline}</span>
                    </span>
                    <span className="shrink-0 text-right lg:mt-auto lg:pt-1 lg:text-center">
                      <span className="block text-[15px] font-bold whitespace-nowrap text-[#2563eb] tabular-nums">{rupees(p.monthlyPaise)}<span className="text-xs font-medium text-[#64748b]">/month</span></span>
                      <span className="block text-[11px] whitespace-nowrap text-[#64748b]">or {rupees(p.yearlyPaise)}/year</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 flex flex-wrap items-center gap-x-2 text-[13px] leading-relaxed text-[#64748b]">
            <span>Five services, each priced separately. Start with one — you never have to buy all five. Extra costs, only where they apply and always shown before payment: domain registration, ad spend paid to Meta or Google, and WhatsApp message charges.</span>
            <Link href="/contact" className="inline-flex min-h-11 items-center font-semibold whitespace-nowrap text-[#2563eb] hover:underline">Talk to us first — no obligation to buy →</Link>
          </p>
        </div>
      </section>

      {/* ---------- 3. Complete solutions: text left, checklist card right ---------- */}
      <section className="border-y border-[#eef2f7] bg-[#f8fafc] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-6xl items-center gap-7 py-10 lg:grid-cols-2 lg:gap-12 lg:py-12">
          <div>
            <p className={chip}>Everything you need</p>
            <h2 className="mt-3.5 text-[26px] leading-tight font-bold tracking-tight sm:text-[32px]">
              Complete digital growth solutions
            </h2>
            <p className="mt-2.5 max-w-lg text-[15px] leading-relaxed text-[#475569]">
              Website, WhatsApp, social media, ads and GEO / AI — each priced
              separately, managed from one dashboard. Start with one service
              and add the rest later, only if you want them.
            </p>
            <p className="mt-3">
              <Link href="/plans" className={sectionLink}>View all services <ArrowRight size={14} aria-hidden /></Link>
            </p>
          </div>
          <ul className="divide-y divide-[#eef2f7] overflow-hidden rounded-3xl border border-[#dbeafe] bg-white shadow-[0_18px_44px_-24px_rgba(37,99,235,0.30)]">
            {solutions.map(([t, b]) => (
              <li key={t} className="flex items-start gap-3 px-5 py-3.5">
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2563eb] text-white">
                  <Check size={12} aria-hidden />
                </span>
                <span className="min-w-0">
                  <strong className="block text-[15px] font-bold">{t}</strong>
                  <span className="block text-[13px] leading-snug text-[#64748b]">{b}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------- 4. Plans & Pricing: centred, 5 compact cards ---------- */}
      <section className="px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl py-10 lg:py-12">
          <div className="text-center">
            <h2 className="text-[26px] leading-tight font-bold tracking-tight sm:text-[32px]">Plans &amp; Pricing</h2>
            <p className="mx-auto mt-2 max-w-xl text-[15px] leading-relaxed text-[#475569]">
              Choose the services you need. Simple, transparent and flexible —
              full inclusions are on the plans page.
            </p>
            <p className="mt-4">
              <Link
                href="/plans"
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#bfdbfe] bg-[#eff6ff] px-4 text-sm font-semibold text-[#2563eb] transition hover:bg-[#dbeafe]"
              >
                Monthly <span aria-hidden className="text-[#93c5fd]">·</span> Yearly (10× monthly) <ArrowRight size={14} aria-hidden />
              </Link>
            </p>
          </div>
          <ul className="mt-7 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
            {orderedPlans.map((p) => {
              const Icon = serviceIcon[p.slug] ?? Globe;
              const included = p.deliverables.split("\n").map((x) => x.trim()).filter((x) => x && !/^not included/i.test(x)).slice(0, 3);
              return (
                <li key={p.id} className="pub-card pub-card-hover flex h-full flex-col px-4 py-5">
                  <span className="flex items-center justify-between gap-2">
                    <span className={iconWrap}><Icon size={18} aria-hidden /></span>
                    {p.slug === "website" && <span className="rounded-full bg-[#2563eb] px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap text-white">Start here</span>}
                  </span>
                  <h3 className="mt-3 font-bold">{p.name}</h3>
                  <p className="mt-1 text-[22px] leading-none font-bold whitespace-nowrap tabular-nums">
                    {rupees(p.monthlyPaise)}<span className="text-[13px] font-medium text-[#64748b]">/month</span>
                  </p>
                  <p className="mt-1 text-xs whitespace-nowrap text-[#64748b]">or {rupees(p.yearlyPaise)}/year</p>
                  {included.length > 0 && (
                    <ul className="mt-3.5 space-y-1.5 text-[13px] leading-snug text-[#475569]">
                      {included.map((x) => (
                        <li key={x} className="flex items-start gap-1.5">
                          <Check size={13} aria-hidden className="mt-0.5 shrink-0 text-[#2563eb]" />
                          <span>{x}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="mt-auto pt-4">
                    <Link
                      href={`/checkout?plan=${p.slug}&billing=MONTHLY`}
                      aria-label={`Get started with ${p.name}`}
                      className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-[#2563eb] px-4 text-sm font-semibold text-white transition hover:bg-[#1d4ed8]"
                    >
                      Get started <ArrowRight size={15} aria-hidden />
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-3.5 text-center text-[13px] text-[#64748b]">
            Yearly is 10× the monthly price.{" "}
            <Link href="/plans" className="inline-flex min-h-11 items-center font-semibold text-[#2563eb] hover:underline">Full plans and inclusions →</Link>
          </p>
        </div>
      </section>

      {/* ---------- 5. Ready-to-use templates row ---------- */}
      <section className="border-y border-[#eef2f7] bg-[#f8fafc] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl py-10 lg:py-12">
          <SectionHead
            title="Ready-to-use templates"
            sub="Pick a template for your trade, add your own services and prices, and publish. Included templates come with the Website plan; premium templates are one-time, paid only when you publish."
            href="/templates"
            linkLabel="View all templates"
          />
          <p className="mt-3 text-[13px] font-medium text-[#64748b] md:hidden">Swipe to see more templates →</p>
          <div className="-mx-4 mt-2 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:-mx-6 sm:px-6 md:mx-0 md:mt-5 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0 md:pb-0">
            {strip.map((t) => (
              <article key={t.id} className="w-[82%] shrink-0 snap-start sm:w-[46%] md:w-auto">
                <Link href={`/templates/${t.slug}`} className="group block">
                  <div className="pub-card pub-card-hover overflow-hidden p-2.5">
                    <SitePreviewThumb template={t} name={sampleBusiness(t.category, t.slug).name} services={sampleServices(t.category, t.slug)} content={demoContent(t)} />
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                    <span className="font-bold">{t.name}</span>
                    <span className={t.tier === "PAID" ? "rounded-full bg-[#fef3c7] px-2.5 py-0.5 text-xs font-semibold text-[#92400e]" : "rounded-full bg-[#eff6ff] px-2.5 py-0.5 text-xs font-semibold text-[#2563eb]"}>
                      {t.tier === "PAID" ? `Premium · ${rupees(t.pricePaise)} one-time` : "Included with Website plan"}
                    </span>
                    <span className="text-[#64748b]">{t.category}</span>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- 6. Builder band (deep blue, own colour) ---------- */}
      <section className="px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl py-10 lg:py-12">
          <div className="grid items-center gap-6 rounded-3xl bg-gradient-to-br from-[#172554] via-[#1e3a8a] to-[#2563eb] px-6 py-8 text-white shadow-[0_24px_48px_-24px_rgba(30,58,138,0.55)] sm:px-10 lg:grid-cols-[1.3fr_1fr] lg:py-10">
            <div>
              <p className="inline-flex w-fit max-w-full items-center rounded-full border border-white/30 bg-white/10 px-3 py-1 text-[11px] font-bold tracking-[0.08em] text-white uppercase">Website builder</p>
              <h2 className="mt-3.5 text-[24px] leading-tight font-bold tracking-tight sm:text-[28px]">Build your website with the AgentLuice builder</h2>
              <p className="mt-2.5 max-w-xl text-[15px] leading-relaxed text-[#dbeafe]">Pick a template, add your details, publish. Start from a designed template for your trade, add your services, prices and photos, then review the draft before it goes live. Included templates come with the Website plan; premium templates are one-time, paid only when you publish.</p>
            </div>
            <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col lg:items-stretch">
              <Link href="/builder" className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-white px-6 text-[15px] font-semibold text-[#1d4ed8] transition hover:bg-[#dbeafe] sm:w-auto lg:w-full">Try the website builder <ArrowRight size={17} aria-hidden /></Link>
              <Link href="/templates" className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-white/40 px-6 text-[15px] font-semibold text-white transition hover:bg-white/10 sm:w-auto lg:w-full">See website templates</Link>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- 7. How it works: 4 steps in one row card ---------- */}
      <section className="px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl pb-10 lg:pb-12">
          <div className="text-center">
            <h2 className="text-[24px] leading-tight font-bold tracking-tight sm:text-[28px]">How it works</h2>
            <p className="mx-auto mt-1.5 max-w-xl text-[15px] leading-relaxed text-[#475569]">
              You approve everything before it goes live — your website, your posts, your ads.
            </p>
          </div>
          <ol className="mt-6 grid divide-y divide-[#e2e8f0] overflow-hidden rounded-3xl border border-[#dbeafe] bg-white shadow-[0_18px_44px_-24px_rgba(37,99,235,0.30)] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
            {steps.map(([t, b], i) => (
              <li key={t} className="px-5 py-5 lg:text-center">
                <span className="pub-step-num lg:mx-auto">{i + 1}</span>
                <h3 className="mt-3 font-bold">{t}</h3>
                <p className="mt-1 text-sm leading-relaxed text-[#475569]">{b}</p>
              </li>
            ))}
          </ol>
          <p className="mt-2 text-center">
            <Link href="/how-it-works" className={sectionLink}>Full walkthrough <ArrowRight size={14} aria-hidden /></Link>
          </p>
        </div>
      </section>

      {/* ---------- 8a. Trust: honest commitments, real contact ---------- */}
      <section className="border-y border-[#eef2f7] bg-[#f8fafc] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl py-10 lg:py-12">
          <SectionHead
            title="Clear rules, before you pay"
            sub="We are a new company, so we will not show you invented reviews or customer numbers. Judge us by the templates above, the prices on this page, and these rules."
          />
          <ul className="mt-6 grid gap-3.5 text-[15px] sm:grid-cols-2">
            {[
              ["Your domain stays yours", "Registered in your name. You can take it with you if you leave."],
              ["Prices before payment", "Plan price, yearly price and every extra cost are shown before you confirm an order."],
              ["You approve before anything goes live", "Website content, social posts and ads wait for your approval."],
              ["No automatic charges", "Nothing is charged on its own. Renewal happens only when you choose it in your dashboard."],
            ].map(([t, b]) => (
              <li key={t} className="pub-card pub-card-hover flex gap-3 p-5">
                <Check size={18} aria-hidden className="mt-0.5 shrink-0 text-[#2563eb]" />
                <span>
                  <strong className="block font-bold">{t}</strong>
                  <span className="mt-0.5 block leading-relaxed text-[#475569]">{b}</span>
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-5"><BuyerTrust /></div>
        </div>
      </section>

      {/* ---------- 8b. FAQ ---------- */}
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
              <details key={q} className="pub-faq group">
                <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-4 py-3.5 font-semibold">
                  {q}
                  <Plus size={17} aria-hidden className="shrink-0 text-[#2563eb] transition-transform group-open:rotate-45" />
                </summary>
                <p className="pb-5 text-[15px] leading-relaxed text-[#475569]">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- 8c. Final CTA ---------- */}
      <section className="px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl pb-12 lg:pb-16">
          <div className="pub-band px-6 py-10 text-center sm:px-10 lg:py-12">
            <h2 className="mx-auto max-w-2xl text-[24px] leading-tight font-bold tracking-tight sm:text-[28px]">
              Start with your website. Add WhatsApp, posts and ads when you are ready.
            </h2>
            <p className="mx-auto mt-2.5 max-w-xl text-[15px] leading-relaxed text-[#475569]">
              Website plan from {startPrice}/month, monthly or yearly.
              Purchased services show Active in your dashboard — one dashboard for everything.
            </p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/plans" className={btnPrimary}>See plans and prices <ArrowRight size={17} aria-hidden /></Link>
              <Link href="/templates" className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-white px-6 text-[15px] font-semibold text-[#2563eb] transition hover:bg-[#dbeafe] sm:w-auto">See website templates</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
