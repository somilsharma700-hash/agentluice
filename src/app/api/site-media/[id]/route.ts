import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isActive } from "@/lib/status";
export const dynamic = "force-dynamic";

// Public serving of a customer photo ONLY while it is on a live published
// site: site PUBLISHED, owner not disabled, Website plan active and the
// template entitled — the same gates as /site/[subdomain]. Unpublish,
// expiry, refund or deletion takes the photo offline with the site.
// Draft/private uploads stay owner-only via /api/media/[id].
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const asset = await db.mediaAsset.findFirst({
    where: { id, status: "READY", site: { status: "PUBLISHED" } },
    include: {
      site: {
        select: {
          userId: true, templateId: true, publishedMedia: true, publishedBasics: true,
          user: { select: { disabled: true } },
          template: { select: { active: true, tier: true } },
        },
      },
    },
  });
  const snap: string[] = (() => { try { return JSON.parse(asset?.site?.publishedMedia || "[]"); } catch { return []; } })();
  // Only photo ids in the publish snapshot are public. No legacy fallback:
  // pre-snapshot sites were backfilled by migration 20261219030000, and a
  // site without a snapshot has no public photos.
  if (!asset?.site?.publishedBasics || !snap.includes(id))
    return NextResponse.json({ ok: false }, { status: 404 });
  if (!asset?.site || asset.site.user.disabled)
    return NextResponse.json({ ok: false }, { status: 404 });
  const sub = await db.subscription.findFirst({
    where: { userId: asset.site.userId, plan: { slug: "website" } },
  });
  let entitled = asset.site.template.active && asset.site.template.tier !== "PAID";
  if (asset.site.template.active && asset.site.template.tier === "PAID") {
    entitled = Boolean(await db.templatePurchase.findUnique({
      where: { userId_templateId: { userId: asset.site.userId, templateId: asset.site.templateId } },
    }));
  }
  if (!isActive(sub) || !entitled)
    return NextResponse.json({ ok: false }, { status: 404 });
  return new NextResponse(Buffer.from(asset.data), {
    headers: {
      "content-type": asset.mime,
      "content-length": String(asset.size),
      "x-content-type-options": "nosniff",
      "content-disposition": `inline; filename="${asset.filename.replace(/"/g, "")}"`,
      "cache-control": "public, max-age=60, must-revalidate",
    },
  });
}
