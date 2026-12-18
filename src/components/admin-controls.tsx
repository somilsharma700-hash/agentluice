import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { btnGhost, inputCls } from "@/components/ui";

// GET-only search + pagination for admin lists. Deliberately no server
// actions here, so existing action-form indices on admin pages never shift.

export function AdminSearch({ action, q, placeholder }: { action: string; q: string; placeholder: string }) {
  return (
    <form method="get" action={action} className="flex max-w-md items-end gap-2" role="search">
      <div className="flex-1">
        <label htmlFor={`admin-search-${action}`} className="block text-xs font-semibold tracking-wide text-ink-soft uppercase">
          Search
        </label>
        <input
          id={`admin-search-${action}`} name="q" defaultValue={q} maxLength={120}
          className={`${inputCls} mt-1 py-2`} placeholder={placeholder} autoComplete="off"
        />
      </div>
      <button className={`${btnGhost} shrink-0 py-2`}>
        <Search size={14} aria-hidden /> Search
      </button>
      {q && (
        <Link href={action} className={`${btnGhost} shrink-0 py-2`}>Clear</Link>
      )}
    </form>
  );
}

export function AdminPagination({ base, q, page, total, pageSize }: {
  base: string; q: string; page: number; total: number; pageSize: number;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) {
    return <p className="mt-4 text-xs text-ink-soft">{total} result{total === 1 ? "" : "s"}</p>;
  }
  const href = (p: number) => `${base}?${new URLSearchParams({ ...(q ? { q } : {}), page: String(p) })}`;
  return (
    <nav aria-label="Pagination" className="mt-4 flex flex-wrap items-center gap-2 text-sm">
      {page > 1 ? (
        <Link href={href(page - 1)} className={btnGhost}><ChevronLeft size={14} aria-hidden /> Previous</Link>
      ) : (
        <span className={`${btnGhost} pointer-events-none opacity-40`} aria-disabled="true"><ChevronLeft size={14} aria-hidden /> Previous</span>
      )}
      <span className="font-mono text-xs text-ink-soft">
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
