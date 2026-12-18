import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db, safeJson } from "@/lib/db";
import { isActive } from "@/lib/status";
import { SitePreview, type SiteContent } from "@/components/site-preview";
export const dynamic = "force-dynamic";

async function loadSite(subdomain: string) {
  return db.site.findFirst({
    where: { subdomain, status: "PUBLISHED" },
    include: { template: true, user: { select: { id: true, disabled: true } } },
  });
}

export async function generateMetadata({ params }: { params: Promise<{ subdomain: string }> }): Promise<Metadata> {
  const { subdomain } = await params;
  const site = await loadSite(subdomain);
  if (!site) return { title: "Website not found" };
  const content = safeJson<SiteContent>(site.publishedContent || site.content, {});
  return {
    title: `${site.name}${site.city ? ` — ${site.city}` : ""}`,
    description: content.about?.slice(0, 160) || `${site.name}, ${site.category}${site.city ? ` in ${site.city}` : ""}.`,
  };
}

export default async function Page({ params }: { params: Promise<{ subdomain: string }> }) {
  const { subdomain } = await params;
  const site = await loadSite(subdomain);
  if (!site || site!.user.disabled) notFound();
  // The website stays live only while the owner's Website plan is active.
  const sub = await db.subscription.findFirst({
    where: { userId: site!.user.id, plan: { slug: "website" } },
  });
  if (!isActive(sub)) {
    return (
      <div className="mx-auto max-w-xl py-16 text-center">
        <h1 className="font-display text-3xl font-medium tracking-tight">{site!.name}</h1>
        <p className="mt-3 leading-relaxed text-ink-soft">
          This website is temporarily unavailable. If this is your business,
          log in to your Louis Agent dashboard and renew the Website plan to
          bring it back — your content and address are saved.
        </p>
        {site!.phone && <p className="mt-4 text-sm font-semibold">Call: {site!.phone}</p>}
      </div>
    );
  }
  const content = safeJson<SiteContent>(site!.publishedContent || site!.content, {});
  return (
    <div className="py-10">
      <SitePreview
        template={site!.template} name={site!.name} category={site!.category} city={site!.city}
        phone={site!.phone} whatsapp={site!.whatsapp}
        services={site!.publishedServices || site!.services} content={content}
      />
      <p className="mt-3 text-xs text-ink-soft">Published with Louis Agent.</p>
    </div>
  );
}
