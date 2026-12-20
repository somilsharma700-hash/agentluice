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

// Photo management, owner-only: make main (default, no body), move
// up/down in the gallery order, or rename (extension is preserved so
// the stored mime and filename can never disagree).
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  if (mustChangePasswordBlocked(user)) return NextResponse.json({ ok: false, error: "Change your temporary password first." }, { status: 403 });
  const origin = req.headers.get("origin");
  let originHost = "";
  try { originHost = origin ? new URL(origin).host : ""; } catch { return NextResponse.json({ ok: false }, { status: 403 }); }
  if (origin && originHost !== req.headers.get("host")) return NextResponse.json({ ok: false }, { status: 403 });
  const { id } = await params;
  const body = await req.json().catch(() => ({})) as { action?: string; direction?: string; filename?: string };
  const asset = await db.mediaAsset.findFirst({
    where: { id, userId: user.id }, select: { id: true, siteId: true, filename: true },
  });
  if (!asset) return NextResponse.json({ ok: false }, { status: 404 });

  if (body.action === "rename") {
    const ext = asset.filename.match(/\.[a-z0-9]{2,5}$/i)?.[0].toLowerCase() ?? "";
    const base = String(body.filename ?? "")
      .replace(/\.[a-z0-9]{2,5}$/i, "")
      .replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ")
      .replace(/\s+/g, " ").trim().slice(0, 80);
    if (!base) return NextResponse.json({ ok: false, error: "Give the photo a name first." }, { status: 400 });
    const filename = `${base}${ext}`;
    await db.mediaAsset.update({ where: { id }, data: { filename } });
    return NextResponse.json({ ok: true, filename });
  }

  if (body.action === "move") {
    const direction = body.direction === "down" ? 1 : body.direction === "up" ? -1 : 0;
    if (!direction) return NextResponse.json({ ok: false, error: "Choose up or down." }, { status: 400 });
    const siblings = await db.mediaAsset.findMany({
      where: { userId: user.id, siteId: asset.siteId },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true },
    });
    const index = siblings.findIndex((s) => s.id === id);
    const swapWith = index + direction;
    if (index < 0 || swapWith < 0 || swapWith >= siblings.length)
      return NextResponse.json({ ok: false, error: "That photo is already at the end." }, { status: 400 });
    const reordered = [...siblings];
    [reordered[index], reordered[swapWith]] = [reordered[swapWith], reordered[index]];
    // Rewrite the whole order with spaced values in one transaction:
    // equal legacy sortOrders can never make a move silently no-op.
    await db.$transaction(reordered.map((s, i) =>
      db.mediaAsset.update({ where: { id: s.id }, data: { sortOrder: i * 10 } })));
    return NextResponse.json({ ok: true });
  }

  const min = await db.mediaAsset.aggregate({ where: { userId: user.id, siteId: asset.siteId }, _min: { sortOrder: true } });
  await db.mediaAsset.update({ where: { id }, data: { sortOrder: (min._min.sortOrder ?? 0) - 1 } });
  return NextResponse.json({ ok: true });
}
