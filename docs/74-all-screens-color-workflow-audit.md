# All-screens audit — colour, salon template, workflow, smoothness (2026-12-19)

User defects: green in screenshot, salon template not visible, workflow/backend
logic, smoothness/transitions, colour grading / AI slop, every screen
(admin, client dashboard) typography + frontend.

## Found by eye (screenshots, 390 + 1440) and fixed

- Home: green checks / green "Active" / green Included badge (#16a34a,
  #f0fdf4) — the green the user saw. All chrome green removed; checks and
  badges are blue. Hero compacted; salon preview now shows full name
  "Glow Studio Salon" (was truncated "Glow Studio S…"), WhatsApp pill
  shortened, photo visible in first screen.
- Templates: giant "Walk the showroom" italic headline + stats + steps +
  tall filter box pushed the salon template below the fold. Headline is now
  plain "Website templates", stats/steps removed above the grid, filters are
  one horizontal scroll row. Salon template is in the first screen.
- Salon template detail: price card filled the first screen, preview below.
  Header compacted, price detail list hidden on mobile (still on desktop /
  checkout), preview moved up.
- Plans: 5.2rem headline + 5rem price numeral dwarfed every other page;
  italic blue "You choose." Both normalised to the type system.
  "Build your counter / Add to counter" → "Choose your services / Add service".
- Auth (login/signup/forgot/reset): panels said "Louis Agent" while footer
  said "Agent Louis" — fixed. Pill inputs → rounded-xl like every button.
- Buttons: pill vs rounded-xl vs rounded-md for the same action — primary
  buttons unified to rounded-xl. Green-tinted shadows
  rgba(12,90,76)/rgba(22,33,28) → blue/slate in 13 files.
- Admin/dashboard on/off dots: both states were the same blue (#2563eb via
  brass alias) — off is now grey, distinguishable.
- Dashboard: "Register · This month" → "This month"; date no longer wraps.
- Italic accent words removed on plans/terms/privacy/how-it-works/trust;
  contact/not-found ornaments normalised.
- Seed admin name "Louis Agent Admin" → "Agent Louis Admin".

## Smoothness / transitions

- One transition system in globals.css: colour/background/border/shadow/
  opacity/transform 180ms ease on links, buttons, summary, inputs;
  press = 1px settle. Rise animation 700ms/14px → 450ms/8px.
  Reduced-motion kill-switch retained.

## Workflow / backend evidence

- Local dev.db schema had drifted from Prisma schema: signup failed with the
  generic error (user create rejected). `db push` synced it (backup taken).
  This is a local-dev defect class, same as earlier stale-DB signup failure.
- pdf-flow journey (inquiry → signup → checkout → payment → Active →
  invoice → domain → builder → premium template → publish → public site →
  support): 48 passed. Remaining 8 failures are all admin-login dependent
  (FLOW_ADMIN_PASSWORD not in this environment) — not verified here.
- Payment click-to-done works only when ALLOW_TEST_PAYMENTS=1 (production)
  or non-production. Without it the user sees "online payment is being
  connected — our team will confirm" manual copy. Live env must keep
  ALLOW_TEST_PAYMENTS=1 until Razorpay connects, or checkout contradicts
  the click-to-done promise.
- Screenshots: docs/screenshots/all-screens/ (14 routes × 390/1440 +
  dashboard + builder after real signup), overflow false everywhere.
  Signup → dashboard redirect verified in browser.

## Still open (honest)

- Legacy token names (brass/mint/marigold) still in code; values are blue
  except amber warning / red error semantics. Rename is debt, not visual.
- Home uses hardcoded hex duplicating tokens (~55 classes).
- Social Media service hero is a dark slab unlike other service pages;
  DB copy still contains "Louis Agent" in some plan deliverables
  (home rewrites it at render; checkout shows it raw).
- Admin screens not re-screenshotted this round (no admin credentials in
  env); colour/type fixes apply via shared tokens/components.
- No score given. User judges from screenshots/live.
