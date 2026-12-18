
import Link from "next/link";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { Badge, buttonVariants } from "@/components/ui";
import { SitePreview, demoContent, sampleServices, sampleBusiness } from "@/components/site-preview";
import { currentUser } from "@/lib/auth";
import { PreviewToggle } from "@/components/client-bits";
export const dynamic = "force-dynamic";
export default async function Templates({ searchParams }: { searchParams: Promise<Record<string,string>> }) {
  const sp = await searchParams;
  const all = await db.template.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } });
  const cats = [...new Set(all.map(t=>t.category))];
  const list = all.filter(t => (!sp.category || t.category===sp.category) && (!sp.tier || t.tier===sp.tier));
  const user = await currentUser();
  const filterHref = (cat?: string, tier?: string) => {
    const q = new URLSearchParams();
    if (cat) q.set("category", cat);
    if (tier) q.set("tier", tier);
    const s = q.toString();
    return s ? `/templates?${s}` : "/templates";
  };
  return (
    <div className="py-12">
      <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">Template library</p>
      <h1 className="mt-3 font-display text-4xl font-medium tracking-tight">Choose a template first.</h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-ink-soft">Included templates come with the Website plan. Premium templates have distinct layouts and extra sections — build with your own business details first, and pay only when you are ready to publish.</p>
      <div className="mt-6 flex flex-wrap gap-2">
        <Link href="/templates" className={`${buttonVariants({variant:!sp.category&&!sp.tier?"primary":"outline",size:"sm"})}`}>All</Link>
        <Link href={filterHref(sp.category, "BASIC")} className={`${buttonVariants({variant:sp.tier==="BASIC"?"primary":"outline",size:"sm"})}`}>Included</Link>
        <Link href={filterHref(sp.category, "PAID")} className={`${buttonVariants({variant:sp.tier==="PAID"?"primary":"outline",size:"sm"})}`}>Premium</Link>
        {cats.map(c=>(<Link key={c} href={filterHref(c, sp.tier)} className={`${buttonVariants({variant:sp.category===c?"primary":"outline",size:"sm"})}`}>{c}</Link>))}
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        {list.map(t=>(
          <article key={t.id}>
            <PreviewToggle><SitePreview template={t} name={sampleBusiness(t.category).name} services={sampleServices(t.category)} content={demoContent(t)} demo /></PreviewToggle>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-semibold">{t.name}</h2>
              <Badge>{t.category}</Badge>
              <Badge tone={t.tier==="PAID"?"inferred":"verified"}>{t.tier==="PAID"?`Premium · ${rupees(t.pricePaise)} one-time`:"Included with Website plan"}</Badge>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-ink-soft">{t.description} Style: {t.styleName}. One-page website with sections: {(JSON.parse(t.sections) as string[]).join(", ")}.{t.tier==="PAID" ? " Licensed for one business website; buying once makes it available on your account permanently." : ""}</p>
            <Link href={user ? `/dashboard/builder?template=${t.slug}` : `/signup?next=${encodeURIComponent(`/dashboard/builder?template=${t.slug}`)}`} className={`${buttonVariants({size:"sm"})} mt-3`}>Use this template</Link>
          </article>
        ))}
      </div>
      {list.length===0 && <p className="mt-8 text-ink-soft">No templates match that filter. <Link href="/templates" className="font-semibold text-accent-deep underline">See all templates</Link></p>}
    </div>
  );
}
