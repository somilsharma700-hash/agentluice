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
      className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface-2/60 px-3.5 py-2.5">
      {ids.map((id) => <input key={id} type="hidden" name="ids" value={id} />)}
      <label className="inline-flex items-center gap-2 text-[13px] font-medium">
        <input type="checkbox" className="h-4 w-4 accent-[#2563eb]"
          aria-label="Select all new leads on this page"
          onChange={(e) => toggleAll(e.target.checked)} />
        Select new leads
      </label>
      <span className="text-[13px] text-ink-soft tabular-nums" aria-live="polite">
        {ids.length ? `${ids.length} selected` : "None selected"}
      </span>
      <button type="submit" disabled={!ids.length}
        className="ml-auto inline-flex min-h-11 items-center justify-center rounded-full bg-accent px-4 py-1.5 text-[13px] font-semibold text-white transition hover:bg-accent-deep disabled:pointer-events-none disabled:opacity-40">
        Mark selected as contacted
      </button>
    </form>
  );
}
