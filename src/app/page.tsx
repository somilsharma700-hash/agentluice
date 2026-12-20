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

/* Home — B Minimal SaaS (white/blue, Inter). Section order follows the
   questions a first-time Indian business owner actually asks:
   1 What is this, for whom, what price? (hero)
   2 What can I buy and what does each cost? (services + prices)
   3 What will my website look like? (real templates)
   4 What do I have to do? (how it works)
   5 Can I trust this / what if I stop? (commitments + FAQ)
   Compact: services+prices+inclusions are ONE list (no duplicate
   plans grid); templates swipe sideways on phones.
   No fake proof: no invented reviews, customers or results anywhere. */

const serviceIcon: Record<string, typeof Globe> = {
  website: Globe,
  whatsapp: MessageCircle,
  social: Share2,
  ads: Megaphone,
  geo: Search,
};
/* Plain words first; the plan name from the catalogue stays visible. */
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

function SectionHead({ title, sub, href, linkLabel }: { title: string; sub: string; href?: string; linkLabel?: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="max-w-2xl">
        <h2 className="text-[26px] leading-tight font-bold tracking-tight sm:text-3xl">{title}</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-[#475569]">{sub}</p>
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

      {/* ---------- 1. Hero: what, for whom, price, next step ---------- */}
      <section className="pub-hero px-4 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-6xl items-center gap-8 pt-8 pb-12 sm:pt-14 lg:grid-cols-2 lg:gap-14 lg:pb-20">
          <div>
            <p className="pub-chip mb-5">For local businesses in India</p>
            <h1 className="text-[34px] leading-[1.12] font-bold tracking-[-1.2px] sm:text-[54px] sm:leading-[1.06]">
              Your business online — website, WhatsApp, posts and ads.
            </h1>
            <p className="mt-5 max-w-lg text-[17px] leading-relaxed text-[#475569]">
              For salons, restaurants, gyms, clinics and local shops in India.
              Start with a website from{" "}
              <strong className="font-semibold whitespace-nowrap text-[#0b1220]">{startPrice}/month</strong>,
              add the rest later from one dashboard.
            </p>
            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <Link href="/plans" className={btnPrimary}>See plans and prices <ArrowRight size={17} aria-hidden /></Link>
              <Link href="/templates" className={btnGhost}>See website templates</Link>
            </div>
            <p className="mt-3 text-sm"><Link href="/site/demo" className="inline-flex min-h-11 items-center font-semibold text-[#2563eb] hover:underline">See a demo website →</Link></p>
            <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[13px] font-medium text-[#475569]">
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
                <p className="mt-3 flex flex-wrap items-center gap-x-2 text-[13px] text-[#64748b]">
                  <span className="font-semibold text-[#0b1220]">Example: {heroTemplate.name} template</span>
                  <span>·</span>
                  <span>{heroTemplate.tier === "PAID" ? `Premium, ${rupees(heroTemplate.pricePaise)} one-time` : "Included with the Website plan"}</span>
                  <span className="font-semibold text-[#2563eb]">See it full size →</span>
                </p>
              </Link>
            )}
            <p className="pub-card mt-4 px-4 py-3.5 text-sm leading-relaxed text-[#475569]">
              After you buy, your dashboard is simple:{" "}
              <strong className="font-semibold text-[#2563eb]">Website — Active</strong>,{" "}
              <strong className="font-semibold text-[#2563eb]">WhatsApp — Upgrade</strong>.
              You always see what you own and what you can add.
            </p>
          </div>
        </div>
      </section>

      {/* ---------- 2. What you can buy, with every price ---------- */}
      <section className="border-y border-[#eef2f7] bg-[#f8fafc] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl py-12 lg:py-16">
          <SectionHead
            title="What you can buy"
            sub="Five services, each priced separately. Start with one — you never have to buy all five."
            href="/plans"
            linkLabel="Full plans and inclusions"
          />
          <ul className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {plans.map((p) => {
              const Icon = serviceIcon[p.slug] ?? Globe;
              const included = p.deliverables.split("\n").map((x) => x.trim()).filter((x) => x && !/^not included/i.test(x)).slice(0, 1);
              return (
                <li key={p.id}>
                  <Link href={serviceHref[p.slug] ?? "/plans"} aria-label={`${p.name} — see what is included`} className="pub-card pub-card-hover flex h-full min-h-11 flex-col gap-3 px-5 py-5">
                    <span className="pub-icon">
                      <Icon size={19} aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-bold">{p.name}</span>
                        {p.slug === "website" && <span className="rounded-full bg-[#2563eb] px-2 py-0.5 text-[11px] font-semibold text-white">Start here</span>}
                      </span>
                      <span className="block text-sm leading-relaxed text-[#475569]">{servicePlain[p.slug] ?? p.tagline}</span>
                      {included.length > 0 && (
                        <span className="mt-1 flex items-start gap-1.5 text-[13px] leading-relaxed text-[#64748b]">
                          <Check size={13} aria-hidden className="mt-1 shrink-0 text-[#2563eb]" />
                          <span>{included[0]}</span>
                        </span>
                      )}
                    </span>
                    <span className="mt-auto border-t border-[#eef2f7] pt-3">
                      <span className="block text-lg font-bold whitespace-nowrap tabular-nums">{rupees(p.monthlyPaise)}<span className="text-sm font-medium text-[#64748b]">/month</span></span>
                      <span className="flex items-center justify-between gap-2 text-xs whitespace-nowrap text-[#64748b]">or {rupees(p.yearlyPaise)}/year <ArrowRight size={15} aria-hidden className="shrink-0 text-[#2563eb]" /></span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-[13px] leading-relaxed text-[#64748b]">
            Extra costs, only where they apply and always shown before payment: domain registration,
            ad spend paid to Meta or Google, and WhatsApp message charges.
          </p>
          <p className="mt-3 text-sm text-[#475569]">
            Not sure where to start?{" "}
            <Link href="/contact" className="inline-flex min-h-11 items-center font-semibold text-[#2563eb] hover:underline">Talk to us first — no obligation to buy →</Link>
          </p>
        </div>
      </section>

      {/* ---------- Builder band (solutions split) ---------- */}
      <section className="px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl py-12 lg:py-16">
          <div className="pub-band grid items-center gap-6 px-6 py-8 sm:px-10 lg:grid-cols-[1.3fr_1fr] lg:py-11">
            <div>
              <p className="pub-chip mb-4">Website builder</p>
              <h2 className="text-[26px] leading-tight font-bold tracking-tight sm:text-3xl">Pick a template, add your details, publish.</h2>
              <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[#475569]">Start from a designed template for your trade, add your services, prices and photos, then review the draft before it goes live. Included templates come with the Website plan; premium templates are one-time, paid only when you publish.</p>
            </div>
            <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col lg:items-stretch">
              <Link href="/builder" className={btnPrimary}>Try the website builder <ArrowRight size={17} aria-hidden /></Link>
              <Link href="/templates" className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-white px-6 text-[15px] font-semibold text-[#2563eb] transition hover:bg-[#dbeafe] sm:w-auto lg:w-full">See website templates</Link>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- 3. Templates: what your website will look like ---------- */}
      <section className="px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl py-12 lg:py-16">
          <SectionHead
            title="See the website you will get"
            sub="Pick a template for your trade, add your own services and prices, and publish. Included templates come with the Website plan; premium templates are one-time, paid only when you publish."
            href="/templates"
            linkLabel="All templates"
          />
          <p className="mt-4 text-[13px] font-medium text-[#64748b] md:hidden">Swipe to see more templates →</p>
          <div className="-mx-4 mt-3 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:-mx-6 sm:px-6 md:mt-6 md:mx-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-0 md:pb-0">
            {strip.map((t) => (
              <article key={t.id} className="w-[82%] shrink-0 snap-start sm:w-[46%] md:w-auto">
                <Link href={`/templates/${t.slug}`} className="group block">
                  <div className="pub-card pub-card-hover overflow-hidden p-2.5">
                    <SitePreviewThumb template={t} name={sampleBusiness(t.category, t.slug).name} services={sampleServices(t.category, t.slug)} content={demoContent(t)} />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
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

      {/* ---------- 4. How it works: what the owner has to do ---------- */}
      <section className="border-y border-[#eef2f7] bg-[#f8fafc] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl py-12 lg:py-16">
          <SectionHead
            title="How it works"
            sub="You approve everything before it goes live — your website, your posts, your ads."
            href="/how-it-works"
            linkLabel="Full walkthrough"
          />
          <ol className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(([t, b], i) => (
              <li key={t} className="pub-card pub-card-hover p-5">
                <span className="pub-step-num">{i + 1}</span>
                <h3 className="mt-4 font-bold">{t}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">{b}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- 5. Trust: honest commitments, real contact ---------- */}
      <section className="px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl py-12 lg:py-16">
          <SectionHead
            title="Clear rules, before you pay"
            sub="We are a new company, so we will not show you invented reviews or customer numbers. Judge us by the templates above, the prices on this page, and these rules."
          />
          <ul className="mt-7 grid gap-4 text-[15px] sm:grid-cols-2">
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
          <div className="mt-6"><BuyerTrust /></div>
        </div>
      </section>

      {/* ---------- FAQ ---------- */}
      <section className="border-y border-[#eef2f7] bg-[#f8fafc] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl py-12 lg:py-16">
          <SectionHead
            title="Common questions"
            sub="The questions business owners ask us first, answered plainly."
            href="/faq"
            linkLabel="All questions"
          />
          <div className="mt-6 grid items-start gap-3 md:grid-cols-2">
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

      {/* ---------- Final CTA ---------- */}
      <section className="px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl pt-2 pb-14 lg:pb-20">
          <div className="pub-band px-6 py-11 text-center sm:px-10 lg:py-14">
            <h2 className="mx-auto max-w-2xl text-[26px] leading-tight font-bold tracking-tight sm:text-3xl">
              Start with your website. Add WhatsApp, posts and ads when you are ready.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-[15px] leading-relaxed text-[#475569]">
              Website plan from {startPrice}/month, monthly or yearly.
              Purchased services show Active in your dashboard — one dashboard for everything.
            </p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/plans" className={btnPrimary}>See plans and prices <ArrowRight size={17} aria-hidden /></Link>
              <Link href="/templates" className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-white px-6 text-[15px] font-semibold text-[#2563eb] transition hover:bg-[#dbeafe] sm:w-auto">See website templates</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
