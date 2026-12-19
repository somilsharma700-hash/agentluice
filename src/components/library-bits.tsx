"use client";
/* FAQ accordion only (@base-ui/react). Palette -> palette.tsx (lightweight,
   root shell); charts/table -> admin-bits.tsx (dynamic, admin only). */
import { Accordion } from "@base-ui/react";
import { Plus } from "lucide-react";
import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { toast } from "sonner";

/**
 * Success toast for server-action redirects that carry ?notice=…
 * (save / publish / checkout / admin updates). The banner those pages used
 * to render is replaced by this toast; errors stay as inline banners.
 * The param is stripped from the URL (without a re-render) so a refresh or
 * back-navigation does not replay the toast. Wrap in <Suspense> — it reads
 * search params. Text comes from our own actions' redirect messages.
 */
export function NoticeToast() {
  const pathname = usePathname();
  const params = useSearchParams();
  const notice = params.get("notice");
  const shown = useRef<string | null>(null);
  useEffect(() => {
    if (!notice) return;
    // The builder editor mounts its own notice toast; don't double-toast.
    if (/^\/dashboard\/builder\/.+/.test(pathname)) return;
    const key = `${pathname}?${notice}`;
    if (shown.current === key) return;
    shown.current = key;
    toast.success(notice);
    const url = new URL(window.location.href);
    url.searchParams.delete("notice");
    window.history.replaceState(window.history.state, "", url);
  }, [notice, pathname]);
  return null;
}

export function FaqAccordion({ faqs }: { faqs: [string, string][] }) {
  return (
    <Accordion.Root defaultValue={["item-0"]}>
      {faqs.map(([q, a], i) => (
        <Accordion.Item key={q} value={`item-${i}`} className="group border-t border-line first:border-line-strong">
          {/* h2: questions sit directly under the page h1 (axe heading-order). */}
          <Accordion.Header render={<h2 />}>
            <Accordion.Trigger className="flex w-full items-baseline gap-5 py-6 text-left">
              <span className="font-mono text-xs font-semibold tracking-[0.2em] text-brass">{String(i + 1).padStart(2, "0")}</span>
              <span className="flex-1 font-display text-xl font-semibold tracking-tight sm:text-2xl">{q}</span>
              <Plus size={19} aria-hidden className="shrink-0 translate-y-0.5 text-accent transition-transform duration-300 group-data-[panel-open]:rotate-45" />
            </Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel className="overflow-hidden">
            <p className="max-w-2xl pb-7 pl-11 leading-relaxed text-ink-soft">{a}</p>
          </Accordion.Panel>
        </Accordion.Item>
      ))}
      <div className="border-t border-line" aria-hidden />
    </Accordion.Root>
  );
}

