import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, Plus } from "lucide-react";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { Badge, buttonVariants } from "@/components/ui";
import { SitePreviewThumb, demoContent, sampleServices, sampleBusiness } from "@/components/site-preview";
import { HeroCounter } from "./hero-counter";
import { BuyerTrust } from "@/components/buyer-trust";
export const revalidate = 60;
export const metadata: Metadata = {
  title: "Louis Agent — Website, WhatsApp, Social Media and Ads for local businesses",
  description: "Choose a monthly or yearly plan, build your website from a template, connect your domain, and manage Website, WhatsApp, Social Media and Ads from one dashboard.",
  alternates: { canonical: "/" },
  openGraph: { title: "Louis Agent — one dashboard for local businesses", description: "Website, WhatsApp, Social Media and Ads on monthly or yearly plans, managed from one dashboard.", type: "website", url: "/" },
};

const steps: [string, string][] = [
  ["Choose a plan", "Monthly or yearly — Website, WhatsApp, Social Media, Ads or GEO / AI."],
  ["We receive your order", "Your inquiry and order reach our team dashboard."],
  ["Set up your domain", "Use a Louis Agent subdomain, buy a domain, or connect your own."],
  ["Build your website", "Pick a template, use ready-made prompt suggestions, review and refine."],
  ["Go live", "Purchased services show as Active. Others show an Upgrade button."],
];

const homeFaqs: [string, string][] = [
  ["Can I start with one service?", "Yes. Buy one plan, see it marked Active in your dashboard, and upgrade WhatsApp, Social Media, Ads or GEO / AI whenever you are ready."],
  ["Who owns my domain?", "You do. Domains we register for you are set up in your name, and you can take your domain with you."],
  ["Are prices final?", "Prices shown are starting prices. Anything extra — taxes, ad spend, message charges — is shown separately before payment."],
  ["How do renewal and cancellation work?", "Your plan stays active until the end of the paid period. Renew from your dashboard at the price shown there; nothing is charged automatically. Cancel any time from your dashboard and the plan ends when the paid period ends."],
];

const trustPoints = [
  "Your domain stays in your name.",
  "No invented reviews, prices or results on your website.",
  "Prices shown before checkout; ad spend and message charges stay separate.",
  "You confirm every order before any payment is due.",
];

function SectionHead({ index, title, href, linkLabel }: { index: string; title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-t border-line-strong pt-5">
      <div className="flex items-baseline gap-4">
        <span className="numeral text-4xl text-brass">{index}</span>
        <h2 className="display-md">{title}</h2>
      </div>
      {href && linkLabel && (
        <Link href={href} className="group inline-flex items-center gap-1 text-sm font-semibold text-accent-deep">
          {linkLabel}
          <ArrowUpRight size={15} aria-hidden className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      )}
    </div>
  );
}

export default async function Home() {
  const [plans, templates] = await Promise.all([
    db.plan.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    db.template.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  // One card per trade, so the strip never repeats a sample business.
  const strip = [...new Map(templates.map((t) => [t.category, t])).values()].slice(0, 3);
  // Shop counter: one real template per trade, with its sample business.
  const counterItems = [...new Map(templates.map((t) => [t.category, t])).values()].map((t) => ({
    slug: t.slug, name: t.name, category: t.category, tier: t.tier, pricePaise: t.pricePaise,
    template: { palette: t.palette, surface: t.surface, name: t.name, category: t.category, layout: t.layout },
    sampleName: sampleBusiness(t.category, t.slug).name, services: sampleServices(t.category, t.slug), content: demoContent(t),
  }));
  const websitePlan = plans.find((p) => p.slug === "website") ?? plans[0] ?? null;
  return (
    <div className="pb-4">
      {/* ---------- Hero: editorial front page, shop-counter demo ---------- */}
      <section className="relative pt-8 pb-14 sm:pt-12 lg:pb-20">
        {/* Register meta rule */}
        <div className="rise flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-y border-line-strong py-2.5 meta-label text-ink-soft">
          <span>Louis Agent · For local businesses</span>
          <span className="hidden md:inline">Website — WhatsApp — Social — Ads — GEO / AI</span>
          <span className="text-brass">Monthly or yearly</span>
        </div>

        <h1 className="rise rise-1 mt-8 max-w-5xl font-display text-[clamp(2.35rem,11vw,5.9rem)] sm:mt-10 sm:text-[clamp(2.9rem,7.2vw,5.9rem)] leading-[0.98] font-[560] tracking-[-0.025em]">
          Your website, WhatsApp, social media and ads —{" "}
          <em className="text-accent-deep italic underline decoration-brass decoration-[3px] underline-offset-8">one dashboard.</em>
        </h1>

        <div className="mt-10 grid items-start gap-10 sm:mt-12 md:grid-cols-12 md:gap-6 lg:gap-8">
          <div className="rise rise-2 md:col-span-5 lg:col-span-4 lg:pt-4">
            <p className="lede">
              Choose a monthly or yearly plan. Build your website from a template, connect your domain, and see every service you bought marked <strong className="font-semibold text-ink">Active</strong> — the rest stay one click away as an upgrade.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Link href="/plans" className={buttonVariants({ size: "lg", className: "w-full sm:w-auto" })}>See plans <ArrowRight size={17} aria-hidden /></Link>
              <Link href="/templates" className={buttonVariants({ variant: "outline", size: "lg", className: "w-full sm:w-auto" })}>Browse templates</Link>
            </div>
            {/* Ledger of services, priced from the live plan list */}
            <ul className="ledger mt-10 border-t border-line-strong" aria-label="Services and starting prices">
              {plans.map((p, i) => (
                <li key={p.id} className="flex h-8 items-baseline gap-3 text-sm">
                  <span className="numeral w-7 text-base text-brass">{String(i + 1).padStart(2, "0")}</span>
                  <span className="font-semibold">{p.name}</span>
                  <span aria-hidden className="flex-1 border-b border-dotted border-line-strong" />
                  <span className="font-medium text-ink-soft tabular-nums">{rupees(p.monthlyPaise)}/mo</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-ink-faint">Starting prices. Taxes, ad spend and message charges are shown separately before payment.</p>
          </div>

          {/* Shop counter, deliberately offset against the copy column */}
          <div className="rise rise-3 relative md:col-span-7 lg:col-span-8 lg:ml-8">
            <span className="stamp absolute -top-3 right-6 z-10 bg-paper text-accent-deep" aria-hidden>Try the counter</span>
            <HeroCounter
              items={counterItems}
              websitePlan={websitePlan ? { slug: websitePlan.slug, name: websitePlan.name, monthlyPaise: websitePlan.monthlyPaise } : null}
            />
          </div>
        </div>

        {/* Asymmetric photo strip — real sample photography per trade */}
        <div className="mt-16 grid grid-cols-2 items-start gap-4 md:grid-cols-4 lg:grid-cols-12 lg:gap-5" aria-label="Sample businesses">
          {([
            ["/samples/salon.webp", "Salon & Spa", "lg:col-span-4 aspect-[4/5]"],
            ["/samples/restaurant.webp", "Restaurant & Café", "lg:col-span-3 lg:mt-16 aspect-[4/3]"],
            ["/samples/gym.webp", "Gym & Fitness", "lg:col-span-2 lg:mt-6 aspect-[3/4]"],
            ["/samples/boutique.webp", "Boutique & Fashion", "lg:col-span-3 lg:mt-24 aspect-[4/3]"],
          ] as [string, string, string][]).map(([src, label, cls]) => (
            <figure key={src} className={cls.split(" ").filter((c) => c.startsWith("lg:")).join(" ")}>
              <div className={`relative overflow-hidden rounded-2xl border border-line ${cls.split(" ").filter((c) => c.startsWith("aspect")).join(" ")}`}>
                <Image src={src} alt="" fill sizes="(max-width: 767px) 50vw, (max-width: 1279px) 25vw, 400px" className="object-cover" />
                <span className="stamp absolute bottom-3 left-3 bg-paper/90 text-ink" aria-hidden>Sample</span>
              </div>
              <figcaption className="mt-2.5 flex items-baseline justify-between gap-2 text-[13px]">
                <span className="font-display font-semibold tracking-tight">{label}</span>
                <Link href={`/templates?category=${encodeURIComponent(label)}`} className="font-semibold text-accent-deep underline-offset-2 hover:underline">Templates</Link>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <section className="py-14 lg:py-20">
        <SectionHead index="01" title="How it works" href="/how-it-works" linkLabel="The full process" />
        <ol className="mt-2">
          {steps.map(([t, b], i) => (
            <li key={t} className="grid gap-2 border-b border-line py-6 sm:grid-cols-12 sm:items-baseline sm:gap-6">
              <span className="numeral text-5xl text-brass sm:col-span-1">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="font-display text-xl font-semibold tracking-tight sm:col-span-4">{t}</h3>
              <p className="max-w-xl leading-relaxed text-ink-soft sm:col-span-7">{b}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------- Plans ---------- */}
      <section className="py-14 lg:py-20">
        <SectionHead index="02" title="Plans" href="/plans" linkLabel="Monthly and yearly pricing" />
        <div className="mt-2">
          {plans.map((p, i) => (
            
              <div key={p.id} className="group grid items-center gap-4 border-b border-line py-6 transition-colors hover:bg-surface-2 sm:grid-cols-12 sm:gap-6 sm:px-3">
                <div className="flex items-start gap-4 sm:col-span-6">
                  <span className="numeral w-14 shrink-0 text-5xl text-brass">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <h3 className="font-display text-2xl font-semibold tracking-tight">{p.name}</h3>
                    <p className="mt-1 max-w-md text-sm leading-relaxed text-ink-soft">{p.tagline}</p>
                  </div>
                </div>
                <p className="sm:col-span-3">
                  <span className="meta-label block">Starting at</span>
                  <span className="numeral text-4xl tabular-nums">{rupees(p.monthlyPaise)}</span>{" "}
                  <span className="text-sm text-ink-soft">/ month</span>
                </p>
                <p className="sm:col-span-3 sm:text-right">
                  <Link href={`/checkout?plan=${p.slug}&billing=MONTHLY`} className={`${buttonVariants({ variant: "outline", size: "sm" })} group-hover:border-accent group-hover:text-accent-deep`}>
                    Choose {p.name} <ArrowRight size={14} aria-hidden />
                  </Link>
                </p>
              </div>
          ))}
        </div>
      </section>

      {/* ---------- Templates ---------- */}
      <section className="py-14 lg:py-20">
        <SectionHead index="03" title="Start from a template" href="/templates" linkLabel="All templates" />
        <p className="mt-5 max-w-2xl leading-relaxed text-ink-soft">
          Included templates come with the Website plan. Premium templates have distinct layouts and extra sections — preview them with your own details before buying.
        </p>
        <div className="mt-10 grid items-start gap-8 md:grid-cols-3 md:gap-5 lg:gap-6">
          {strip.map((t, i) => (
            <article key={t.id} className={i === 1 ? "lg:mt-12" : i === 2 ? "lg:mt-24" : ""}>
              <Link href={`/templates/${t.slug}`} className="group block" aria-label={`View ${t.name} template details`}>
              <div className="browser-frame transition duration-300 group-hover:-translate-y-1.5 group-hover:shadow-[0_24px_48px_-20px_rgba(22,33,28,.35)]">
                <div className="browser-bar" aria-hidden>
                  <span className="browser-dot" /><span className="browser-dot" /><span className="browser-dot" />
                  <span className="browser-url">{t.category}</span>
                </div>
                <div className="bg-paper-deep/50 p-2.5">
                  <SitePreviewThumb template={t} name={sampleBusiness(t.category, t.slug).name} services={sampleServices(t.category, t.slug)} content={demoContent(t)} />
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-display text-lg font-semibold tracking-tight">{t.name}</span>
                <Badge tone={t.tier === "PAID" ? "premium" : "active"}>
                  {t.tier === "PAID" ? `Premium · ${rupees(t.pricePaise)}` : "Included"}
                </Badge>
                <span className="text-sm text-ink-faint">{t.category}</span>
                <span className="inline-flex items-center gap-1 text-sm font-semibold text-accent-deep">
                  View template <ArrowRight size={14} aria-hidden className="transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
              </Link>
            </article>
          ))}
        </div>
      </section>

      {/* ---------- Trust band ---------- */}
      <section className="band-ink mt-6 rounded-3xl px-6 py-12 sm:px-10 lg:px-14 lg:py-16">
        <p className="eyebrow" style={{ color: "var(--color-brass-soft)" }}>04 · Clear terms</p>
        <div className="mt-5 grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <h2 className="display-lg">Clear pricing. Your domain stays yours.</h2>
            <p className="mt-6 max-w-sm text-[15px] leading-relaxed text-paper-soft" lang="hi">
              खरीदने से पहले हिंदी में भी बात कर सकते हैं — नीचे पूछिए, एक कार्य-दिवस में जवाब मिलेगा।
            </p>
          </div>
          <ul className="grid content-start gap-x-8 gap-y-5 sm:grid-cols-2 md:col-span-7 md:grid-cols-1 min-[1100px]:grid-cols-2 lg:pt-2">
            {trustPoints.map((x) => (
              <li key={x} className="flex gap-3 border-t border-white/15 pt-4 text-[15px] leading-relaxed text-[#d8e0d9]">
                <Check size={17} className="mt-0.5 shrink-0 text-brass-soft" aria-hidden />{x}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="mt-6">
        <BuyerTrust />
      </div>

      {/* ---------- FAQ ---------- */}
      <section className="py-14 lg:py-20">
        <SectionHead index="05" title="Common questions" href="/faq" linkLabel="All questions" />
        <div className="mt-2 grid gap-x-12 md:grid-cols-2">
          {homeFaqs.map(([q, a]) => (
            <details key={q} className="group border-b border-line">
              <summary className="flex cursor-pointer items-center justify-between gap-4 py-5 font-display text-lg font-semibold tracking-tight">
                {q}
                <Plus size={17} aria-hidden className="shrink-0 text-accent transition-transform group-open:rotate-45" />
              </summary>
              <p className="max-w-xl pb-5 leading-relaxed text-ink-soft">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ---------- Final CTA ---------- */}
      <section className="rounded-3xl border border-accent/30 bg-accent-soft/50 px-5 py-12 text-center sm:px-10 lg:py-16">
        <p className="eyebrow">Start with one service</p>
        <h2 className="display-lg mx-auto mt-4 max-w-2xl">Pick a plan, build your website, go live on your own domain.</h2>
        <p className="mx-auto mt-4 max-w-xl leading-relaxed text-ink-soft">
          {plans[0] ? `${plans[0].name} starts at ${rupees(plans[0].monthlyPaise)} / month. ` : ""}
          Purchased services show as Active in your dashboard — add the rest whenever you are ready.
        </p>
        <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
          <Link href="/plans" className={buttonVariants({ size: "lg", className: "w-full sm:w-auto" })}>See plans <ArrowRight size={17} aria-hidden /></Link>
          <Link href="/templates" className={buttonVariants({ variant: "outline", size: "lg", className: "w-full sm:w-auto" })}>Browse templates</Link>
        </div>
      </section>
    </div>
  );
}
