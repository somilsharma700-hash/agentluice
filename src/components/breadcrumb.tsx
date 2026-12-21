import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Breadcrumb for admin detail pages: Admin › Section › Record.
 *  Phone: one large back button to the section (easy thumb target,
 *  no tiny text links) with the record name beside it. Desktop:
 *  full trail, last item is the current page (aria-current). */
export function Breadcrumb({ items }: { items: [string, string?][] }) {
  const current = items[items.length - 1]?.[0] ?? "";
  const back = [...items.slice(0, -1)].reverse().find(([, href]) => href);
  return (
    <nav aria-label="Breadcrumb" className="mb-1.5">
      {back && (
        <div className="flex min-w-0 items-center gap-2 sm:hidden">
          <Link href={back[1]!}
            className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full border border-line-strong bg-surface px-3 text-note font-semibold text-ink hover:border-accent hover:text-accent-deep">
            <ChevronLeft size={16} aria-hidden /> {back[0]}
          </Link>
          <span aria-current="page" className="min-w-0 truncate text-note font-semibold text-ink-soft">{current}</span>
        </div>
      )}
      <ol className="hidden flex-wrap items-center gap-0.5 text-xs text-ink-soft sm:flex">
        {items.map(([labelText, href], i) => {
          const last = i === items.length - 1;
          return (
            <li key={`${labelText}-${i}`} className="flex min-w-0 items-center gap-0.5">
              {i > 0 && <ChevronRight size={12} aria-hidden className="shrink-0 text-ink-faint" />}
              {href && !last ? (
                <Link href={href} className="inline-flex min-h-9 items-center rounded px-1.5 font-medium hover:text-accent-deep hover:underline">{labelText}</Link>
              ) : (
                <span aria-current={last ? "page" : undefined} className="max-w-56 truncate px-1 font-semibold text-ink">{labelText}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
