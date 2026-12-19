"use client";

import { useState } from "react";
import { SitePreview, demoContent, sampleBusiness, sampleServices } from "@/components/site-preview";

export type TemplatePreviewData = {
  palette: string; surface: string; name: string; category: string;
  layout: string; sections: string; slug: string;
};

/** Full site preview — loaded as a separate chunk only when a visitor
    expands a template card, so the library page ships thumbnails. */
export default function FullPreview({ template }: { template: TemplatePreviewData }) {
  const [mobile, setMobile] = useState(false);
  return (
    <div>
      <div className="mb-2 flex gap-1" role="group" aria-label={`View size for ${template.name}`}>
        {(["Desktop", "Mobile"] as const).map((label) => {
          const isMobile = label === "Mobile";
          return (
            <button
              key={label} type="button" aria-pressed={mobile === isMobile}
              onClick={() => setMobile(isMobile)}
              className={`min-h-11 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                mobile === isMobile
                  ? "border-accent bg-accent-soft text-accent-deep"
                  : "border-line-strong bg-surface text-ink-soft hover:text-ink"
              }`}
            >{label}</button>
          );
        })}
      </div>
      <div className="preview-scroll max-h-[70vh] overflow-y-auto rounded-xl" tabIndex={0} aria-label={`${template.name} website, scroll inside to see the full page`}>
        <div className={mobile ? "mx-auto max-w-[390px]" : ""}>
        <SitePreview template={template} name={sampleBusiness(template.category, template.slug).name}
          services={sampleServices(template.category, template.slug)} content={demoContent(template)} demo />
        </div>
      </div>
    </div>
  );
}
