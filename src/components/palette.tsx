"use client";
/* Lightweight command palette for the root shell: no search library, no Base UI,
   no admin routes. Heavy libraries live in admin-bits.tsx (admin only). */
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useScrollLock } from "@/components/use-scroll-lock";

const NAV: [string, string][] = [
  ["/", "Home"], ["/plans", "Plans"], ["/templates", "Templates"], ["/builder", "Website Builder"],
  ["/whatsapp", "WhatsApp"], ["/social-media", "Social Media"], ["/ads", "Ads"], ["/geo", "GEO / AI"],
  ["/how-it-works", "How it works"], ["/faq", "FAQ"], ["/contact", "Contact"],
  ["/dashboard", "Client dashboard"], ["/dashboard/domain", "Domain setup"], ["/dashboard/orders", "Orders and invoices"],
];
const ADMIN_NAV: [string, string][] = [["/admin", "Admin home"], ["/admin/crm", "Admin CRM"], ["/admin/clients", "Admin clients"], ["/admin/catalog", "Admin catalog"]];
export const PALETTE_EVENT = "agentluice:open-palette";

/** Visible ⌘K hint in the header so the palette is discoverable. */
export function PaletteHint() {
  return (
    <button type="button" aria-label="Search pages (Command K)"
      onClick={() => window.dispatchEvent(new Event(PALETTE_EVENT))}
      className="hidden min-h-11 items-center gap-2 rounded-full border border-line-strong bg-surface px-3.5 text-[13px] font-medium text-ink-soft transition-colors hover:border-ink hover:text-ink xl:inline-flex">
      <Search size={14} aria-hidden /> Search
      <kbd className="rounded-full border border-line bg-paper px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink-faint">⌘K</kbd>
    </button>
  );
}

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  // Dashboard routes only for signed-in visitors; anonymous until proven.
  const [authed, setAuthed] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((v) => !v); }
      if (e.key === "Escape") setOpen(false);
    };
    const onOpen = () => setOpen(true);
    document.addEventListener("keydown", onKey);
    window.addEventListener(PALETTE_EVENT, onOpen);
    return () => { document.removeEventListener("keydown", onKey); window.removeEventListener(PALETTE_EVENT, onOpen); };
  }, []);
  useScrollLock(open);
  useEffect(() => {
    if (!open) return;
    setQuery(""); setActive(0); inputRef.current?.focus();
    fetch("/api/session").then((r) => r.json()).then((d) => { setAuthed(Boolean(d.role)); setIsAdmin(d.role === "ADMIN"); }).catch(() => { setAuthed(false); setIsAdmin(false); });
  }, [open ]);
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const nav = [...(authed ? NAV : NAV.filter(([h]) => !h.startsWith("/dashboard"))), ...(isAdmin ? ADMIN_NAV : [])];
    return q ? nav.filter(([, l]) => l.toLowerCase().includes(q)) : nav;
  }, [query, authed, isAdmin]);
  if (!open) return null;
  const go = (href: string) => { setOpen(false); router.push(href); };
  return (
    <div className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-sm" onClick={() => setOpen(false)}>
      <div role="dialog" aria-modal="true" aria-label="Go to a page" onClick={(e) => e.stopPropagation()}
        className="panel fixed top-[12vh] left-1/2 z-50 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 overflow-hidden">
        <div className="flex items-center gap-2 border-b border-line px-4">
          <Search size={16} className="text-ink-faint" aria-hidden />
          <input ref={inputRef} autoFocus value={query}
            onChange={(e) => { setQuery(e.target.value); setActive(0); }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
              if (e.key === "Enter" && results[active]) go(results[active][0]);
            }}
            placeholder="Go to a page…" className="w-full bg-transparent py-3.5 text-base outline-none placeholder:text-ink-faint" aria-label="Search pages" />
          <kbd className="rounded-full border border-line px-1.5 font-mono text-[10px] text-ink-faint">ESC</kbd>
        </div>
        <ul className="max-h-80 overflow-y-auto p-2">
          {results.length === 0 && <li className="px-3 py-6 text-center text-sm text-ink-soft">No page matches.</li>}
          {results.map(([href, label], i) => (
            <li key={href}>
              <button type="button" onClick={() => go(href)} onMouseEnter={() => setActive(i)}
                className={`w-full rounded-full px-4 py-2.5 text-left text-sm font-medium ${i === active ? "bg-accent-soft text-accent-deep" : ""}`}>
                {label}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
