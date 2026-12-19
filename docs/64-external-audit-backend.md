# 64 — External Audit: Backend / Business / Security (audit only, no code edits)

Date: 2026-12-19. Scope: PDF Phase 1 only (plans monthly/yearly, template
builder, client dashboard Active/Upgrade + domain, admin CRM
leads/orders/invoices). Method: code read of `src/lib/*`, server actions,
API routes, schema/migrations, plus running the existing suites. Live site
not opened (deploy running); persistence/payment conclusions are from code.

## Verdict

**NO-GO for real money / real customers today** — not because the backend
logic is weak (it is unusually careful), but because three external facts
are still missing: permanent PostgreSQL (Neon pending, SQLite preview),
Razorpay keys + webhook secret, and real legal/GST identity in settings.
Backend code quality ≈ **7/10** vs benchmark (Stripe/Shopify patterns:
idempotent activation, claimed refunds, deny-by-default RBAC, step-up on
money actions — all present). Production readiness ≈ **4/10** until the
three externals land and the P1 list below is closed. Below the user's
8/10 gate: FAIL, honestly.

## Test evidence (run 2026-12-19, throwaway DBs)

| Suite | Result |
|---|---|
| `scripts/backend-persona-test.ts` | **39 passed, 0 failed** |
| `scripts/rbac-test.ts` | **57/57 passed** |
| `scripts/acceptance-test.ts` | **31 passed, 0 failed** |
| `scripts/security-regression.mjs` | **39 pass, 2 FAIL** (exit 1) |

The 2 security failures are **stale string-match tests, not live defects**:
they grep for `refundedPaise: fresh.amountPaise` (webhook) and
`refundedPaise: order!.amountPaise` (pdf-actions). The code moved to
cumulative partial-refund math (`route.ts:83-103`) and
`finalizeFullRefundTx` in `orders.ts:226,236`, which do set
`refundedPaise` correctly (backend-persona refund tests pass). Still a
defect of process: a red suite trains everyone to ignore red. Fix the two
assertions to match the new locations; string-grep tests will keep rotting
— prefer behavioural tests like backend-persona.

## Sach (verified true in code)

- **Prices are server-side only.** Checkout reads plan/template price from
  DB (`pdf-actions.ts:133-136,199,217`); no client-supplied amount anywhere.
  Yearly seed = 10× monthly (`prisma/seed.ts:105`, 2 months free), saving
  maths guarded (`plans-client.tsx:47,104`).
- **Tax maths reconciles to the paisa** in orders/invoices: exclusive adds
  on top, inclusive splits out, subtotal+tax=total (`settings.ts:110-121`);
  snapshot on order+invoice, later settings changes don't rewrite history
  (`pdf-actions.ts:65-86`). GST cannot be enabled without legal
  name+address+GSTIN-format (`settings.ts:69-72`); no GSTIN → PDF says
  "not a GST tax invoice" (`invoice-pdf.ts:68,111-113`). No fake GSTIN in code.
- **Payment integrity:** Razorpay signature bound to this order's gateway
  order (`pdf-actions.ts:239-248`) + server fetch asserting amount/
  currency/captured; webhook HMAC + 256KB streaming cap + amount check +
  double-charge alert (`webhooks/razorpay/route.ts:19,25,43-52`);
  activation is one conditional transactional path, race loser no-ops
  (`orders.ts:32-36`); `paymentRef`/`gatewayOrderId`/`refundRef` unique in
  schema; idempotency keys scoped per user (`@@unique([userId, idemKey])`).
- **Refund integrity:** claim-before-gateway, definite failure releases,
  ambiguous keeps PROCESSING and never claims success (`orders.ts:256-317`);
  partial refunds cumulative + deduped by atomic webhook receipt
  (`route.ts:83-122`); full refund → credit note, entitlement revoked
  scoped to that order's period only (`orders.ts:127-168,218-243`).
- **Tenant isolation / IDOR:** every client route/action sampled scopes by
  `userId` (invoice PDF, pay page, autosave, media, notifications,
  passkey revoke, site/version/support/deliverable/domain actions);
  another user's id → 404. Public site-media re-checks published +
  plan-active + template-entitled + snapshot membership
  (`api/site-media/[id]/route.ts`). Retired workspace routes are 404 stubs.
- **RBAC:** deny-by-default, unknown role → CLIENT (`rbac.ts:60-68`);
  refund/mark-paid = refunds:approve (Owner/Finance/Admin) + step-up
  (`pdf-actions.ts:1039-1042`); catalog price, team, settings, disable,
  password-reset all step-up; role change revokes sessions and cannot
  touch Owner/Admin/self (`admin-actions.ts:150-180`); client profile API
  is purpose-bound, field-filtered, fail-closed audit
  (`api/admin/clients/[id]/route.ts`). CRM/overview scrub per permission
  before render.
- **Activation gates:** publish needs active Website plan (incl. grace) +
  premium template owned (`pdf-actions.ts:737-749`); live site and photos
  go offline on expiry/refund/unpublish; dashboard Active vs Upgrade from
  one helper (`status.ts:13-17`).
- **Domain:** TXT-token-only ownership proof, reserved names, 7-day
  unverified-claim expiry, BUY = request only, zero-amount orders refused
  at create/activate/mark-paid (`pdf-actions.ts:64,340-445`, `orders.ts:26`).
- **Persistence guard:** build refuses silent SQLite on Vercel unless
  `ALLOW_SQLITE_PREVIEW=1`; Postgres path uses `migrate deploy`, never
  db-push (`scripts/prepare-db.mjs:133-162`). Both migration sets present
  (6 each, same names).
- **Headers/secrets/rate limits:** CSP (Razorpay allowlisted),
  frame-ancestors none, HSTS, nosniff, COOP/CORP, poweredBy off
  (`next.config.ts:95-109`); no secrets found in src/scripts/docs scan,
  `.env*`/`*.db`/`backups/` gitignored, preview seed rebuilt fresh with no
  preserved admin hash; atomic DB rate buckets, fail-closed on cost paths
  (`ratelimit.ts`), signup IP cap, step-up brute-force cap, AI caps.
- **Renewal/grace:** graceUntil at activation, reminders 7/3/1d + grace
  stages claim-deduped, stale pending orders expire via shared cancel path
  (`renewals.ts`), cron secret timing-safe (`api/jobs/run/route.ts`).

## Jhooth / overstated (claims vs code)

- Doc60 "valid GSTIN" = **format only, no checksum**; the sample
  `08ABCDE1234F1Z5` passes and would enable GST (`settings.ts:35-36`,
  test asserts this). Owner typo/sample entry → fake-looking tax invoices.
- Schema header promises RLS before real data; **Postgres migrations
  contain no RLS policies** — isolation is app-level only, single DB role.
  Fine for Phase 1 if stated plainly; do not claim RLS.
- "Invoice" is issued at order creation, before payment, dated order day
  (`pdf-actions.ts:77-86`, `invoice-pdf.ts:82`) — it is a proforma until
  PAID; numbering gaps from VOID invoices are normal but must be explained
  to the CA, not hidden.
- Revenue/MRR are approximations: MRR uses **current** plan price (price
  edit rewrites MRR history), revenue sums tax-inclusive amounts by order
  **createdAt** (no `paidAt` exists), partial refunds are not subtracted
  (`revenue.ts:8-27`, `admin/page.tsx:35,78`). Label as indicative.
- Email verification gate only exists when email is connected
  (`pdf-actions.ts:24-27`); until then unverified accounts can buy/publish.

## Confirmed defects (severity, file:line, fix in Phase-1 scope)

### P1 — fix before real money
1. **SQLite preview persistence.** `/tmp` copy is per-instance, resets on
   cold start (`db.ts:11-33`). Fix: Neon `DATABASE_URL` + verify migrate
   deploy + seed on first deploy; remove `ALLOW_SQLITE_PREVIEW` from prod.
   Also: if `ADMIN_SEED_PASSWORD` is unset on first Neon deploy, the
   random admin password is written to `../your_files/...` which does not
   exist on Vercel — admin locked out (`prisma/seed.ts:63-82`). Set the
   env var before first production deploy.
2. **Test-payment window too generous.** `ALLOW_TEST_PAYMENTS=1` without
   `_UNTIL` defaults to **2027-01-31** (`integrations.ts:25-26`); if
   Razorpay keys are ever missing/misconfigured in prod, anyone activates
   free. Fix: require explicit `_UNTIL`, short window, and refuse test
   payments once Razorpay has ever been configured.
3. **Domain squatting, no plan gate.** Any logged-in account (no Website
   plan) can reserve up to 30 subdomains as ACTIVE forever — ACTIVE claims
   never expire (`pdf-actions.ts:374-411`, `claimDomain:346-352`). Fix:
   subdomain reservation needs active Website plan (or PENDING status with
   expiry until publish), lower cap.
4. **Refund-before-capture receipt burn.** A `refund.processed` arriving
   while the order is still PENDING (paymentRef not yet set) claims the
   dedupe receipt and returns ok; when capture later activates the order,
   the refund is never applied — full refund, service kept
   (`webhooks/razorpay/route.ts:69-80`). Fix: don't claim receipt for
   unmatched/non-PAID orders; return 500 so Razorpay retries, or store
   pending-refund and apply at activation.
5. **GST invoice incomplete for B2B.** Buyer GSTIN field exists but is
   **never captured** anywhere; place of supply defaults to seller's state
   code; single GST line, no CGST/SGST vs IGST split; partial refund gets
   no credit note (`invoice-pdf.ts:83,88,101-102`, `settings.ts:128`,
   `route.ts:97-104`). Fix before switching GST on: capture buyer GSTIN +
   state at checkout, split tax by place of supply, credit-note partials.
   (CA to confirm exact format — do not guess tax law in code.)

### P2 — fix in next round
6. **Display rounding vs charged paise.** `rupees()` rounds to whole
   rupees (`catalog.ts:170`): ₹999 + 18% exclusive shows "Pay ₹1,179" but
   gateway charges ₹1,178.82. Fix: exact paise display whenever
   `paise % 100 !== 0` on checkout/pay/summary (invoice PDF already exact).
7. **Period-end month overflow.** `setMonth(+1)` on 31 Jan → 3 Mar;
   yearly 29 Feb → 1 Mar; refund subtraction not symmetric
   (`orders.ts:52-53,153-154`, `checkout/page.tsx:73-74`). Fix: clamp to
   month-end (addMonthsClamped) everywhere.
8. **Yearly can exceed 12× monthly** via admin price edit, no warning;
   deliverables can be wiped empty; fractional rupees silently rounded;
   audit log records slug only, no old→new values
   (`pdf-actions.ts:1212-1232`). Fix: warn/block yearly > 12× monthly,
   keep deliverables fallback, audit old/new.
9. **Paid but no entitlement.** If plan/template slug no longer exists at
   activation, order becomes PAID, returns ok, grants nothing
   (`orders.ts:42-73`). Fix: fail activation (or alert + auto-refund
   queue) when the bought item is missing.
10. **Stuck refund claim has no recovery.** PROCESSING never expires and
    no admin force-release exists (`orders.ts:264-293`). Fix: aged-claim
    admin release with step-up + audit, after gateway check.
11. **Domain self-harm paths.** Re-claiming own ACTIVE domain as BUY/OWN
    downgrades it to pending; one transient DNS timeout downgrades
    ACTIVE → PENDING_DNS (`pdf-actions.ts:355-362,464-485`). Fix: never
    downgrade ACTIVE on re-claim; require 2 consecutive failed checks.
12. **mustChangePassword header spoof.** Gate trusts client-settable
    `x-pathname` on routes outside the middleware matcher (e.g. template
    buy from `/templates`) (`auth.ts:122-129`, `middleware.ts:79`). Fix:
    middleware overwrites `x-pathname` on all routes, or gate by real path.
13. **Tax rate precision.** Rate 18.005% validates, charges 18.00%
    (bps rounding) but displays 18.005% (`settings.ts:58-61,111-112`).
    Fix: restrict to 2 decimals / standard slabs; validate placeOfSupply.
14. **Renewal sweep ceiling.** `take: 500` unordered; >500 subs in window
    → some never reminded/expired; cron is daily only (`renewals.ts:47-51`,
    `vercel.json`). Fix: order by period end + loop until drained.
15. **Admin can create deliverables for non-subscribers**; lead status
    transitions unrestricted; invoice-raise swallows errors then reports
    success with current-settings seller snapshot
    (`pdf-actions.ts:1000-1013,1082-1122,1183-1210`). Fix: require active
    service for deliverable, transition map for leads, surface raise errors.

### P3 — hygiene
16. Security suite 2 stale assertions (above) — fix now, keep suite green.
17. Media/autosave buffer whole body before size check; media quota
    count-then-create race (`api/media/route.ts`, `api/builder/autosave/route.ts`).
18. CRM/overview fetch-then-scrub + unbounded `subscription.findMany` on
    overview (`admin/page.tsx:41`, `admin/crm/page.tsx:96-141`) — query
    only what the role may see; paginate/aggregate.
19. Gateway-order race: concurrent pay-page loads mint an orphan Razorpay
    order; bind-failure returns the new id even for non-pending orders
    (`integrations.ts:45-53`). Return existing-or-null only.
20. Rate buckets are fixed-window (2× burst at boundary) and increment
    even when over limit (`ratelimit.ts:35-47`) — acceptable Phase 1,
    note it. Prompt-config save redirects to retired `/admin/config`
    (404 after success, `actions.ts:228-261`).

## Benchmark scorecard

Benchmark: Stripe/Shopify-grade money + RBAC patterns (the codebase's own
stated target). Equal: idempotent activation, claimed refunds, webhook
dedupe, deny-by-default RBAC, step-up, audit-before-view. Behind:
persistence (SQLite preview), GST invoice completeness, refund-webhook
ordering, domain entitlement gate, exact-paise display. Ahead of typical
Phase-1 builds: honest test-payment labelling, zero-amount refusal,
grace-period handling, purpose-bound client profile.
**Score: backend code 7/10, production readiness 4/10 — 8 gate FAIL.**

## Guardian / Devil's Advocate

Guardian: no fake data, no fake GSTIN, test payments labelled, approvals
not needed (audit only, one file written). Devil's Advocate: "Why not
just take UPI manually?" — because the machinery is already built; the
gap is three external connections + P1 fixes, roughly days not months.
Biggest risk is launching on SQLite/test-payments and calling it live.

## Recommended order (Phase-1 scope only)

1. Neon + `ADMIN_SEED_PASSWORD` + deploy verify (health shows postgres).
2. Razorpay live keys + webhook secret; shorten/remove test-payment window.
3. P1 fixes 3–5 (domain gate, refund ordering, GST capture/split).
4. Owner fills real settings (legal/GSTIN/contact) — only then GST on.
5. P2 batch + fix the 2 stale security assertions; re-run all 4 suites.
