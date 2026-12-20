import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { db } from "@/lib/db";
export const dynamic = "force-dynamic";
// Backup scheduler reports a verified backup here (CRON_SECRET bearer, same
// credential as /api/jobs/run). Server time is recorded, never client time,
// so freshness in /api/health cannot be faked by a stale scheduler clock.
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ ok: false, error: "not configured" }, { status: 503 });
  const given = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  const a = Buffer.from(given), b = Buffer.from(secret);
  if (a.length !== b.length || !timingSafeEqual(a, b))
    return NextResponse.json({ ok: false }, { status: 401 });
  const now = new Date().toISOString();
  await db.appSetting.upsert({
    where: { key: "backup_last_verified_at" },
    update: { value: now, updatedBy: "backup-scheduler" },
    create: { key: "backup_last_verified_at", value: now, updatedBy: "backup-scheduler" },
  });
  return NextResponse.json({ ok: true, recordedAt: now }, { headers: { "cache-control": "no-store" } });
}
