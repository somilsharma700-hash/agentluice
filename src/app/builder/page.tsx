import Link from "next/link";
import { ArrowRight, Check, X } from "lucide-react";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { rupees, monthlyEquivalent } from "@/lib/catalog";
import { Badge, buttonVariants } from "@/components/ui";
import { SitePreviewThumb, demoContent, sampleServices, sampleBusiness } from "@/components/site-preview";
import { WebsiteProof } from "../service-page";
import { pageMetadata } from "@/lib/seo";
import { PlanCta } from "@/components/plan-cta";
import { InstantPreview } from "@/components/instant-preview";
export const dynamic = "force-dynamic";
export const metadata = pageMetadata({
  title: "Website builder — AgentLuice",
  description: "Pick a template, answer a few business questions, use ready-made suggestions, and publish on a website link. Custom-domain setup is assisted by our team, and your domain stays in your name.",
  path: "/builder",
  ogDescription: "Template-first website building for local businesses, with your own name, services, prices and photos.",
});

const POINTS = [
  "Pick a template — basic included, premium seen in full first.",
  "Add your details, use ready-made suggestions.",
  "Review, refine, publish on your website link.",
  "Shows Active in your dashboard. Edit and republish anytime.",
];

export default async function Page() {
  const [plan, templates] = await Promise.all([
    db.plan.findUnique({ where: { slug: "website" } }),
    db.template.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  // One demo per trade, so the strip never repeats a sample business.
  const demos = [...new Map(templates.map((t) => [t.category, t])).values()].slice(0, 3);
  if (!plan || !plan.active) notFound();
  return (
    <div className="py-10 sm:py-14">
      <div className="grid items-start gap-10 md:grid-cols-2">
      <div className="rise max-w-3xl">
        <p className="eyebrow">{plan!.name} plan</p>
        <h1 className="display-xl mt-4">{plan!.tagline}</h1>
        <p className="lede mt-5">{plan!.description.replaceAll("a AgentLuice", "an AgentLuice").replaceAll("AgentLuice", "AgentLuice")}</p>
        <p className="mt-6 text-lg font-semibold tabular-nums">{rupees(plan!.monthlyPaise)}<span className="text-sm font-medium text-ink-soft"> / month · or {rupees(plan!.yearlyPaise)} / year</span></p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <PlanCta checkoutPath={`/checkout?plan=${plan!.slug}&billing=MONTHLY`} planName={plan!.name} iconSize={16}
            className={buttonVariants({ size: "lg", className: "w-full sm:w-auto" })} />
          <Link href="#try-preview" className={buttonVariants({ variant: "outline", size: "lg", className: "w-full sm:w-auto" })}>
            Try it with your business name
          </Link>
          <Link href="/templates" className="inline-flex min-h-11 items-center text-sm font-semibold text-accent-deep underline tap-inline underline-offset-4">
            Browse templates
          </Link>
        </div>
      </div>
      <div className="rise rise-2 [&>figure]:mt-0">
        <WebsiteProof />
      </div>
      </div>

      {/* how the builder runs, step by step */}
      <ol className="pub-card rise rise-1 mt-8 grid gap-px overflow-hidden bg-line sm:grid-cols-2 md:grid-cols-4">
        {POINTS.map((point, i) => (
          <li key={point} className="bg-surface p-6">
            <p className="eyebrow">
              STEP {String(i + 1).padStart(2, "0")}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">{point}</p>
          </li>
        ))}
      </ol>

      <div id="try-preview" className="scroll-mt-24">
        <InstantPreview templates={templates.map((t) => ({ slug: t.slug, name: t.name, category: t.category, palette: t.palette, surface: t.surface, layout: t.layout, tier: t.tier }))} />
      </div>

      {/* live template demos */}
      <div className="mt-10 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Template library</p>
          <h2 className="display-md mt-2.5">Start from a designed template</h2>
          <p className="mt-2 max-w-xl leading-relaxed text-ink-soft">
            Complete one-page websites — services, prices and WhatsApp booking built in. Tap one for the full preview.
          </p>
        </div>
        <Link href="/templates" className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent-deep underline tap-inline underline-offset-4">
          All templates <ArrowRight size={14} aria-hidden />
        </Link>
      </div>
      <div className="mt-7 grid items-start gap-6 md:grid-cols-3">
        {demos.map((t) => (
          <div key={t.id} className="group">
            <Link href={`/templates/${t.slug}`} className="block">
            <div aria-hidden="true" className="browser-frame pub-frame transition duration-300 group-hover:-translate-y-1.5 group-hover:shadow-lift">
              <div className="browser-bar">
                <span className="browser-dot" aria-hidden />
                <span className="browser-dot" aria-hidden />
                <span className="browser-dot" aria-hidden />
                <span className="browser-url">templates/{t.slug}</span>
              </div>
              <div className="bg-paper-deep/50 p-1.5">
                <SitePreviewThumb template={t} name={sampleBusiness(t.category, t.slug).name} services={sampleServices(t.category, t.slug)} content={demoContent(t)} />
              </div>
            </div>
            <p className="mt-3 flex flex-wrap items-center gap-2 text-sm font-semibold">
              {t.name}
              <Badge tone={t.tier === "PAID" ? "premium" : "active"}>
                {t.tier === "PAID" ? `Premium · ${rupees(t.pricePaise)} one-time` : "Included with Website plan"}
              </Badge>
              <span className="inline-flex items-center gap-1 font-semibold text-accent-deep">
                Full preview <ArrowRight size={14} aria-hidden className="transition-transform group-hover:translate-x-0.5" />
              </span>
            </p>
            </Link>
          </div>
        ))}
      </div>

      <div className="mt-10 grid items-start gap-6 md:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          <section className="pub-card p-6 sm:p-8">
            <h2 className="display-md">What is included</h2>
            <ul className="mt-5 grid gap-x-8 gap-y-3 text-sm leading-relaxed text-ink-soft sm:grid-cols-2">
              {plan!.deliverables.replaceAll("a AgentLuice", "an AgentLuice").replaceAll("AgentLuice", "AgentLuice").split("\n").filter(Boolean).map((x) => (
                <li key={x} className={`flex gap-2.5 ${x.startsWith("Not included:") ? "text-ink-faint" : ""}`}>
                  {x.startsWith("Not included:") ? (
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-danger-soft text-danger">
                      <X size={12} aria-hidden />
                    </span>
                  ) : (
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-deep">
                      <Check size={12} aria-hidden />
                    </span>
                  )}
                  {x}
                </li>
              ))}
            </ul>
          </section>
          <details className="group pub-card px-6 py-2 sm:px-8">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 py-3 [&::-webkit-details-marker]:hidden"><span className="display-md">Before you publish</span><span aria-hidden className="text-xl leading-none text-accent-deep transition-transform group-open:rotate-45">+</span></summary>
            <ul className="mt-5 space-y-4">
              {[
                ["Your address", "Publish on an AgentLuice website link (/site/yourbusiness). Custom-domain setup is assisted by our team — buy a domain or connect your own, and it stays in your name."],
                ["Premium templates", "Build with a premium template freely; you pay for it once, only when you publish."],
                ["Your words stay yours", "Suggestion cards never overwrite text you edited yourself, and no invented reviews, prices or results go on your website."],
              ].map(([title, body]) => (
                <li key={title} className="flex gap-4 text-sm leading-relaxed text-ink-soft">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-deep">
                    <Check size={13} aria-hidden />
                  </span>
                  <span><strong className="font-semibold text-ink">{title}.</strong> {body}</span>
                </li>
              ))}
            </ul>
            <div className="pb-4" />
          </details>
        </div>

        <aside className="band-ink rounded-2xl p-6 sm:p-8 lg:sticky lg:top-24">
          <p className="meta-label text-paper/60">Monthly price</p>
          <p className="mt-3">
            <span className="text-5xl font-bold tracking-tight tabular-nums">{rupees(plan!.monthlyPaise)}</span>{" "}
            <span className="text-sm text-paper/70">/ month</span>
          </p>
          <p className="mt-2 text-sm tabular-nums">or {rupees(plan!.yearlyPaise)} / year ({monthlyEquivalent(plan!.yearlyPaise)}/month billed yearly)</p>
          <p className="mt-5 border-t border-white/15 pt-5 text-xs leading-relaxed">
            Ad spend and message charges, where they apply, are shown separately before payment. Cancel any time from your dashboard; the plan stays active until the end of the paid period.
          </p>
          <PlanCta checkoutPath={`/checkout?plan=${plan!.slug}&billing=MONTHLY`} planName={plan!.name}
            className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-paper px-5 py-3 text-sm font-semibold text-ink transition-transform hover:-translate-y-px" />
          <Link href="/contact" className="mt-4 block text-center text-sm font-semibold text-paper underline tap-inline underline-offset-4">
            Ask us first
          </Link>
        </aside>
      </div>
    </div>
  );
}
