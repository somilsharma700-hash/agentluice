import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { db, isPostgres } from "@/lib/db";
import { emailConfigured, razorpayConfigured, testPaymentsAllowed } from "@/lib/integrations";
export const dynamic = "force-dynamic";
// Health check for uptime monitors. Public response is minimal (ok +
// version + latency): config warnings, connection readiness and queue
// depth are operational detail an unauthenticated caller must not learn,
// and computing them cost several DB queries per public hit. Detail
// requires the cron secret as a Bearer token (same credential as
// /api/jobs/run). See docs/155-connections-ready.md.
// 503 when the database does not answer.
//
// Connection readiness (`connections.*.configured`) means ONLY that the
// required env vars are present and non-blank (for backup: that a
// verified-backup timestamp has been recorded). It never proves the key
// is valid, the provider accepted anything, alerts exist, or a scheduler
// is still running — and it never includes secret values, partial
// values, or lengths.
const HOUR_MS = 3600000;
const BACKUP_STALE_MS = 48 * HOUR_MS;
// Cron runs daily (vercel.json 03:00 UTC): a due, non-parked job older
// than 25h has missed a full cron cycle, not just normal daily lag.
const DUE_STALE_MS = 25 * HOUR_MS;
// Matches the stuck-RUNNING reclaim window in lib/jobs.ts.
const STUCK_RUNNING_MS = 15 * 60000;
const present = (name: string) => Boolean(process.env[name]?.trim());
const ageHours = (fromMs: number, nowMs: number) =>
  Math.round(((nowMs - fromMs) / HOUR_MS) * 10) / 10;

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
    const now = new Date();
    // Every detail query fails soft (sentinel -1 / undefined = query
    // failed, distinct from 0 / null = genuinely none) so one broken
    // table degrades the report instead of 503-ing health itself.
    const [queued, dead, parked, due, stuckRunning, oldestDue, recorded] = await Promise.all([
      db.job.count({ where: { status: "QUEUED" } }).catch(() => -1),
      db.job.count({ where: { status: "DEAD" } }).catch(() => -1),
      // Parked = provider (email/AI) not connected yet; the job is kept,
      // not lost, and sends when the provider connects. Counting parked
      // inside plain "queued" hid the root cause of a stuck-looking queue.
      db.job.count({ where: { status: "QUEUED", result: { startsWith: "park:" } } }).catch(() => -1),
      db.job.count({ where: { status: "QUEUED", runAfter: { lte: now }, NOT: { result: { startsWith: "park:" } } } }).catch(() => -1),
      db.job.count({ where: { status: "RUNNING", updatedAt: { lt: new Date(now.getTime() - STUCK_RUNNING_MS) } } }).catch(() => -1),
      db.job.findFirst({
        where: { status: "QUEUED", runAfter: { lte: now }, NOT: { result: { startsWith: "park:" } } },
        orderBy: { runAfter: "asc" }, select: { runAfter: true },
      }).catch(() => undefined),
      db.appSetting.findUnique({ where: { key: "backup_last_verified_at" } }).catch(() => undefined),
    ]);
    const oldestDueAgeHours = oldestDue ? ageHours(oldestDue.runAfter.getTime(), now.getTime()) : null;
    const staleDue = oldestDue === undefined ? null : Boolean(oldestDue && now.getTime() - oldestDue.runAfter.getTime() > DUE_STALE_MS);
    // Backup freshness must be visible, not assumed: the scheduled
    // backup script POSTs /api/ops/backup-record after a verified run
    // (BACKUP_LAST_VERIFIED_AT env is only a manual fallback).
    const backupRaw = recorded?.value ?? process.env.BACKUP_LAST_VERIFIED_AT ?? "";
    const backupAt = Date.parse(backupRaw);
    const backupValid = Number.isFinite(backupAt);
    const backupFuture = backupValid && backupAt > now.getTime() + 5 * 60000;
    const backup = {
      // A recorded verified backup exists. This does NOT prove the
      // scheduler is connected or will run again — staleness below is
      // the signal for that, and it needs an external alert on it.
      configured: backupValid && !backupFuture,
      lastVerifiedAt: backupValid ? new Date(backupAt).toISOString() : null,
      ageHours: backupValid && !backupFuture ? ageHours(backupAt, now.getTime()) : null,
      stale: backupValid ? backupFuture || now.getTime() - backupAt > BACKUP_STALE_MS : null,
    };
    const connections = {
      email: { configured: emailConfigured(), teamInboxConfigured: present("TEAM_EMAIL") },
      backup,
      sentry: { configured: present("SENTRY_DSN") },
      razorpay: {
        configured: razorpayConfigured(),
        webhookConfigured: present("RAZORPAY_WEBHOOK_SECRET"),
        testPaymentsEnabled: testPaymentsAllowed(),
      },
      // Always true in this authorised branch by construction (the
      // bearer matched CRON_SECRET); stated so monitors can assert it.
      cron: { configured: present("CRON_SECRET") },
    };
    // Ops warnings (names only, never values): a missing env silently
    // disables cron/MFA/email, test payments left on give free Active,
    // and DEAD/stale jobs mean email/renewal work failed or the daily
    // cron was missed. Surface all of it here so a monitor/admin sees
    // it before a customer does.
    const warnings: string[] = [];
    if (process.env.NODE_ENV === "production") {
      if (!process.env.CRON_SECRET) warnings.push("CRON_SECRET missing: renewal/expiry cron disabled");
      if (!process.env.MFA_ENCRYPTION_KEY) warnings.push("MFA_ENCRYPTION_KEY missing: 2FA setup unavailable");
      if (process.env.ALLOW_TEST_PAYMENTS === "1") warnings.push("ALLOW_TEST_PAYMENTS=1: checkout activates without real payment (launch: turn OFF)");
      if (!connections.email.configured) warnings.push("Email not connected (RESEND_API_KEY/EMAIL_FROM): password reset goes to support ticket, not inbox");
      else if (!connections.email.teamInboxConfigured) warnings.push("TEAM_EMAIL missing: team alerts (payment mismatch, reset help) have no inbox");
      if (!connections.razorpay.configured) warnings.push("Razorpay not connected (RAZORPAY_KEY_ID/RAZORPAY_KEY_SECRET): no real payments");
      if (!process.env.RAZORPAY_WEBHOOK_SECRET) warnings.push("RAZORPAY_WEBHOOK_SECRET missing: payment webhooks rejected");
      if (!connections.sentry.configured) warnings.push("SENTRY_DSN missing: errors are structured-logged only, no error alerts");
      if (process.env.DEMO_DATA_SEED !== "0") warnings.push("Demo seed data present (labelled Demo; launch: DEMO_DATA_SEED=0)");
      if (!backupRaw) warnings.push("Backup freshness unknown: no verified scheduled backup recorded (scheduler must POST /api/ops/backup-record)");
    }
    if (backupRaw && !backupValid) warnings.push("Backup record invalid: recorded backup_last_verified_at is not a valid timestamp");
    else if (backupFuture) warnings.push("Backup record invalid: last verified backup timestamp is in the future");
    else if (backup.stale) warnings.push(`Backup stale: last verified scheduled backup is ${backup.ageHours}h old (over 48h)`);
    if ([queued, dead, parked, due, stuckRunning].includes(-1) || oldestDue === undefined || recorded === undefined)
      warnings.push("Health detail partially unavailable: a job/backup query failed, counts may be incomplete");
    if (dead > 0) warnings.push(`${dead} DEAD job(s): failed email/renewal work needs attention`);
    if (parked > 0) warnings.push(`${parked} job(s) parked: email/AI provider not connected, kept until it connects (stale email expires after 72h)`);
    if (stuckRunning > 0) warnings.push(`${stuckRunning} job(s) stuck RUNNING over 15 min: worker may have died; next worker/cron run reclaims them`);
    // Due != parked != dead: retry backoff has elapsed and the job is
    // simply waiting for the next worker/cron run. With a daily cron
    // that wait can legitimately approach 24h; past 25h a cron cycle
    // was missed and that is the warning that must alert.
    if (staleDue) warnings.push(`${due} job(s) due and oldest waiting ${oldestDueAgeHours}h: exceeds daily cron cadence, check cron/scheduler`);
    else if (due > 0) warnings.push(`${due} job(s) due: retry time reached, waiting for the next worker/cron run (not parked, not failed)`);
    return NextResponse.json(
      {
        ok: true, degraded: warnings.length > 0, warnings,
        db: isPostgres ? "postgres" : "sqlite-preview",
        version: (process.env.VERCEL_GIT_COMMIT_SHA ?? "local").slice(0, 7),
        latencyMs: Date.now() - started,
        connections,
        jobs: { queued, parked, due, dead, stuckRunning, oldestDueAgeHours, staleDue },
      },
      { headers: { "cache-control": "no-store" } }
    );
  } catch {
    return NextResponse.json({ ok: false, db: "unreachable", version: (process.env.VERCEL_GIT_COMMIT_SHA ?? "local").slice(0, 7) }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
