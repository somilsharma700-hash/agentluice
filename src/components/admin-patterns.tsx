"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

/** Inline edit feedback: changing a wrapped field saves the whole
 *  row form immediately and says so ("Saving…") until the server
 *  round-trip lands with its notice. There is no separate Save
 *  button for these fields, so nothing looks unsaved. */
export function AutoSubmitField({ children, className }: {
  children: React.ReactNode; className?: string;
}) {
  const [saving, setSaving] = useState(false);
  return (
    <span className={className ?? "contents"}
      onChange={(e) => {
        setSaving(true);
        (e.target as HTMLElement).closest("form")?.requestSubmit();
      }}>
      {children}
      {saving && (
        <span role="status" className="inline-flex min-h-10 max-sm:min-h-11 items-center text-note font-semibold whitespace-nowrap text-ink-soft">
          Saving…
        </span>
      )}
    </span>
  );
}

/** Inline status edit: changing the select saves the whole row form
 *  immediately, with visible Saving… feedback (AutoSubmitField). */
export function InlineStatusSelect({ name, defaultValue, options, className, ariaLabel }: {
  name: string; defaultValue: string;
  options: [string, string][]; className?: string; ariaLabel: string;
}) {
  return (
    <AutoSubmitField>
      <select name={name} defaultValue={defaultValue} className={className} aria-label={ariaLabel}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </AutoSubmitField>
  );
}

const UNDO_MS = 8000;

/** Undo-toast delete for a lead row. The row hides at once; the
 *  delete commits when the undo window ends — by timer, by toast
 *  dismiss/auto-close, by leaving the page (pagehide), or by the
 *  row unmounting (in-app navigation). Commit is a keepalive fetch
 *  to the delete route, never a form submit that page unload can
 *  abort, so a delete the user saw can never silently not happen.
 *  Undo restores the row and nothing was sent. If the commit fails
 *  while the page is still here, the row comes back with an error
 *  toast — no silent loss either way. */
export function UndoDeleteLead({ id, name }: { id: string; name: string }) {
  const state = useRef<"idle" | "pending" | "undone" | "sent">("idle");
  const cleanupRef = useRef<(() => void) | null>(null);

  // In-app navigation unmounts the row: commit a pending delete
  // instead of dropping it (keepalive fetch survives the route change).
  useEffect(() => () => { cleanupRef.current?.(); }, []);

  const start = (btn: HTMLButtonElement) => {
    if (state.current === "pending") return;
    state.current = "pending";
    const row = btn.closest("tr");
    const prevDisplay = row?.style.display ?? "";
    if (row) row.style.display = "none";

    const commit = () => {
      if (state.current !== "pending") return;
      state.current = "sent";
      cleanupRef.current = null;
      window.removeEventListener("pagehide", commit);
      clearTimeout(timer);
      fetch("/api/admin/leads/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
        keepalive: true,
        credentials: "same-origin",
      }).then((res) => {
        if (res.ok) return;
        throw new Error(String(res.status));
      }).catch(() => {
        // Still on the page and the delete did not land: put the
        // row back and say so, rather than pretending it deleted.
        if (document.visibilityState === "hidden") return;
        state.current = "idle";
        if (row) row.style.display = prevDisplay;
        toast.error(`Could not delete the enquiry from ${name}. It is back in the list — please try again.`);
      });
    };
    const timer = setTimeout(commit, UNDO_MS);
    cleanupRef.current = commit;
    window.addEventListener("pagehide", commit);

    toast(`Enquiry from ${name} will be deleted`, {
      description: "Undo within 8 seconds if this was a mistake.",
      duration: UNDO_MS,
      action: {
        label: "Undo",
        onClick: () => {
          if (state.current !== "pending") return;
          state.current = "undone";
          cleanupRef.current = null;
          window.removeEventListener("pagehide", commit);
          clearTimeout(timer);
          if (row) row.style.display = prevDisplay;
          state.current = "idle";
        },
      },
      onAutoClose: commit,
      onDismiss: commit,
    });
  };

  return (
    <button type="button" onClick={(e) => start(e.currentTarget)}
      className="mt-1 inline-flex min-h-10 max-sm:min-h-11 items-center text-note font-semibold whitespace-nowrap text-danger underline-offset-4 hover:underline">
      <span className="sm:hidden">Delete</span><span className="hidden sm:inline">Delete enquiry</span>
    </button>
  );
}
