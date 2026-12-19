import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {buttonVariants, Eyebrow} from "@/components/ui";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "How it works — Agent Louis",
  description: "From plan to live website in five steps: choose a monthly or yearly plan, confirm your order, set up your website link or domain, build from a template, and go live.",
  path: "/how-it-works",
});

const steps: [string, string][] = [
  ["Choose a plan", "Website, WhatsApp, Social Media, Ads or GEO / AI — monthly or yearly. You can start with one service and upgrade the rest later."],
  ["Confirm your order", "Our team confirms your order and sets up your service. Your invoice appears in your dashboard."],
  ["Set up your address", "In your dashboard: publish on an Agent Louis website link (/site/yourbusiness), ask us to register a domain in your name, or connect a domain you already own — custom-domain setup is assisted by our team."],
  ["Build your website", "Pick a template first. Add your business details, use the suggestion cards made for that template, then review and refine the draft before publishing."],
  ["Go live", "Publish when the draft is ready — the draft is yours to refine first, and going live is a separate step you control. The service you bought shows as Active in your dashboard; delivery status and deliverables appear on its service page. Services you have not bought stay visible with an Upgrade button."],
];

export default function Page() {
  return (
    <div className="py-14 sm:py-20">
      <div className="grid gap-12 md:grid-cols-12">
        {/* Sticky editorial header */}
        <div className="md:col-span-4">
          <div className="lg:sticky lg:top-28">
            <Eyebrow rule className="rise">How it works</Eyebrow>
            <h1 className="display-lg rise rise-1 mt-6">
              From plan to <em className="not-italic">live website.</em>
            </h1>
            <p className="lede rise rise-2 mt-5 max-w-sm">
              Five steps, in order. You can start with one service and upgrade the rest later.
            </p>
            <Link href="/plans" className={`${buttonVariants({ size: "lg", className: "w-full sm:w-auto" })} rise rise-3 mt-8`}>
              See plans <ArrowRight size={16} aria-hidden />
            </Link>
          </div>
        </div>

        {/* Numbered process */}
        <ol className="md:col-span-8">
          {steps.map(([t, b], i) => (
            <li key={t} className="grid gap-3 border-t border-line py-8 first:border-line-strong sm:grid-cols-12 sm:gap-6">
              <span className="font-display text-3xl leading-none font-bold text-accent-deep sm:col-span-2">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="sm:col-span-10">
                <h2 className="font-display text-2xl font-semibold tracking-tight">
                  <span className="sr-only">Step {i + 1}. </span>{t}
                </h2>
                <p className="mt-2.5 max-w-xl leading-relaxed text-ink-soft">{b}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/* Footer/support contact come from admin settings; refresh within a minute of an admin change. */
export const revalidate = 60;
