"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui-primitives";
import { useSignedIn } from "@/components/plan-cta";

/** "Use this template" — session read client-side (/api/session via
    useSignedIn) so /templates stays ISR-cacheable; guest version is
    the SSR default and upgrades in place when signed in. */
export function UseTemplateLink({ slug, name }: { slug: string; name: string }) {
  const signedIn = useSignedIn();
  const target = `/dashboard/builder?template=${slug}`;
  return (
    <Link href={signedIn ? target : `/signup?next=${encodeURIComponent(target)}`}
      aria-label={`Use this template — ${name}`}
      className={`${buttonVariants({ size: "md" })} whitespace-nowrap max-sm:flex-1`}>
      Use this template <ArrowRight size={15} aria-hidden />
    </Link>
  );
}

export type TemplateCard = { id: string; category: string; tier: string; node: ReactNode };

const PAGE_SIZE = 6;

/** Filter/show-all state lives client-side (URL kept shareable via
    replaceState) so the server page needs no searchParams and stays
    ISR-cached. Cards are server-rendered nodes passed in; this only
    shows/hides them. SSR default = no filter, first 6 — same as
    before; a filtered deep link applies on mount. */
export function TemplatesClient({ cards, cats }: { cards: TemplateCard[]; cats: string[] }) {
  const [category, setCategory] = useState<string | undefined>(undefined);
  const [tier, setTier] = useState<string | undefined>(undefined);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    const read = () => {
      const q = new URLSearchParams(window.location.search);
      setCategory(q.get("category") ?? undefined);
      setTier(q.get("tier") ?? undefined);
      setShowAll(q.get("show") === "all");
    };
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);

  const apply = (cat?: string, tr?: string, all = false) => {
    setCategory(cat); setTier(tr); setShowAll(all);
    const q = new URLSearchParams();
    if (cat) q.set("category", cat);
    if (tr) q.set("tier", tr);
    if (all) q.set("show", "all");
    const s = q.toString();
    window.history.replaceState(null, "", s ? `/templates?${s}` : "/templates");
  };

  const list = cards.filter((t) => (!category || t.category === category) && (!tier || t.tier === tier));
  const visibleIds = new Set((showAll ? list : list.slice(0, PAGE_SIZE)).map((t) => t.id));
  const inCat = cards.filter((t) => !category || t.category === category);
  const chipIncluded = inCat.filter((t) => t.tier !== "PAID").length;
  const chipPremium = inCat.length - chipIncluded;

  return (
    <>
      <div className="sticky top-[60px] z-30 mt-4 flex flex-nowrap items-center gap-x-3 overflow-x-auto md:mt-6 md:flex-wrap md:gap-x-4 md:gap-y-2 md:overflow-visible md:top-[76px] pub-card px-3 py-1.5 md:py-2.5 shadow-lift [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="flex shrink-0 flex-nowrap items-center gap-2 md:flex-wrap" role="group" aria-label="Template tier">
          <span className="meta-label mr-1">Tier</span>
          <button type="button" aria-pressed={!category && !tier} onClick={() => apply(undefined, undefined)} className={`${buttonVariants({ variant: !category && !tier ? "primary" : "outline", size: "sm" })} rounded-full px-3.5 py-2 whitespace-nowrap`}>All · {cards.length}</button>
          <button type="button" aria-pressed={tier === "BASIC"} onClick={() => apply(category, "BASIC")} className={`${buttonVariants({ variant: tier === "BASIC" ? "primary" : "outline", size: "sm" })} rounded-full px-3.5 py-2 whitespace-nowrap`}>Included · {chipIncluded}</button>
          <button type="button" aria-pressed={tier === "PAID"} onClick={() => apply(category, "PAID")} className={`${buttonVariants({ variant: tier === "PAID" ? "primary" : "outline", size: "sm" })} rounded-full px-3.5 py-2 whitespace-nowrap`}>Premium · {chipPremium}</button>
        </div>
        <div className="flex shrink-0 flex-nowrap items-center gap-2 pr-2 md:order-3 md:basis-full md:flex-wrap md:pr-0" role="group" aria-label="Business category">
          <span className="meta-label mr-1 shrink-0">For</span>
          {cats.map((c) => (
            <button key={c} type="button" aria-pressed={category === c} onClick={() => apply(c, tier)} className={`${buttonVariants({ variant: category === c ? "ink" : "outline", size: "sm" })} shrink-0 rounded-full px-3.5 py-2 whitespace-nowrap`}>
              {c} · {cards.filter((t) => t.category === c && (!tier || t.tier === tier)).length}
            </button>
          ))}
        </div>
        <span className="ml-auto flex shrink-0 items-center gap-3 md:order-2">
          <p className="text-sm whitespace-nowrap text-ink-soft max-md:hidden" role="status">
            Showing {visibleIds.size} of {list.length}{list.length !== cards.length ? ` · ${cards.length} total` : ""}
          </p>
          {list.length > PAGE_SIZE && !showAll && (
            <button type="button" onClick={() => apply(category, tier, true)} className={`${buttonVariants({ size: "sm" })} min-h-11 whitespace-nowrap`}>
              See all {list.length} templates <ArrowRight size={14} aria-hidden />
            </button>
          )}
        </span>
      </div>

      <div className="mt-5 grid items-start gap-x-6 gap-y-10 md:mt-8 md:grid-cols-2 md:gap-y-12 lg:gap-x-8">
        {cards.map((t) => (
          <div key={t.id} className={visibleIds.has(t.id) ? undefined : "hidden"}>{t.node}</div>
        ))}
      </div>

      {list.length > PAGE_SIZE && (
        <div className="mt-12 text-center">
          <p className="text-sm text-ink-soft" role="status">
            {showAll ? `All ${list.length} templates shown.` : `${list.length - visibleIds.size} more templates in this list.`}
          </p>
          <button type="button" onClick={() => apply(category, tier, !showAll)}
            className={`${buttonVariants({ variant: showAll ? "outline" : "primary", size: "md" })} mt-3 min-h-11`}>
            {showAll ? "Show fewer templates" : `See all ${list.length} templates`}
            {!showAll && <ArrowRight size={15} aria-hidden />}
          </button>
        </div>
      )}
      {list.length === 0 && (
        <div className="pub-card mt-10 px-6 py-12 text-center">
          <p className="display-md">No templates match that filter.</p>
          <p className="mt-2 text-ink-soft">Try a different category, or browse the full library.</p>
          <button type="button" onClick={() => apply(undefined, undefined)} className={`${buttonVariants({ size: "md" })} mt-5`}>See all templates</button>
        </div>
      )}
    </>
  );
}
