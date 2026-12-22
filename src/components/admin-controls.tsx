import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { btnGhost } from "@/components/ui-primitives";
import { SearchField } from "@/components/search-field";

// GET-only search + pagination for admin lists. Deliberately no server
// actions here, so existing action-form indices on admin pages never shift.

export function AdminSearch(props: {
  action: string; q: string; placeholder: string;
  hidden?: Record<string, string>;
}) {
  return <SearchField {...props} />;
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
