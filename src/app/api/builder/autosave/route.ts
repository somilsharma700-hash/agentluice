import { NextResponse } from "next/server";
import { currentUser, mustChangePasswordBlocked } from "@/lib/auth";
import { db, safeJson } from "@/lib/db";
import { snapshotSite } from "@/lib/site-versions";
import { reserveCap } from "@/lib/ratelimit";
export const dynamic = "force-dynamic";

// Builder autosave: draft text only, ownership-checked, same-site only.
// Published content is never touched here. A version snapshot is written
// at most once a minute so history stays meaningful, not flooded.
const EXTRA = ["Memberships","Packages","Gallery","Collections","New arrivals","Batches","Trainers","Plans","Courses","Treatments","Menu highlights","Bridal","Timings & location","Meet your doctor","Demo class","Free trial","Service area"];

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  if (mustChangePasswordBlocked(user)) return NextResponse.json({ ok: false, error: "Change your temporary password first." }, { status: 403 });
  const origin = req.headers.get("origin");
  let originHost = "";
  try { originHost = origin ? new URL(origin).host : ""; } catch { return NextResponse.json({ ok: false }, { status: 403 }); }
  if (origin && originHost !== req.headers.get("host"))
    return NextResponse.json({ ok: false }, { status: 403 });
  if (!(await reserveCap(`autosave:${user.id}`, 120, 3600000, true)))
    return NextResponse.json({ ok: false, error: "Too many saves. Please wait a little." }, { status: 429 });
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!body || typeof body.siteId !== "string") return NextResponse.json({ ok: false }, { status: 400 });
  const site = await db.site.findFirst({ where: { id: body.siteId, userId: user.id } });
  if (!site) return NextResponse.json({ ok: false }, { status: 404 });
  // Two-tab guard: a stale tab must not overwrite newer edits.
  const base = typeof body.baseUpdatedAt === "string" ? Date.parse(body.baseUpdatedAt) : NaN;
  const hasText = ["headline", "about", "offers", "blocks"].some((k) => body[k] !== undefined);
  if (hasText && Number.isFinite(base) && site.updatedAt.getTime() > base + 1000)
    return NextResponse.json({ ok: false, conflict: true, error: "This draft was changed in another tab. Refresh to see the latest before editing." }, { status: 409 });
  const content = safeJson<Record<string, unknown>>(site.content, {});
  const str = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
  const touched: string[] = [];
  if (typeof body.headline === "string" && str(body.headline, 160)) { content.headline = str(body.headline, 160); touched.push("headline"); }
  if (typeof body.about === "string" && str(body.about, 1200)) { content.about = str(body.about, 1200); touched.push("about"); }
  if (typeof body.offers === "string") { content.offers = str(body.offers, 400); touched.push("offers"); }
  if (body.blocks && typeof body.blocks === "object") {
    const blocks = { ...((content.blocks as Record<string, string>) ?? {}) };
    for (const [k, v] of Object.entries(body.blocks as Record<string, unknown>))
      if (EXTRA.includes(k)) blocks[k] = str(v, 800);
    content.blocks = blocks;
  }
  const manual = new Set([...((content.manual as string[]) ?? []), ...touched]);
  content.manual = [...manual];
  const serialized = JSON.stringify(content);
  if (serialized.length > 60000) return NextResponse.json({ ok: false, error: "Text too long." }, { status: 413 });
  const previewMode = body.previewMode === "MOBILE" ? "MOBILE" : body.previewMode === "DESKTOP" ? "DESKTOP" : site.previewMode;
  // No-change save (debounce + keepalive duplicates): succeed without
  // writing, so updatedAt/version history only move on real edits.
  if (serialized === site.content && previewMode === site.previewMode)
    return NextResponse.json({ ok: true, savedAt: site.updatedAt.toISOString(), updatedAt: site.updatedAt.toISOString(), version: site.draftVersion, previewMode },
      { headers: { "cache-control": "no-store" } });
  const lastDraft = await db.siteVersion.findFirst({
    where: { siteId: site.id, kind: "DRAFT" }, orderBy: { version: "desc" }, select: { createdAt: true },
  });
  const snapshotDue = !lastDraft || Date.now() - lastDraft.createdAt.getTime() > 60000;
  let version = site.draftVersion;
  const savedAtDate = new Date();
  const conflict = await db.$transaction(async (tx) => {
    // Preview-mode-only saves keep updatedAt: toggling phone/desktop in
    // one tab must not make another tab's next edit look like a conflict.
    const textChanged = serialized !== site.content;
    const upd = await tx.site.updateMany({ where: { id: site.id, updatedAt: site.updatedAt },
      data: { content: serialized, previewMode, updatedAt: textChanged ? savedAtDate : site.updatedAt } });
    if (upd.count !== 1) return true;
    if (snapshotDue && serialized !== site.content)
      version = await snapshotSite(tx, { ...site, content: serialized }, "DRAFT", "Autosave", user.email);
    return false;
  });
  if (conflict)
    return NextResponse.json({ ok: false, conflict: true, error: "This draft was changed in another tab. Refresh to see the latest before editing." }, { status: 409 });
  const effectiveUpdatedAt = serialized !== site.content ? savedAtDate : site.updatedAt;
  return NextResponse.json({ ok: true, savedAt: effectiveUpdatedAt.toISOString(), updatedAt: effectiveUpdatedAt.toISOString(), version, previewMode },
    { headers: { "cache-control": "no-store" } });
}
