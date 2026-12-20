"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useScrollLock } from "@/components/use-scroll-lock";

export type PaletteItem = { href: string; label: string; hint?: string };

/* Admin command palette (Ctrl/Cmd+K): jump to any admin screen the signed-in
   role may open. Items come from the layout's permission-filtered list, so
   the palette never offers a door the sidebar hides. Keyboard: type to
   filter, arrows to move, Enter to open, Esc to close. */
export function CommandPalette({ items }: { items: PaletteItem[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
        setQ("");
        setSel(0);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  useScrollLock(open);
  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open ]);

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items.filter(
      (i) => !needle || i.label.toLowerCase().includes(needle) || i.href.includes(needle),
    );
  }, [items, q]);

  if (!open)
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mb-4 hidden min-h-11 w-full lg:flex items-center gap-2 rounded-xl border border-line bg-surface px-3.5 text-sm text-ink-soft transition-colors hover:border-line-strong hover:text-ink"
        aria-haspopup="dialog"
      >
        <Search size={15} aria-hidden /> Jump to a screen…
        <kbd className="ml-auto rounded border border-line bg-paper px-1.5 py-0.5 font-mono text-[11px]">
          Ctrl K
        </kbd>
      </button>
    );

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };
  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center bg-ink/45 px-4 pt-[12dvh]"
      role="dialog"
      aria-modal="true"
      aria-label="Jump to an admin screen"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setSel(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setSel((s) => Math.min(s + 1, results.length - 1));
            }
            if (e.key === "ArrowUp") {
              e.preventDefault();
              setSel((s) => Math.max(s - 1, 0));
            }
            if (e.key === "Enter" && results[sel]) go(results[sel].href);
          }}
          placeholder="Type a screen name — leads, orders, clients…"
          aria-label="Search admin screens"
          className="min-h-12 w-full border-b border-line bg-transparent px-4 text-[15px] outline-none"
        />
        <ul className="max-h-[50dvh] overflow-y-auto py-2" role="listbox" aria-label="Admin screens">
          {results.map((i, idx) => (
            <li key={i.href + i.label}>
              <button
                type="button"
                role="option"
                aria-selected={idx === sel}
                onMouseEnter={() => setSel(idx)}
                onClick={() => go(i.href)}
                className={`flex min-h-11 w-full items-center gap-3 px-4 text-left text-sm ${
                  idx === sel ? "bg-accent-soft font-semibold text-accent-deep" : "text-ink"
                }`}
              >
                {i.label}
                {i.hint && <span className="ml-auto text-xs text-ink-faint">{i.hint}</span>}
              </button>
            </li>
          ))}
          {results.length === 0 && (
            <li className="px-4 py-3 text-sm text-ink-soft">No screen matches “{q}”.</li>
          )}
        </ul>
        <p className="border-t border-line px-4 py-2 text-xs text-ink-faint">
          ↑↓ move · Enter open · Esc close
        </p>
      </div>
    </div>
  );
}
