"use client";

import dynamic from "next/dynamic";
import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { TemplatePreviewData } from "./full-preview";

const FullPreview = dynamic(() => import("./full-preview"), {
  loading: () => (
    <p className="panel px-5 py-10 text-center text-sm text-ink-soft" role="status">
      Loading full preview…
    </p>
  ),
});

/** Thumbnail first (server-rendered, passed as children); the full
    preview chunk + markup load only on expand. */
export function ExpandablePreview({ template, children }: {
  template: TemplatePreviewData; children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const regionId = useId();
  return (
    <div>
      <div id={regionId} role="region" aria-label={`${template.name} sample preview`}>
        {open ? <FullPreview template={template} /> : children}
      </div>
      <button
        type="button" aria-expanded={open} aria-controls={regionId}
        aria-label={open ? `Show ${template.name} thumbnail` : `Preview the full ${template.name} sample site`}
        onClick={() => setOpen(!open)}
        className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent-deep"
      >
        {open ? "Show thumbnail" : "Preview full site"}
        <ChevronDown size={15} aria-hidden className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
    </div>
  );
}
