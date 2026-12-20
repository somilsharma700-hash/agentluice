# 142 — Re-audit next P1: reports depth, sticky, false success, builder gate, polish (2026-12-21 night)

Base live 27dfac4 (doc 141). Every edited file byte-compared with
remote main before edit; one batched manifest push.

## Fixed this round
- Reports depth (P0-9 / Business OS reports spec): Monthly tab
  (rolling 30 IST days, vs previous 30), day-by-day stacked chart
  (leads/orders/work, IST buckets — weekly/monthly totals are the
  sum of the dailies by construction), summary numbers tap through
  to their source sections (#leads/#orders/#work), CSV download
  (`/dashboard/reports/export?range=…`, login required, own records
  only, test payments labelled, formula-injection neutralised).
  Visitors/ad/social still absent until measured — never zero-filled.
- Sticky: Plans selection total bar now sticky on phone too (was
  lg-only), safe-area aware, selected count + total + Continue
  visible without scrolling back. Template-detail sticky CTA and
  builder sticky publish bar already existed, verified in code.
- False success: Apply suggestions with no selection / unchanged
  selection now says so instead of "Suggestions applied"; Republish
  with zero changes (content, services, basics, media all identical
  to live) says "Already live — nothing changed" instead of a fresh
  publish success; builder toasts use a fixed id so the same
  redirect message cannot stack duplicates.
- Builder gate: publish validation now requires a real Indian
  mobile (10 digits, 6-9 start, +91 allowed) — "1234567890" and
  short numbers block publish with a fix-it message; create-site
  and Business-details save reject garbage phone/WhatsApp server-side
  (blank still allowed in draft) and store the normalised +91 form.
- Polish: footer tap targets 36px → 44px; yearly per-month
  equivalent marked "≈" (rounded); `/.well-known/security.txt`
  served (contact page pointer, stays correct after demo swap).

## Tests
- TypeScript clean. Security regression 55/55.
- Local `next build` NOT RUN in this tree: node_modules is a symlink
  to another tree and Turbopack refuses it (known environment issue,
  doc 139) — live deploy build is the build proof; health version
  must change before any live claim.
- Smoke guards added: security.txt served, report CSV requires login.

## Not done / honest remaining
- Authenticated phone/laptop visual of monthly tab, chart, CSV,
  sticky bar, builder gate messages: NOT TESTED until live browser
  recheck. Real-device Safari NOT TESTED.
- Reports: WhatsApp digest, monthly PDF, bookings/customers/
  follow-ups modules (Phase-2 OS bucket) not built.
- Checkout sticky CTA on phone, templates sticky ≤120px, contact
  form field-preservation recheck: still open.
- Score unchanged by builder: overall 7/10, 8 gate FAIL until
  independent checker + proof. Re-audit diagnostic 4.5 stands as the
  stricter lens; this round closes named P1 items only.
