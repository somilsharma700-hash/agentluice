import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {buttonVariants, Eyebrow} from "@/components/ui";
import { BuyerTrust } from "@/components/buyer-trust";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Trust & support — Agent Louis",
  description: "Agent Louis ownership, refund, data-export, support and security rules, stated plainly before you pay. Your domain stays in your name; no lock-in tricks.",
  path: "/trust",
});

const rows: [string, string][] = [
  ["Your domain stays yours", "Domains are set up in your name. If you leave, your domain goes with you. We do not hold your domain hostage."],
  ["Refunds", "If we cannot deliver a service you paid for, we refund it in full. Contact support to ask."],
  ["Your data, exportable", "You can download your orders and invoices from your dashboard at any time. Your website content is yours; ask support for a copy of your data and we will provide it."],
  ["Support model", "Message us from your dashboard Support page or the contact form. Inquiries and orders reach our team dashboard; service status updates appear in your dashboard, and our team gets back to you."],
  ["Updates", "Order and service updates appear in your dashboard — check there for the latest status of every service."],
  ["Security basics", "Accounts are password-protected, team access to client content is logged with a recorded purpose, and your data is checked by ownership on every request."],
  ["No lock-in tricks", "Monthly plans stay monthly. Prices are shown before checkout. Ad spend and message charges stay separate and visible."],
];

export default function Page() {
  return (
    <div className="py-14 sm:py-20">
      {/* Header */}
      <div className="grid gap-8 md:grid-cols-12 md:items-end">
        <div className="md:col-span-8">
          <Eyebrow rule className="rise">Trust &amp; support</Eyebrow>
          <h1 className="display-xl rise rise-1 mt-6">
            Clear rules, <em className="not-italic">before you pay.</em>
          </h1>
        </div>
        <p className="lede rise rise-2 max-w-md md:col-span-4 md:pb-2">
          Ownership, refunds, support and security — stated plainly, in one place.
        </p>
      </div>

      {/* Rules */}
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

      <div className="mt-10">
        <BuyerTrust />
      </div>

      {/* Closing band */}
      <section className="band-ink mt-10 rounded-3xl px-6 py-10 sm:px-10 lg:flex lg:items-center lg:justify-between lg:gap-10 lg:px-14 lg:py-12">
        <h2 className="display-md max-w-xl">Questions about any of this? Ask before you choose a plan.</h2>
        <Link href="/contact" className="mt-6 inline-flex shrink-0 items-center gap-2 rounded-md bg-paper px-6 py-3 text-base font-semibold text-ink transition-colors hover:bg-brass-soft lg:mt-0">
          Talk to us <ArrowRight size={16} aria-hidden />
        </Link>
      </section>
    </div>
  );
}

/* Footer/support contact come from admin settings; refresh within a minute of an admin change. */
export const revalidate = 60;
