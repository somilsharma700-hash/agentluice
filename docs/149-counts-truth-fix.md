# 149 — Counts truth fix (analytics / overview / dashboard dates)

Date: 2026-12-21 (IST). Lane: code only, no push. Live version at lane
start: e2af138 (per parent brief; not re-verified here).

## One classification (single source: `src/lib/revenue.ts`)

- **demo** — seeded demo only: `demo.*@example.com`, `demo-seed-*`
  idemKey/paymentRef markers, `(Demo)` lead-name marker.
- **test/QA** — reserved/internal test domains (`@example.com/.org/.net`
  non-demo, `@test.in`, `*.test`, `*.local`, `@deleted.agentluice.in`),
  test-mode payments, `TEST…` lead-name marker. A real customer's own
  domain is never test just for containing "qa"/"test".
- **real** — everything else.

Helpers: `classifyEmail`, `classifyLead`, `classifyOrder`,
`partitionByClass`, `classNote`, plus human labels `serviceLabel`,
`interestLabel`, `assigneeLabel`, `eventLabel`.
`isRealPaid`/`testPaidTotal`/`isRealPaidSub` now go through the same
classifier (test/QA-email paid orders/subs no longer count as real).

## Root causes found

1. **Counts did not add up — Prisma `NOT` over nullable fields.**
   Analytics built scopes like `{ NOT: demoOrder }` where `demoOrder`
   is an `OR` over nullable `idemKey`/`paymentRef`. In SQL,
   `NOT (NULL LIKE … OR …)` is NULL, not true, so every order with a
   NULL marker silently vanished from the "real" side. Measured on the
   local dev DB: 162 orders, 14 demo, `NOT demo` returned **106**, not
   148. Leads had the mirror bug: `demoLead` matched **all**
   `@example.com`, so QA leads were labelled "demo" (local: 11 "demo"
   leads = 10 seeded + 1 QA). Clients: demo filter was correct for
   non-null email, but QA/test clients (`@example.com` non-demo,
   `@test.in`, deleted accounts, `demo@agentluice.local`) were counted
   as **real**, so "real-only" was inflated and the demo-excluded note
   could not reconcile with the include-demo total.
   Fix: fetch minimal rows, partition in JS with the classifier.
   `real + demo + test = total` by construction; include-demo total =
   real-only total + demo shown; test/QA excluded + labelled in both
   modes. Verified locally: clients 133 = 0 real + 6 demo + 127 test;
   leads 25 = 0 + 10 + 15; orders 162 = 0 + 14 + 148 (local DB is all
   QA/demo data, hence 0 real).
2. **What sold / Recent buyers ignored the toggle.** They were built
   from `realPaid` only, unlabelled. Now they follow the toggle: demo
   rows appear only in include-demo mode, badged `Demo` / `Demo × n`,
   demo money shown separately as "not revenue"; revenue card stays
   real-only in both modes.
3. **Overview mixed demo/test into attention counts** (leads, tickets,
   delivery, domains, follow-ups, pending orders, expiring, clients,
   sites, trend, funnel all counted every record). All operational
   counts are now real-only with "N demo/test excluded" notes.
   **Delivery 4 vs 6 vs 21:** three different things were shown as if
   one number — open *deliverables* (work items
   QUEUED/IN_PROGRESS/CHANGES_REQUESTED, Action Centre), the *service
   task* list (capped at 6 rows, no total shown), and the delivery
   board's open *tasks* total. Overview now labels both entities:
   "Showing X of Y open real service tasks … Separate count: Z open
   real deliverables — that is the Action Centre number. Tasks and
   deliverables are different records, so the two numbers need not
   match." Recent orders/leads keep demo/test rows visible but badged
   `Demo` / `Test/QA`.
4. **Funnel clients > leads unexplained:** leads were last-N-days,
   clients all-time, and direct signups bypass leads. Analytics funnel
   now states both periods + real joined-in-range + "not one cohort".
   Overview funnel is labelled "real leads, all time; demo/test
   excluded".
5. **UTC timestamps:** MFA grace date (`toISOString().slice(0,10)`),
   passkey last-used, dashboard "today" (server TZ) and calendar-month
   start (server TZ) were UTC/server based. All touched screens now
   format IST (`fmtIstDate`/`fmtIstDateTime` from `lib/report-period`,
   `timeZone: "Asia/Kolkata"`), with an explicit IST suffix where a
   time is shown. Recent orders/leads/audit/buyers gained IST datetimes.
6. **Trend "excludes today":** bars were IST days but unlabelled
   (day-number only, ISO range), so the last bar read as yesterday.
   Now built from `istDayStart`, heading "last 14 days incl. today
   (IST)", last bar labelled "today", range in IST dates, real leads
   only.
7. **Renewal date 19 vs 20 Jan, days-left 30 vs 31:** date was IST
   (`fmtDate`) while days-left was `ceil(hours/24)`, which disagrees
   with the displayed IST calendar date by one depending on time of
   day. Days-left is now IST calendar-day difference
   (`istDayStart(end) − istDayStart(now)`) and the renewal line shows
   `fmtIstDate(end) (IST)` — same helper pair, cannot disagree.
8. **Billing "Manage" (Website) routed to builder.** Settings → Billing
   now routes every plan, Website included, to
   `/dashboard/service/<slug>` ("Manage plan"); Website keeps a
   separate "Open builder" door.
9. **Cancel plan confirm:** service page hid cancel behind "Plan
   options" with a consequence line that was wrong in grace. It now
   matches Orders: "Cancel plan" opens a confirm step naming the plan
   and consequence (grace: stops now; otherwise active until period
   end), "Confirm cancellation" submits, closing the panel changes
   nothing, resume path unchanged. Cancel/resume actions untouched.
10. **Raw labels:** lead interest slugs (`geo`/`ads`/`social`), delivery
    service slug + raw status, raw staff-email assignees, raw audit
    action names now render human labels (GEO / AI, Ads, Social Media,
    In progress, Admin, Failed sign-in (2FA), …); raw email kept only
    in `title` where already present.
    **Duplicate TEST leads:** test/QA new leads are excluded from
    attention counts and counted in a warning line; duplicate real
    NEW leads (same email) get a "check before contacting twice"
    warning on the queue note and Recent leads. No records merged or
    deleted.

## Files changed (this lane only)

- `src/lib/revenue.ts` — classifier, partition, labels (above).
- `src/app/admin/analytics/page.tsx` — partitioned counts, toggle on
  What sold/Recent buyers/subscriptions, funnel periods, IST times.
- `src/app/admin/page.tsx` — real-only queues/KPIs/trend/funnel,
  delivery entity separation, badges, human labels, IST times,
  duplicate/test-lead warnings.
- `src/app/dashboard/page.tsx` — IST today/month, IST days-left.
- `src/app/dashboard/settings/page.tsx` — Manage plan routing, IST
  passkey last-used.
- `src/app/dashboard/service/[slug]/page.tsx` — two-step cancel
  confirm, assignee label.
- `scripts/smoke.mjs` — 9 source guards pinning the mechanisms above
  (admin/dashboard need auth, so source guards, labelled as such).
- `docs/149-counts-truth-fix.md` — this file.

Not touched: public marketing pages, `globals.css`, admin layout/nav,
delivery board, CRM, client-report, status/report-period libs.

## Known remaining mismatches (other lanes / parent)

- **Nav badge** (`src/app/admin/layout.tsx` + `admin-nav.tsx`) still
  counts all records (demo+test included), so its total will be higher
  than the Overview real-only attention total until that lane adopts
  `partitionByClass` + classifier from `lib/revenue.ts`. Same for the
  **delivery board** (`src/app/admin/delivery/page.tsx`) summary counts
  (open tasks/deliverables include demo/test) and CRM counts — they
  will differ from Overview by exactly the excluded demo/test numbers
  labelled on Overview.
- Overview/Analytics fetch minimal rows and partition in JS (leads,
  clients, sites, open tasks/tickets/domains/deliverables unbounded;
  orders last 60 days + pending). Fine at current volume; revisit with
  SQL-side classification if row counts grow large.

## Verification

- `npx tsc --noEmit` — clean (exit 0).
- Partition arithmetic on local dev DB — sums exact (numbers above).
- Label/date helper spot-check via tsx (temporary script, deleted):
  `geo→GEO / AI`, `admin@…→Admin`, `mfa-login-failed→Failed sign-in
  (2FA)`, IST renewal date/days-left consistent.
- `node --check scripts/smoke.mjs` — syntax OK. Smoke itself NOT run
  (needs a running server; parent to run against deployed build).
- `npx tsx scripts/rbac-test.ts` — 59/60; the one failure
  ("step-up: catalog plan+template", counts `assertStepUp` calls in
  `src/lib/pdf-actions.ts`) is outside this lane's files and was not
  touched here — parent/other lane to confirm pre-existing.

## NOT TESTED

- Live browser recheck of Analytics both toggle modes, Overview
  attention total vs nav badge, delivery numbers, dashboard renewal
  line, billing Manage routing, cancel confirm flow (no browser in
  this lane; nothing pushed/deployed).
- Authenticated phone/laptop visual of changed screens.
- Cancel/resume end-to-end after the confirm-step change (actions
  untouched, markup only).
- Smoke suite against a running server.
- Real-customer data behaviour (local DB has 0 real clients/leads/
  orders; classification of real domains is by exclusion, verified
  only by construction + label spot-checks).

No score claim.
