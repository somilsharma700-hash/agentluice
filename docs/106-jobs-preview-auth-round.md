# 106 — Queued jobs root cause, real preview field, auth screenshots (2026-12-20)

Baseline live 344f9b8, health jobs queued 8 / dead 0, user-eye 7.5 /
code 7.5 / overall 7 FAIL. P1 round (doc 105) was local-only, push
blocked on approval; this round bundles P1 + these fixes in one push.

## 8 queued jobs — root cause
Live health also warns "Email not connected". Code path: email/AI jobs
with no provider return `park:not-configured`, stay QUEUED with
runAfter +1h, cron is daily (vercel.json 03:00 UTC), opportunistic
processing only on enqueue. Health counted parked inside plain
"queued", hiding the cause. Local proof: 149 parked + 48 due of 197
queued in dev DB, same mechanism. Live row-level split is confirmed
only after this push (health then reports parked/due separately) —
until then the live 8 = parked is inference from warning + code,
labelled as such.
Fix: /api/health jobs {queued, parked, due, dead} + parked warning;
admin Audit page shows "Background jobs waiting" with the reason in
plain English. Jobs are kept, not lost; stale email expires at 72h;
nothing sends until the provider connects (user-deferred topic).

## Real preview field
ServiceDeliverable.previewUrl (schema + Postgres migration
20261220020000_deliverable_preview, IF NOT EXISTS). Admin create
(CRM + Delivery) and Delivery update forms take "Preview link";
server validates http(s) only, no credentials, invalid = refuse with
message, nothing stored. Status-only saves keep the stored link;
approved/delivered work cannot change its preview. Client service
page uses previewUrl first, note-pasted link as legacy fallback,
honest no-preview text otherwise. No fake preview.

## Evidence (local fresh build, SQLite demo data, 2026-12-20 ~14:25 IST)
- TypeScript clean; next build PASS.
- Smoke 63/63, edge 39/39 (ALLOW_TEST_PAYMENTS=1), security 46/46.
- Authenticated screenshots docs/screenshots/round-106/: admin
  Today/Delivery/Audit 390+1440, client dashboard 390+1440, client
  service preview 390+1440 (full page). Overflow 0 all. Preview
  button present both widths; audit parked panel read by eye.
- Local health after fix: jobs {queued:197, parked:149, due:48,
  dead:0} with parked warning.

## NOT TESTED / sach
- Live authenticated visual: NOT TESTED (no live login used; local
  auth screenshots only). Lighthouse, real-device: NOT TESTED.
- Score: no increase claimed by builder. Independent re-audit after
  live verify decides; below 8 = FAIL.
- Local plan text still shows old brand in one deliverable line
  (stale local DB row; live check required after push).

## Bundle (1 push, P1 16 + this round)
P1 list in doc 105, plus: prisma/schema.prisma,
prisma-postgres/migrations/20261220020000_deliverable_preview/migration.sql,
src/app/api/health/route.ts, src/app/admin/audit/page.tsx,
docs/106-jobs-preview-auth-round.md. Screenshots are binary and stay
local (push tool rejects binaries).
