# 147 — Contact one config + templates chip clip (2026-12-21 night)

Source: proactivity 6.5-se-8 next round, item 1. Base live `dcd16bd`;
touched files byte-matched remote main before edit (site-config.ts
local copy was stale, re-synced from remote, not pushed).

## Contact — one config, never mixed
- Live recheck first (curl, 10 public pages): phone/email already
  identical everywhere (`+91 99999 99999` / `hello@agentluice.example`,
  the central demo set). The reported `+91 90000 00000` /
  `hello@example.com` / `hello@agentluice.com` values do not exist
  in code or live HTML — not reproduced.
- Real latent bug found instead: `getPublicSettings()` demo-filled
  per field. If the owner entered only a real phone in Admin ->
  Settings, the demo WhatsApp/email would keep showing next to it
  as if real (`contactIsDemo` already false). Mixed config.
- Fix: demo-fill is all-or-nothing. No owner contact value -> every
  surface shows the same SITE_CONFIG demo set. Any owner value ->
  owner values only, empty fields hidden, demo hours also stop.
  Legal/GST still never demo-filled. Production swap + Owner 2FA
  reminder unchanged in site-config.ts.
- Smoke guard: phone/email sets extracted from home/contact/plans/
  templates/about must be identical.

## Templates chip clip
- Cause: sticky filter bar was `md:flex-wrap` but the category
  group was `shrink-0 flex-nowrap` inside `overflow-x-auto`, so on
  laptop the row scrolled with hidden scrollbar and the last chip
  ("Home & Local Services") sat clipped at the right edge.
- Fix: on md+ the category group takes its own full row
  (`md:order-3 md:basis-full md:flex-wrap`), showing/see-all moves
  to row 1 right (`md:order-2`), bar `md:overflow-visible`.
  Phone unchanged: one-row horizontal scroll (sticky height gate).
- Smoke guard for the wrap classes.

## Tests
- TypeScript clean.
- New smoke guards run against pre-fix live `dcd16bd`: contact
  consistency PASS (74 passed), chip-wrap guard FAIL as expected
  before this fix (1 failed) — guard is sensitive, not decorative.
- Push attempt 2026-12-21 night: approval policy denied
  (proactive-work rule), NOT live yet. One batched push of
  src/lib/settings.ts, src/app/templates/page.tsx, scripts/smoke.mjs
  and this doc, then live smoke, closes it.
- NOT TESTED: authenticated visual, real iPhone/Safari, owner
  partial-contact settings save click-through (logic is in
  getPublicSettings; demo set is what live shows today).
- Score not raised by builder: 6.5 diagnostic / 8 FAIL stands
  until independent recheck.
