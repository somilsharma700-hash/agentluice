"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { ArrowRight, Monitor, Smartphone } from "lucide-react";
import { SitePreview, demoContent, sampleBusiness, sampleServices } from "@/components/site-preview";
import { buttonVariants } from "@/components/ui-primitives";

export type PreviewTemplate = {
  palette: string; surface: string; name: string; category: string;
  layout: string; sections: string; slug: string;
};

/** Big try-before-you-buy preview stage for the template detail page.
    Desktop/mobile toggle, plus a business-name input: typing your own
    name puts it on the preview instantly (nothing is saved), and the
    build link carries it into the builder basics form. Empty input
    falls back to the labelled sample business for the category. */
export function PreviewStage({ template, signedIn = false }: { template: PreviewTemplate; signedIn?: boolean }) {
  const [mobile, setMobile] = useState(false);
  const [businessName, setBusinessName] = useState("");
  const inputId = useId();
  // Phones start on the mobile preview — the desktop layout should
  // not shrink to fit a small screen (docs/59).
  useEffect(() => {
    if (window.matchMedia("(max-width: 639px)").matches) setMobile(true);
  }, []);
  const sample = sampleBusiness(template.category, template.slug);
  const typed = businessName.trim().slice(0, 80);
  const displayName = typed || sample.name;
  const content = demoContent(template);
  const headline = (content.headline ?? "").replaceAll(sample.name, displayName);
  const builderTarget = `/dashboard/builder?template=${template.slug}${typed ? `&name=${encodeURIComponent(typed)}` : ""}`;
  const buildHref = signedIn ? builderTarget : `/signup?next=${encodeURIComponent(builderTarget)}`;
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-end gap-x-4 gap-y-3">
        <div className="min-w-0 flex-1 basis-64">
          <label htmlFor={inputId} className="block text-note font-semibold">
            Preview with your business name
          </label>
          <input
            id={inputId}
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value.slice(0, 80))}
            placeholder={sample.name}
            autoComplete="organization"
            maxLength={80}
            className="mt-1.5 min-h-12 w-full max-w-md rounded-full border border-line-strong bg-surface px-5 py-3 text-base outline-none focus:border-accent sm:text-body"
          />
        </div>
        <div className="flex rounded-full border border-line-strong bg-surface p-1" role="group" aria-label={`View size for ${template.name}`}>
          {([
            { label: "Desktop", isMobile: false, Icon: Monitor },
            { label: "Mobile", isMobile: true, Icon: Smartphone },
          ] as const).map(({ label, isMobile, Icon }) => (
            <button
              key={label} type="button" aria-pressed={mobile === isMobile}
              onClick={() => setMobile(isMobile)}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                mobile === isMobile ? "bg-ink text-paper" : "text-ink-soft hover:text-ink"
              }`}
            >
              <Icon size={15} aria-hidden /> {label}
            </button>
          ))}
        </div>
      </div>
      <p className="meta-label mb-3" aria-live="polite">
        {typed ? `${displayName} · your name on this template` : `${sample.name} · sample business`} · scroll inside to see the full website
      </p>
      <div className="browser-frame">
        <div className="browser-bar">
          <span className="browser-dot" aria-hidden />
          <span className="browser-dot" aria-hidden />
          <span className="browser-dot" aria-hidden />
          <span className="browser-url">{displayName}</span>
          <span className="meta-label ml-auto hidden sm:block">
            {mobile ? "390px" : "Desktop"}
          </span>
        </div>
        <div className="preview-scroll max-h-[68vh] bg-paper-deep/50 p-3 transition-all md:max-h-[72vh] md:p-4 lg:max-h-[78vh] lg:p-5" tabIndex={0} aria-label="Template website, scroll inside to see the full page">
          <div className={mobile ? "mx-auto max-w-[390px] overflow-hidden rounded-2xl border border-line-strong shadow-[var(--shadow-lift)]" : ""}>
            <SitePreview
              template={template}
              name={displayName}
              services={sampleServices(template.category, template.slug)}
              content={{ ...content, headline }}
              demo
            />
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className="min-w-0 flex-1 basis-64 text-sm leading-relaxed text-ink-soft">
          {typed
            ? "Sample services and prices are still shown — yours replace them in the builder. Nothing is saved yet."
            : "Type your business name above to see it on this template. Your services and prices replace the sample text in the builder."}
        </p>
        {typed && (
          <Link href={buildHref} className={buttonVariants({ size: "md" })}>
            Build with this name <ArrowRight size={15} aria-hidden />
          </Link>
        )}
      </div>
    </div>
  );
}
