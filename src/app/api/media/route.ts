import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { currentUser, mustChangePasswordBlocked } from "@/lib/auth";
import { db } from "@/lib/db";
import { validateMedia, safeFilename, MAX_MEDIA_BYTES, MAX_MEDIA_PER_USER } from "@/lib/media";
import { reserveCap } from "@/lib/ratelimit";
export const dynamic = "force-dynamic";

// Client image upload: validated (size + extension + MIME + magic bytes),
// quota-capped, stored owner-only. Served back only via /api/media/[id]
// with an ownership check — there is no public media URL in Phase 1.
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  if (mustChangePasswordBlocked(user)) return NextResponse.json({ ok: false, error: "Change your temporary password first." }, { status: 403 });
  const origin = req.headers.get("origin");
  let originHost = "";
  try { originHost = origin ? new URL(origin).host : ""; } catch { return NextResponse.json({ ok: false }, { status: 403 }); }
  if (origin && originHost !== req.headers.get("host"))
    return NextResponse.json({ ok: false }, { status: 403 });
  if (!(await reserveCap(`media:${user.id}`, 30, 3600000, true)))
    return NextResponse.json({ ok: false, error: "Too many uploads this hour." }, { status: 429 });
  const count = await db.mediaAsset.count({ where: { userId: user.id } });
  if (count >= MAX_MEDIA_PER_USER)
    return NextResponse.json({ ok: false, error: `Image limit reached (${MAX_MEDIA_PER_USER}). Delete an image first.` }, { status: 413 });
  const fd = await req.formData().catch(() => null);
  const file = fd?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ ok: false, error: "Choose an image." }, { status: 400 });
  if (file.size > MAX_MEDIA_BYTES)
    return NextResponse.json({ ok: false, error: "Images must be 512 KB or smaller for now." }, { status: 413 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  const verdict = validateMedia(file.name, file.type, bytes);
  if (!verdict.ok) return NextResponse.json({ ok: false, error: verdict.reason }, { status: 415 });
  const siteIdRaw = String(fd?.get("siteId") ?? "");
  const site = siteIdRaw ? await db.site.findFirst({ where: { id: siteIdRaw, userId: user.id }, select: { id: true } }) : null;
  if (siteIdRaw && !site) return NextResponse.json({ ok: false }, { status: 404 });
  const asset = await db.mediaAsset.create({
    data: {
      userId: user.id, siteId: site?.id ?? null, filename: safeFilename(file.name),
      mime: verdict.mime, size: bytes.length,
      sha256: createHash("sha256").update(bytes).digest("hex"),
      data: Buffer.from(bytes),
    },
    select: { id: true, filename: true, mime: true, size: true },
  });
  return NextResponse.json({ ok: true, asset }, { headers: { "cache-control": "no-store" } });
}
