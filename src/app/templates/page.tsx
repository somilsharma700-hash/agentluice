import Link from "next/link";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { Badge, buttonVariants } from "@/components/ui";
import { SitePreviewThumb, demoContent, sampleServices, sampleBusiness } from "@/components/site-preview";
import { ExpandablePreview } from "./expandable-preview";
import { TemplatesClient, UseTemplateLink } from "./templates-client";
import { pageMetadata } from "@/lib/seo";
export const revalidate = 60;
export const metadata = pageMetadata({
  title: "Website templates — AgentLuice",
  description: "Browse website templates for salons, restaurants, clinics, coaching, boutiques, gyms and local services. Included templates come with the Website plan; premium templates are paid once, only when you publish.",
  path: "/templates",
  ogDescription: "See templates at desktop and mobile sizes, then build with your own business details.",
});
// No searchParams/currentUser on the server: filters + session are
// read client-side (TemplatesClient) so this page stays ISR-cached.
export default async function Templates() {
  const all = await db.template.findMany({
    where: { active: true }, orderBy: { sortOrder: "asc" },
    select: { id: true, slug: true, name: true, category: true, tier: true, pricePaise: true, description: true, palette: true, surface: true, styleName: true, layout: true, sections: true },
  });
  const cats = [...new Set(all.map(t=>t.category))];
  return (
    <div className="py-6 sm:py-14">
      <div className="rise max-w-3xl">
        <h1 className="display-xl">Website templates</h1>
        <p className="mt-2 max-w-2xl text-body leading-relaxed text-ink-soft">Full preview is free, no account needed. Included templates come with the Website plan; premium is one-time, at publish.</p>
      </div>



      <TemplatesClient cats={cats} cards={all.map((t, i) => ({ id: t.id, category: t.category, tier: t.tier, node: (
          <article key={t.id} className="rise group" style={{ animationDelay: `${Math.min(i, 3) * 0.07}s` }}>
            <div className="browser-frame pub-frame transition duration-300 group-hover:-translate-y-1.5 group-hover:shadow-lift">
              <div className="browser-bar">
                <span className="browser-dot" aria-hidden />
                <span className="browser-dot" aria-hidden />
                <span className="browser-dot" aria-hidden />
                <span className="browser-url">{t.name}</span>
                
                <span className="meta-label ml-auto hidden sm:block">{t.styleName}</span>
              </div>
              <div className="bg-paper-deep/50 p-3 sm:p-4">
                <ExpandablePreview template={{ palette: t.palette, surface: t.surface, name: t.name, category: t.category, layout: t.layout, sections: t.sections, slug: t.slug }}>
                  <SitePreviewThumb priority={i < 1} template={t} name={sampleBusiness(t.category, t.slug).name} services={sampleServices(t.category, t.slug)} content={demoContent(t)} />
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
                <UseTemplateLink slug={t.slug} name={t.name} />
              </span>
            </div>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-soft">{t.description}{t.tier==="PAID" ? " Bought once, it stays on your account permanently." : ""}</p>
            {(() => { let secs: string[] = []; try { secs = JSON.parse(t.sections) as string[]; } catch { secs = []; } return (
              <p className="mt-2 text-note leading-relaxed font-medium text-ink-soft">
                {t.styleName} layout · {secs.length} sections{secs.length > 0 ? `: ${secs.slice(0, 4).join(", ")}${secs.length > 4 ? ` + ${secs.length - 4} more` : ""}` : ""}
              </p> ); })()}
          </article>
      ) }))} />
    </div>
  );
}
