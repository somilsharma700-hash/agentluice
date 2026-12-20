import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { db, isPostgres } from "@/lib/db";
export const dynamic = "force-dynamic";
// Health check for uptime monitors. Public response is minimal (ok +
// version + latency): config warnings and queue depth are operational
// detail an unauthenticated caller must not learn, and computing them
// cost five DB queries per public hit. Detail requires the cron secret
// as a Bearer token (same credential as /api/jobs/run).
// 503 when the database does not answer.
function detailAuthorised(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  const a = Buffer.from(given), b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}
export async function GET(req: Request) {
  const started = Date.now();
  if (process.env.NODE_ENV === "production" && !isPostgres && process.env.ALLOW_SQLITE_PREVIEW !== "1")
    return NextResponse.json(
      { ok: false, db: "sqlite-preview-not-allowed-in-production", version: (process.env.VERCEL_GIT_COMMIT_SHA ?? "local").slice(0, 7) },
      { status: 503, headers: { "cache-control": "no-store" } });
  try {
    await db.$queryRaw`SELECT 1`;
    if (!detailAuthorised(req))
      return NextResponse.json(
        { ok: true, version: (process.env.VERCEL_GIT_COMMIT_SHA ?? "local").slice(0, 7), latencyMs: Date.now() - started },
        { headers: { "cache-control": "no-store" } });
    const [queued, dead, parked, due] = await Promise.all([
      db.job.count({ where: { status: "QUEUED" } }).catch(() => -1),
      db.job.count({ where: { status: "DEAD" } }).catch(() => -1),
      // Parked = provider (email/AI) not connected yet; the job is kept,
      // not lost, and sends when the provider connects. Counting parked
      // inside plain "queued" hid the root cause of a stuck-looking queue.
      db.job.count({ where: { status: "QUEUED", result: { startsWith: "park:" } } }).catch(() => -1),
      db.job.count({ where: { status: "QUEUED", runAfter: { lte: new Date() }, NOT: { result: { startsWith: "park:" } } } }).catch(() => -1),
    ]);
    // Ops warnings (names only, never values): a missing env silently
    // disables cron/MFA, test payments left on give free Active, and
    // DEAD jobs mean email/renewal work failed for good. Surface all
    // three here so a monitor/admin sees them before a customer does.
    const warnings: string[] = [];
    if (process.env.NODE_ENV === "production") {
      if (!process.env.CRON_SECRET) warnings.push("CRON_SECRET missing: renewal/expiry cron disabled");
      if (!process.env.MFA_ENCRYPTION_KEY) warnings.push("MFA_ENCRYPTION_KEY missing: 2FA setup unavailable");
      if (process.env.ALLOW_TEST_PAYMENTS === "1") warnings.push("ALLOW_TEST_PAYMENTS=1: checkout activates without real payment (launch: turn OFF)");
      if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) warnings.push("Email not connected: password reset goes to support ticket, not inbox");
      if (!process.env.RAZORPAY_WEBHOOK_SECRET) warnings.push("RAZORPAY_WEBHOOK_SECRET missing: payment webhooks rejected");
      if (process.env.DEMO_DATA_SEED !== "0") warnings.push("Demo seed data present (labelled Demo; launch: DEMO_DATA_SEED=0)");
      // Backup freshness must be visible, not assumed: the scheduled
      // backup script prints BACKUP_LAST_VERIFIED_AT to record here.
      const recorded = await db.appSetting.findUnique({ where: { key: "backup_last_verified_at" } }).catch(() => null);
      const backupAt = Date.parse(recorded?.value ?? process.env.BACKUP_LAST_VERIFIED_AT ?? "");
      if (!backupAt) warnings.push("Backup freshness unknown: no verified scheduled backup recorded (scheduler must POST /api/ops/backup-record)");
      else if (Date.now() - backupAt > 48 * 3600000) warnings.push("Backup stale: last verified scheduled backup is over 48h old");
    }
    if (dead > 0) warnings.push(`${dead} DEAD job(s): failed email/renewal work needs attention`);
    if (parked > 0) warnings.push(`${parked} job(s) parked: email/AI provider not connected, kept until it connects (stale email expires after 72h)`);
    // Due != parked != dead: retry backoff has elapsed and the job is
    // simply waiting for the next worker/cron run. Saying only "queued"
    // made a healthy queue look stuck (audit doc 115).
    if (due > 0) warnings.push(`${due} job(s) due: retry time reached, waiting for the next worker/cron run (not parked, not failed)`);
    return NextResponse.json(
      { ok: true, degraded: warnings.length > 0, warnings, db: isPostgres ? "postgres" : "sqlite-preview", version: (process.env.VERCEL_GIT_COMMIT_SHA ?? "local").slice(0, 7), latencyMs: Date.now() - started, jobs: { queued, parked, due, dead } },
      { headers: { "cache-control": "no-store" } }
    );
  } catch {
    return NextResponse.json({ ok: false, db: "unreachable", version: (process.env.VERCEL_GIT_COMMIT_SHA ?? "local").slice(0, 7) }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
