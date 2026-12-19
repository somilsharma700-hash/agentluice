import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { btnGhost, inputCls, MetaLabel } from "@/components/ui-primitives";

// GET-only search + pagination for admin lists. Deliberately no server
// actions here, so existing action-form indices on admin pages never shift.

export function AdminSearch({ action, q, placeholder, hidden }: {
  action: string; q: string; placeholder: string;
  /** Extra GET params (e.g. active status filters) kept when searching. */
  hidden?: Record<string, string>;
}) {
  const clearHref = hidden && Object.keys(hidden).length
    ? `${action}?${new URLSearchParams(hidden)}` : action;
  return (
    <form method="get" action={action} className="flex min-w-0 max-w-lg items-end gap-2" role="search">
      {hidden && Object.entries(hidden).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <div className="min-w-0 flex-1">
        <MetaLabel as="label" htmlFor={`admin-search-${action}`} className="block text-ink-soft">
          Search
        </MetaLabel>
        <div className="relative mt-1.5">
          <Search size={15} aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-faint" />
          <input
            id={`admin-search-${action}`} name="q" defaultValue={q} maxLength={120}
            className={`${inputCls} py-2 pr-3 pl-9`} placeholder={placeholder} autoComplete="off"
          />
        </div>
      </div>
      <button className={`${btnGhost} shrink-0 py-2`}>
        Search
      </button>
      {q && (
        <Link href={clearHref} className={`${btnGhost} shrink-0 py-2`}>Clear</Link>
      )}
    </form>
  );
}

export function AdminPagination({ base, q, page, total, pageSize, extra }: {
  base: string; q: string; page: number; total: number; pageSize: number;
  extra?: Record<string, string>;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) {
    return (
      <p className="mt-4 border-t border-line pt-3 font-mono text-xs text-ink-soft tabular-nums">
        {total} result{total === 1 ? "" : "s"}
      </p>
    );
  }
  const href = (p: number) => `${base}?${new URLSearchParams({ ...(extra ?? {}), ...(q ? { q } : {}), page: String(p) })}`;
  return (
    <nav aria-label="Pagination" className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3 text-sm">
      {page > 1 ? (
        <Link href={href(page - 1)} className={btnGhost}><ChevronLeft size={14} aria-hidden /> Previous</Link>
      ) : (
        <span className={`${btnGhost} pointer-events-none opacity-40`} aria-disabled="true"><ChevronLeft size={14} aria-hidden /> Previous</span>
      )}
      <span className="font-mono text-xs text-ink-soft tabular-nums">
        Page {page} of {pages} · {total} results
      </span>
      {page < pages ? (
        <Link href={href(page + 1)} className={btnGhost}>Next <ChevronRight size={14} aria-hidden /></Link>
      ) : (
        <span className={`${btnGhost} pointer-events-none opacity-40`} aria-disabled="true">Next <ChevronRight size={14} aria-hidden /></span>
      )}
    </nav>
  );
}
