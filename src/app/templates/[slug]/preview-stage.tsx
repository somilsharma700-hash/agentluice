"use client";

import { useEffect, useState } from "react";
import { Monitor, Smartphone } from "lucide-react";
import { SitePreview, demoContent, sampleBusiness, sampleServices } from "@/components/site-preview";

export type PreviewTemplate = {
  palette: string; surface: string; name: string; category: string;
  layout: string; sections: string; slug: string;
};

/** Big try-before-you-buy preview stage for the template detail page.
    Desktop/mobile toggle; content is the labelled sample business for
    the category — the visitor's own details replace it in the builder. */
export function PreviewStage({ template }: { template: PreviewTemplate }) {
  const [mobile, setMobile] = useState(false);
  // Phones start on the mobile preview — the desktop layout should
  // not shrink to fit a small screen (docs/59).
  useEffect(() => {
    if (window.matchMedia("(max-width: 639px)").matches) setMobile(true);
  }, []);
  const sample = sampleBusiness(template.category, template.slug);
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <div className="flex rounded-full border border-line-strong bg-surface p-1" role="group" aria-label={`Preview size for ${template.name}`}>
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
        <p className="meta-label">Template preview · sample: {sample.name} · scroll inside</p>
      </div>
      <div className="browser-frame">
        <div className="browser-bar">
          <span className="browser-dot" aria-hidden />
          <span className="browser-dot" aria-hidden />
          <span className="browser-dot" aria-hidden />
          <span className="browser-url">Template preview</span>
          <span className="meta-label ml-auto hidden sm:block">
            {mobile ? "390px" : "Desktop"}
          </span>
        </div>
        <div className="preview-scroll max-h-[68vh] bg-paper-deep/50 p-3 transition-all md:max-h-[72vh] md:p-4 lg:max-h-[78vh] lg:p-5" tabIndex={0} aria-label="Template preview, scroll inside to see the full sample website">
          <div className={mobile ? "mx-auto max-w-[390px] overflow-hidden rounded-[1.6rem] border border-line-strong shadow-[var(--shadow-lift)]" : ""}>
            <SitePreview
              template={template}
              name={sample.name}
              services={sampleServices(template.category, template.slug)}
              content={demoContent(template)}
              demo
            />
          </div>
        </div>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-ink-soft">
        Sample content only — your name, services and prices replace it in the builder.
      </p>
    </div>
  );
}
