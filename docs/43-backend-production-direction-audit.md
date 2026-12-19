# 43 — Backend Production + Direction Audit (2026-12-19)

Brutal truth first: **direction half-right, plan as priced/scoped wrong, backend
is a well-defended test-mode MVP — not production.** Real customers/money:
NO-GO until permanent Postgres + Razorpay P0 fixes deployed + domain serving +
staffed delivery. Paid known-circle pilot: GO and overdue.

## Database

- Live today: ephemeral SQLite in Vercel /tmp (per-instance, resets, invoice
  PDF cross-instance failure already observed). Vercel account has **zero**
  marketplace integrations connected; connector has no provisioning tool, so
  Neon cannot be created from here without a browser signup (user authorized
  account creation 00:40 IST; parent agent must do it in browser — Google
  sign-in, free tier, no spending; credentials to vault/file outside repo).
- Prepared and **tested locally against real PostgreSQL (PGlite)**:
  dual-mode `src/lib/db.ts` (postgres URL → PrismaPg, else SQLite),
  `scripts/prepare-db.mjs` build hook (generates pg client, db push, seed —
  idempotent), seed dual-adapter, `scripts/db-backup.ts` JSON backup
  (verified: plan 5, template 8 rows exported). TypeScript clean.
- One user/parent step left: create Neon free project → set `DATABASE_URL`
  (pooled) on Vercel project `agentluice` → redeploy. Build does the rest.
- Known weakness: `db push` at build, no migration history. Acceptable for
  first switch; move to `prisma migrate deploy` release step before schema
  changes on live customer data. Enable Neon PITR/branch backup in console.

## Backend audit (independent, severity)

P0 found and **fixed in code this round** (not yet deployed — frontend
overhaul in parallel, deploy together):
1. Razorpay signature not bound to our order (pay ₹999, unlock anything,
   replay) → `gatewayOrderId` stored at creation, signature checked against
   stored id, payment fetched from Razorpay and amount/currency/status
   asserted, `paymentRef @unique`.
2. False "payment received" + paying cancelled order → status gate +
   activation result branched.
3. Webhook silently dropped money → matches stored gatewayOrderId, amount
   asserted, unmatched captured payment = 500 + team alert, refund/failed
   events audited + alerted.
4. Refund didn't revoke template; no state machine → cancel only unpaid,
   refund only paid, refund deletes TemplatePurchase.
5. Test payments polluted books → `testMode=true`, unique test ref
   (admin revenue metrics must exclude testMode — frontend-owned file, flagged).
6. Double-activation race on Postgres → conditional `updateMany` transition.

P1/P2 still open (fix order): subscription lifecycle job (expiry/reminders/
pending-order timeout — none exists), own-domain ACTIVE serves nothing +
claim squatting + CNAME-only verify, retired consultant backend still
invocable (~1,400 lines, 10 models), no email verification, admin single
role no MFA, no client password change/deletion, published-site draft leak,
no logging/error tracking, missing indexes, unbounded admin queries,
preview-seed.db in git with admin hash. IDOR discipline: zero holes found —
genuinely good. Backend score: 4/10 test-mode, 2/10 real money (pre-fix);
P0 fixes raise real-money readiness, lifecycle/observability still missing.

## Direction audit (brutal)

- Right: done-with-you wedge vs Wix ₹500/mo, Hostinger ₹139–149, Boost360
  opaque annual. Template-first + fixed prompts unoccupied in researched set.
- Wrong: SaaS prices for agency labour, broad audience, 5 services at once,
  zero validation. Social ₹4,999 for 12 posts + 4 reels ≈ 11.5–19 delivery
  hours ≈ entire revenue (assumptions stated in full audit; falsify in pilot).
  Full bundle ~26 h/client/month. Website/WhatsApp/GEO = one-time work billed
  monthly → month-2 churn. Ads fee 60–120% of small ad spend. Yearly 10×
  discounts human labour. No setup fee, no distribution channel, CAC unmeasured.
- Plan score 3.1/10. Stop: new surfaces/templates/GEO expansion, yearly on
  labour, selling unstaffed plans as ready. Start: 10–12 paying known-circle
  pilot, one vertical/locality, Website+WhatsApp core, Social capped subset,
  Ads minimum spend, GEO not sold, time-logged, frozen kill rules
  (month-2 <50% = fix/cut plan). Continue: monthly cancellable, published
  caps, client-owned domain, honesty lines.

## Production checklist

Truly production-level today: ownership/IDOR, idempotency, price snapshots,
honest copy, test suites (129/129 local last full run), admin CRM skeleton.
Not production: database permanence, real payments (code fixed, keys absent),
domain registration/serving, email/AI/WhatsApp keys, lifecycle jobs,
observability, legal final, pricing/delivery validation, support staffing.
Gates before real money: Neon live + backup restore test, Razorpay keys +
P0-fix deploy + webhook test, registrar + serving decision, pilot prices/GST/
refund/support confirmed by owner, named delivery owner per sold service.

## One batched user list

1. Neon account (authorized; parent creates in browser, free) → DATABASE_URL.
2. Razorpay account + KYC (only user can) → keys.
3. Registrar choice + account; own-domain serving decision.
4. Resend email + AI key/cap + WhatsApp BSP (free-tier accounts authorized).
5. Pilot decisions: vertical/locality, prices + setup-fee test, Social
   quantity/price, Ads minimum spend, GST, refund, support hours.
Approval cards used this round: 0. Spending: 0.
