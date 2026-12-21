import Link from "next/link";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { PlansClient } from "./plans-client";
import { BuyerTrust, TotalCostChecklist } from "@/components/buyer-trust";
import { pageMetadata } from "@/lib/seo";
export const revalidate = 60;
export const metadata = pageMetadata({
  title: "Plans and pricing — AgentLuice",
  description: "Monthly or yearly Website, WhatsApp, Social Media, Ads and GEO / AI plans for local businesses. Prices shown up front, with ad spend and message charges kept separate.",
  path: "/plans",
  ogDescription: "Monthly or yearly plans for your website, WhatsApp, social media and ads. You choose; cancel any time.",
});

const notes: [string, string][] = [
  ["Renewal and cancellation", "Renewal: your plan stays active until the end of the paid period, with a short grace window after it to renew before the service pauses. Renew from your dashboard at the price shown there — nothing is charged automatically. Cancel any time from your dashboard: if you cancel before the paid period ends, the plan stays active until that period ends and does not renew (the grace window does not apply after a cancellation); if you cancel during the grace window, the service stops straight away."],
  ["Refunds", "If we cannot deliver a service you paid for, we refund it in full. Contact support to ask."],
];

export default async function Plans({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const yearly = sp.billing?.toUpperCase() === "YEARLY";
  // Select only rendered fields — full rows bloat the RSC payload.
  const plans = await db.plan.findMany({
    where: { active: true }, orderBy: { sortOrder: "asc" },
    select: { id: true, slug: true, name: true, tagline: true, description: true, monthlyPaise: true, yearlyPaise: true, deliverables: true },
  });
  const allNotes: [string, string][] = [
    ["Separate charges", "Ad spend and WhatsApp message charges, where they apply, are paid separately and shown before you confirm. They are not part of the plan price."],
    ...notes,
  ];
  return (
    <div className="py-10 sm:py-14">
      {/* ---------- Header: services + prices in the first screen ---------- */}
      <h1 className="rise font-display text-[32px] leading-tight font-bold tracking-tight sm:text-[40px]">
        Services and prices
      </h1>
      <p className="rise rise-1 mt-2 max-w-2xl text-[15px] leading-relaxed text-ink-soft">
        Each service is priced separately — monthly or yearly, cancel any time. Select a service to see what is included; extra charges, where they apply, are shown before payment.
      </p>
      <PlansClient
        initialYearly={yearly}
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
              note: "Only if you choose one. Build first; the one-time price on the template page is due only when you publish, never added to your plan total.",
            },
            {
              label: "Domain",
              value: "Registration fee separate",
              note: "Publish on your AgentLuice website link (/site/yourbusiness). Custom-domain setup is assisted by our team. Registering a new domain costs its registration fee, shown before you confirm, and the domain stays in your name.",
            },
            {
              label: "Ad spend and message charges",
              value: "Separate, only if you use them",
              note: "Ads and WhatsApp usage charges are paid separately and shown before you confirm. They are not part of the plan price.",
            },
            {
              label: "Renewal",
              value: "Manual — no auto-charge",
              note: "Nothing is charged automatically. Renew from your dashboard at the price shown there, or cancel any time; cancelling before the paid period ends keeps the plan active until that period ends (no grace window after cancelling), and cancelling during the post-period grace window stops the service straight away.",
            },
          ]}
        />
        <BuyerTrust />
      </div>

      {/* ---------- Fine print ---------- */}
      <div className="mt-14 grid gap-8 md:grid-cols-3">
        {allNotes.map(([t, b]) => (
          <div key={t} className="pub-card pub-card-hover p-5">
            <h2 className="meta-label text-ink">{t}</h2>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-soft">{b}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
