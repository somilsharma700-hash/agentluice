"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SitePreview, SitePreviewThumb, demoContent, sampleBusiness, sampleServices } from "@/components/site-preview";
import { buttonVariants } from "@/components/ui";

export type InstantTemplate = {
  slug: string; name: string; category: string; palette: string;
  surface: string; layout: string; tier: string;
};

/* Try-before-pay: visitor types their business name and sees it on a
   real template instantly — no account, nothing saved. Benchmark:
   Durable's generate-first flow, adapted to template-first. */
export function InstantPreview({ templates }: { templates: InstantTemplate[] }) {
  const categories = useMemo(() => [...new Set(templates.map((t) => t.category))], [templates]);
  const [name, setName] = useState("");
  const [category, setCategory] = useState(categories[0] ?? "");
  const inCategory = templates.filter((t) => t.category === category);
  const [slug, setSlug] = useState<string | null>(null);
  const [full, setFull] = useState(false);
  const template = inCategory.find((t) => t.slug === slug) ?? inCategory[0] ?? templates[0];
  if (!template) return null;

  const sample = sampleBusiness(template.category, template.slug);
  const displayName = name.trim() || sample.name;
  const content = demoContent(template);
  const headline = (content.headline ?? "").replaceAll(sample.name, displayName);

  return (
    <section aria-label="Preview your business on a template" className="mt-10 grid items-start gap-8 md:grid-cols-2">
      <div>
        <p className="eyebrow">Free preview · no account</p>
        <h2 className="display-md mt-2.5">See your business on a template</h2>
        <p className="mt-2 max-w-xl leading-relaxed text-ink-soft">
          Type your business name and pick your trade. The preview updates
          instantly — nothing is saved until you create an account.
        </p>
        <label htmlFor="instant-name" className="mt-6 block text-note font-semibold">
          Your business name
        </label>
        <input
          id="instant-name"
          value={name}
          onChange={(e) => setName(e.target.value.slice(0, 48))}
          placeholder={sample.name}
          autoComplete="organization"
          className="mt-1.5 min-h-12 w-full max-w-md rounded-full border border-line-strong bg-surface px-5 py-3 text-base outline-none focus:border-accent sm:text-body"
        />
        <p className="mt-5 text-note font-semibold">Your trade</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {categories.map((c) => (
            <button key={c} type="button" aria-pressed={c === category}
              onClick={() => { setCategory(c); setSlug(null); }}
              className={`min-h-11 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${c === category ? "border-accent bg-accent text-white" : "border-line-strong bg-surface hover:border-accent"}`}>
              {c}
            </button>
          ))}
        </div>
        {inCategory.length > 1 && (
          <>
            <p className="mt-5 text-note font-semibold">Template</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {inCategory.map((t) => (
                <button key={t.slug} type="button" aria-pressed={t.slug === template.slug}
                  onClick={() => setSlug(t.slug)}
                  className={`min-h-11 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${t.slug === template.slug ? "border-accent bg-accent text-white" : "border-line-strong bg-surface hover:border-accent"}`}>
                  {t.name}{t.tier === "PAID" ? " · Premium" : ""}
                </button>
              ))}
            </div>
          </>
        )}
        <Link
          href={`/signup?next=${encodeURIComponent(`/dashboard/builder?template=${template.slug}`)}`}
          className={`${buttonVariants({ size: "lg" })} mt-7 max-w-full text-center`}>
          Build with {template.name} <ArrowRight size={16} aria-hidden />
        </Link>
        <p className="mt-3 text-sm text-ink-soft">
          Sample services and prices shown — yours replace them in the builder.
        </p>
      </div>
      <div role="region" aria-label="Website preview" className="browser-frame">
        <div className="browser-bar">
          <span className="browser-dot" aria-hidden />
          <span className="browser-dot" aria-hidden />
          <span className="browser-dot" aria-hidden />
          <span className="browser-url">yourbusiness · preview</span>
        </div>
        <div className="bg-paper-deep/50 p-2.5">
          {full ? (
            <div className="max-h-[640px] overflow-y-auto rounded-lg bg-surface" aria-label="Full page preview, scroll inside">
              <SitePreview
                template={template}
                name={displayName}
                category={template.category}
                services={sampleServices(template.category, template.slug)}
                content={{ ...content, headline }}
                demo
              />
            </div>
          ) : (
            <SitePreviewThumb
              template={template}
              name={displayName}
              services={sampleServices(template.category, template.slug)}
              content={{ ...content, headline }}
            />
          )}
        </div>
        <button type="button" aria-pressed={full} onClick={() => setFull(!full)}
          className="mt-3 inline-flex min-h-11 items-center rounded-full border border-line-strong bg-surface px-4 py-2 text-sm font-semibold hover:border-accent">
          {full ? "Show short preview" : "See the full page"}
        </button>
        {full && <p className="mt-2 text-sm text-ink-soft">Scroll inside the frame — this is the whole page your customers would see.</p>}
      </div>
    </section>
  );
}
