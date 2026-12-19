import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { Badge, buttonVariants } from "@/components/ui";
import { SitePreviewThumb, demoContent, sampleServices, sampleBusiness } from "@/components/site-preview";
import { ExpandablePreview } from "./expandable-preview";
import { currentUser } from "@/lib/auth";
export const revalidate = 60;
export const metadata: Metadata = {
  title: "Website templates — Louis Agent",
  description: "Browse website templates for salons, restaurants, clinics, coaching, boutiques, gyms and local services. Included templates come with the Website plan; premium templates are paid once, only when you publish.",
  alternates: { canonical: "/templates" },
  openGraph: { title: "Website templates — Louis Agent", description: "Preview templates with sample content at desktop and mobile sizes, then build with your own business details.", type: "website", url: "/templates" },
};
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
  const included = all.filter(t=>t.tier!=="PAID").length;
  const premium = all.length - included;
  // Chip counts respect the other active filter, so they never promise
  // more templates than the click will show.
  const inCat = all.filter(t=>!sp.category || t.category===sp.category);
  const chipAll = inCat.length;
  const chipIncluded = inCat.filter(t=>t.tier!=="PAID").length;
  const chipPremium = chipAll - chipIncluded;
  return (
    <div className="py-12 sm:py-16">
      <div className="rise max-w-3xl">
        <p className="eyebrow">Template library</p>
        <h1 className="mt-4 font-display text-[clamp(2.1rem,9.5vw,4.8rem)] leading-[1.02] font-[560] tracking-[-0.025em]">Walk the <em className="text-accent-deep italic underline decoration-brass decoration-[3px] underline-offset-8">showroom.</em><br />Choose a template first.</h1>
        <p className="lede mt-4">Included templates come with the Website plan. Premium templates have distinct layouts and extra sections — build with your own business details first, and pay only when you are ready to publish.</p>
      </div>

      <dl className="rise rise-1 mt-10 grid grid-cols-3 divide-x divide-line border-y border-line py-5">
        {[
          [`${all.length}`, "templates in the library"],
          [`${included}`, "included with the Website plan"],
          [`${premium}`, "premium, bought once"],
        ].map(([n, label]) => (
          <div key={label} className="flex flex-col px-4 first:pl-0 sm:px-6">
            <dd className="numeral order-1 text-5xl text-accent-deep tabular-nums sm:text-6xl">{n}</dd>
            <dt className="order-2 mt-1 text-[13px] leading-snug text-ink-soft">{label}</dt>
          </div>
        ))}
      </dl>

      <ol className="rise rise-2 mt-8 grid gap-3 text-sm sm:grid-cols-3">
        {[
          ["Choose a template", "Preview it here at desktop and mobile sizes."],
          ["Build with your details", "Your name, services and prices replace the sample text."],
          ["Publish when ready", "Premium templates are paid for only at publishing."],
        ].map(([title, body], i) => (
          <li key={title} className="flex gap-3.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line-strong bg-surface font-mono text-xs font-semibold text-accent-deep">{i+1}</span>
            <span>
              <span className="block font-semibold">{title}</span>
              <span className="mt-0.5 block leading-relaxed text-ink-soft">{body}</span>
            </span>
          </li>
        ))}
      </ol>

      <div className="z-30 mt-12 flex md:sticky md:top-16 flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl border border-line bg-paper/90 px-4 py-3.5 shadow-[0_12px_28px_-18px_rgba(22,33,28,.4)] backdrop-blur-xl">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Template tier">
          <span className="meta-label mr-1">Tier</span>
          <Link href="/templates" aria-current={!sp.category&&!sp.tier?"page":undefined} className={`${buttonVariants({variant:!sp.category&&!sp.tier?"primary":"outline",size:"sm"})} rounded-full`}>All · {all.length}</Link>
          <Link href={filterHref(sp.category, "BASIC")} aria-current={sp.tier==="BASIC"?"page":undefined} className={`${buttonVariants({variant:sp.tier==="BASIC"?"primary":"outline",size:"sm"})} rounded-full`}>Included · {chipIncluded}</Link>
          <Link href={filterHref(sp.category, "PAID")} aria-current={sp.tier==="PAID"?"page":undefined} className={`${buttonVariants({variant:sp.tier==="PAID"?"primary":"outline",size:"sm"})} rounded-full`}>Premium · {chipPremium}</Link>
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Business category">
          <span className="meta-label mr-1">For</span>
          {cats.map(c=>(<Link key={c} href={filterHref(c, sp.tier)} aria-current={sp.category===c?"page":undefined} className={`${buttonVariants({variant:sp.category===c?"ink":"outline",size:"sm"})} rounded-full`}>{c} · {all.filter(t=>t.category===c && (!sp.tier || t.tier===sp.tier)).length}</Link>))}
        </div>
        <p className="ml-auto text-sm text-ink-soft" role="status">
          Showing {list.length} of {all.length}
        </p>
      </div>

      <div className="mt-10 grid items-start gap-x-6 gap-y-14 md:grid-cols-2 lg:gap-x-8 lg:[&>*:nth-child(even)]:mt-20">
        {list.map((t, i)=>(
          <article key={t.id} className="rise group" style={{ animationDelay: `${Math.min(i, 3) * 0.07}s` }}>
            <div className="browser-frame transition duration-300 group-hover:-translate-y-1.5 group-hover:shadow-[0_28px_56px_-24px_rgba(22,33,28,.4)]">
              <div className="browser-bar">
                <span className="browser-dot" aria-hidden />
                <span className="browser-dot" aria-hidden />
                <span className="browser-dot" aria-hidden />
                <span className="browser-url">Template preview</span>
                <span className="numeral text-xl text-brass">No. {String(i + 1).padStart(2, "0")}</span>
                <span className="meta-label ml-auto hidden sm:block">{t.styleName}</span>
              </div>
              <div className="bg-paper-deep/50 p-3 sm:p-4">
                <ExpandablePreview template={{ palette: t.palette, surface: t.surface, name: t.name, category: t.category, layout: t.layout, sections: t.sections, slug: t.slug }}>
                  <SitePreviewThumb template={t} name={sampleBusiness(t.category, t.slug).name} services={sampleServices(t.category, t.slug)} content={demoContent(t)} />
                </ExpandablePreview>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="display-md"><Link href={`/templates/${t.slug}`} className="underline-offset-4 hover:underline">{t.name}</Link></h2>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Badge>{t.category}</Badge>
                  <Badge tone={t.tier==="PAID"?"premium":"active"}>{t.tier==="PAID"?`Premium · ${rupees(t.pricePaise)} one-time`:"Included with Website plan"}</Badge>
                </div>
              </div>
              <span className="flex shrink-0 flex-wrap gap-2">
                <Link href={`/templates/${t.slug}`} aria-label={`View ${t.name} template details`} className={buttonVariants({variant:"outline",size:"md"})}>
                  View details
                </Link>
                <Link href={user ? `/dashboard/builder?template=${t.slug}` : `/signup?next=${encodeURIComponent(`/dashboard/builder?template=${t.slug}`)}`} aria-label={`Use the ${t.name} template`} className={buttonVariants({size:"md"})}>
                  Use this template <ArrowRight size={15} aria-hidden />
                </Link>
              </span>
            </div>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-soft">{t.description}{t.tier==="PAID" ? " Bought once, it stays on your account permanently." : ""}</p>
          </article>
        ))}
      </div>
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
