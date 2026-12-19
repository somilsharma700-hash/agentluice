# 47 — Production readiness: external audit cross-check + P0 gap closure

Date: 19 Dec 2026. Source: user-pasted external audit (public routes only).
Method: every point verified against code; true → adopted/fixed, already
done → evidence, wrong/stale → rejected with reason. Brand is **Louis
Agent**; Phase 1 = PDF scope; no paid external connections now; simulated
payment is labelled test payment everywhere and never presented as real.

**Honest verdict stays: NOT production-ready for real customers/money
until Neon PostgreSQL is live, Razorpay+KYC connected (test payment OFF),
email connected, legal sign-off done, and delivery staffed.** This round
closes the internal P0 gaps that code alone can close.

## Cross-check table

| External audit point | Verdict | Evidence / action |
|---|---|---|
| Brand shows Louis Agent, not AgentLuice | **Reject** | Owner decision: Louis Agent everywhere; repo/Vercel slug only remains agentluice. |
| Homepage previews generic "Your Business / Service one" | **Stale** | Realistic sample businesses (Glow Studio Salon, Annapurna Café…) shipped in audit-fix round; fallback sample only for unknown category. Design team owns further polish. |
| Test mode checkout/domain/AI on live homepage | **Partly stale** | Public test/preview wording removed; one honest line remains at each action point (checkout, domain, draft). Test payment is owner-ordered until gateway connects and is labelled test payment in dashboard, notifications, invoice, terms. |
| Preview data can reset | **True — external blocker** | Live still SQLite /tmp until Neon `DATABASE_URL` set. Code dual-mode ready; migrations now versioned (below). |
| Database: production DB, migrations, backups, restore test, retention, access restriction | **Adopted (code)** | Versioned migrations `prisma/migrations` + `prisma-postgres/migrations`; `prepare-db.mjs` now `migrate deploy`, refuses db-push on production; backup export + `db-restore.ts` (refuses non-empty target) + round-trip test PASS; retention policy + `db-retention.ts` (dry-run default); DB access only via app env, no public DB endpoint. Remaining: Neon account/PITR (owner/browser), RLS policies after Postgres live. |
| Auth: hashing, sessions, reset, roles, ownership, admin separation, brute-force, revocation | **Already done** | bcrypt, DB sessions (admin 12h), token-hash reset + email verification gate, CLIENT/ADMIN roles server-guarded, ownership on every query (IDOR pentest docs/45), rate limits, session delete on logout/password change. Remaining: email live for reset, admin MFA. |
| Order lifecycle Selected→…→Active, duplicates, partial, cancel | **Already done + extended** | Idempotent transactional orders, price snapshot, entitlements (subscription/template purchase), onboarding service task auto-created, renew/cancel/resume, refund revokes + unpublishes, pending expiry 48h. Added: client notification + email job on activation. |
| Builder: real generation/edit/save/version/preview/publish | **Adopted** | Template-first generation + fixed suggestions existed; added autosave (debounced, ownership, rate-capped), immutable version history (draft+published snapshots, prune 50 drafts), restore-to-draft, undo, publish rollback, persisted desktop/mobile preview state, publish validation incl. placeholder + broken/unsafe links. AI generation still needs AI key (job architecture ready, honest draft line). Multi-page/block editor = out of Phase 1 scope (template-first by design). |
| Privacy/Terms are preview drafts | **Adopted (draft level)** | Expanded to final-ready plain-English drafts: data collected/purpose/providers/retention/rights/security/cookies; service scope/deliverable limits/price snapshot/test payment/refund/template licence/domain ownership/delivery approvals/liability/Indian law. **Lawyer/CA sign-off still required before real customers** — not claimed final. |
| Backend checklist: CRM, catalogue, commerce, entitlements, delivery, website engine, media, AI jobs, notifications, domains, finance, audit, ops | **Adopted** | Existed: CRM/catalogue/commerce/entitlements/domains/finance/audit. Added: delivery tasks linked to deliverables + assignee/due dates + client-approval state machine (admin cannot fake approval; DELIVERED only after APPROVED), in-app notifications page + unread badge, media upload (magic-byte validation, 512KB, quota, owner-only serve/delete), durable in-DB job queue (retry backoff, dead-letter, stuck reclaim, idempotent enqueue) for team/user email + AI draft, structured JSON logging with secret scrubbing, Sentry DSN slot, `/api/health`, cron-secret `/api/jobs/run`. |
| Technical terms: transactions, FK, unique, index, pagination, filtering, idempotency, queues, retry, dead-letter, validation, rate limit, CORS/headers, CSRF, upload validation, secrets, logging, health, migration rollback | **Mostly done; gaps closed** | Transactions/FK/unique/index/idempotency/rate-limit/headers/secrets existed (docs/41, 45). Added queues/retry/dead-letter, upload validation, structured logging, health check, versioned migrations. Migration rollback = restore from backup + forward-fix migration (documented in prisma-postgres/README); no destructive down-migrations on live data. CORS: same-origin app, API routes reject cross-origin POSTs. |
| Workflows A–D end-to-end | **Tested** | Local evidence 19 Dec: build PASS, smoke 38/38, pdf-flow 56/56, edge 35/35, security-regression 30/30, acceptance 23/23 (validation, media, versions, notifications, job retry/dead/stuck, approval-once, cross-client isolation), backup-restore round-trip PASS. Note: repeated local runs exhaust the 20/day signup IP cap by design; clear the local RateBucket between suite runs. |
| GEO/AI purchasable or future? Deliverables/caps? Template licence? Renewal/cancel? Price snapshot? | **Already done / owner decision** | Plans carry admin-editable deliverables/caps; GEO plan exists and admin can disable (pilot advice: not in pilot — owner decision pending). Template licence one business, refund revokes. Cancel at period end, no auto-charge. Price snapshot on order+invoice. |
| Connectivity: simulated now, real later; simulated ≠ real payment | **Agreed + enforced** | Razorpay/Resend/AI/registrar/WhatsApp adapters + env slots, no fake success without keys; test orders `testMode=true`, excluded from revenue, labelled in UI/notification/terms. |
| Testing gates incl. production deployment runs | **Adopted** | Smoke/pdf-flow/edge/security-regression/acceptance/backup-restore suites; live runs after bundled deploy (design + Neon). Screenshot/a11y via design team. |
| Indigo/navy design direction (earlier audit) | **Reject** | Owner rejected indigo/AI slop; cream/ink/deep-teal/serif lock stands. |
| E-commerce builder, multi-currency, localization, full team roles | **Reject (scope)** | Outside PDF Phase 1; owner said later phases only as directed. |

## Retention policy

- Auth attempts 7 days; expired sessions/rate buckets pruned.
- Read notifications 180 days; succeeded jobs 90 days; dead jobs kept
  until inspected. Audit log kept. Published site versions kept;
  draft versions newest 50 per site. Order/invoice records kept for
  tax/legal. `npm run db:retention` dry-runs; `-- --apply` deletes.

## Deploy bundle (do not deploy alone)

Design overhaul + this backend + Neon `DATABASE_URL` together.
Env: `ALLOW_TEST_PAYMENTS=1` (until Razorpay), `ADMIN_SEED_PASSWORD`
(rotated, from credentials file), `AI_GLOBAL_DAILY_CAP`, `CRON_SECRET`,
optional `SENTRY_DSN`. First Neon deploy: fresh DB → `migrate deploy`
applies `20261219000000_init`; if DB was db-pushed, baseline per
`prisma-postgres/README.md`. Enable Neon PITR/backups in console.

## Scorecard (independent-checker standard, 8 = pass)

| Area | Before | Now | Why not 8 yet |
|---|---|---|---|
| Builder logic | 6.5 | 7.5 | AI key not live; multi-page out of scope |
| Delivery workflow | 6 | 7.5 | Staffing/SLA unproven |
| Notifications/jobs/ops | 4 | 7.5 | Cron + Sentry + email not connected live |
| Media | 2 | 7 | DB-stored small images; object storage later |
| DB/migrations/backup | 5 | 7 | Neon not live, PITR/RLS pending |
| Legal | 4 | 6.5 | Lawyer/CA sign-off pending |
| Security | 7.5 | 7.5 | Postgres + email + test-payment OFF pending (docs/45) |
| **Production readiness** | **~5** | **~7** | **External connections + sign-off + staffing** |

Devil's Advocate: internal completeness can create false confidence —
the product still has no paying client, unproven month-2 renewal, and
delivery economics unmeasured (docs/43). Guardian: scope stayed PDF
Phase 1, fake success zero, test payment labelled, no spend, approvals 0.

## Independent checker round (19 Dec, score 5.8 → fixes applied)

Checker reproduced real defects; fixed same round: stale `testMode`
labelling (notification/email/dashboard orders/invoice PDF/redirects/
admin revenue exclusion + regression test on the real activation path),
backup/restore/retention exit codes, restore manifest verification +
any-non-empty refusal + single transaction, job parking when provider
not connected (never consumed), dedupe-suppressed mail not dead-lettering,
hourly Vercel cron (`vercel.json`, needs `CRON_SECRET`), dead-job admin
view + requeue, stuck-job maxAttempts, approval state machine (atomic,
no post-approval edit, garbage decision fail-closed), autosave timer/
manual-field/blank guards, undo pre-snapshot, rollback basics+entitlement,
persisted preview mode wired, media team-view + delete UI, seed never
overwrites admin catalogue / rotates admin only with `SEED_ROTATE_ADMIN=1`,
health + prepare-db fail closed on production SQLite, log message scrubbing.
Acceptance now 27/27. Remaining checker P1/P2 accepted with reasons:
snapshot unique-race retry (rare, fails loudly, no data loss), media
object storage + decode validation (Phase 2), version-list pagination
beyond 20, legal entity/grievance details (owner/lawyer), Postgres
restore/migrate live test (needs Neon), Sentry error-boundary wiring.
Revised honest score after fixes: **~6.8/10** — still below 8 until Neon,
email, Razorpay, cron secret, PITR and legal sign-off are live.
