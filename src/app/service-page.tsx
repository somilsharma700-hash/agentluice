import Link from "next/link";
import Image from "next/image";
import { CalendarDays, Check, CheckCheck, MessageCircle, SearchCheck, Sparkles, X } from "lucide-react";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { rupees, monthlyEquivalent } from "@/lib/catalog";
import { Eyebrow, MetaLabel, SectionHeading, buttonVariants } from "@/components/ui";
import { PlanCta } from "@/components/plan-cta";
import { MobileStickyCta } from "@/components/mobile-sticky-cta";
import { displayPlanName } from "@/lib/plan-name";
import { IntegrationHonestLine } from "@/components/integration-status";
import { whatsappConfigured } from "@/lib/integrations";
export const revalidate = 60;

/* Per-service layouts (docs/51): each service gets its own page shape —
   WhatsApp is chat-first, Social is a calendar month, Ads is a ledger/
   report, GEO is answer-first. Only the data (plan price, deliverables,
   after-you-choose points from the DB/page) and the price panel are
   shared. No invented stats; every visual is a labelled sample. */

type Plan = NonNullable<Awaited<ReturnType<typeof db.plan.findUnique>>>;

async function loadPlan(slug: string): Promise<Plan> {
  const plan = await db.plan.findUnique({ where: { slug } });
  if (!plan || !plan.active) notFound();
  return plan;
}

function splitDeliverables(plan: Plan) {
  const lines = plan.deliverables.replaceAll("a AgentLuice", "an AgentLuice").replaceAll("AgentLuice", "AgentLuice").split("\n").filter(Boolean);
  return {
    included: lines.filter((x) => !x.startsWith("Not included:")),
    notIncluded: lines.filter((x) => x.startsWith("Not included:")),
  };
}

function BillingStrip({ className = "" }: { className?: string }) {
  return (
    <ul className={`meta-label flex flex-wrap gap-x-6 gap-y-2 ${className}`} aria-label="Billing">
      <li>Monthly or yearly</li>
      <li>Cancel any time</li>
      <li>Nothing charged automatically</li>
    </ul>
  );
}

function PricePanel({ plan, sticky = false }: { plan: Plan; sticky?: boolean }) {
  return (
    <div className={`pub-card pub-card-hover card-pad ${sticky ? "lg:sticky lg:top-28" : ""}`}>
      <MetaLabel>Monthly price</MetaLabel>
      <p className="mt-3">
        <span className="text-5xl font-bold tracking-tight tabular-nums">{rupees(plan.monthlyPaise)}</span>{" "}
        <span className="text-ink-soft">/ month</span>
      </p>
      <p className="mt-2 text-sm text-ink-soft tabular-nums">
        or {rupees(plan.yearlyPaise)} / year ({monthlyEquivalent(plan.yearlyPaise)}/month billed yearly)
      </p>
      <p className="mt-5 border-t border-line pt-5 text-xs leading-relaxed text-ink-soft">
        Ad spend and message charges, where they apply, are shown separately before payment. Cancel any time from your dashboard; the plan stays active until the end of the paid period.
      </p>
      <PlanCta checkoutPath={`/checkout?plan=${plan.slug}&billing=MONTHLY`} planName={plan.name} iconSize={16}
        className={`${buttonVariants({ size: "lg" })} mt-6 w-full`} />
      <Link href="/contact" className="mt-4 block text-center text-sm font-semibold text-accent-deep underline tap-inline underline-offset-4">
        Ask us first
      </Link>
    </div>
  );
}

function NotIncluded({ lines }: { lines: string[] }) {
  if (!lines.length) return null;
  return (
    <ul className="mt-5 space-y-2">
      {lines.map((x) => (
        <li key={x} className="flex gap-2.5 rounded-xl border border-danger/25 bg-danger-soft/60 px-4 py-3 text-sm leading-relaxed text-ink-soft">
          <X size={16} className="mt-0.5 shrink-0 text-danger" aria-hidden />
          <span>{x}</span>
        </li>
      ))}
    </ul>
  );
}

/* ================= WhatsApp — chat-first ================= */

function WhatsAppLayout({ plan, points }: { plan: Plan; points: string[] }) {
  const { included, notIncluded } = splitDeliverables(plan);
  return (
    <div className="py-8 sm:py-10">
      <div className="grid items-start gap-8 md:grid-cols-12">
        <div className="md:col-span-7">
          <Eyebrow rule className="rise">{plan.name} plan</Eyebrow>
          <h1 className="display-xl rise rise-1 mt-4 max-w-2xl">{plan.tagline}</h1>
          <p className="lede rise rise-2 mt-4 max-w-xl">{plan.description.replaceAll("a AgentLuice", "an AgentLuice").replaceAll("AgentLuice", "AgentLuice")}</p>
          <BillingStrip className="rise rise-3 mt-6 border-t border-line pt-5 text-ink-faint" />
          <IntegrationHonestLine slug="whatsapp" className="rise rise-3 mt-4" />
          <div className="rise rise-3 mt-6 max-w-xl">
            <PricePanel plan={plan} />
          </div>
        </div>
        {/* Phone-shaped chat, the product itself as the hero visual */}
        <div className="rise rise-2 mx-auto w-full max-w-[400px] md:col-span-5">
          <div className="rounded-2xl border border-line-strong bg-ink p-2.5 shadow-[var(--shadow-lift)]">
            <div className="overflow-hidden rounded-2xl">
              <WhatsAppProof bare />
            </div>
          </div>
          <p className="mt-3 text-center text-xs text-ink-soft">
            Your customers message your business number.
          </p>
        </div>
      </div>

      <section className="mt-section">
        <SectionHeading index="01" title="After you choose it" />
        <ol className="mt-8 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 md:grid-cols-4">
          {points.map((x, i) => (
            <li key={x} className="bg-surface p-6">
              <span className="numeral text-4xl text-accent">{i + 1}</span>
              <p className="mt-3 text-sm leading-relaxed text-ink-soft">{x}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-10">
        <SectionHeading index="02" title="What is included" />
        <div className="pub-card card-pad mt-8">
          <ul className="grid gap-x-10 gap-y-4 sm:grid-cols-2">
            {included.map((x) => (
              <li key={x} className="flex gap-2.5 leading-relaxed text-ink-soft">
                <Check size={17} className="mt-1 shrink-0 text-accent" aria-hidden />
                <span>{x}</span>
              </li>
            ))}
          </ul>
          <NotIncluded lines={notIncluded} />
        </div>
      </section>
    </div>
  );
}

/* ================= Social Media — calendar month ================= */

function SocialLayout({ plan, points }: { plan: Plan; points: string[] }) {
  const { included, notIncluded } = splitDeliverables(plan);
  return (
    <div className="py-7 sm:py-9">
      {/* Same white family hero as the other service pages (user-eye
          2026-12-19: the dark slab broke the family). */}
      <div className="grid items-start gap-10 md:grid-cols-12">
        <div className="md:col-span-7">
          <Eyebrow rule className="rise">{plan.name} plan</Eyebrow>
          <h1 className="display-xl rise rise-1 mt-4 max-w-2xl">{plan.tagline}</h1>
          <p className="lede rise rise-2 mt-4 max-w-xl">{plan.description.replaceAll("a AgentLuice", "an AgentLuice").replaceAll("AgentLuice", "AgentLuice")}</p>
          <BillingStrip className="rise rise-3 mt-6 border-t border-line pt-5 text-ink-faint" />
          <IntegrationHonestLine slug="social" className="rise rise-3 mt-4" />
        </div>
        <div className="rise rise-2 md:col-span-5">
          <PricePanel plan={plan} sticky />
        </div>
      </div>

      <div className="rise rise-1 mt-10">
        <SocialProof />
      </div>

      {/* Approval workflow strip */}
      <ol className="mt-8 grid gap-3 sm:grid-cols-3" aria-label="How approval works">
        {[
          ["We plan the month", "Posts and reels are planned around your business and offers."],
          ["You approve each post", "Nothing is published before you say yes."],
          ["We publish and report", "You see what was delivered in your dashboard."],
        ].map(([title, body], i) => (
          <li key={title} className="flex gap-3.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line-strong bg-surface font-mono text-xs font-semibold text-accent-deep">{i + 1}</span>
            <span>
              <span className="block font-semibold">{title}</span>
              <span className="mt-0.5 block text-sm leading-relaxed text-ink-soft">{body}</span>
            </span>
          </li>
        ))}
      </ol>

      <section className="mt-section">
        <SectionHeading index="01" title="What is included" />
        <ul className="mt-2 grid sm:grid-cols-2 sm:gap-x-10 md:grid-cols-3">
          {included.map((x, i) => (
            <li key={x} className="border-b border-line py-5">
              <span className="section-index">{String(i + 1).padStart(2, "0")}</span>
              <p className="mt-2 leading-relaxed text-ink-soft">{x}</p>
            </li>
          ))}
        </ul>
        <NotIncluded lines={notIncluded} />
      </section>

      <section className="mt-10">
        <SectionHeading index="02" title="What happens after you choose it" />
        <ol className="relative mt-8 space-y-0 border-l border-line-strong pl-8">
          {points.map((x) => (
            <li key={x} className="relative pb-7 last:pb-0">
              <span className="absolute top-1.5 -left-[37px] h-2.5 w-2.5 rounded-full border-2 border-accent bg-paper" aria-hidden />
              <p className="max-w-2xl leading-relaxed text-ink-soft">{x}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

/* ================= Ads — ledger / report ================= */

function AdsLayout({ plan, points }: { plan: Plan; points: string[] }) {
  const { included, notIncluded } = splitDeliverables(plan);
  return (
    <div className="py-8 sm:py-10">
      <div className="grid gap-8 md:grid-cols-12">
        <div className="md:col-span-7">
          <Eyebrow rule className="rise">{plan.name} plan</Eyebrow>
          <h1 className="display-xl rise rise-1 mt-4 max-w-2xl">{plan.tagline}</h1>
          <p className="lede rise rise-2 mt-4 max-w-xl">{plan.description.replaceAll("a AgentLuice", "an AgentLuice").replaceAll("AgentLuice", "AgentLuice")}</p>
          <BillingStrip className="rise rise-3 mt-6 border-t border-line pt-5 text-ink-faint" />
          <IntegrationHonestLine slug="ads" className="rise rise-3 mt-4" />
        </div>
        <div className="rise rise-2 md:col-span-5">
          <PricePanel plan={plan} sticky />
        </div>
      </div>

      <div className="rise rise-2 mt-12">
        <AdsProof />
      </div>

      {/* Two separate amounts — the honest money split */}
      <section className="mt-section" aria-label="What you pay, and to whom">
        <SectionHeading index="01" title="Two separate amounts" />
        <div className="mt-8 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2">
          <div className="bg-surface p-7">
            <MetaLabel>Paid to AgentLuice</MetaLabel>
            <p className="mt-3 text-3xl font-bold tracking-tight">
              Monthly plan fee <span className="text-base font-medium text-ink-soft">(priced above)</span>
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              Setup, creatives, weekly checks and the monthly summary — the work in the list below.
            </p>
          </div>
          <div className="bg-surface-2 p-7">
            <MetaLabel>Paid to the ad platform</MetaLabel>
            <p className="mt-3 font-display text-3xl font-[560] tracking-tight">Your ad budget</p>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              Ad spend goes to Meta or Google, separate from this plan. You set the budget;
              it is never bundled into the plan fee or marked up in this page&apos;s price.
            </p>
          </div>
        </div>
      </section>

      <section className="mt-10">
        <SectionHeading index="02" title="What is included" />
        <ul className="ledger mt-2">
          {included.map((x) => (
            <li key={x} className="flex items-baseline gap-3 py-[9px] leading-relaxed text-ink-soft">
              <Check size={16} className="shrink-0 translate-y-0.5 text-accent" aria-hidden />
              <span>{x}</span>
              <span className="flex-1 border-b border-dotted border-line-strong" aria-hidden />
            </li>
          ))}
        </ul>
        <NotIncluded lines={notIncluded} />
      </section>

      <section className="mt-10">
        <SectionHeading index="03" title="What happens after you choose it" />
        <ol className="mt-2">
          {points.map((x, i) => (
            <li key={x} className="flex items-baseline gap-4 border-b border-line py-5">
              <span className="section-index">{String(i + 1).padStart(2, "0")}</span>
              <span className="max-w-2xl leading-relaxed text-ink-soft">{x}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

/* ================= GEO / AI — answer-first ================= */

function GeoLayout({ plan, points }: { plan: Plan; points: string[] }) {
  const { included, notIncluded } = splitDeliverables(plan);
  return (
    <div className="py-8 sm:py-10">
      <div className="rise max-w-3xl">
        <Eyebrow rule>{plan.name} plan</Eyebrow>
        {/* Plain H1 in code, not plan.tagline: the live DB tagline is
            still the older "Help search and AI tools describe your
            business correctly." (doc 136). Keep this override until
            the DB tagline is updated in admin/catalog to match. */}
        <h1 className="display-xl mt-4">Be found correctly on Google and in AI answers</h1>
        <p className="lede mt-4 max-w-xl">{plan.description.replaceAll("a AgentLuice", "an AgentLuice").replaceAll("AgentLuice", "AgentLuice")}</p>
        <BillingStrip className="mt-6 border-t border-line pt-5 text-ink-faint" />
        <IntegrationHonestLine slug="geo" className="mt-4" />
      </div>

      <div className="rise rise-1 mt-10 grid items-start gap-8 md:grid-cols-12">
        <div className="md:col-span-8">
          <GeoProof />
        </div>
        <div className="md:col-span-4">
          <PricePanel plan={plan} sticky />
        </div>
      </div>

      {/* Consistency register: same facts, every source */}
      <section className="mt-section" aria-label="Consistency across sources">
        <SectionHeading index="01" title="Same facts, every source" />
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink-soft">
          Search and AI tools quote what they can find. The work is making every source say the
          same true thing about your business — register below, using your details.
        </p>
        <div className="pub-card mt-6 overflow-x-auto" tabIndex={0} role="region" aria-label="Comparison table, scroll sideways">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-line-strong bg-surface-2">
                {["Fact", "Your website", "Business listing", "Services & FAQ"].map((h) => (
                  <th key={h} scope="col" className="meta-label px-5 py-3.5">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {["Business name", "Address & phone", "Opening hours", "Services & prices"].map((fact) => (
                <tr key={fact} className="border-b border-line last:border-0">
                  <th scope="row" className="px-5 py-4 font-semibold">{fact}</th>
                  {["Checked", "Checked", "Checked"].map((v, i) => (
                    <td key={i} className="px-5 py-4 text-ink-soft">
                      <span className="inline-flex items-center gap-1.5">
                        <Check size={15} className="text-accent" aria-hidden /> {v} &amp; matched
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-ink-soft">
          Example listing check. No ranking or placement result is promised — accuracy is the deliverable.
        </p>
      </section>

      <div className="mt-10 grid gap-8 md:grid-cols-2">
        <section>
          <SectionHeading index="02" title="What is included" />
          <ul className="mt-2">
            {included.map((x) => (
              <li key={x} className="flex gap-2.5 border-b border-line py-4 leading-relaxed text-ink-soft">
                <Check size={17} className="mt-1 shrink-0 text-accent" aria-hidden />
                <span>{x}</span>
              </li>
            ))}
          </ul>
          <NotIncluded lines={notIncluded} />
        </section>
        <section>
          <SectionHeading index="03" title="What happens after you choose it" />
          <ol className="mt-2">
            {points.map((x, i) => (
              <li key={x} className="flex items-baseline gap-4 border-b border-line py-4">
                <span className="section-index">{String(i + 1).padStart(2, "0")}</span>
                <span className="leading-relaxed text-ink-soft">{x}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}

export async function ServicePage({ slug, points }: { slug: string; points: string[] }) {
  const plan = await loadPlan(slug);
  const layout =
    slug === "whatsapp" ? <WhatsAppLayout plan={plan} points={points} />
    : slug === "social" ? <SocialLayout plan={plan} points={points} />
    : slug === "ads" ? <AdsLayout plan={plan} points={points} />
    : slug === "geo" ? <GeoLayout plan={plan} points={points} />
    : null;
  if (!layout) notFound();
  return (
    <>
      {layout}
      {/* Phone: price + main button stay one tap away on this long page. */}
      <div aria-hidden className="h-20 lg:hidden" />
      <MobileStickyCta
        title={`${displayPlanName(plan.name)} plan`}
        priceLine={`${rupees(plan.monthlyPaise)}/month`}
        checkoutPath={`/checkout?plan=${plan.slug}&billing=MONTHLY`}
        planName={plan.name}
      />
    </>
  );
}

/* ---------- Per-service proof visual ----------
   One honest, labelled sample shape per service: a chat, a report, a
   calendar, an AI answer, a browser. No invented results — the caption
   under each says it is a sample of the shape, not a promise. */

function ProofShell({ title, caption, children }: { title: string; caption: string; children: React.ReactNode }) {
  return (
    <figure className="pub-card overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-line bg-surface-2 px-5 py-3">
        <p className="text-sm font-semibold">{title}</p>
      </div>
      <div className="px-5 py-5">{children}</div>
      <figcaption className="border-t border-line px-5 py-3 text-xs leading-relaxed text-ink-soft">{caption}</figcaption>
    </figure>
  );
}

const bubble = "max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm";

function WhatsAppProof({ bare = false }: { bare?: boolean }) {
  const chat = (
    <div className="space-y-2.5" aria-hidden>
      <p className={`${bubble} rounded-bl-lg bg-surface-2 text-ink`}>Hello, do you have a slot for a haircut tomorrow morning?</p>
      <p className={`${bubble} ml-auto rounded-br-lg bg-accent-deep text-white`}>
        Yes — 11:00 AM is open. Shall I book it for you?
        <span className="mt-1 flex items-center justify-end gap-1 text-micro font-medium text-white">11:02 <CheckCheck size={13} /></span>
      </p>
      <p className={`${bubble} rounded-bl-lg bg-surface-2 text-ink`}>Yes please. See you at 11.</p>
      <p className={`${bubble} ml-auto rounded-br-lg bg-accent-deep text-white`}>
        Booked. We will keep your time ready.
        <span className="mt-1 flex items-center justify-end gap-1 text-micro font-medium text-white">11:03 <CheckCheck size={13} /></span>
      </p>
    </div>
  );
  if (bare) {
    return (
      <figure className="bg-paper">
        <div className="flex items-center justify-between gap-3 border-b border-line bg-surface-2 px-5 py-3.5">
          <p className="text-sm font-semibold">Your Business</p>
          </div>
        <div className="px-4 py-5">{chat}</div>
      </figure>
    );
  }
  return (
    <ProofShell title="How a booking conversation looks"
      caption={whatsappConfigured()
        ? "Your customers message your business number; automatic messaging is being switched on and our team handles enquiries by hand until it is live."
        : "Your customers message your business number; our team handles bookings and enquiries by hand until automatic messaging is connected."}>
      {chat}
    </ProofShell>
  );
}

function AdsProof() {
  const bars = [52, 38, 64, 44, 58, 36, 62, 48];
  return (
    <ProofShell title="How your monthly report looks"
      caption="Example report — bars only, no promised numbers. Weeks go up and down; you see what was run, what it cost, and what came in.">
      <div aria-hidden>
        <div className="flex items-end gap-2" role="presentation">
          {bars.map((h, i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-2">
              <div className="w-full rounded-t-lg bg-accent/75" style={{ height: `${h * 1.1}px` }} />
              <span className="font-mono text-micro text-ink-faint">W{i + 1}</span>
            </div>
          ))}
        </div>
        <ul className="mt-5 grid grid-cols-3 divide-x divide-line border-y border-line py-3 text-center">
          {["Ad spend shown", "Enquiries counted", "Cost per enquiry"].map((x) => (
            <li key={x} className="px-2 text-xs font-medium text-ink-soft">{x}</li>
          ))}
        </ul>
      </div>
    </ProofShell>
  );
}

function SocialProof() {
  const posts: Record<number, string> = { 2: "Offer post", 6: "New arrival", 11: "Customer story", 16: "Festival post", 21: "Behind the counter", 26: "Weekend offer" };
  return (
    <ProofShell title="How your month of posts is planned"
      caption="Posts are planned for the month and you approve each one before it is published.">
      <div aria-hidden>
        <p className="flex items-center gap-2 text-sm font-semibold"><CalendarDays size={15} className="text-accent" /> One month, planned ahead</p>
        <div className="mt-4 grid grid-cols-7 gap-1.5">
          {Array.from({ length: 28 }).map((_, i) => {
            const day = i + 1;
            const post = posts[day];
            return (
              <div key={day} className={`min-h-12 rounded-lg border px-1.5 py-1 ${post ? "border-accent/40 bg-accent-soft/60" : "border-line bg-surface-2/60"}`}>
                <span className="font-mono text-micro font-semibold text-ink-faint tabular-nums">{day}</span>
                {post && <span className="mt-0.5 block text-micro leading-tight font-semibold text-accent-deep">{post}</span>}
              </div>
            );
          })}
        </div>
      </div>
    </ProofShell>
  );
}

function GeoProof() {
  return (
    <ProofShell title="How an AI answer about your business looks"
      caption="We make your name, hours, services and prices consistent everywhere, so search and AI tools quote you correctly. No ranking is promised.">
      <div aria-hidden>
        <p className="flex items-center gap-2.5 rounded-full border border-line-strong bg-surface px-4 py-2.5 text-sm text-ink-soft">
          <SearchCheck size={15} className="shrink-0 text-accent" />
          Best salon near me for a haircut — what are the timings?
        </p>
        <div className="mt-4 rounded-2xl border border-line bg-surface-2/70 px-5 py-4">
          <p className="meta-label flex items-center gap-2 text-accent-deep">
            <Sparkles size={13} /> AI answer
          </p>
          <p className="mt-2.5 text-sm leading-relaxed text-ink">
            <strong className="font-semibold">Your Business</strong> offers haircuts, colour and facials, open
            Monday to Saturday. Prices are listed on its website, and bookings are taken on WhatsApp.
          </p>
          <ul className="mt-3.5 flex flex-wrap gap-1.5">
            {["Your website", "Business listing", "Services & FAQ"].map((x) => (
              <li key={x} className="rounded-full border border-line-strong bg-surface px-2.5 py-1 text-micro font-medium text-ink-soft">
                Source: {x}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </ProofShell>
  );
}

export function WebsiteProof() {
  return (
    <ProofShell title="How your finished website looks"
      caption="Your business name, services, prices and WhatsApp button go here.">
      <div className="browser-frame" aria-hidden>
        <div className="browser-bar">
          <span className="browser-dot" /><span className="browser-dot" /><span className="browser-dot" />
          <span className="browser-url">yourbusiness</span>
        </div>
        <div className="grid sm:grid-cols-2">
          <div className="px-5 py-5">
            <p className="meta-label text-accent">Salon &amp; Spa · Jaipur</p>
            <p className="mt-2 font-display text-xl leading-snug font-semibold">Hair, skin and bridal care, clearly priced.</p>
            <ul className="mt-4 space-y-2 text-sm">
              {[["Haircut", "₹499"], ["Hair colour", "₹1,999"], ["Facial", "₹999"]].map(([s, p]) => (
                <li key={s} className="flex items-baseline gap-2">
                  <span>{s}</span>
                  <span className="flex-1 border-b border-dotted border-line-strong" />
                  <span className="font-semibold tabular-nums">{p}</span>
                </li>
              ))}
            </ul>
            <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-note font-semibold text-white">
              <MessageCircle size={13} /> Book on WhatsApp
            </span>
          </div>
          <div className="relative min-h-48">
            <Image unoptimized src="/samples/salon.webp" alt="Sample salon website photo" fill sizes="(max-width: 640px) 100vw, 320px" className="object-cover" />
          </div>
        </div>
      </div>
    </ProofShell>
  );
}

export function ServiceProof({ slug }: { slug: string }) {
  if (slug === "whatsapp") return <WhatsAppProof />;
  if (slug === "ads") return <AdsProof />;
  if (slug === "social") return <SocialProof />;
  if (slug === "geo") return <GeoProof />;
  if (slug === "website") return <WebsiteProof />;
  return null;
}
