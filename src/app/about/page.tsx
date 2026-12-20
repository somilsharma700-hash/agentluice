import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Eyebrow } from "@/components/ui";
import { BuyerTrust } from "@/components/buyer-trust";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "About — AgentLuice",
  description: "AgentLuice helps local businesses get a website, WhatsApp, social media, ads and correct Google/AI listings on simple monthly plans.",
  path: "/about",
});

const rows: [string, string][] = [
  ["What AgentLuice is", "One monthly service for local businesses: a website built from templates, WhatsApp enquiry handling, social media posts, ad campaigns, and correct business details on Google and in AI answers. You see every service, order and invoice in one dashboard."],
  ["Who it is for", "Salons, clinics, cafes, coaching centres, boutiques, gyms and other local businesses that want customers to find them, message them and book — without hiring a full-time marketing team or learning five different tools."],
  ["How we work", "Pick a plan, see the full price before checkout, and approve before anything starts. Purchased services show as Active in your dashboard; the rest stay clearly marked as upgrades. Our team tracks delivery, support and renewals in the same system you see."],
  ["Honest about proof", "We are new, so we will not show you invented reviews or borrowed results. Instead, look at the demo website and try the builder before you pay — that is exactly the kind of site your business would get."],
  ["Your ownership", "Your domain stays in your name, your website content is yours, and monthly plans stay monthly. If you leave, your domain goes with you."],
];

export default function Page() {
  return (
    <div className="py-14 sm:py-20">
      <div className="grid gap-8 md:grid-cols-12 md:items-end">
        <div className="md:col-span-8">
          <Eyebrow rule className="rise">About</Eyebrow>
          <h1 className="display-xl rise rise-1 mt-6">
            A growth team for local businesses, <em className="not-italic">on simple monthly plans.</em>
          </h1>
        </div>
        <p className="lede rise rise-2 max-w-md md:col-span-4 md:pb-2">
          Website, WhatsApp, social media, ads and correct listings — set up and looked after for you.
        </p>
      </div>

      <div className="mt-14">
        {rows.map(([t, b], i) => (
          <section key={t} className="grid gap-3 border-t border-line py-8 first:border-line-strong sm:grid-cols-12 sm:gap-6">
            <span className="font-mono text-xs font-semibold tracking-[0.2em] text-brass sm:col-span-1 sm:pt-1.5">
              {String(i + 1).padStart(2, "0")}
            </span>
            <h2 className="font-display text-2xl font-semibold tracking-tight sm:col-span-4">{t}</h2>
            <p className="max-w-xl leading-relaxed text-ink-soft sm:col-span-7">{b}</p>
          </section>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/site/demo" className="inline-flex min-h-11 items-center gap-2 rounded-md bg-ink px-6 py-3 font-semibold text-paper">
          See the demo website <ArrowRight size={16} aria-hidden />
        </Link>
        <Link href="/plans" className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-6 py-3 font-semibold">
          See plans and prices
        </Link>
        <Link href="/contact" className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-6 py-3 font-semibold">
          Talk to us
        </Link>
      </div>

      <div className="mt-10">
        <BuyerTrust />
      </div>
    </div>
  );
}
