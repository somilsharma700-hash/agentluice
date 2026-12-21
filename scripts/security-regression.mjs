// Security regression checks (static + logic). Run: node scripts/security-regression.mjs
import { readFileSync, existsSync } from "fs";
let pass = 0, fail = 0;
const check = (name, ok) => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${name}`); };
const read = (f) => existsSync(f) ? readFileSync(f, "utf8") : "";

// safeNext logic mirror
const safeNext = (raw) => {
  const v = String(raw ?? "").trim();
  if (/[\u0000-\u0020\u007f]/.test(v)) return "";
  if (!v.startsWith("/") || v.startsWith("//") || v.includes("\\") || v.length > 300) return "";
  if (/^\/(login|signup|forgot|reset)(\/|$|\?)/.test(v)) return "";
  return v;
};
check("open-redirect tab trick blocked", safeNext("/\t/evil.example/phish") === "");
check("open-redirect // blocked", safeNext("//evil.example") === "");
check("safeNext keeps plan path", safeNext("/plans?plan=website") === "/plans?plan=website");
check("auth.ts has control-char guard", read("src/lib/auth.ts").includes("\\u0000-\\u0020"));
check("signup IP success cap exists", read("src/lib/auth.ts").includes("signupIpCapped"));
check("test payments explicit gate", read("src/lib/integrations.ts").includes("ALLOW_TEST_PAYMENTS"));
check("notify dedupe atomic+normalised", read("src/lib/integrations.ts").includes("reserveCap(`notify:") && read("src/lib/integrations.ts").includes('split(":")[0]'));
check("atomic rate buckets", read("src/lib/ratelimit.ts").includes("increment: 1") && read("prisma/schema.prisma").includes("model RateBucket"));
check("no admin hash preservation", !read("scripts/ensure-preview-seed.mjs").includes("preserved from previous"));
check("seed db gitignore exception removed", !read(".gitignore").includes("!prisma/preview-seed.db"));
check("email verification gate", read("src/lib/pdf-actions.ts").includes("emailGate") && read("src/lib/actions.ts").includes("verifyEmailAction"));
check("must change password", read("src/lib/actions.ts").includes("mustChangePassword: true"));
check("pending order expiry", read("src/lib/pdf-actions.ts").includes("48 * 3600000"));
check("webhook streaming cap + partial refund", read("src/app/api/webhooks/razorpay/route.ts").includes("getReader") && read("src/app/api/webhooks/razorpay/route.ts").includes("partial-refund"));
check("public pages ISR", read("src/app/page.tsx").includes("revalidate = 60"));
check("global AI cap builder env", read("src/lib/pdf-actions.ts").includes("AI_GLOBAL_DAILY_CAP"));
check("global AI cap builder + failure log", read("src/lib/pdf-actions.ts").includes("globalCap") && read("src/lib/pdf-actions.ts").includes('status: ai ? "SUCCESS" : "FAILED"'));
check("pay page reuses gateway order + pending only", read("src/app/checkout/pay/page.tsx").includes("gatewayOrderId ??") && read("src/app/checkout/pay/page.tsx").includes('status !== "PENDING_PAYMENT"'));
check("webhook refund revokes", read("src/app/api/webhooks/razorpay/route.ts").includes("refund-revoked"));
check("webhook body cap", read("src/app/api/webhooks/razorpay/route.ts").includes("262144"));
check("domain TXT-only + downgrade", !read("src/lib/pdf-actions.ts").includes("resolveCname") && read("src/lib/pdf-actions.ts").includes("Re-check can downgrade"));
check("reserved subdomains expanded", read("src/lib/pdf-actions.ts").includes("isReservedSub"));
check("idem scoped by user", !/order\.findUnique\(\{ where: \{ idemKey/.test(read("src/lib/pdf-actions.ts")));
check("no lead auto-link by email", read("src/lib/pdf-actions.ts").includes("Never auto-link by email"));
check("seed refuses silent admin promotion", read("prisma/seed.ts").includes("ALLOW_ADMIN_PROMOTION"));
check("backup excludes sessions, 0600", !read("scripts/db-backup.ts").includes('"session",') && read("scripts/db-backup.ts").includes("0o600"));
check("backups gitignored", read(".gitignore").includes("backups/"));
check("backup record cron-secret gated", read("src/app/api/ops/backup-record/route.ts").includes("timingSafeEqual") && read("src/app/api/health/route.ts").includes("backup_last_verified_at"));
check("no burned creds in docs", !/(Admin|Demo)@[A-Za-z0-9]/.test(read("docs/19-security-checker-report.md") + read("docs/21-guardian-verdict.md") + read("docs/10-qa-checklist.md")));
// ai.ts implementation is retired; a stub file must stay because the push
// tool cannot delete remote files (a missing local file left the old remote
// ai.ts importing removed consultant exports and broke every deploy).
check("no retired ai.ts consultant module", !read("src/lib/ai.ts").includes("fallbackReply") && !read("src/lib/ai.ts").includes("consultant"));
check("paymentId validated", read("src/lib/integrations.ts").includes("pay_[A-Za-z0-9]"));
// Audit-B fix round
const actions = read("src/lib/actions.ts");
check("retired workspace exports deleted", !/export async function (createWorkspace|sendMessage|generateBrief|adminViewWorkspace|createTicket|replyTicket)Action/.test(actions));
const webhook = read("src/app/api/webhooks/razorpay/route.ts");
check("refund dedupe atomic receipt in tx", webhook.includes("webhookReceipt.create") && webhook.includes("eventKey: `refund:${refund.id}`") && read("prisma/schema.prisma").includes("model WebhookReceipt"));
check("refund missing id/amount never revokes", webhook.includes("refund-unusable"));
// Full-refund finalize moved to orders.finalizeFullRefundTx (shared by
// webhook + admin); assert that shared path, not the old inline strings.
check("refundedPaise set on webhook full refund", webhook.includes("finalizeFullRefundTx(tx, fresh, refundId)"));
check("refundedPaise set on admin refund", read("src/lib/orders.ts").includes("refundedPaise: order.amountPaise") && read("src/lib/pdf-actions.ts").includes("refundOrder(order!.id"));
check("renewal refund scope helper", read("src/lib/orders.ts").includes("revokeOrderEntitlement") && read("src/lib/orders.ts").includes("reducedEnd"));
check("rollback restores publishedBasics/Media", read("src/lib/pdf-actions.ts").includes("publishedBasics: version!.publishedBasics") && read("prisma/schema.prisma").includes("publishedMedia String"));
check("no legacy publish fallback", !read("src/app/site/[subdomain]/page.tsx").includes("publishedContent || site") && !read("src/app/api/site-media/[id]/route.ts").includes("keep serving until"));
check("jobs stale email expiry + parked cap", read("src/lib/jobs.ts").includes("expireStaleEmailJobs") && read("src/lib/jobs.ts").includes("PARKED_JOB_CAP"));
check("migrations sqlite+postgres present", existsSync("prisma/migrations/20261219030000_security_fix_round/migration.sql") && existsSync("prisma-postgres/migrations/20261219030000_security_fix_round/migration.sql"));
check("break-glass doc exists, no key value in it", read("docs/52-mfa-break-glass-and-key.md").includes("break-glass") && !/[0-9a-f]{64}/.test(read("docs/52-mfa-break-glass-and-key.md")));
check("mustChangePassword API guard", read("src/lib/auth.ts").includes("mustChangePasswordBlocked") && read("src/app/api/builder/autosave/route.ts").includes("mustChangePasswordBlocked") && read("src/app/api/admin/clients/[id]/route.ts").includes("mustChangePasswordBlocked"));
check("csv export dedicated permission", read("src/app/admin/export/route.ts").includes('requirePermission("export:view")') && (read("src/lib/rbac.ts").match(/export: \["view"\]/g) ?? []).length === 2);
check("analytics server-gated by analytics:view", read("src/app/admin/analytics/page.tsx").includes('requirePermission("analytics:view")') && read("src/lib/rbac.ts").includes('analytics: ["view"]'));
check("analytics nav permission-gated", read("src/app/admin/layout.tsx").includes('can(role, "analytics:view") ? ["/admin/analytics"]'));
check("no dead #team nav entry", !read("src/app/admin/layout.tsx").includes("#team") && !read("src/components/admin-nav.tsx").includes("#team"));
// Four groups, renamed in the admin redesign (Owner Workspace /
// Operations / Product & Team / System); Overview label + H1 unchanged.
check("admin nav four groups + Overview label", ["Owner Workspace","Operations","Product & Team","System"].every((g) => read("src/components/admin-nav.tsx").includes(`title: "${g}"`)) && (read("src/components/admin-nav.tsx").match(/\{ title: "/g) ?? []).length === 4 && read("src/components/admin-nav.tsx").includes('label: "Overview"') && read("src/app/admin/page.tsx").includes(">Overview</h1>"));
check("reset mail per-email cap", read("src/lib/actions.ts").includes("reset-mail:"));
check("login password max length", read("src/lib/actions.ts").includes("password.length <= 128"));
check("health detail requires cron secret", read("src/app/api/health/route.ts").includes("detailAuthorised") && read("src/app/api/health/route.ts").includes("timingSafeEqual"));
check("funnel body capped before parse", read("src/app/api/funnel/route.ts").includes("total > 1024") && read("src/app/api/funnel/route.ts").includes("body?.page"));
check("malformed Origin cannot 500 media/notifications", !read("src/app/api/media/route.ts").includes("new URL(origin).host !==") && !read("src/app/api/notifications/read/route.ts").includes("new URL(origin).host !=="));
check("CSP nonce-based, no script unsafe-inline", read("src/middleware.ts").includes("'nonce-${nonce}'") && !(read("src/middleware.ts").split("\n").find((l) => l.includes("script-src")) ?? "").includes("unsafe-inline") && !read("next.config.ts").includes("Content-Security-Policy"));
check("JSON-LD carries CSP nonce", read("src/components/json-ld.tsx").includes('get("x-nonce")'));
console.log(`\nsecurity-regression: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
