"use client";

import { useEffect, useState } from "react";
import { adminBulkLeadContactedAction } from "./actions";

/**
 * Bulk bar for the leads table. The checkboxes live in table rows that each
 * contain their own per-lead form, so they cannot be wrapped in this form;
 * this bar mirrors the checked ids into hidden inputs instead. Only NEW
 * leads are selectable (the server action enforces the same rule).
 */
export function BulkLeadBar() {
  const [ids, setIds] = useState<string[]>([]);

  useEffect(() => {
    const boxes = () =>
      [...document.querySelectorAll<HTMLInputElement>('input[type="checkbox"][data-bulk-lead]')];
    const sync = () => setIds(boxes().filter((b) => b.checked).map((b) => b.value));
    sync();
    document.addEventListener("change", sync);
    return () => document.removeEventListener("change", sync);
  }, []);

  const toggleAll = (checked: boolean) => {
    document
      .querySelectorAll<HTMLInputElement>('input[type="checkbox"][data-bulk-lead]')
      .forEach((b) => { b.checked = checked; });
    setIds(checked
      ? [...document.querySelectorAll<HTMLInputElement>('input[type="checkbox"][data-bulk-lead]')].map((b) => b.value)
      : []);
  };

  return (
    <form action={adminBulkLeadContactedAction}
      className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-line bg-surface-2/60 px-3 py-1.5 max-sm:order-1 max-sm:mt-0 max-sm:min-w-0 max-sm:flex-1 max-sm:gap-x-2 max-sm:px-2 max-sm:py-0.5">
      {ids.map((id) => <input key={id} type="hidden" name="ids" value={id} />)}
      <label className="inline-flex min-h-10 max-sm:min-h-11 cursor-pointer items-center gap-2 text-note font-medium whitespace-nowrap">
        <input type="checkbox" className="h-5 w-5 accent-accent"
          aria-label="Select all new leads on this page"
          onChange={(e) => toggleAll(e.target.checked)} />
        Select new leads
      </label>
      <span className={`text-note whitespace-nowrap text-ink-soft tabular-nums ${ids.length ? "" : "max-sm:sr-only"}`} aria-live="polite">
        {ids.length ? `${ids.length} selected` : "None selected"}
      </span>
      <button type="submit" disabled={!ids.length}
        className={`ml-auto inline-flex min-h-10 max-sm:min-h-11 items-center justify-center rounded-full bg-accent px-3.5 py-1.5 text-note font-semibold whitespace-nowrap text-white transition hover:bg-accent-deep disabled:pointer-events-none disabled:opacity-40 ${ids.length ? "" : "max-sm:hidden"}`}>
        Mark selected as contacted
      </button>
    </form>
  );
}
