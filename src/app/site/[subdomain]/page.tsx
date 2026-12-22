import type { Metadata } from "next";
import Link from "next/link";
import { Phone } from "lucide-react";
import { notFound } from "next/navigation";
import { db, safeJson } from "@/lib/db";
import { isActive } from "@/lib/status";
import { SitePreview, type SiteContent } from "@/components/site-preview";
import { siteEnquiryAction } from "./actions";
import { OutcomeTracker } from "@/components/outcome-tracker";
export const dynamic = "force-dynamic";

async function loadSite(subdomain: string) {
  const include = { template: true, user: { select: { id: true, disabled: true } } } as const;
  // Custom-domain hosts arrive as host:<domain> from middleware; only an
  // ACTIVE Domain row may serve, so an unverified domain never goes live.
  if (subdomain.startsWith("host:")) {
    const host = subdomain.slice(5).toLowerCase();
    const domain = await db.domain.findFirst({ where: { host, status: "ACTIVE" } });
    if (!domain?.siteId) return null;
    return db.site.findFirst({ where: { id: domain.siteId, status: "PUBLISHED" }, include });
  }
  return db.site.findFirst({ where: { subdomain, status: "PUBLISHED" }, include });
}

export async function generateMetadata({ params }: { params: Promise<{ subdomain: string }> }): Promise<Metadata> {
  const { subdomain } = await params;
  const site = await loadSite(subdomain);
  if (!site) return { title: "Website not found", robots: { index: false, follow: false } };
  // Published snapshot only — draft content/basics never leak into metadata.
  const basics = safeJson<Record<string, string>>(site.publishedBasics || "{}", {});
  const content = safeJson<SiteContent>(site.publishedContent || "{}", {});
  const name = basics.name || "Website";
  const title = `${name}${basics.city ? ` — ${basics.city}` : ""}`;
  const description = content.about?.slice(0, 160) || `${name}${basics.category ? `, ${basics.category}` : ""}${basics.city ? ` in ${basics.city}` : ""}.`;
  return { title, description, openGraph: { title, description, type: "website" } };
}

export default async function Page({ params, searchParams }: { params: Promise<{ subdomain: string }>; searchParams: Promise<{ enquiry?: string; msg?: string }> }) {
  const { subdomain } = await params;
  const sp = await searchParams;
  const site = await loadSite(subdomain);
  if (!site || site!.user.disabled) notFound();
  // The website stays live only while the owner's Website plan is active.
  const sub = await db.subscription.findFirst({
    where: { userId: site!.user.id, plan: { slug: "website" } },
  });
  // Premium template entitlement is re-checked live: refund/deactivation
  // takes the site down even if it was published while entitled.
  // Deactivation stops new sales; published sites stay up. Paid
  // entitlement still requires the purchase row (refund takes it down).
  let templateEntitled = site!.template.tier !== "PAID";
  if (site!.template.tier === "PAID") {
    templateEntitled = Boolean(await db.templatePurchase.findUnique({
      where: { userId_templateId: { userId: site!.user.id, templateId: site!.templateId } },
    }));
  }
  // No publish snapshot = nothing was ever published through the snapshot
  // path (legacy rows were backfilled by migration 20261219030000). Draft
  // content is never served as a fallback.
  const basics = safeJson<Record<string, string>>(site!.publishedBasics || "{}", {});
  const hasSnapshot = Boolean(site!.publishedBasics && site!.publishedContent);
  if (!isActive(sub) || !templateEntitled || !hasSnapshot) {
    return (
      <div className="published-site mx-auto max-w-xl py-10 sm:py-14">
        <div className="panel px-6 py-8 text-center sm:px-10">
          <p className="eyebrow">{site!.category}{site!.city ? ` · ${site!.city}` : ""}</p>
          <h1 className="display-md mt-3">{site!.name}</h1>
          <p className="mx-auto mt-4 max-w-md leading-relaxed text-ink-soft">
            This website is temporarily unavailable. Owner? Log in and renew
            the Website plan to bring it back — content and address are saved.
          </p>
          {basics.phone && (
            <p className="mt-6">
              <a href={`tel:${basics.phone.replace(/[^+0-9]/g, "")}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong bg-surface px-5 py-2.5 text-sm font-semibold text-ink">
                <Phone size={15} aria-hidden /> Call: {basics.phone}
              </a>
            </p>
          )}
          <p className="mt-6 text-sm">
            <Link href="/login" className="font-semibold text-accent-deep underline tap-inline underline-offset-4">
              Log in to AgentLuice
            </Link>
          </p>
        </div>
      </div>
    );
  }
  const content = safeJson<SiteContent>(site!.publishedContent, {});
  // Customer photos in publish-snapshot order: first is the hero, rest the
  // gallery. Served publicly only while this site is live (/api/site-media).
  // Photos/basic details come from the publish snapshot, not the draft:
  // uploading, deleting or editing basics stays private until republish.
  // No legacy fallback: pre-snapshot rows were backfilled by migration.
  const snapIds = safeJson<string[]>(site!.publishedMedia || "[]", []);
  const media = snapIds.map((id) => ({ id }));
  return (
    <div className="published-site w-full [&>div:first-child]:rounded-none [&>div:first-child]:border-x-0">
      {site!.subdomain && <OutcomeTracker subdomain={site!.subdomain} />}
      <SitePreview
        template={site!.template} name={basics.name ?? ""} category={basics.category ?? ""} city={basics.city ?? ""}
        phone={basics.phone ?? ""} whatsapp={basics.whatsapp ?? ""}
        services={site!.publishedServices} content={content}
        photos={media.map((m) => `/api/site-media/${m.id}`)} semanticHeadings
        subdomain={site!.subdomain ?? ""} enquiryAction={siteEnquiryAction}
        enquiryState={{ sent: sp.enquiry === "sent", error: sp.enquiry === "error" ? (sp.msg ?? "Please check the form and try again.") : undefined }}
      />
    </div>
  );
}
