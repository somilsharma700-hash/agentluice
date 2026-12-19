# 65 — ChatGPT Audit (OLD public code, 41 docs) Cross-Check

Date: 2026-12-19. Audit only — no code edits, no ID/password/MFA changes.
Deploy + frontend audit teams were running in parallel; the working tree was
changing during this audit (HEAD `7d01ce7` + uncommitted frontend files).
Core files checked here (`orders.ts`, `rbac.ts`, `mfa.ts`, `site-versions.ts`,
`integrations.ts`, webhook route, `pdf-actions.ts`) were unmodified; line
numbers are a snapshot and may shift.

## Purana code = kya tha

The ChatGPT audit saw the public code at the doc-41 stage (commit `fa27ba5`
era). Verified from git history, that code really had:

- No `gatewayOrderId` on Order — payment signature was not bound to a
  specific order's gateway order; `paymentRef` was a plain string, not unique.
- No refund fields at all (`refundedPaise`, `refundState`, `refundRef` absent).
- Role was only `CLIENT | ADMIN` — no scoped staff roles.
- No MFA fields/logic at all.
- No `SiteVersion` model — builder had draft vs published snapshot only,
  no history/restore/rollback.

So the ChatGPT points on these six areas were **true for that code**. The
question is what is still true today. Short answer: five of six are fixed in
code; every area still has a named remainder ("sach bacha") below. Nothing
here is live-verified with real Razorpay keys — gateway is not connected yet,
so payment/refund conclusions are code + tests, not live money.

## Cross-check table: purana → ab → sach bacha

| # | Area | Purana (doc-41 code) | Ab (latest code, verified) | Sach bacha |
|---|---|---|---|---|
| 1 | Payment binding | Signature not bound to this order; cheap-order signature could unlock expensive order in principle; no amount/currency server check | **Fixed in code.** Gateway order bound conditionally (`integrations.ts:45-52`, unique `gatewayOrderId` in schema); verify is owner-scoped, requires `PENDING_PAYMENT`, exact gateway-order match, HMAC, then server fetch asserting `order_id` + amount + INR + `captured` (`pdf-actions.ts:234-249`). Webhook: HMAC, lookup by `gatewayOrderId`, amount/currency check, double-charge alert, idempotent conditional activation (`api/webhooks/razorpay/route.ts:24-58`, `orders.ts:32-40`). `paymentRef` unique in schema | (a) Race: concurrent pay-page loads can mint an orphan Razorpay order; if binding fails and no bound id exists, the unbound id is still returned (`integrations.ts:50-51`) — payment on it cannot activate (verify/webhook refuse + team alert), but money recovery is manual. (b) Test-payment mode bypasses binding by design; `ALLOW_TEST_PAYMENTS=1` without `_UNTIL` defaults to 2027-01-31 (`integrations.ts:25-26`) — dangerous only if prod keys go missing while the flag stays on. (c) Live Razorpay never exercised — unverified until keys + one real ₹ test |
| 2 | Refund | No refund state machine; refund = manual status flip risk, double-refund and fake-success possible | **Mostly fixed.** Claim-before-gateway (`refundState` PROCESSING, conditional update — double-click/second admin cannot double-refund), definite failure releases claim, ambiguous failure keeps claim and never claims success (`orders.ts:256-317`); gateway refund idempotency key (`integrations.ts:71-95`); full refund → credit note (history kept), entitlement revoked scoped to that order's period only (`orders.ts:127-168,218-243`); webhook partial refunds cumulative + atomic receipt dedupe (`route.ts:83-122`); manual/test refunds labelled manual, not fake gateway success | (a) **P1: refund-before-capture receipt burn** — `refund.processed` arriving while order is not PAID claims the dedupe receipt and returns ok (`route.ts:69-80`); if capture later activates the order, that refund is never applied (full refund, service kept). Fix: don't claim receipt for non-PAID orders; return 500 for retry, or store pending-refund and apply at activation. (b) Stuck PROCESSING claim never expires, no admin force-release, no claimed-at timestamp. (c) Partial refund gets no credit note; admin UI refunds full remaining only |
| 3 | Cancelled orders | Cancel was subscription-level; order cancel path/invoice voiding unclear; cancelled order could be re-activated risk | **Fixed.** One shared `cancelPendingOrder`: PENDING only, paid refused (use refund), idempotent, ownership-checked, invoice VOID, pending subscription cancelled (`orders.ts:175-201`). `activateOrder` refuses CANCELLED/REFUNDED and transitions only from PENDING_PAYMENT (`orders.ts:22-40`) — so admin mark-paid, test payment, verify and webhook all refuse a cancelled order. Resume/pay page refuse non-pending; 48h pending expiry cancels via same path (`pdf-actions.ts:145-152,300-324`, `checkout/pay/page.tsx:46-57`). Invoice cannot be raised for cancelled/refunded/zero orders (`pdf-actions.ts:1087`) | (a) Money captured after cancellation (paid in an open Razorpay tab while order expired/cancelled): entitlement correctly refused, webhook returns 500 + team alert "refund or fix manually" (`route.ts:53-57`) — **no auto-refund**, recovery is a manual Razorpay refund. Safe, but a human must act. (b) Idempotency replay of a cancelled checkout just says "already received" — user must start a fresh checkout; minor dead-end, no money risk |
| 4 | RBAC | Binary CLIENT/ADMIN; every admin = full power | **Fixed for scoped staff.** 8 roles, 13 modules × view/create/edit/delete/approve, deny-by-default, unknown role → CLIENT (`rbac.ts:9-68`). Server-side `requirePermission` on admin actions/pages/API; refund + mark-paid = `refunds:approve` (Owner/Finance) + step-up (`pdf-actions.ts:1039-1042`); catalog/team/settings/disable/password-reset step-up gated; role change revokes sessions, cannot touch Owner/Admin/self, assignable roles exclude OWNER/ADMIN (`admin-actions.ts:145-180`); client-profile API purpose-bound + field-filtered; CRM/overview scrubbed per permission before render | (a) **Legacy `ADMIN` = full OWNER permissions** (`rbac.ts:36-40`) — the seeded admin account bypasses least-privilege by design; scoped roles only protect new staff. Migrate the real owner to OWNER and retire ADMIN when safe (owner decision, not done here). (b) No record-level scoping — any SUPPORT sees all clients (HubSpot-style owned/team/all absent; acceptable Phase 1, state it plainly). (c) CRM/overview fetch-then-scrub: data is loaded then removed before render — never rendered, but query-level minimisation is absent. (d) Role is a DB string with no check constraint (fail-closed in code). (e) `AdminAccessGrant` model is dead (retired workspace), no code uses it |
| 5 | MFA | No MFA; password-only admin | **Fixed in code.** TOTP (RFC 6238, node:crypto, RFC vectors in tests), required for OWNER/ADMIN/FINANCE/MANAGER, enrolled accounts get an MFA-pending session that grants nothing except `/login/mfa` (`actions.ts` login, `auth.ts:100-110` rechecks every request); secret AES-256-GCM encrypted, shown once, replay counter, recovery codes hashed + single-use + drill, required roles cannot disable, owner reset for scoped staff with step-up (`mfa.ts`, `mfa-actions.ts`); Google login still owes TOTP, passkey with user-verification satisfies it (`easy-auth.ts:24-49`); step-up (password/TOTP, 5 min) on money/team/settings actions. No ID/password was changed in this audit | (a) **If `MFA_ENCRYPTION_KEY` is not set in hosting env, enforcement is silently off** (login + per-request check both gate on `mfaConfigured()`) — owner is never locked out, but "MFA required" is then false. Env must be set before claiming MFA live (doc 52). (b) 7-day enrollment grace = full access without MFA. (c) SUPPORT/SALES/DELIVERY and CLIENT MFA is optional. (d) OWNER/ADMIN MFA reset is break-glass only (`scripts/mfa-owner-recovery.ts`, doc 52) — by design, but recovery-code custody is critical. (e) `scripts/mfa-test.ts` currently crashes against the stale `dev.db` schema (missing `mfaRecoveryDrillAt`) after 19 PASS — harness defect, evidence gap until fixed |
| 6 | Builder history / versioning | Draft vs published only; one bad save/publish overwrites, no restore | **Fixed.** Immutable `SiteVersion` snapshots (`@@unique([siteId, version])`) on create, suggestion apply, text edit, section reorder, basics edit, autosave and publish (`site-versions.ts:24-63`, `pdf-actions.ts:602-606,643,674,702,721,789`); version-history UI with restore-to-draft (current draft snapshotted first, so restore is undoable), undo, and publish rollback to an earlier PUBLISHED snapshot incl. live basics/media, gated on active Website plan + premium ownership (`pdf-actions.ts:813-921`, builder page "Version history"); ownership checked on every path; published snapshots never pruned | (a) UI shows latest 20 versions, no pagination/search/diff/named versions. (b) Draft snapshots pruned to newest 50. (c) Autosave snapshots at most once/minute — edits inside that minute overwrite without an intermediate version. (d) Version does not capture template, subdomain/domain, or draft media state (only published media ids) — rollback cannot undo a template/domain change (no template-switch action exists today, so impact is currently small). (e) Concurrent saves race on max+1 version; unique constraint fails one transaction loudly, no retry |

## Test evidence (run by this audit, 2026-12-19, throwaway DBs)

| Suite | Result |
|---|---|
| `scripts/rbac-test.ts` | **57/57 passed** |
| `scripts/backend-persona-test.ts` | **39 passed, 0 failed** (incl. cancel-by-non-owner refused, pending cancel voids invoice, refund succeeds once + second refund does not call gateway again) |
| `scripts/acceptance-test.ts` | **31 passed, 0 failed** (incl. version history draft+draft+published, first version preserved as restore target) |
| `scripts/security-regression.mjs` | **39 pass, 2 FAIL** (exit 1) — both are stale string-match assertions (`refundedPaise: fresh.amountPaise` / `order!.amountPaise`); the code sets `refundedPaise` in `orders.ts:226,236` via `finalizeFullRefundTx`. Verified by reading, not a live defect — but a red suite trains everyone to ignore red; fix the assertions |
| `scripts/mfa-test.ts` | **19 PASS, then crash** — copies `dev.db`, whose schema lacks `mfaRecoveryDrillAt` (P2022). MFA logic before the crash passed (RFC vectors etc.); full suite evidence is missing until the harness uses a fresh migrated DB |

No live-site or live-Razorpay check was done (deploy team running; gateway
keys not connected). Doc 64 (backend audit, same day) independently reached
the same refund-ordering and stale-test findings; the verdicts above were
verified directly in code, not copied.

## Benchmark scorecard (these six areas only)

Benchmark: Stripe/Shopify money + RBAC patterns, OWASP ASVS access control,
Squarespace/Wix builder history. Equal: payment binding, claimed idempotent
refunds, cancelled-order refusal everywhere, deny-by-default RBAC, TOTP +
step-up, immutable version history with rollback. Behind: refund-webhook
ordering (P1), legacy ADMIN = OWNER, MFA enforcement depends on env key,
no auto-refund for captured-after-cancel, builder history UI depth (20 shown,
no diff), two red/stale test suites. Ahead of typical Phase-1 builds: honest
manual/test refund labelling, entitlement-scoped refund revocation,
restore-is-undoable, per-request MFA recheck.
**Score: 7.5/10 for these six areas in code — below the 8/10 gate, FAIL
honestly.** Live/production score is lower until Razorpay keys, the MFA env
key and permanent Postgres are in place (doc 64).

## Guardian / Devil's Advocate

Guardian: audit only, one file written, no code/ID/password touched, no fake
"fixed" claims — every fix above names its remainder. Devil's Advocate:
"ChatGPT audit purana tha, toh ignore kar do?" — No. It was right about the
old code, and two remainders it would still flag today are real money risks:
refund-before-capture receipt burn, and MFA silently off without the env
key. Fix those two and the old audit has nothing left to say on these six.

## Recommended order (Phase-1 scope, for the fix team — not done here)

1. Refund webhook: don't burn the receipt for non-PAID orders (500/retry or
   pending-refund applied at activation) + stuck-claim aged release.
2. Confirm `MFA_ENCRYPTION_KEY` set in hosting (owner action, doc 52);
   fix `mfa-test.ts` to use a fresh DB; fix the 2 stale security assertions.
3. Gateway-order race: return existing-or-null only, never an unbound id;
   shorten/require explicit test-payment window.
4. Owner decision: migrate seeded ADMIN → OWNER, retire legacy full-power
   ADMIN; auto-refund (or one-click admin refund) for captured-after-cancel.
5. Builder history: pagination beyond 20 + simple diff when Phase 1 allows.
