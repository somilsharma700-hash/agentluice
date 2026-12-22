import Link from "next/link";
import { Search } from "lucide-react";
import { btnGhost, inputCls, MetaLabel } from "@/components/ui-primitives";

/** The one search pattern for list screens (admin lists, client inbox):
 *  labelled GET form, search icon, same placeholder style
 *  ("Name, email or phone…"), Search button, and a Clear link that
 *  keeps any active filters. GET-only, so no server-action form
 *  indices on the page ever shift. */
export function SearchField({ action, q, placeholder, hidden, label = "Search" }: {
  action: string; q: string; placeholder: string;
  /** Extra GET params (e.g. active status filters) kept when searching. */
  hidden?: Record<string, string>;
  label?: string;
}) {
  const clearHref = hidden && Object.keys(hidden).length
    ? `${action}?${new URLSearchParams(hidden)}` : action;
  const inputId = `search-${action.replace(/[^a-z0-9]+/gi, "-")}`;
  return (
    <form method="get" action={action} className="flex min-w-0 max-w-lg items-end gap-2" role="search">
      {hidden && Object.entries(hidden).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <div className="min-w-0 flex-1">
        <MetaLabel as="label" htmlFor={inputId} className="block text-ink-soft">
          {label}
        </MetaLabel>
        <div className="relative mt-1.5">
          <Search size={15} aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-faint" />
          <input
            id={inputId} name="q" type="search" enterKeyHint="search"
            defaultValue={q} maxLength={120}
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
