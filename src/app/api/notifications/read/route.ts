import { NextResponse } from "next/server";
import { currentUser, mustChangePasswordBlocked } from "@/lib/auth";
import { db } from "@/lib/db";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  if (mustChangePasswordBlocked(user)) return NextResponse.json({ ok: false, error: "Change your temporary password first." }, { status: 403 });
  const origin = req.headers.get("origin");
  let originHost = "";
  try { originHost = origin ? new URL(origin).host : ""; } catch { return NextResponse.json({ ok: false }, { status: 403 }); }
  if (origin && originHost !== req.headers.get("host"))
    return NextResponse.json({ ok: false }, { status: 403 });
  const body = await req.json().catch(() => ({})) as { id?: string };
  const r = await db.notification.updateMany({
    where: { userId: user.id, readAt: null, ...(body.id ? { id: body.id } : {}) },
    data: { readAt: new Date() },
  });
  return NextResponse.json({ ok: true, marked: r.count });
}
