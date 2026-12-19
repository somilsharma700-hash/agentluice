# 82 — Labels / header / images / timing round (19 Dec 2026 night)

User decisions applied: GEO plan KEEP (no longer pending), contact details
stay empty until user adds real business details, old Vercel projects
deletion + admin seed authorization handled by main chat (not duplicated).

## Fixed (root cause)
- Mobile stacked table cards had no column labels: shared `Table`
  component now copies thead labels onto body cells as `data-label`;
  globals.css renders the label above each value under 768px. Admin
  clients (TanStack) table sets `data-label` from column headers.
  Sweep: 9 files use shared Table (dashboard orders/domain, admin CRM,
  clients, client detail, users, audit, settings, overview); guard
  `scripts/table-labels-test.mjs` fails if an unlabelled crm-cards
  table returns.
- Sticky translucent headers ghosted scrolling text (opacity 95 not
  enough): marketing header, app topbar, templates filter, admin CRM
  tabs, mobile bottom bar and template sticky CTA are now solid.
- Logged-in marketing header overflowed at 393px ("Log o" clipped):
  logged-in Dashboard/Log out move to the mobile menu on phones
  (already present there); app topbar keeps Log out (fits, verified).
- Template sample photos 404 live: `public/samples/*.webp` (8 files)
  were never pushed to GitHub (binary files missed by snapshot
  pushes), so every preview photo broke on the deployed origin while
  local looked fine. The push tool rejects binaries outright (verified),
  so photos now ship as a generated base64 server module
  (`src/lib/sample-photos-data.ts`, regen: `scripts/gen-sample-photos.mjs`)
  served by `src/app/samples/[file]/route.ts` with immutable caching;
  verified locally with `public/samples` removed: all 8 served 200
  image/webp, exact byte size, unknown file 404. Smoke guard fetches
  all 8 `/samples/*.webp` and fails if any is not served.
- Templates filter now sticky on mobile too, single-row horizontal
  scroll (no tall wrapped bar covering content).
- Seeded admin display name "Louis Agent Admin" renamed by seed.

## Builder timing (honest)
`scripts/builder-timing-test.mjs`, local production build, system time
only (human reading/typing excluded): templates 510ms, builder open
67ms, details->generate 439ms, draft review 60ms, suggestion 270ms,
publish 215ms, public load 29ms; total templates->public 1666ms.
The PDF ~9-minute owner target is NOT proven until a human run is
timed; the system side is not the bottleneck.

## Admin login code-path audit (no secret handled)
- Build runs `prisma/seed.ts` on every deploy (prepare-db, Postgres).
- Admin email: `ADMIN_SEED_EMAIL` or default `admin@louisagent.in`.
- If admin row was created by an earlier seed without
  `ADMIN_SEED_PASSWORD`, its password is random and unknown (the
  credentials-file write cannot persist on Vercel).
- Setting `ADMIN_SEED_PASSWORD` alone does NOT rotate an existing
  admin. Rotation requires `ADMIN_SEED_PASSWORD` (>=12 chars) AND
  `SEED_ROTATE_ADMIN=1` at build time; sessions/reset tokens are then
  revoked. `ALLOW_ADMIN_PROMOTION=1` only if the email exists as a
  non-admin account.
- Main-chat steps after user authorization: set both env vars
  (Production), redeploy, verify admin login live, then remove
  `SEED_ROTATE_ADMIN` (and preferably `ADMIN_SEED_PASSWORD`) so later
  deploys cannot re-rotate.

## Evidence
- build pass, tsc clean, smoke 58/58 (incl. 8 image guards),
  edge 39/39, table-labels 6/6, builder-timing 7/7.
- Screenshots 393px: docs/screenshots/labels-round/ (orders labelled,
  home logged-in scrolled solid header, templates sticky filter +
  Salon Signature photo, admin clients labelled); horizontal
  overflow 0px on all four.
- Note: an earlier test run hit a stale local server/build mix and
  was discarded; all counts above are from the fresh build/server.

Push composition: this round plus defect-round (774925d) file contents
already live, re-sent in one batch with the 8 sample binaries explicitly
included; screenshots stay local evidence (not pushed). Independent
checker: Guardian ALLOW with live image smoke as blocking condition;
colSpan empty-state label, seed rename on rotation and stale
prepare-db comment fixed before push.

## Scorecard (benchmark Shopify/Durable/Boost360)
- User-eye 7/10 FAIL, code 7.5/10 FAIL (unchanged until user judges
  and real payment/domain/trust land). Behind: real payment, domain
  serving, trust/proof, template depth. Equal: price clarity,
  Active/Upgrade, mobile table readability now. Ahead: India price,
  done-with-you, honest copy.
