"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui";
import { SitePreviewThumb, type SiteContent } from "@/components/site-preview";

const rupees = (paise: number) => "₹" + Math.round(paise / 100).toLocaleString("en-IN");

export type CounterItem = {
  slug: string;
  name: string;
  category: string;
  tier: string;
  pricePaise: number;
  template: { palette: string; surface: string; name: string; category: string; layout: string };
  sampleName: string;
  services: string;
  content: SiteContent;
};

/**
 * The shop counter: pick a trade, see that trade's real sample
 * website (same preview renderer as the template library), the
 * template's price and the Website plan price, then step through
 * to the template or straight to checkout. All data is passed in
 * from the server page — nothing is invented here.
 */
export function HeroCounter({ items, websitePlan }: {
  items: CounterItem[];
  websitePlan: { slug: string; name: string; monthlyPaise: number } | null;
}) {
  const [active, setActive] = useState(0);
  const item = items[active] ?? items[0];
  if (!item) return null;
  return (
    <div className="panel overflow-hidden">
      <div className="flex items-baseline justify-between gap-3 border-b border-line px-5 py-3.5">
        <p className="font-display text-lg font-semibold tracking-tight">At the counter</p>
        <p className="font-mono text-[10px] font-semibold tracking-[0.18em] text-ink-faint uppercase">
          Live sample · pick your trade
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5 px-5 pt-4" role="group" aria-label="Sample business category">
        {items.map((t, i) => (
          <button
            key={t.slug}
            type="button"
            aria-pressed={i === active}
            onClick={() => setActive(i)}
            className={`min-h-11 rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-colors ${
              i === active
                ? "border-accent bg-accent text-white"
                : "border-line-strong bg-surface text-ink-soft hover:border-ink hover:text-ink"
            }`}
          >
            {t.category}
          </button>
        ))}
      </div>

      <div key={item.slug} className="rise px-5 pt-4">
        <Link href={`/templates/${item.slug}`} className="block" aria-label={`View ${item.name} template details`}>
        <SitePreviewThumb
          template={item.template}
          name={item.sampleName}
          services={item.services}
          content={item.content}
        />
        </Link>
      </div>

      <div className="px-5 py-5" aria-live="polite">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p className="font-display text-lg font-semibold tracking-tight">
            {item.name}
            <span className="ml-2 align-middle font-sans text-xs font-semibold text-ink-soft">
              {item.tier === "PAID" ? `Premium · ${rupees(item.pricePaise)} one-time` : "Included with the Website plan"}
            </span>
          </p>
          {websitePlan && (
            <p className="text-sm text-ink-soft tabular-nums">
              {websitePlan.name} plan{" "}
              <strong className="text-base font-bold text-ink">{rupees(websitePlan.monthlyPaise)}</strong> / month
            </p>
          )}
        </div>
        <div className="mt-4 flex flex-wrap gap-2.5">
          {websitePlan && (
            <Link
              href={`/checkout?plan=${websitePlan.slug}&billing=MONTHLY&template=${item.slug}`}
              className={buttonVariants({ size: "md" })}
            >
              Choose {websitePlan.name} <ArrowRight size={15} aria-hidden />
            </Link>
          )}
          <Link
            href={`/templates/${item.slug}`}
            className={buttonVariants({ variant: "outline", size: "md" })}
          >
            View {item.name} template
          </Link>
        </div>
        {websitePlan && (
          <p className="mt-3 text-sm text-ink-soft">
            First month total: <strong className="text-ink">{rupees(websitePlan.monthlyPaise + (item.tier === "PAID" ? item.pricePaise : 0))}</strong>
            {item.tier === "PAID" ? ` (${rupees(websitePlan.monthlyPaise)} plan + ${rupees(item.pricePaise)} template, one-time)` : " (template included)"} plus taxes where they apply.
          </p>
        )}
        <p className="mt-3 text-xs leading-relaxed text-ink-faint">
          Sample business and photo. Your name, services and prices replace this text in the builder.
        </p>
      </div>
    </div>
  );
}
