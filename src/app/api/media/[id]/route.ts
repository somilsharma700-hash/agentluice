import { NextResponse } from "next/server";
import { currentUser, mustChangePasswordBlocked } from "@/lib/auth";
import { db } from "@/lib/db";
export const dynamic = "force-dynamic";
// Owner-only media serving/deletion. Another user's id returns 404
// (existence is not leaked). Legacy OWNER/ADMIN may view a client's photo
// for support, but only with a fail-closed audit row written first —
// no audit, no photo. Scoped staff roles get owner-only access.
// nosniff + private cache, always.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  if (mustChangePasswordBlocked(user)) return NextResponse.json({ ok: false, error: "Change your temporary password first." }, { status: 403 });
  const { id } = await params;
  const legacyAdmin = user.role === "ADMIN" || user.role === "OWNER";
  const asset = await db.mediaAsset.findFirst({ where: { id, status: "READY", ...(legacyAdmin ? {} : { userId: user.id }) } });
  if (!asset) return NextResponse.json({ ok: false }, { status: 404 });
  if (asset.userId !== user.id) {
    try {
      await db.auditLog.create({
        data: {
          actor: user.email, actorId: user.id, action: "media-admin-view",
          detail: `${asset.id} owner:${asset.userId}`,
        },
      });
    } catch {
      return NextResponse.json({ ok: false }, { status: 503 });
    }
  }
  return new NextResponse(Buffer.from(asset.data), {
    headers: {
      "content-type": asset.mime,
      "content-length": String(asset.size),
      "x-content-type-options": "nosniff",
      "content-disposition": `inline; filename="${asset.filename.replace(/"/g, "")}"`,
      "cache-control": "private, no-store",
    },
  });
}
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  if (mustChangePasswordBlocked(user)) return NextResponse.json({ ok: false, error: "Change your temporary password first." }, { status: 403 });
  const origin = req.headers.get("origin");
  let originHost = "";
  try { originHost = origin ? new URL(origin).host : ""; } catch { return NextResponse.json({ ok: false }, { status: 403 }); }
  if (origin && originHost !== req.headers.get("host")) return NextResponse.json({ ok: false }, { status: 403 });
  const { id } = await params;
  const r = await db.mediaAsset.deleteMany({ where: { id, userId: user.id } });
  return NextResponse.json({ ok: r.count === 1 }, { status: r.count === 1 ? 200 : 404 });
}

// Make this the main (hero) photo: sortOrder below every sibling.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  if (mustChangePasswordBlocked(user)) return NextResponse.json({ ok: false, error: "Change your temporary password first." }, { status: 403 });
  const origin = req.headers.get("origin");
  let originHost = "";
  try { originHost = origin ? new URL(origin).host : ""; } catch { return NextResponse.json({ ok: false }, { status: 403 }); }
  if (origin && originHost !== req.headers.get("host")) return NextResponse.json({ ok: false }, { status: 403 });
  const { id } = await params;
  const asset = await db.mediaAsset.findFirst({ where: { id, userId: user.id }, select: { id: true, siteId: true } });
  if (!asset) return NextResponse.json({ ok: false }, { status: 404 });
  const min = await db.mediaAsset.aggregate({ where: { userId: user.id, siteId: asset.siteId }, _min: { sortOrder: true } });
  await db.mediaAsset.update({ where: { id }, data: { sortOrder: (min._min.sortOrder ?? 0) - 1 } });
  return NextResponse.json({ ok: true });
}
