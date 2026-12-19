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
  title: "Agent Louis — Website, WhatsApp, social media and ads for local businesses",
  description: "For salons, restaurants, gyms, clinics and local shops in India. Website from ₹999/month, WhatsApp, social media and ads from one dashboard. Monthly or yearly, cancel anytime.",
  path: "/",
  ogTitle: "Agent Louis — your business online, from ₹999/month",
  ogDescription: "Website, WhatsApp, social media and ads for Indian local businesses, managed from one dashboard.",
});

/* Home — B Minimal SaaS (white/blue, Inter). Section order follows the
   questions a first-time Indian business owner actually asks:
   1 What is this, for whom, what price? (hero)
   2 What can I buy and what does each cost? (services + prices)
   3 What will my website look like? (real templates)
   4 What do I have to do? (how it works)
   5 What exactly is included? (plans with deliverables)
   6 Can I trust this / what if I stop? (commitments + FAQ)
   No fake proof: no invented reviews, customers or results anywhere. */

const serviceHref: Record<string, string> = {
  website: "/templates",
  whatsapp: "/whatsapp",
  social: "/social-media",
  ads: "/ads",
  geo: "/geo",
};
const serviceIcon: Record<string, typeof Globe> = {
  website: Globe,
  whatsapp: MessageCircle,
  social: Share2,
  ads: Megaphone,
  geo: Search,
};
/* Plain words first; the plan name from the catalogue stays visible. */
const servicePlain: Record<string, string> = {
  website: "Your website, with call and WhatsApp buttons.",
  whatsapp: "Bookings and enquiries on your WhatsApp number.",
  social: "Instagram and Facebook posts, approved by you.",
  ads: "Local ads on Meta or Google, set up by our team.",
  geo: "Correct details for search and AI tools.",
};

const steps: [string, string][] = [
  ["Pick one service to start", "Most businesses start with the Website plan. Monthly or yearly — add WhatsApp, posts or ads later, only if you want them."],
  ["Add your details, approve everything", "Choose a template and add your services, prices and photos. For posts and ads, our team prepares the work and nothing goes live without your approval."],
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
        <h2 className="text-[28px] leading-tight font-bold tracking-tight sm:text-3xl">{title}</h2>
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
  const strip = preferred.length === 3 ? preferred : [...new Map(templates.map((t) => [t.category, t])).values()].slice(0, 3);
  const heroTemplate = strip[0] ?? templates[0] ?? null;
  const websitePlan = plans.find((p) => p.slug === "website") ?? plans[0] ?? null;
  const startPrice = websitePlan ? rupees(websitePlan.monthlyPaise) : "₹999";

  return (
    <div className="bg-white text-[#0b1220]">
      <JsonLd data={organizationJsonLd()} />

      {/* ---------- 1. Hero: what, for whom, price, next step ---------- */}
      <section className="px-4 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-6xl items-center gap-8 pt-8 pb-12 sm:pt-16 lg:grid-cols-2 lg:gap-14 lg:pb-20">
          <div>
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
              <Link href="/site/demo" className={btnGhost}>See a demo website</Link>
            </div>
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
              <Link href={`/templates/${heroTemplate.slug}`} className="group block" aria-label={`View the ${heroTemplate.name} website template`}>
                <div className="overflow-hidden rounded-[18px] border border-[#e2e8f0] bg-[#f8fafc] p-2.5 shadow-[0_20px_40px_rgba(15,23,42,0.08)] transition group-hover:shadow-[0_24px_48px_rgba(15,23,42,0.12)]">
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
            <p className="mt-5 rounded-2xl border border-[#e2e8f0] bg-white px-5 py-4 text-sm leading-relaxed text-[#475569]">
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
        <div className="mx-auto max-w-6xl py-14">
          <SectionHead
            title="What you can buy"
            sub="Five services, each priced separately. Start with one — you never have to buy all five."
            href="/plans"
            linkLabel="Monthly and yearly pricing"
          />
          <ul className="mt-8 divide-y divide-[#eef2f7] rounded-2xl border border-[#e2e8f0] bg-white">
            {plans.map((p) => {
              const Icon = serviceIcon[p.slug] ?? Globe;
              return (
                <li key={p.id}>
                  <Link href={serviceHref[p.slug] ?? "/plans"} className="flex min-h-11 items-center gap-4 px-5 py-4 transition hover:bg-[#eff6ff]/60 sm:px-6">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#eff6ff] text-[#2563eb]">
                      <Icon size={18} aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold">{p.name}</span>
                      <span className="block text-sm leading-relaxed text-[#475569]">{servicePlain[p.slug] ?? p.tagline}</span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block font-bold whitespace-nowrap tabular-nums">{rupees(p.monthlyPaise)}<span className="text-sm font-medium text-[#64748b]">/month</span></span>
                      <span className="block text-xs whitespace-nowrap text-[#64748b]">or {rupees(p.yearlyPaise)}/year</span>
                    </span>
                    <ArrowRight size={16} aria-hidden className="hidden shrink-0 text-[#94a3b8] sm:block" />
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-[13px] leading-relaxed text-[#64748b]">
            Extra costs, only where they apply and always shown before payment: domain registration,
            ad spend paid to Meta or Google, and WhatsApp message charges.
          </p>
        </div>
      </section>

      {/* ---------- 3. Templates: what your website will look like ---------- */}
      <section className="px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl py-14">
          <SectionHead
            title="See the website you will get"
            sub="Pick a template for your trade, add your own services and prices, and publish. Included templates come with the Website plan; premium templates are one-time, paid only when you publish."
            href="/templates"
            linkLabel="All templates"
          />
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {strip.map((t) => (
              <article key={t.id}>
                <Link href={`/templates/${t.slug}`} className="group block" aria-label={`View ${t.name} template details`}>
                  <div className="overflow-hidden rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] p-2.5 transition group-hover:shadow-[0_16px_32px_rgba(15,23,42,0.08)]">
                    <SitePreviewThumb template={t} name={sampleBusiness(t.category, t.slug).name} services={sampleServices(t.category, t.slug)} content={demoContent(t)} />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                    <span className="font-bold">{t.name}</span>
                    <span className={t.tier === "PAID" ? "rounded-full bg-[#eff6ff] px-2.5 py-0.5 text-xs font-semibold text-[#2563eb]" : "rounded-full bg-[#eff6ff] px-2.5 py-0.5 text-xs font-semibold text-[#2563eb]"}>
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
        <div className="mx-auto max-w-6xl py-14">
          <SectionHead
            title="How it works"
            sub="Three steps. You approve everything before it goes live — your website, your posts, your ads."
            href="/how-it-works"
            linkLabel="Full walkthrough"
          />
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {steps.map(([t, b], i) => (
              <li key={t} className="rounded-2xl border border-[#e2e8f0] bg-white p-6">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#eff6ff] text-sm font-bold text-[#2563eb]">{i + 1}</span>
                <h3 className="mt-4 font-bold">{t}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">{b}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- 5. Plans with what is actually included ---------- */}
      <section className="px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl py-14">
          <SectionHead
            title="Plans, with what is included"
            sub="No hidden bundle. Each plan lists its main deliverables here; the full list, limits and exclusions are on the plans page before you pay."
            href="/plans"
            linkLabel="Compare all plans"
          />
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {plans.map((p) => {
              const included = p.deliverables.split("\n").map((x) => x.trim()).filter((x) => x && !/^not included/i.test(x)).slice(0, 3).map((x) => x.replaceAll("a Louis Agent", "an Agent Louis").replaceAll("a Agent Louis", "an Agent Louis").replaceAll("Louis Agent", "Agent Louis"));
              return (
                <article key={p.id} className={`flex flex-col rounded-2xl border p-6 transition hover:shadow-[0_16px_32px_rgba(15,23,42,0.07)] ${p.slug === "website" ? "border-[#2563eb] ring-1 ring-[#2563eb]" : "border-[#e2e8f0] hover:border-[#bfdbfe]"}`}>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold">{p.name}</h3>
                    {p.slug === "website" && (
                      <span className="rounded-full bg-[#2563eb] px-2.5 py-0.5 text-xs font-semibold text-white">Start here</span>
                    )}
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-[#475569]">{servicePlain[p.slug] ?? p.tagline.replaceAll("a Louis Agent", "an Agent Louis").replaceAll("a Agent Louis", "an Agent Louis").replaceAll("Louis Agent", "Agent Louis")}</p>
                  <p className="mt-5">
                    <span className="text-3xl font-bold tracking-tight tabular-nums">{rupees(p.monthlyPaise)}</span>{" "}
                    <span className="text-sm text-[#64748b]">/ month · or {rupees(p.yearlyPaise)}/year</span>
                  </p>
                  {included.length > 0 && (
                    <ul className="mt-5 space-y-2.5 text-sm leading-relaxed text-[#334155]">
                      {included.map((x) => (
                        <li key={x} className="flex gap-2">
                          <Check size={15} aria-hidden className="mt-0.5 shrink-0 text-[#2563eb]" />{x}
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="mt-auto pt-6">
                    <Link href="/plans" className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-[#eff6ff] px-4 text-sm font-semibold text-[#2563eb] transition hover:bg-[#2563eb] hover:text-white">
                      See full {p.name} plan <ArrowRight size={14} aria-hidden />
                    </Link>
                  </p>
                </article>
              );
            })}
            <article className="flex flex-col justify-center rounded-2xl bg-[#eff6ff] p-6">
              <h3 className="font-bold">Not sure where to start?</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
                Tell us about your business and we will suggest one service to start with — no obligation to buy.
              </p>
              <p className="mt-5">
                <Link href="/contact" className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-white px-5 text-sm font-semibold text-[#2563eb] transition hover:bg-[#dbeafe]">
                  Talk to us first <ArrowRight size={14} aria-hidden />
                </Link>
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* ---------- 6. Trust: honest commitments, real contact ---------- */}
      <section className="border-y border-[#eef2f7] bg-[#f8fafc] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl py-14">
          <SectionHead
            title="Clear rules, before you pay"
            sub="We are a new company, so we will not show you invented reviews or customer numbers. Judge us by the templates above, the prices on this page, and these rules."
          />
          <ul className="mt-8 grid gap-4 text-[15px] sm:grid-cols-2">
            {[
              ["Your domain stays yours", "Registered in your name. You can take it with you if you leave."],
              ["Prices before payment", "Plan price, yearly price and every extra cost are shown before you confirm an order."],
              ["You approve before anything goes live", "Website content, social posts and ads wait for your approval."],
              ["No automatic charges", "Nothing is charged on its own. Renewal happens only when you choose it in your dashboard."],
            ].map(([t, b]) => (
              <li key={t} className="flex gap-3 rounded-2xl border border-[#e2e8f0] bg-white p-5">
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
      <section className="px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl py-14">
          <SectionHead
            title="Common questions"
            sub="The questions business owners ask us first, answered plainly."
            href="/faq"
            linkLabel="All questions"
          />
          <div className="mt-4 grid gap-x-12 md:grid-cols-2">
            {homeFaqs.map(([q, a]) => (
              <details key={q} className="group border-b border-[#eef2f7]">
                <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-4 py-4 font-semibold">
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
        <div className="mx-auto max-w-6xl pb-16">
          <div className="rounded-3xl bg-[#eff6ff] px-6 py-12 text-center sm:px-10">
            <h2 className="mx-auto max-w-2xl text-[28px] leading-tight font-bold tracking-tight sm:text-3xl">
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
