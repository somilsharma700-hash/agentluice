import { NextResponse } from "next/server";
import { db, isPostgres } from "@/lib/db";
export const dynamic = "force-dynamic";
// Health check for uptime monitors: DB reachable + queue depth. No user
// data, no secrets. 503 when the database does not answer.
export async function GET() {
  const started = Date.now();
  if (process.env.NODE_ENV === "production" && !isPostgres && process.env.ALLOW_SQLITE_PREVIEW !== "1")
    return NextResponse.json(
      { ok: false, db: "sqlite-preview-not-allowed-in-production", version: (process.env.VERCEL_GIT_COMMIT_SHA ?? "local").slice(0, 7) },
      { status: 503, headers: { "cache-control": "no-store" } });
  try {
    await db.$queryRaw`SELECT 1`;
    const [queued, dead] = await Promise.all([
      db.job.count({ where: { status: "QUEUED" } }).catch(() => -1),
      db.job.count({ where: { status: "DEAD" } }).catch(() => -1),
    ]);
    return NextResponse.json(
      { ok: true, db: isPostgres ? "postgres" : "sqlite-preview", version: (process.env.VERCEL_GIT_COMMIT_SHA ?? "local").slice(0, 7), latencyMs: Date.now() - started, jobs: { queued, dead } },
      { headers: { "cache-control": "no-store" } }
    );
  } catch {
    return NextResponse.json({ ok: false, db: "unreachable", version: (process.env.VERCEL_GIT_COMMIT_SHA ?? "local").slice(0, 7) }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
