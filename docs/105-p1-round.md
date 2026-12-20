# 105 — P1 round: cards, honesty, counts, overflow, client clarity (2026-12-20)

Baseline live 344f9b8 (eye round doc 104, user-eye 7.5 / code 7.5 /
overall 7 FAIL). Team: 3 builders, non-overlapping file ownership,
coordinator integration, independent checker + Devil + Guardian after
live deploy. Approval budget: 1 batched push.

## Defect truth-check (verify first, fake fix none)
1. Stat cards not clickable-looking — TRUE (Links, no arrow/focus).
   Orders anchor broken — TRUE root cause found: hash set but page did
   not scroll (section top 3029px at 1440). Ids/scroll-margin existed.
2. Demo ₹39,480 counted as "real paid" — TRUE. Demo orders
   testMode=false, markers paymentRef/idemKey `demo-seed-*`, emails
   demo.*@example.com. Queue 122 vs badge 90 — TRUE, different sets;
   badge also capped display at 99+.
3. CRM/Delivery 621px at 390 — culprits in code (client-picker select
   intrinsic width, half-width form cells, unbreakable emails).
   CRM mega-page/no pagination — NOT true in current tree: pagination
   already existed (20/page, 6 lists); real gaps were pager losing
   anchor, paging resetting other lists, no "Showing X–Y of Z",
   out-of-range page looking empty.
4. Users Disable cut at 1440 — TRUE by construction (8 auto columns
   exceed ~914px content). Sidebar dual-highlight — TRUE: Today lit
   on every admin subpage (prefix match); CRM no-hash lit none.
5. Approve without preview — TRUE, data-model limit: ServiceDeliverable
   has no preview URL/file field. Domain "seed data" — TRUE via seeded
   checkNote rendered raw + DNS jargon. Masked phone editable — TRUE
   (security page prefilled 98XXXXXX01).

## Fixes
- Cards: ArrowUpRight affordance, hover, focus-visible ring, cursor.
  HashScroll client component: CRM anchors scroll (Orders top 205px
  after click, Leads 143px, filtered orders 195px at 1440).
- Honesty: revenue.ts isDemoOrder/isDemoPaid/demoPaidTotal/
  demoMrrPaise; Revenue/MRR/trend/analytics real-only, demo shown
  separately "Demo orders excluded: ₹39,480 (11)", "Demo plans
  excluded: ₹30,323/mo (11)" (local DB evidence). Demo data kept.
- One counting rule: badge = sum of the 8 Today queues, identical
  queries + RBAC zeroing; exact count, no 99+ cap. Local proof:
  queue total 126 = phone badge 126.
- Overflow: max-w-full/min-w-0/break-all fixes CRM+Delivery+Users;
  Users table-fixed columns, actions stack. Pager keeps anchor +
  filters + other lists' pages, "Showing X–Y of Z", page clamped.
- Client: "Review before you approve" box — Preview the work button
  when team pasted a link in the note, honest no-preview text +
  ask-team link otherwise (no fake preview). Domain page plain
  English, one live address, seed/demo checkNote never rendered.
  Masked phone never prefilled; action guard keeps existing number.
- Stale test expectations aligned to intentional behaviour (smoke
  "Send an enquiry"; edge client-blocked = login + clear client
  banner). Assertions kept specific, not weakened.

## Evidence (local fresh build, SQLite copy with demo data)
- TypeScript clean; next build PASS.
- RBAC 58/58, logic 13/13, smoke 63/63, edge 39/39 (with
  ALLOW_TEST_PAYMENTS=1, matching live), security-regression 46/46.
- Screenshots docs/screenshots/p1-round/: admin Today/CRM/Delivery/
  Users/Analytics 390+1440, client domain/service/security 390.
  Overflow 0 on every measured screen (390 and 1440).
- Click-verify: Orders/Leads cards land on sections; Disable buttons
  fully inside 1440 (right=1232); sidebar exactly one active
  ("Orders & Invoices" on /admin/crm#orders); preview-before-approve
  visible; phone field empty + placeholder + honest note.

## Bundle (exact file list, 1 push)
src/app/admin/page.tsx, src/app/admin/layout.tsx,
src/components/admin-nav.tsx, src/lib/revenue.ts,
src/app/admin/analytics/page.tsx, src/app/admin/crm/page.tsx,
src/app/admin/delivery/page.tsx, src/app/admin/users/page.tsx,
src/app/dashboard/service/[slug]/page.tsx,
src/app/dashboard/domain/page.tsx,
src/app/dashboard/security/page.tsx, src/lib/pdf-actions.ts,
src/components/hash-scroll.tsx, scripts/smoke.mjs,
scripts/edge-test.mjs, docs/105-p1-round.md.
Old modified brand/other files NOT in bundle. No binary, no delete.

## Remaining / NOT TESTED
- Real preview field (schema + admin input) — future slice; today
  preview works only via link pasted in deliverable note.
- Headline Leads/Clients/Orders counts still include demo rows
  (not labelled real; demo fills queues by owner order).
- Live authenticated visual, Lighthouse, real-device: NOT TESTED.
- Local DB plan text still says old brand name (stale local rows;
  code grep 0, live /plans grep 0 — not a live defect).
- Score claim only from independent re-audit after live verify;
  below 8 = FAIL.
