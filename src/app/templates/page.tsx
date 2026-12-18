
import Link from "next/link";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { Badge, buttonVariants } from "@/components/ui";
import { SitePreview, demoContent } from "@/components/site-preview";
export const dynamic = "force-dynamic";
export default async function Templates({ searchParams }: { searchParams: Promise<Record<string,string>> }) {
  const sp = await searchParams;
  const all = await db.template.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } });
  const cats = [...new Set(all.map(t=>t.category))];
  const list = all.filter(t => (!sp.category || t.category===sp.category) && (!sp.tier || t.tier===sp.tier));
  return (
    <div className="py-12">
      <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">Template library</p>
      <h1 className="mt-3 font-display text-4xl font-medium tracking-tight">Choose a template first.</h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-ink-soft">Basic templates are included with the Website plan. Paid templates are premium designs you can preview with your own business details before buying — you pay only when you are ready to publish.</p>
      <div className="mt-6 flex flex-wrap gap-2">
        <Link href="/templates" className={`${buttonVariants({variant:!sp.category&&!sp.tier?"primary":"outline",size:"sm"})}`}>All</Link>
        <Link href="/templates?tier=BASIC" className={`${buttonVariants({variant:sp.tier==="BASIC"?"primary":"outline",size:"sm"})}`}>Included</Link>
        <Link href="/templates?tier=PAID" className={`${buttonVariants({variant:sp.tier==="PAID"?"primary":"outline",size:"sm"})}`}>Paid premium</Link>
        {cats.map(c=>(<Link key={c} href={`/templates?category=${encodeURIComponent(c)}`} className={`${buttonVariants({variant:sp.category===c?"primary":"outline",size:"sm"})}`}>{c}</Link>))}
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        {list.map(t=>(
          <article key={t.id}>
            <SitePreview template={t} name="Your Business" services={"Service one\nService two\nService three"} content={demoContent(t)} demo />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-semibold">{t.name}</h2>
              <Badge>{t.category}</Badge>
              <Badge tone={t.tier==="PAID"?"inferred":"verified"}>{t.tier==="PAID"?`Paid · ${rupees(t.pricePaise)} one-time`:"Included with Website plan"}</Badge>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-ink-soft">{t.description} Style: {t.styleName}. Sections: {(JSON.parse(t.sections) as string[]).join(", ")}.</p>
            <Link href={`/dashboard/builder?template=${t.slug}`} className={`${buttonVariants({size:"sm"})} mt-3`}>Use this template</Link>
          </article>
        ))}
      </div>
      {list.length===0 && <p className="mt-8 text-ink-soft">No templates match that filter yet.</p>}
    </div>
  );
}
