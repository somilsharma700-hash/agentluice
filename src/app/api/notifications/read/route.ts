import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.headers.get("host"))
    return NextResponse.json({ ok: false }, { status: 403 });
  const body = await req.json().catch(() => ({})) as { id?: string };
  const r = await db.notification.updateMany({
    where: { userId: user.id, readAt: null, ...(body.id ? { id: body.id } : {}) },
    data: { readAt: new Date() },
  });
  return NextResponse.json({ ok: true, marked: r.count });
}
