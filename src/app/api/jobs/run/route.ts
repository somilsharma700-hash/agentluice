import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { processJobs } from "@/lib/jobs";
import { runRenewalSweep } from "@/lib/renewals";
import { runWorkflowSweep } from "@/lib/workflow-sweep";
export const dynamic = "force-dynamic";
// Cron entry point. Schedule is DAILY 03:00 UTC (08:30 IST) per vercel.json
// (Hobby-plan limit) — renewals/jobs are not hourly; do not promise faster.
// Requires CRON_SECRET; without it configured the endpoint is disabled.
async function run(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ ok: false, error: "cron not configured" }, { status: 503 });
  const given = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  const a = Buffer.from(given), b = Buffer.from(secret);
  if (a.length !== b.length || !timingSafeEqual(a, b))
    return NextResponse.json({ ok: false }, { status: 401 });
  // Renewal reminders/grace expiry + stale pending-order expiry ride the
  // same cron; each stage is claim-deduped inside the sweep.
  const renewals = await runRenewalSweep().catch(() => ({ reminded: 0, expired: 0, cancelledStale: 0 }));
  // Stale-lead reminders (3d) + support escalation (1d), claim-deduped
  // inside the sweep; runs before processJobs so its team emails can
  // go out in the same cron run.
  const workflow = await runWorkflowSweep().catch(() => ({ leadReminders: 0, supportEscalations: 0 }));
  const result = await processJobs(25);
  return NextResponse.json({ ok: true, renewals, workflow, ...result }, { headers: { "cache-control": "no-store" } });
}
export const GET = run;
export const POST = run;
