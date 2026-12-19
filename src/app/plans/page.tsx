import type { Metadata } from "next";
import { db } from "@/lib/db";
import { Eyebrow } from "@/components/ui";
import { rupees } from "@/lib/catalog";
import { PlansClient } from "./plans-client";
import { BuyerTrust, TotalCostChecklist, loadPublicSettings, taxSummary } from "@/components/buyer-trust";
export const revalidate = 60;
export const metadata: Metadata = {
  title: "Plans and pricing — Louis Agent",
  description: "Monthly or yearly Website, WhatsApp, Social Media, Ads and GEO / AI plans for local businesses. Starting prices shown up front; taxes, ad spend and message charges are shown separately before payment.",
  alternates: { canonical: "/plans" },
  openGraph: { title: "Plans and pricing — Louis Agent", description: "Monthly or yearly plans for your website, WhatsApp, social media and ads. You choose; cancel any time.", type: "website", url: "/plans" },
};

const notes: [string, string][] = [
  ["Renewal and cancellation", "Renewal: your plan stays active until the end of the paid period. Renew from your dashboard at the price shown there — nothing is charged automatically. Cancel any time from your dashboard; cancellation takes effect at the end of the paid period."],
  ["Refunds", "If we cannot deliver a service you paid for, we refund it in full. Contact support to ask."],
];

export default async function Plans({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const yearly = sp.billing === "YEARLY";
  const [plans, settings] = await Promise.all([
    db.plan.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    loadPublicSettings(),
  ]);
  const tax = taxSummary(settings);
  const allNotes: [string, string][] = [
    ["Taxes", `${tax.note} Ad spend and message charges, where they apply, are also shown separately before payment.`],
    ...notes,
  ];
  return (
    <div className="py-14 sm:py-20">
      {/* ---------- Header ---------- */}
      <div className="grid gap-8 md:grid-cols-12 md:items-end">
        <div className="md:col-span-7">
          <Eyebrow rule className="rise">Plans and pricing</Eyebrow>
          <h1 className="rise rise-1 mt-6 font-display text-[clamp(2.2rem,10vw,5.2rem)] leading-[1.0] font-[560] tracking-[-0.025em]">
            Monthly or yearly. <em className="text-accent-deep italic">You choose.</em>
          </h1>
        </div>
        <div className="rise rise-2 md:col-span-5 md:pb-2">
          <p className="lede max-w-md">
            Every plan is offered with monthly and yearly billing. Starting prices are shown below; anything extra is confirmed with you before payment.
          </p>
          {plans[0] && (
            <p className="mt-8 border-t border-line-strong pt-5">
              <span className="meta-label block">
                {plans[0].name} starts at
              </span>
              <span className="numeral mt-1 block text-[clamp(2.4rem,11vw,5rem)] text-accent-deep tabular-nums">
                {rupees(plans[0].monthlyPaise)}
                <span className="ml-2 align-baseline font-sans text-base font-medium tracking-normal text-ink-soft not-italic">/ month</span>
              </span>
            </p>
          )}
        </div>
      </div>

      <PlansClient
        initialYearly={yearly}
        taxNote={tax.short}
        plans={plans.map((p) => ({
          id: p.id, slug: p.slug, name: p.name, tagline: p.tagline, description: p.description,
          monthlyPaise: p.monthlyPaise, yearlyPaise: p.yearlyPaise, deliverables: p.deliverables,
        }))}
      />

      {/* ---------- Total cost, in one place ---------- */}
      <div className="mt-14 grid gap-6">
        <TotalCostChecklist
          title="Your total cost, in one place"
          intro="Everything you can be asked to pay, and when. Nothing else is added later without showing it to you first."
          rows={[
            {
              label: "Plan you choose",
              value: plans[0] ? `${plans[0].name} ${rupees(plans[0].monthlyPaise)}/month · ${rupees(plans[0].yearlyPaise)}/year` : "Priced above",
              note: "Each service is its own plan with its own invoice. Prices for every plan are listed above.",
            },
            {
              label: "Included template",
              value: "₹0 extra",
              note: "Included templates come with the Website plan — no separate template fee.",
            },
            {
              label: "Premium template (optional)",
              value: "One-time, at publish",
              note: "Only if you choose one. Build and preview first; the one-time price on the template page is due only when you publish, never added to your plan total.",
            },
            {
              label: "Domain",
              value: "Registration fee separate",
              note: "Publish on a Louis Agent address, or connect a domain you own. Registering a new domain costs its registration fee, shown before you confirm, and the domain stays in your name.",
            },
            {
              label: settings.taxLabel || "GST",
              value: tax.value,
              note: tax.note,
            },
            {
              label: "Ad spend and message charges",
              value: "Separate, only if you use them",
              note: "Ads and WhatsApp usage charges are paid separately and shown before you confirm. They are not part of the plan price.",
            },
            {
              label: "Renewal",
              value: "Manual — no auto-charge",
              note: "Nothing is charged automatically. Renew from your dashboard at the price shown there, or cancel any time; the plan stays active until the end of the paid period.",
            },
          ]}
        />
        <BuyerTrust />
      </div>

      {/* ---------- Fine print ---------- */}
      <div className="mt-14 grid gap-8 md:grid-cols-3">
        {allNotes.map(([t, b]) => (
          <div key={t} className="border-t border-line-strong pt-4">
            <h2 className="meta-label text-ink">{t}</h2>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-soft">{b}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
