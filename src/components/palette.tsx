"use client";
/* Lightweight command palette for the root shell: no search library, no Base UI,
   no admin routes. Heavy libraries live in admin-bits.tsx (admin only). */
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useScrollLock } from "@/components/use-scroll-lock";

const NAV: [string, string][] = [
  ["/", "Home"], ["/plans", "Plans"], ["/templates", "Templates"], ["/builder", "Website Builder"],
  ["/whatsapp", "WhatsApp"], ["/social-media", "Social Media"], ["/ads", "Ads"], ["/geo", "Google & AI listing (GEO)"],
  ["/how-it-works", "How it works"], ["/faq", "FAQ"], ["/contact", "Contact"],
  ["/dashboard", "Client dashboard"], ["/dashboard/inbox", "Enquiry inbox"], ["/dashboard/reports", "Reports"], ["/dashboard/domain", "Domain setup"], ["/dashboard/orders", "Orders and invoices"],
];
const ADMIN_NAV: [string, string][] = [["/admin", "Admin home"], ["/admin/crm", "Admin CRM"], ["/admin/clients", "Admin clients"], ["/admin/catalog", "Admin catalog"]];
export const PALETTE_EVENT = "agentluice:open-palette";


export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  // Dashboard routes only for signed-in visitors; anonymous until proven.
  const [authed, setAuthed] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const returnFocusRef = useRef<Element | null>(null);
  const close = () => {
    setOpen(false);
    // Keyboard: focus must land back where it was, never on <body>.
    (returnFocusRef.current as HTMLElement | null)?.focus?.();
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Admin has its own palette (screens + records); never open both.
      if (window.location.pathname.startsWith("/admin")) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => {
          if (!v) returnFocusRef.current = document.activeElement;
          return !v;
        });
      }
    };
    const onOpen = () => {
      if (window.location.pathname.startsWith("/admin")) return;
      returnFocusRef.current = document.activeElement; setOpen(true);
    };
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
    // Fuzzy subsequence match, same scoring as the admin palette.
    const q = query.trim().toLowerCase().replace(/\s+/g, "");
    const nav = [...(authed ? NAV : NAV.filter(([h]) => !h.startsWith("/dashboard"))), ...(isAdmin ? ADMIN_NAV : [])];
    if (!q) return nav;
    const score = (text: string) => {
      const t = text.toLowerCase();
      if (t.includes(q)) return 1000 - t.indexOf(q);
      let ti = 0, points = 0, last = -2;
      for (const ch of q) {
        const found = t.indexOf(ch, ti);
        if (found === -1) return -1;
        if (found === 0 || /[\s·\-\/]/.test(t[found - 1])) points += 12;
        if (found === last + 1) points += 6;
        last = found; ti = found + 1;
      }
      return points - (t.length - q.length) / 10;
    };
    return nav.map((item) => ({ item, s: score(item[1]) }))
      .filter((r) => r.s >= 0).sort((a, b) => b.s - a.s).map((r) => r.item);
  }, [query, authed, isAdmin]);
  if (!open) return null;
  const go = (href: string) => { setOpen(false); router.push(href); };
  const onDialogKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { e.preventDefault(); close(); return; }
    if (e.key !== "Tab") return;
    const focusables = dialogRef.current?.querySelectorAll<HTMLElement>(
      'input, button:not([disabled]):not([tabindex="-1"]), [href], [tabindex]:not([tabindex="-1"])');
    if (!focusables?.length) return;
    const first = focusables[0], last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  return (
    <div className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-sm" onClick={close}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Go to a page"
        onClick={(e) => e.stopPropagation()} onKeyDown={onDialogKey}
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
            placeholder="Search pages…" className="w-full bg-transparent py-3.5 text-base outline-none placeholder:text-ink-faint" aria-label="Search pages"
            role="combobox" aria-expanded="true" aria-controls="palette-results"
            aria-activedescendant={results[active] ? `palette-item-${active}` : undefined} />
          <kbd className="rounded-full border border-line px-1.5 font-mono text-micro text-ink-faint">ESC</kbd>
        </div>
        <ul id="palette-results" role="listbox" aria-label="Pages" className="max-h-80 overflow-y-auto p-2">
          {results.length === 0 && <li className="px-3 py-6 text-center text-sm text-ink-soft">No page matches.</li>}
          {results.map(([href, label], i) => (
            <li key={href} role="option" id={`palette-item-${i}`} aria-selected={i === active}>
              <button type="button" tabIndex={-1} ref={i === active ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}
                onClick={() => go(href)} onMouseEnter={() => setActive(i)}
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
