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
  const dialogRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<Element | null>(null);
  const close = () => {
    setOpen(false);
    // Focus returns to where the palette was opened from, never <body>.
    // The trigger unmounts while open and remounts on close, so focus
    // after the next frame when it exists again.
    requestAnimationFrame(() => {
      const prev = returnFocusRef.current as HTMLElement | null;
      (prev?.isConnected ? prev : triggerRef.current)?.focus?.();
    });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => { if (!v) returnFocusRef.current = document.activeElement; return !v; });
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
    // Fuzzy match: every typed character must appear in order
    // (subsequence), scored by exact substring > word-start hits >
    // tightness — "ld" finds Leads, "whtsap" finds WhatsApp records.
    const needle = q.trim().toLowerCase().replace(/\s+/g, "");
    if (!needle) return items.slice(0, 40);
    const score = (text: string) => {
      const t = text.toLowerCase();
      if (t.includes(needle)) return 1000 - t.indexOf(needle);
      let ti = 0, points = 0, last = -2;
      for (const ch of needle) {
        const found = t.indexOf(ch, ti);
        if (found === -1) return -1;
        if (found === 0 || /[\s·\-\/]/.test(t[found - 1])) points += 12;
        if (found === last + 1) points += 6;
        last = found; ti = found + 1;
      }
      return points - (t.length - needle.length) / 10;
    };
    return items
      .map((i) => ({ i, s: Math.max(score(i.label), score(i.hint ?? "") - 5) }))
      .filter((r) => r.s >= 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 40)
      .map((r) => r.i);
  }, [items, q]);

  if (!open)
    return (
      <button
        ref={triggerRef}
        type="button"
        onClick={(e) => { returnFocusRef.current = e.currentTarget; setOpen(true); }}
        className="hidden min-h-11 min-w-0 flex-1 lg:flex items-center gap-2 rounded-xl border border-line bg-surface px-3.5 text-sm text-ink-soft transition-colors hover:border-line-strong hover:text-ink"
        aria-haspopup="dialog"
      >
        <Search size={15} aria-hidden /> Search screens, leads, clients…
        <kbd className="ml-auto rounded-lg border border-line bg-paper px-1.5 py-0.5 font-mono text-micro">
          Ctrl K
        </kbd>
      </button>
    );

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };
  const onDialogKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { e.preventDefault(); close(); return; }
    if (e.key !== "Tab") return;
    // aria-modal dialog: Tab cycles inside, never to the page behind.
    const focusables = dialogRef.current?.querySelectorAll<HTMLElement>(
      'input, button:not([disabled]):not([tabindex="-1"]), [href]');
    if (!focusables?.length) return;
    const first = focusables[0], last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center bg-ink/45 px-4 pt-[12dvh]"
      role="dialog"
      aria-modal="true"
      aria-label="Search admin screens and records"
      onClick={close}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={onDialogKey}
      >
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setSel(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") close();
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
          placeholder="Search screens, leads, clients…"
          role="combobox" aria-expanded="true" aria-controls="admin-palette-results"
          aria-activedescendant={results[sel] ? `admin-palette-item-${sel}` : undefined}
          aria-label="Search admin screens and records"
          className="min-h-12 w-full border-b border-line bg-transparent px-4 text-body outline-none"
        />
        <ul id="admin-palette-results" className="max-h-[50dvh] overflow-y-auto py-2" role="listbox" aria-label="Search results">
          {results.map((i, idx) => (
            <li key={i.href + i.label} role="option" id={`admin-palette-item-${idx}`} aria-selected={idx === sel}>
              <button
                type="button"
                tabIndex={-1}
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
            <li className="px-4 py-3 text-sm text-ink-soft">Nothing matches “{q}”. Try fewer letters.</li>
          )}
        </ul>
        <p className="border-t border-line px-4 py-2 text-xs text-ink-faint">
          ↑↓ move · Enter open · Esc close
        </p>
      </div>
    </div>
  );
}
