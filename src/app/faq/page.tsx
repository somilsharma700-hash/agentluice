import Link from "next/link";
import { Eyebrow } from "@/components/ui";
import { ArrowUpRight } from "lucide-react";
import { FaqAccordion } from "@/components/library-bits";

const faqs: [string, string][] = [
  ["How long does the website take?", "Choose a template, add your business details, review and refine the draft, then publish. Connecting your own domain can take longer because DNS changes need time to spread — your site can stay live on a Louis Agent address meanwhile."],
  ["What is included in the Website plan?", "The builder, included templates, publishing, hosting while the plan is active, and help connecting your domain. Premium templates are bought separately, after building with your own details."],
  ["Who owns my domain?", "You do. Domains we register for you are set up in your name, and you can take your domain with you."],
  ["Are prices final?", "Prices shown are starting prices. Anything extra — taxes, ad spend, message charges — is shown separately before payment."],
  ["How do renewal and cancellation work?", "Your plan stays active until the end of the paid period. Renew from your dashboard at the price shown there; nothing is charged automatically. Cancel any time from your dashboard and the plan ends when the paid period ends."],
  ["What is your refund rule?", "If we cannot deliver a service you paid for, we refund it in full. Contact support to ask."],
  ["Can I start with one service?", "Yes. Buy one plan, see it marked Active in your dashboard, and upgrade WhatsApp, Social Media, Ads or GEO / AI whenever you are ready."],
];

export default function Page() {
  return (
    <div className="py-14 sm:py-20">
      <div className="grid gap-12 md:grid-cols-12">
        {/* Sticky editorial header */}
        <div className="md:col-span-4">
          <div className="lg:sticky lg:top-28">
            <Eyebrow rule className="rise">FAQ</Eyebrow>
            <h1 className="display-lg rise rise-1 mt-6">Common questions</h1>
            <p className="lede rise rise-2 mt-5 max-w-sm">
              Straight answers on domains, prices, renewal and refunds.
            </p>
            <p className="rise rise-3 mt-8 border-t border-line pt-5 text-sm text-ink-soft">
              Something else on your mind?{" "}
              <Link href="/contact" className="group inline-flex min-h-11 items-center gap-0.5 font-semibold text-accent-deep">
                Send an inquiry
                <ArrowUpRight size={14} aria-hidden className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            </p>
          </div>
        </div>

        {/* Accordion */}
        <div className="md:col-span-8">
          <FaqAccordion faqs={faqs} />
        </div>
      </div>
    </div>
  );
}

/* Footer/support contact come from admin settings; refresh within a minute of an admin change. */
export const revalidate = 60;
