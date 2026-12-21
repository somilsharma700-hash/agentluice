import Link from "next/link";
import { Eyebrow } from "@/components/ui";
import { ArrowUpRight } from "lucide-react";
import { FaqAccordion } from "@/components/library-bits";
import { pageMetadata, faqJsonLd } from "@/lib/seo";
import { JsonLd } from "@/components/json-ld";

export const metadata = pageMetadata({
  title: "FAQ — AgentLuice",
  description: "Straight answers on AgentLuice plans: how long the website takes, what the Website plan includes, domain ownership, prices, renewal, cancellation and refunds.",
  path: "/faq",
});

const faqs: [string, string][] = [
  ["How long does the website take?", "Choose a template, add your business details, review and refine the draft, then publish on your AgentLuice website link (/site/yourbusiness). Custom-domain setup is assisted by our team and can take longer because DNS changes need time to spread — your website link stays live meanwhile."],
  ["What is included in the Website plan?", "The builder, included templates, publishing on a website link, hosting while the plan is active, and assisted custom-domain setup. Premium templates are bought separately, after building with your own details."],
  ["Who owns my domain?", "You do. Domains we register for you are set up in your name, and you can take your domain with you."],
  ["Are prices final?", "Yes — each plan has a fixed monthly price, and the price shown is the price you pay for that plan. Anything extra, like ad spend or WhatsApp message charges, is shown separately before payment, and nothing is charged without your confirmation."],
  ["How do renewal and cancellation work?", "Your plan stays active until the end of the paid period. Renew from your dashboard at the price shown there; nothing is charged automatically. Cancel any time from your dashboard and the plan ends when the paid period ends."],
  ["What is your refund rule?", "If we cannot deliver a service you paid for, we refund it in full. Contact support to ask."],
  ["Can I start with one service?", "Yes. Buy one plan, see it marked Active in your dashboard, and upgrade WhatsApp, Social Media, Ads or Google & AI listing (GEO) whenever you are ready."],
];

export default function Page() {
  return (
    <div className="py-10 sm:py-14">
      <div className="grid gap-8 md:grid-cols-12">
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
                Send an enquiry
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
      {/* FAQ schema after the list: above it, text extractors printed
          the Q1 answer again before the questions (visible duplicate).
          Search engines parse JSON-LD anywhere in the body. */}
      <JsonLd data={faqJsonLd(faqs)} />
    </div>
  );
}

/* Footer/support contact come from admin settings; refresh within a minute of an admin change. */
export const revalidate = 60;
