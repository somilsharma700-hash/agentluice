# 104 — Eye round: every screen, every entity (2026-12-20)

Method: two independent visual-audit teams (public/buyer, admin/client),
phone 390 + laptop 1440 screenshots read with eyes, benchmark doc 98,
Devil's Advocate + Guardian. Live baseline fc9ad22.

## Coverage (evidence)
- Public/buyer: 21 routes × 390/1440, fold+full = 87 PNGs
  `docs/screenshots/eye-round-public/`. Overflow 0/42, console errors
  0/42. Prices correct, fake review/stat 0.
- Admin/client: 45 captures `docs/screenshots/eye-round-auth/`
  (admin Today/CRM/clients/detail/delivery/support/analytics/catalog/
  users/audit/settings/feedback; client dashboard/builder/editor/
  domain/orders/support/notifications/settings/service), local auth
  only, live login NOT TESTED. Overflow 0.
- Fix verification shots: `docs/screenshots/eye-fix/` (builder
  390/1440 with typed name, forgot, geo, plans yearly; overflow 0).

## Findings — truth check
- "Agent Louis" in served copy: LOCAL DB stale rows only. Live
  /plans /builder /social-media grep = 0. Not a live defect.
- Blank premium template tiles: lazy-load screenshot artifact.
  Scroll-load test: 14/14 template images loaded, broken 0.

## Fixes in this round
1. **Try-before-pay** (biggest score gap vs Durable): /builder now has
   "See your business on a template" — type business name, pick trade
   + template, preview updates instantly, no account, nothing saved.
   CTA carries chosen template into signup/builder.
2. /builder fold now shows ₹999/month · ₹9,990/year before CTA.
3. GEO hero shows price in fold (was below, right half void).
4. /forgot: one primary CTA; Contact support is a text link.
5. /plans?billing=yearly deep-link works (case-insensitive);
   "Tap a service" → "Select a service"; compare table swipe hint on
   phone; stray § glyph removed.
6. Squeeze fixes: support-band compact text and published-site offer
   text no longer word-per-line on phone (min-width + wrap).
7. Templates: "Use this template" no longer wraps with orphan arrow;
   category filter row has edge fade hint on phone.
8. Home steps wording no longer contradicts how-it-works count.
9. Admin Today "Pending pay" → "Unpaid orders"; CRM search
   placeholder no longer clipped.

## Devil's Advocate
Try-before-pay preview is a thumb, not a full generated site; proof/
reviews still zero; contact/payment/domain still owner-deferred, so
real-money NO-GO stands. Motion still not approved/applied.

## Guardian
Name AgentLuice, pure English, prices final, fake button/stat 0,
demo labelled, approval budget 1 batched push. Score claim only
after independent re-audit of the live build.

## NOT TESTED
Live authenticated visual, Lighthouse, real-device rendering,
checkout submit end-to-end this round.
