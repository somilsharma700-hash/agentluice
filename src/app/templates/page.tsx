import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { Badge, buttonVariants } from "@/components/ui";
import { SitePreviewThumb, demoContent, sampleServices, sampleBusiness } from "@/components/site-preview";
import { ExpandablePreview } from "./expandable-preview";
import { currentUser } from "@/lib/auth";
import { pageMetadata } from "@/lib/seo";
export const revalidate = 60;
export const metadata = pageMetadata({
  title: "Website templates — AgentLuice",
  description: "Browse website templates for salons, restaurants, clinics, coaching, boutiques, gyms and local services. Included templates come with the Website plan; premium templates are paid once, only when you publish.",
  path: "/templates",
  ogDescription: "See templates at desktop and mobile sizes, then build with your own business details.",
});
export default async function Templates({ searchParams }: { searchParams: Promise<Record<string,string>> }) {
  const sp = await searchParams;
  // Select only what the library renders — suggestions JSON stays in
  // the DB, keeping this page's payload light (doc 102 gap).
  const all = await db.template.findMany({
    where: { active: true }, orderBy: { sortOrder: "asc" },
    select: { id: true, slug: true, name: true, category: true, tier: true, pricePaise: true, description: true, palette: true, surface: true, styleName: true, layout: true, sections: true },
  });
  const cats = [...new Set(all.map(t=>t.category))];
  const list = all.filter(t => (!sp.category || t.category===sp.category) && (!sp.tier || t.tier===sp.tier));
  // Page weight: each card ships a server-rendered preview thumbnail
  // (HTML + RSC flight), so 12 cards made this the heaviest public
  // page (222KB HTML measured 2026-12-20). Show the first 6, keep
  // the rest one honest click away; filters/selection are preserved
  // in the show-all link and reset pagination on a new filter.
  const PAGE_SIZE = 6;
  const showAll = sp.show === "all";
  const visible = showAll ? list : list.slice(0, PAGE_SIZE);
  const showHref = (all_: boolean) => {
    const q = new URLSearchParams();
    if (sp.category) q.set("category", sp.category);
    if (sp.tier) q.set("tier", sp.tier);
    if (all_) q.set("show", "all");
    const s = q.toString();
    return s ? `/templates?${s}` : "/templates";
  };
  const user = await currentUser();
  const filterHref = (cat?: string, tier?: string) => {
    const q = new URLSearchParams();
    if (cat) q.set("category", cat);
    if (tier) q.set("tier", tier);
    const s = q.toString();
    return s ? `/templates?${s}` : "/templates";
  };
  const included = all.filter(t=>t.tier!=="PAID").length;
  const premium = all.length - included;
  // Chip counts respect the other active filter, so they never promise
  // more templates than the click will show.
  const inCat = all.filter(t=>!sp.category || t.category===sp.category);
  const chipAll = inCat.length;
  const chipIncluded = inCat.filter(t=>t.tier!=="PAID").length;
  const chipPremium = chipAll - chipIncluded;
  return (
    <div className="py-8 sm:py-12">
      <div className="rise max-w-3xl">
        <h1 className="font-display text-[32px] leading-tight font-bold tracking-tight sm:text-[40px]">Website templates</h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink-soft">Pick the template for your trade and see exactly what your website will look like — full preview is free, no account needed. Included templates come with the Website plan; premium templates are one-time, paid only when you publish.</p>
      </div>



      <div className="sticky top-[68px] z-30 mt-6 flex flex-wrap md:top-[76px] items-center gap-x-4 gap-y-2 overflow-x-auto rounded-2xl border border-line bg-paper px-3 py-2.5 shadow-[0_12px_28px_-18px_rgba(15,23,42,.35)] [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="flex shrink-0 flex-wrap items-center gap-2 max-md:w-full" role="group" aria-label="Template tier">
          <span className="meta-label mr-1">Tier</span>
          <Link href="/templates" aria-current={!sp.category&&!sp.tier?"page":undefined} className={`${buttonVariants({variant:!sp.category&&!sp.tier?"primary":"outline",size:"sm"})} rounded-full px-3.5 py-2`}>All · {all.length}</Link>
          <Link href={filterHref(sp.category, "BASIC")} aria-current={sp.tier==="BASIC"?"page":undefined} className={`${buttonVariants({variant:sp.tier==="BASIC"?"primary":"outline",size:"sm"})} rounded-full px-3.5 py-2`}>Included · {chipIncluded}</Link>
          <Link href={filterHref(sp.category, "PAID")} aria-current={sp.tier==="PAID"?"page":undefined} className={`${buttonVariants({variant:sp.tier==="PAID"?"primary":"outline",size:"sm"})} rounded-full px-3.5 py-2`}>Premium · {chipPremium}</Link>
        </div>
        <div className="flex shrink-0 flex-nowrap items-center gap-2 pr-2 max-md:order-3 max-md:w-full max-md:overflow-x-auto max-md:pb-1 max-md:pr-10 max-md:[mask-image:linear-gradient(to_right,black_88%,transparent)]" role="group" aria-label="Business category">
          <span className="meta-label mr-1 shrink-0">For</span>
          {cats.map(c=>(<Link key={c} href={filterHref(c, sp.tier)} aria-current={sp.category===c?"page":undefined} className={`${buttonVariants({variant:sp.category===c?"ink":"outline",size:"sm"})} shrink-0 rounded-full px-3.5 py-2 whitespace-nowrap`}>{c} · {all.filter(t=>t.category===c && (!sp.tier || t.tier===sp.tier)).length}</Link>))}
        </div>
        <span className="ml-auto flex shrink-0 items-center gap-3 max-md:order-2 max-md:ml-0">
          <p className="text-sm whitespace-nowrap text-ink-soft" role="status">
            Showing {visible.length} of {list.length}{list.length !== all.length ? ` · ${all.length} total` : ""}
          </p>
          {list.length > PAGE_SIZE && !showAll && (
            <Link href={showHref(true)} scroll={false} className={`${buttonVariants({ size: "sm" })} min-h-11 whitespace-nowrap`}>
              See all {list.length} templates <ArrowRight size={14} aria-hidden />
            </Link>
          )}
        </span>
      </div>

      <div className="mt-8 grid items-start gap-x-6 gap-y-12 md:grid-cols-2 lg:gap-x-8 ">
        {visible.map((t, i)=>(
          <article key={t.id} className="rise group" style={{ animationDelay: `${Math.min(i, 3) * 0.07}s` }}>
            <div className="browser-frame transition duration-300 group-hover:-translate-y-1.5 group-hover:shadow-[0_28px_56px_-24px_rgba(15,23,42,.35)]">
              <div className="browser-bar">
                <span className="browser-dot" aria-hidden />
                <span className="browser-dot" aria-hidden />
                <span className="browser-dot" aria-hidden />
                <span className="browser-url">{t.name}</span>
                
                <span className="meta-label ml-auto hidden sm:block">{t.styleName}</span>
              </div>
              <div className="bg-paper-deep/50 p-3 sm:p-4">
                <ExpandablePreview template={{ palette: t.palette, surface: t.surface, name: t.name, category: t.category, layout: t.layout, sections: t.sections, slug: t.slug }}>
                  <SitePreviewThumb priority={i < 2} template={t} name={sampleBusiness(t.category, t.slug).name} services={sampleServices(t.category, t.slug)} content={demoContent(t)} />
                </ExpandablePreview>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="display-md"><Link href={`/templates/${t.slug}`} className="tap-link underline-offset-4 hover:underline">{t.name}</Link></h2>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Badge>{t.category}</Badge>
                  <Badge tone={t.tier==="PAID"?"premium":"active"}>{t.tier==="PAID"?`Premium · ${rupees(t.pricePaise)} one-time`:"Included with Website plan"}</Badge>
                </div>
              </div>
              <span className="flex w-full flex-wrap gap-2 sm:w-auto sm:shrink-0">
                <Link href={`/templates/${t.slug}`} aria-label={`View details — ${t.name} template`} className={`${buttonVariants({variant:"outline",size:"md"})} max-sm:flex-1`}>
                  View details
                </Link>
                <Link href={user ? `/dashboard/builder?template=${t.slug}` : `/signup?next=${encodeURIComponent(`/dashboard/builder?template=${t.slug}`)}`} aria-label={`Use this template — ${t.name}`} className={`${buttonVariants({size:"md"})} whitespace-nowrap max-sm:flex-1`}>
                  Use this template <ArrowRight size={15} aria-hidden />
                </Link>
              </span>
            </div>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-soft">{t.description}{t.tier==="PAID" ? " Bought once, it stays on your account permanently." : ""}</p>
            {(() => { let secs: string[] = []; try { secs = JSON.parse(t.sections) as string[]; } catch { secs = []; } return (
              <p className="mt-2 text-[13px] leading-relaxed font-medium text-ink-soft">
                {t.styleName} layout · {secs.length} sections{secs.length > 0 ? `: ${secs.slice(0, 4).join(", ")}${secs.length > 4 ? ` + ${secs.length - 4} more` : ""}` : ""}
              </p> ); })()}
          </article>
        ))}
      </div>
      {list.length > PAGE_SIZE && (
        <div className="mt-12 text-center">
          <p className="text-sm text-ink-soft" role="status">
            {showAll ? `All ${list.length} templates shown.` : `${list.length - visible.length} more templates in this list.`}
          </p>
          <Link href={showHref(!showAll)} scroll={false} className={`${buttonVariants({variant: showAll ? "outline" : "primary", size:"md"})} mt-3 min-h-11`}>
            {showAll ? "Show fewer templates" : `See all ${list.length} templates`}
            {!showAll && <ArrowRight size={15} aria-hidden />}
          </Link>
        </div>
      )}
      {list.length===0 && (
        <div className="panel mt-10 px-6 py-12 text-center">
          <p className="display-md">No templates match that filter.</p>
          <p className="mt-2 text-ink-soft">Try a different category, or browse the full library.</p>
          <Link href="/templates" className={`${buttonVariants({size:"md"})} mt-5`}>See all templates</Link>
        </div>
      )}
    </div>
  );
}
