# 152 — Devil BLOCK P0-2/P0-3 + benchmark images fix

Date: 2026-12-21 (IST). Tree: `~/workspace/.al-fix`, base live f49ebb5.
Not pushed — parent pushes. Sequential single owner.

## What was wrong

- Overview/Analytics headline counts are REAL-only (doc 149 partition),
  but the admin nav badge, delivery board summary and CRM
  totals/chips/pager counted ALL records under the same names, so the
  same-named numbers contradicted each other.
- Overview "Lead Conversion Funnel" was a stage snapshot excluding
  LOST, percentages over a partial total — not a conversion rate.
- Analytics funnel sentence mixed periods, did not label the
  include-demo client total, and did not warn the conversion rate is
  an immature-cohort figure.
- Template thumbnail sample photos had empty alt; hero image had no
  fetchpriority. /plans cancel wording ignored grace behaviour.

## Fixes

1. **Nav badge = Overview real-only attention** (`src/app/admin/layout.tsx`):
   adopts `partitionByClass` + classifiers from `src/lib/revenue.ts`
   for new leads, open tickets, open deliverables, pending orders,
   pending domains, follow-ups due; expiring-soon now mirrors Overview
   exactly (distinct real clients, ACTIVE period ending within 7 days,
   not yet ended — the old layout count also included grace-window
   subscriptions and counted subscriptions, not clients). Failed jobs
   unchanged (system records, same in both). False "Today queue /
   all-records" comments fixed in layout, `admin/page.tsx` (stale
   "nav badge still uses old definition" notes) and `admin-nav.tsx`.
   New shared classifiers `classifyTicket/classifyDomain/
   classifyDeliverable/classifyTask` in `revenue.ts` mirror the inline
   partitions Overview already used, so definitions cannot drift.
2. **Delivery board** (`src/app/admin/delivery/page.tsx`): summary
   headline counts are now real-only (open real tasks, overdue (real),
   unassigned (real), open real deliverables) with demo/test excluded
   counts labelled; deliverables total and both board headings/column
   counts are labelled all-records; client-picker totals labelled
   all-records. Boards still show every record — nothing hidden.
3. **CRM** (`src/app/admin/crm/page.tsx`): lists keep all records
   reachable, now clearly labelled — page note, nav cards ("all
   records" sublabel), section totals show
   `N all records · R real · D demo + T test/QA included` (active tab
   partitioned with the same classifier; RBAC-scrubbed when the role
   cannot view the tab), status chips renamed "All records" with a
   chip-count note, pager reads "Showing X–Y of N all records".
4. **Overview funnel → "Leads by stage"**: honest snapshot including
   Lost; percentages are share of all real leads; note states it is
   not a conversion rate.
5. **Analytics funnel**: immature-cohort note (recent leads have not
   had time to convert, rate understates eventual); client sentence
   labels include-demo mode ("real + demo included, test/QA excluded")
   vs real-only.
6. **Images**: descriptive alt on template thumbnails via
   `SitePreviewThumb` → `Art sampleAlt` (home hero + strip, templates,
   builder; collection layout: first tile only, rest decorative to
   avoid repetition), plus dashboard-builder template cards and the
   service-page sample salon photo. Priority (hero) images get
   `fetchPriority="high"` (supported by this Next/React version);
   non-priority thumbnails keep the existing lazy pattern. No new or
   fake imagery. Note: builder thumbnails sit inside an `aria-hidden`
   wrapper (link text outside), so the alt is in the DOM but not
   exposed as link text there — deliberate, avoids duplicate link names.
7. **/plans cancel/grace**: both the renewal/cancellation note and the
   total-cost Renewal row now state: cancel before period end → active
   until period end, no grace window after cancelling; cancel during
   the post-period grace window → service stops straight away
   (matches `src/lib/status.ts` isActive/inGrace and dashboard copy).
8. **CSS dedupe**: byte-identical `.pub-card/.dash-card`,
   `.pub-card-hover/.dash-card-hover` (+`:hover`), `.pub-chip/.dash-chip`,
   `.pub-icon/.dash-icon` merged into combined selectors; duplicate
   dash rules removed. Zero visual change: identical declarations, no
   competing same-specificity class combinations in use (checked).
   `.dash-kpi/.dash-side/.dash-welcome` left alone (not identical).

## Not touched

- Demo contact details/labels: user-deferred; label removal was a user
  order. Noted only, unchanged.

## Verification (local, this tree)

- `npx tsc --noEmit` — clean (exit 0).
- `npm run test:logic` — 13 passed, 0 failed.
- `next build --webpack` — clean. (Default Turbopack build fails in
  this tree because `node_modules` is a symlink to `.al-tpl` —
  pre-existing environment issue, unrelated to this change.)
- Local server (SQLite dev.db) + `node scripts/smoke.mjs` —
  **93 passed, 0 failed**, including 9 new doc-152 guards (nav badge
  partition, delivery real-only + all-records labels, CRM labels,
  funnel rename/Lost, analytics notes, thumbnail alt + fetchPriority,
  plans grace wording, rendered alt on /templates, rendered grace
  wording on /plans).
- Rendered check: home 1× fetchpriority=high + descriptive alts +
  lazy thumbnails; /templates 2× fetchpriority=high (first two cards,
  existing priority rule) + alts + lazy rest; /builder alts + lazy,
  no fetchpriority (no hero priority there, unchanged).

## NOT TESTED

- Authenticated admin screens in a real browser (nav badge vs Overview
  total, delivery summary, CRM labels) — verified by source guards +
  build only; parent/live check still needed after push.
- Live deployment (not pushed by this lane).
- Real-device / screen-reader pass on new alt text.
- Visual regression screenshot for CSS dedupe (declarations identical;
  no screenshot taken).
