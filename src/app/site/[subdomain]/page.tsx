
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { SitePreview, type SiteContent } from "@/components/site-preview";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{subdomain:string}> }){
  const { subdomain } = await params;
  const site = await db.site.findFirst({ where: { subdomain, status: "PUBLISHED" }, include: { template: true, user: { select: { disabled: true } } } });
  if (!site || site!.user.disabled) notFound();
  return (<div className="py-10">
    <SitePreview template={site!.template} name={site!.name} category={site!.category} city={site!.city} phone={site!.phone} whatsapp={site!.whatsapp} services={site!.services} content={JSON.parse(site!.content || "{}") as SiteContent} />
    <p className="mt-3 text-xs text-ink-soft">Published with Louis Agent (Phase 1 preview subdomain).</p>
  </div>);
}
