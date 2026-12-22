// Durable in-DB job queue (Phase 1 background work).
// Why in-DB: no paid queue service yet; jobs survive request crashes and
// serverless instance churn because they live in PostgreSQL/SQLite.
// Processing is pull-based: processJobs() is called opportunistically after
// enqueue and from /api/jobs/run (cron-secret protected). Claim is an
// atomic conditional update, so two workers can never run one job twice.
// Retry: exponential backoff; after maxAttempts the job is DEAD
// (dead-letter) and visible for manual inspection — never silently dropped.
import { db } from "./db";
import { logEvent, captureError } from "./log";

export type JobKind = "TEAM_EMAIL" | "USER_EMAIL" | "AI_DRAFT";

/** Email older than this is stale (reset/payment notices lose meaning and
 *  may contain time-sensitive links): expire it, never send late. */
export const EMAIL_JOB_MAX_AGE_MS = 72 * 3600000;
/** Cap on jobs parked waiting for a provider to connect, so an unconnected
 *  provider cannot grow the table without bound. */
export const PARKED_JOB_CAP = 1000;

const isEmailKind = (kind: string) => kind === "TEAM_EMAIL" || kind === "USER_EMAIL";

/** Expire stale queued/parked email jobs. Returns how many expired. */
export async function expireStaleEmailJobs(now = new Date()): Promise<number> {
  const r = await db.job.updateMany({
    where: {
      kind: { in: ["TEAM_EMAIL", "USER_EMAIL"] },
      status: "QUEUED",
      createdAt: { lt: new Date(now.getTime() - EMAIL_JOB_MAX_AGE_MS) },
    },
    data: { status: "EXPIRED", lastError: "expired: email older than 72h, not sent" },
  }).catch(() => ({ count: 0 }));
  if (r.count) logEvent("warn", "jobs_expired_stale_email", { count: r.count });
  return r.count;
}

export async function enqueueJob(
  kind: JobKind, payload: Record<string, unknown>, idemKey?: string, maxAttempts = 5
) {
  return (await enqueueJobOnce(kind, payload, idemKey, maxAttempts)).id;
}

/** Like enqueueJob, but reports whether this call created the job.
 *  The unique idemKey is the claim: overlapping sweeps racing on the
 *  same key get exactly one `created: true`, so callers can gate
 *  one-time side effects (notifications, escalation) on it. */
export async function enqueueJobOnce(
  kind: JobKind, payload: Record<string, unknown>, idemKey?: string, maxAttempts = 5
): Promise<{ id: string | null; created: boolean }> {
  const serialized = JSON.stringify(payload);
  if (serialized.length > 8000) { logEvent("warn", "job_payload_too_large", { kind }); return { id: null, created: false }; }
  // Parked cap: if the provider is unconnected and the parked queue is
  // full, refuse new parked work instead of growing without bound. The
  // in-app notification (written before enqueue) remains the record.
  const parked = await db.job.count({
    where: { status: "QUEUED", result: { startsWith: "park:" } },
  }).catch(() => 0);
  if (parked >= PARKED_JOB_CAP) {
    logEvent("warn", "job_parked_cap_reached", { kind, parked });
    return { id: null, created: false };
  }
  try {
    const job = await db.job.create({
      data: { kind, payload: serialized, idemKey: idemKey ?? null, maxAttempts },
    });
    try {
      const { after } = await import("next/server");
      after(async () => { await processJobs(5).catch(() => {}); });
    } catch { /* outside request scope (scripts): cron/backstop covers it */ }
    return { id: job.id, created: true };
  } catch {
    // Unique idemKey: already enqueued — that is success, not an error,
    // but this call did not create it (another sweep holds the claim).
    if (idemKey) {
      const existing = await db.job.findUnique({ where: { idemKey }, select: { id: true } }).catch(() => null);
      if (existing) return { id: existing.id, created: false };
    }
    logEvent("warn", "job_enqueue_failed", { kind });
    return { id: null, created: false };
  }
}

async function runHandler(kind: string, payload: Record<string, unknown>): Promise<string> {
  const { sendEmail, notifyTeam, aiDraftCopy, emailConfigured, aiCopyConfigured } = await import("./integrations");
  if (kind === "TEAM_EMAIL") {
    const ok = await notifyTeam(String(payload.subject ?? ""), String(payload.text ?? ""));
    if (ok === "suppressed") return emailConfigured() ? "suppressed-dedupe" : "park:not-configured";
    if (!ok) throw new Error("team email send failed");
    return "sent";
  }
  if (kind === "USER_EMAIL") {
    if (!emailConfigured()) return "park:not-configured";
    const ok = await sendEmail(String(payload.to ?? ""), String(payload.subject ?? ""), String(payload.text ?? ""));
    if (!ok) throw new Error("user email send failed");
    return "sent";
  }
  if (kind === "AI_DRAFT") {
    if (!aiCopyConfigured()) return "park:not-configured";
    const out = await aiDraftCopy({
      name: String(payload.name ?? ""), category: String(payload.category ?? ""),
      city: String(payload.city ?? ""), services: String(payload.services ?? ""),
      tone: String(payload.tone ?? "clear and warm"),
    });
    if (!out) throw new Error("AI provider returned no usable draft");
    return JSON.stringify(out).slice(0, 4000);
  }
  throw new Error(`unknown job kind: ${kind}`);
}

/** Process up to `limit` due jobs. Returns counts; safe to call anywhere. */
export async function processJobs(limit = 10) {
  await expireStaleEmailJobs();
  // Starvation guard: parked jobs (provider not connected) must not eat
  // the batch slots of runnable work. With a daily cron and limit 25, ~20
  // parked rows re-due every hour filled the batch and real due jobs
  // behind them never ran. A parked job becomes eligible again only when
  // its provider is actually configured; until then it stays QUEUED,
  // visible in health as parked, and consumes no worker slot.
  const { emailConfigured, aiCopyConfigured } = await import("./integrations");
  const emailReady = emailConfigured();
  const aiReady = aiCopyConfigured();
  const due = await db.job.findMany({
    where: {
      status: "QUEUED", runAfter: { lte: new Date() },
      OR: [
        { NOT: { result: { startsWith: "park:" } } },
        ...(emailReady ? [{ kind: { in: ["TEAM_EMAIL", "USER_EMAIL"] } }] : []),
        ...(aiReady ? [{ kind: "AI_DRAFT" }] : []),
      ],
    },
    orderBy: { runAfter: "asc" }, take: limit,
  }).catch(() => []);
  const skippedParked = await db.job.count({
    where: { status: "QUEUED", result: { startsWith: "park:" } },
  }).catch(() => 0);
  let succeeded = 0, failed = 0, dead = 0;
  for (const job of due) {
    // Atomic claim: only the worker that flips QUEUED->RUNNING runs it.
    const claimed = await db.job.updateMany({
      where: { id: job.id, status: "QUEUED" },
      data: { status: "RUNNING", attempts: { increment: 1 } },
    }).catch(() => ({ count: 0 }));
    if (claimed.count !== 1) continue;
    const attempt = job.attempts + 1;
    try {
      const payload = JSON.parse(job.payload) as Record<string, unknown>;
      const result = await runHandler(job.kind, payload);
      if (result.startsWith("park:")) {
        // Stale email never sends late, even if the provider connects now.
        if (isEmailKind(job.kind) && job.createdAt.getTime() < Date.now() - EMAIL_JOB_MAX_AGE_MS) {
          await db.job.updateMany({
            where: { id: job.id, status: "RUNNING", attempts: attempt },
            data: { status: "EXPIRED", lastError: "expired: email older than 72h, not sent" },
          });
          continue;
        }
        // Provider not connected yet: park, never consume. The job sends
        // after the provider connects (next cron/opportunistic run then
        // treats it as eligible again — see starvation guard above).
        // Parked growth is capped at enqueue (PARKED_JOB_CAP) and stale
        // email expires above, so parking cannot accumulate forever.
        await db.job.updateMany({
          where: { id: job.id, status: "RUNNING", attempts: attempt },
          data: { status: "QUEUED", attempts: job.attempts, result, runAfter: new Date(Date.now() + 3600000) },
        });
        continue;
      }
      await db.job.updateMany({
        where: { id: job.id, status: "RUNNING", attempts: attempt },
        data: { status: "SUCCEEDED", result, lastError: "" },
      });
      succeeded++;
    } catch (e) {
      const message = (e instanceof Error ? e.message : String(e)).slice(0, 300);
      if (attempt >= job.maxAttempts) {
        await db.job.updateMany({ where: { id: job.id, status: "RUNNING", attempts: attempt }, data: { status: "DEAD", lastError: message } });
        await captureError(e, { jobKind: job.kind, jobId: job.id, attempts: attempt });
        dead++;
      } else {
        const backoffMs = Math.min(3600000, 30000 * 2 ** attempt); // 1m,2m,4m… cap 1h
        await db.job.updateMany({
          where: { id: job.id, status: "RUNNING", attempts: attempt },
          data: { status: "QUEUED", lastError: message, runAfter: new Date(Date.now() + backoffMs) },
        });
        failed++;
      }
    }
  }
  // Reclaim jobs stuck RUNNING >15 min (worker died mid-job), respecting
  // maxAttempts so a crash-looping job dead-letters instead of looping.
  const stuck = await db.job.findMany({
    where: { status: "RUNNING", updatedAt: { lt: new Date(Date.now() - 15 * 60000) } },
    select: { id: true, attempts: true, maxAttempts: true },
  }).catch(() => []);
  for (const j of stuck)
    await db.job.updateMany({
      where: { id: j.id, status: "RUNNING" },
      data: j.attempts >= j.maxAttempts
        ? { status: "DEAD", lastError: "worker died repeatedly" }
        : { status: "QUEUED", runAfter: new Date() },
    }).catch(() => {});
  return { processed: succeeded + failed + dead, succeeded, failed, dead, skippedParked };
}

/** Enqueue a team email and process opportunistically after the response.
 *  The job row is the durable record; cron (/api/jobs/run) is the backstop
 *  if the instance dies before the opportunistic run. */
export async function queueTeamEmail(subject: string, text: string, idemKey?: string) {
  const id = await enqueueJob("TEAM_EMAIL", { subject, text }, idemKey);
  try {
    const { after } = await import("next/server");
    after(async () => { await processJobs(5).catch(() => {}); });
  } catch { void processJobs(5).catch(() => {}); }
  return id;
}
