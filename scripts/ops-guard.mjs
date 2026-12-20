// Live-ops prevention guard: the failures that only show up after
// deploy (wrong name/price live, cron silently off, webhook dropping
// money, jobs dying quietly). Static checks, no DB, safe anywhere.
// Usage: node scripts/ops-guard.mjs [expectedVersion]
//   With a version arg it also fetches live /api/health and fails if
//   the deployed commit differs (rollback / stale deploy detector).
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
let pass = 0, fail = 0;
const t = (n, c) => { c ? pass++ : fail++; console.log(`${c ? "PASS" : "FAIL"} ${n}`); };
const read = (p) => readFileSync(p, "utf8");

// 1) Name guard: PDF name AgentLuice only; Louis/Lewis nowhere in src.
function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(f) ? [p] : [];
  });
}
const srcFiles = walk("src");
const badName = srcFiles.filter((f) => /Agent Louis|Louis Agent|Agent Lewis|louisagent/i.test(read(f)));
t(`name guard: Louis/Lewis in src = 0 (found ${badName.length})`, badName.length === 0);

// 2) Price guard: final catalogue prices, exact paise.
const catalog = read("src/lib/catalog.ts");
for (const [slug, paise] of [["website", 99900], ["whatsapp", 149900], ["social", 499900], ["ads", 599900], ["geo", 149900]])
  t(`price ${slug} ${paise}`, new RegExp(`slug: "${slug}"[\\s\\S]{0,300}monthlyPaise: ${paise}`).test(catalog));

// 3) Cron wired + secret-gated (missing secret = loud 503, not silent).
const vercel = JSON.parse(read("vercel.json"));
t("cron scheduled /api/jobs/run", vercel.crons?.some((c) => c.path === "/api/jobs/run"));
const jobsRoute = read("src/app/api/jobs/run/route.ts");
t("cron secret required", jobsRoute.includes("CRON_SECRET") && jobsRoute.includes("503"));
t("cron runs renewal sweep", jobsRoute.includes("runRenewalSweep"));

// 4) Jobs retry with backoff and land DEAD visibly, never vanish.
const jobs = read("src/lib/jobs.ts");
t("jobs exponential backoff", jobs.includes("2 ** attempt"));
t("jobs DEAD after max attempts", jobs.includes('"DEAD"'));

// 5) Webhook: unmatched/mismatched money returns 500 so Razorpay
// retries + team alerted; signature verified first.
const hook = read("src/app/api/webhooks/razorpay/route.ts");
t("webhook signature verified", hook.includes("razorpayVerifyWebhook"));
t("webhook unmatched payment 500 retry", hook.includes("unmatched payment") && hook.includes("status: 500"));
t("webhook amount mismatch 500 retry", hook.includes("amount mismatch"));

// 6) Health surfaces env/dead-job warnings + version.
const health = read("src/app/api/health/route.ts");
t("health warns CRON_SECRET/MFA/test-payments", ["CRON_SECRET", "MFA_ENCRYPTION_KEY", "ALLOW_TEST_PAYMENTS"].every((k) => health.includes(k)));
t("health warns DEAD jobs", health.includes("DEAD job"));
t("health warns email/webhook/demo-seed", ["RESEND_API_KEY", "RAZORPAY_WEBHOOK_SECRET", "DEMO_DATA_SEED"].every((k) => health.includes(k)));
t("cron daily truth in comment", read("src/app/api/jobs/run/route.ts").includes("DAILY"));
t("reset dead-end ticket", read("src/lib/actions.ts").includes("Password reset help"));
t("double-order pending reuse", read("src/lib/pdf-actions.ts").includes("Parallel double-submit guard"));
t("hindi slug transliteration", read("src/lib/pdf-actions.ts").includes("DEVA"));
t("health 503 when DB unreachable", health.includes('"unreachable"') && health.includes("503"));

// 7) Backup + restore scripts exist (drill: npm run test:backup-restore).
t("backup script exists", read("scripts/db-backup.ts").length > 0);
t("restore script exists", read("scripts/db-restore.ts").length > 0);

// 8) Optional live version check (deploy/rollback guard).
const expected = process.argv[2];
if (expected) {
  const base = process.env.OPS_GUARD_BASE ?? "https://agentluice-six.vercel.app";
  try {
    const r = await fetch(`${base}/api/health`, { headers: { "cache-control": "no-cache" } });
    const j = await r.json();
    t(`live health ok (${base})`, r.ok && j.ok === true);
    t(`live version ${j.version} == expected ${expected.slice(0, 7)}`, j.version === expected.slice(0, 7));
    t("public health leaks no warnings/jobs detail", !("warnings" in j) && !("jobs" in j));
  } catch (e) { t(`live health fetch (${e.message})`, false); }
}
console.log(`ops-guard: ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
