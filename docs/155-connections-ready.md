# 155 — Connections ready: plug-in guide (email / backup / Sentry / Razorpay / cron)

Date: 2026-12-21. Slice C (monitoring/backup/email readiness).
Owner decisions respected: Razorpay, real contact details and Owner 2FA
stay deferred. Nothing here connects anything, contains a secret value,
or claims a connection is live. This doc makes each connection
**plug-ready**: when the owner supplies the account/keys, the steps
below are the whole job — no code change needed for email, Sentry,
Razorpay or cron. Backup additionally needs a scheduler host (below).

## 0. How readiness is reported (`GET /api/health`)

- **Public** (no auth): `{ ok, version, latencyMs }` only. Uptime
  monitors ping this. It deliberately reveals no config/queue detail.
- **Detail** (`Authorization: Bearer <CRON_SECRET>`): adds `degraded`,
  `warnings[]`, `connections`, `jobs`. This is the response to alert on.
- `connections.*.configured` means **only** "the required env vars are
  present and non-blank" (backup: "a verified-backup timestamp is
  recorded"). It does **not** prove the key is valid, the provider
  accepted a send/payment/event, an alert rule exists, or a scheduler
  will run again. No secret values, partial values or lengths are ever
  returned.
- Shape:

```json
"connections": {
  "email":    { "configured": false, "teamInboxConfigured": false },
  "backup":   { "configured": false, "lastVerifiedAt": null, "ageHours": null, "stale": null },
  "sentry":   { "configured": false },
  "razorpay": { "configured": false, "webhookConfigured": false, "testPaymentsEnabled": true },
  "cron":     { "configured": true }
},
"jobs": { "queued": 0, "parked": 0, "due": 0, "dead": 0,
          "stuckRunning": 0, "oldestDueAgeHours": null, "staleDue": false }
```

- `backup.stale`: `null` = unknown (never recorded / invalid record),
  `true` = last verified backup over 48h old (or timestamp in future),
  `false` = recorded within 48h. `jobs.staleDue`: `true` = oldest due,
  non-parked job waiting over 25h, i.e. a daily cron cycle was missed
  (normal daily-cron lag can approach 24h and is not stale); `null` =
  the query failed and health says so in `warnings` instead of guessing.
- Detail queries fail soft: one broken table yields a
  "partially unavailable" warning and sentinel counts (`-1`), not a
  health 503. DB unreachable still returns 503.
- Check it (secret stays in your shell env, never paste it in chat):

```sh
curl -s -H "Authorization: Bearer $CRON_SECRET" https://agentluice-six.vercel.app/api/health
```

- **Alerting gap (audit: monitoring 4/10):** health only *reports*.
  Until an external monitor alerts on (a) public health non-200 and
  (b) detail `degraded: true` / any `warnings`, nobody is paged.
  Setting `SENTRY_DSN` alone also creates no alerts (see §3). Both
  alert setups are owner-account steps, listed below, not code.

## 1. Email — Resend (parked jobs wait, nothing is lost silently)

App env (Vercel → Settings → Environment Variables, Production):

| Env var | Required | Notes |
|---|---|---|
| `RESEND_API_KEY` | yes | Resend API key for the verified domain |
| `EMAIL_FROM` | yes | Sender on the Resend-verified domain, e.g. `AgentLuice <hello@yourdomain>` |
| `TEAM_EMAIL` | for team alerts | Inbox for payment-mismatch / reset-help alerts; without it those alerts have nowhere to go (health warns) |
| `APP_URL` | yes | Must equal the real deployment URL; reset/verify links are built from it |

Plug-in steps:

1. Verify the sending domain in Resend (SPF/DKIM DNS records Resend
   shows you). Real contact/domain details are owner-deferred; use the
   final domain, not a throwaway, or deliverability resets later.
2. Set the four vars above in Vercel Production, redeploy.
3. Verify: authorised health shows `email.configured: true` and
   `teamInboxConfigured: true`; then trigger a real password reset for
   a test account and confirm inbox delivery (configured ≠ delivered).
4. Parked behaviour: email jobs queued while unconnected stay `QUEUED`
   with `park:not-configured`, consume no worker slots, and send on the
   next worker/cron run after connection — **except** email older than
   72h, which expires unsent by design (stale reset/payment links must
   never arrive late). Until connected, password reset falls back to a
   support ticket and the UI says so honestly.

## 2. Backup — scheduler is the missing piece, not code

What exists: `scripts/db-backup.ts` (logical dump),
`scripts/backup-verify.mjs`, `scripts/backup-scheduled.mjs`
(dump → verify → prune → offsite upload → record freshness),
`POST /api/ops/backup-record` (CRON_SECRET bearer; stamps **server**
time into `backup_last_verified_at`), health staleness warning >48h,
restore via `scripts/db-restore.ts` + `npm run test:backup-restore`.

What does **not** exist: a connected scheduler/storage. No env var on
the app turns this on. `connections.backup.configured: true` only
proves a verified backup was recorded at least once.

Scheduler-host env (host cron / CI schedule that runs the script —
**not** the Vercel app env, except where noted):

| Env var | Where | Required | Notes |
|---|---|---|---|
| `DATABASE_URL` | scheduler | yes | Same production Postgres the app uses |
| `BACKUP_RECORD_URL` | scheduler | yes | `https://agentluice-six.vercel.app/api/ops/backup-record` |
| `CRON_SECRET` | scheduler + app | yes | Same value both sides; record call is bearer-gated |
| `BACKUP_UPLOAD_URL` | scheduler | for offsite | Presigned PUT URL; it expires, so mint a fresh one per run — a static value will silently start failing |
| `BACKUP_KEEP_DAYS` | scheduler | no | Local prune window, default 14 |
| `BACKUP_LAST_VERIFIED_AT` | app | no | Manual fallback only; prefer the record endpoint (server time cannot be faked by a stale scheduler clock) |

Plug-in steps:

1. Pick a scheduler that can reach the production DB and run Node:
   host cron, CI scheduled workflow, or provider-adjacent job. Daily
   is the intended cadence (health warns after 48h = two missed runs).
2. Set the scheduler env above; run `npm run db:backup:scheduled`.
   It exits non-zero on dump/verify/upload/record failure — wire the
   scheduler's failure notification to a human inbox; a silent
   scheduler is the exact failure this section exists to prevent.
3. Verify: authorised health shows `backup.configured: true`,
   `stale: false`, recent `lastVerifiedAt`. Then do one restore drill
   (`npm run test:backup-restore` on a scratch DB) — an unrestored
   backup is a hope, not a backup.
4. Neon/provider PITR is separate and still recommended; this logical
   backup does not replace it.

## 3. Sentry — DSN slot exists, alerts do not

App env: `SENTRY_DSN` (only var). `lib/log.ts captureError()` already
posts a scrubbed envelope to the Sentry store API when the DSN is set
(no SDK dependency); without it, errors are structured-logged only.
Callers do not change when the DSN appears.

Plug-in steps:

1. Create the Sentry project (Node/Next.js), copy its DSN into Vercel
   Production `SENTRY_DSN`, redeploy.
2. **Create an alert rule in Sentry** (e.g. new issue / error spike →
   email). Without this step errors are collected and nobody is told —
   that is the current 4/10 monitoring gap, and no code can close it.
3. Verify: authorised health `sentry.configured: true`, then confirm a
   test event arrives in Sentry and the alert fires. Configured ≠
   delivering ≠ alerting; check all three.
4. Optional later: replace the minimal envelope with `@sentry/nextjs`
   for stack traces/source maps. Not required for alerting.

## 4. Razorpay — deferred by owner; plug-ready when decided

App env (Vercel Production):

| Env var | Required | Notes |
|---|---|---|
| `RAZORPAY_KEY_ID` | yes | Live key id when going real; test keys for a test-mode rehearsal |
| `RAZORPAY_KEY_SECRET` | yes | Server-only; checkout + refund + payment fetch |
| `RAZORPAY_WEBHOOK_SECRET` | yes | Without it every webhook is rejected (health warns) |
| `ALLOW_TEST_PAYMENTS` | must be off at launch | `"1"` = one-click test payment, no real money. Health warns while on |
| `ALLOW_TEST_PAYMENTS_UNTIL` | no | ISO expiry; test payment stops after it even if still `"1"` |

Plug-in steps:

1. Set the three Razorpay vars; in the Razorpay dashboard add webhook
   `https://agentluice-six.vercel.app/api/webhooks/razorpay` with the
   same webhook secret, events: `payment.captured`, `order.paid`,
   `refund.processed`, `payment.failed` (the events the handler acts
   on; unmatched captured money returns 500 so Razorpay retries and
   the team is alerted — that alert needs email §1 connected).
2. Rehearse with Razorpay **test keys** first: order → pay → webhook
   activates → invoice; refund → entitlement revoked.
3. Go live: swap to live keys, set `ALLOW_TEST_PAYMENTS` off (remove
   or empty), redeploy, verify authorised health:
   `razorpay.configured: true`, `webhookConfigured: true`,
   `testPaymentsEnabled: false`, and no test-payment warning.
4. Until then the honest state stands: test payment is explicit and
   labelled, orders never activate free by accident, and health keeps
   warning that Razorpay is not connected. KYC/merchant account
   creation is the owner's, in the owner's name.
5. Partial or placeholder keys count as NOT connected (the key id must
   look like `rzp_test_…`/`rzp_live_…` with a plausible secret), so a
   half-finished setup can never take a real-looking checkout that
   cannot complete. The webhook fails closed without its secret.
   Multi-plan checkout is a single cart order (`PLAN_CART`): one
   Razorpay order for the cart total activates every service in it;
   the one-at-a-time queue stays as the `mode=sequential` fallback.

## 5. Cron / jobs — daily lag is the known limit

- `vercel.json` cron: `GET /api/jobs/run` daily 03:00 UTC (08:30 IST),
  bearer `CRON_SECRET`. Renewal sweep + job processing (limit 25) ride
  it. Jobs also process opportunistically right after enqueue, so
  email/AI work normally does not wait for cron; cron is the backstop
  for retries, renewals and expiry.
- App env: `CRON_SECRET` (long random value). Without it the cron and
  backup-record endpoints return 503 and health detail is unavailable
  — fail-closed, never open.
- Lag truth: a retry whose backoff elapses just after the daily run
  can wait ~24h. Health separates that (`due`) from a missed cycle
  (`staleDue`, >25h) and from parked/dead/stuck-RUNNING, so an alert
  on `staleDue` or `dead > 0` means act, while plain `due` means wait.
- Faster cadence needs a plan/scheduler change (Vercel Pro cron or an
  external pinger calling `/api/jobs/run` with the bearer). No code
  change; do not promise customers hourly renewals until then.

## 6. Other existing slots (for completeness, same rules)

| Connection | Env vars (names only) | Plug-ready? |
|---|---|---|
| AI copy | `AI_API_KEY`, `AI_PROVIDER_URL`, `AI_MODEL`, `AI_GLOBAL_DAILY_CAP` | Yes — template copy until set; parked AI jobs run after connection |
| Google sign-in | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `APP_URL` | Yes — register redirect `$APP_URL/api/auth/google/callback` |
| WhatsApp BSP | `WHATSAPP_BSP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` | Send function exists; template/number approval is provider-side, team delivers manually until then |
| Domain registrar | `REGISTRAR_API_KEY`, `REGISTRAR_PROVIDER` | **No** — adapter is a stub returning null; a key alone registers nothing. Provider call must be implemented when a registrar is chosen; team registers manually until then |
| Owner/Admin 2FA | `MFA_ENCRYPTION_KEY` | Code ready, owner-deferred. Set before enrolment; changing it invalidates enrolled secrets (docs/52) |
| Demo data | `DEMO_DATA_SEED` | Launch: `"0"`. Health warns while demo seed is present |

## 7. Launch checklist (connections only)

- [ ] Email: domain verified, 4 vars set, real reset email received,
      `email.configured` + `teamInboxConfigured` true.
- [ ] Backup: scheduler running daily, failure alerts to a human,
      `backup.stale: false`, one restore drill passed.
- [ ] Sentry: DSN set, alert rule created, test event + alert seen.
- [ ] Uptime monitor: public health 200 + authorised detail
      `degraded` alert wired to a human.
- [ ] Razorpay (when owner decides): live keys + webhook events,
      `ALLOW_TEST_PAYMENTS` off, `testPaymentsEnabled: false`.
- [ ] Cron: `CRON_SECRET` set, one manual authorised `/api/jobs/run`
      + health detail check, `staleDue: false`, `dead: 0`.
- [ ] `DEMO_DATA_SEED=0`, real contact details swapped (owner step).
