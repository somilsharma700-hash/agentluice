# 56 — Template depth round 4 (19 Dec 2026)

Scope: `src/lib/catalog.ts`, `src/components/site-preview.tsx`,
`prisma/seed.ts` only. No builder page/tools, no new templates
(still 8), no deploy/push.

## What changed
- Sections deepened only where trade-relevant and owner-editable
  (existing EXTRA_SECTIONS vocabulary, so every claimed section is
  real in the builder and hidden on published sites until written):
  salon-classic 8→9 (+Gallery), salon-signature 9→10 (+Bridal —
  premium salon previously lacked it), restaurant 8→9 (+Packages:
  family/party packs), clinic 7→8 (+Packages: check-ups),
  coaching 7→8 (+Timings & location), boutique 7→9 (+Gallery,
  +Timings), gym 8→9 (+Gallery), local-services 6→8 (+Packages,
  +Timings; was thinnest). Descriptions rewritten to match.
- Per-template sample blocks: `TEMPLATE_DEMO.blocks` now carries
  distinct sample text for every claimed section of every template
  (previously one shared SAMPLE_BLOCKS text per section name — all
  Timings/Gallery sections read identically). Menu/Treatments/
  Courses/Plans sample text complements the priced service list
  instead of repeating it. Thin service lists deepened to 5 items
  (coaching, boutique, gym).
- Suggestions: WhatsApp/FAQ base cards are trade-specific per
  template (same ids/effects); cards added for every new section
  plus coaching Courses; block-card wording is honest — "opens the
  section… stays hidden until you write it" (the section already
  exists in the template; the old "adds a section" overstated it).
- Honesty pass: removed unverifiable sample claims ("no queues",
  "never feels crowded", "verified professionals", trainer
  "8 years", "no joining fee"). No testimonials/ratings/superlatives.
  Doctor/trainer samples stay placeholder-honest (owner details).
- Seed: existing template rows now sync all catalogue-owned fields
  (name/category/palette/surface/styleName/layout/sortOrder/
  sections/suggestions/description). Admin-owned pricePaise, tier
  and active are never overwritten. Known tradeoff (pre-existing,
  docs/55): an admin-edited description is overwritten on reseed.

## Evidence
- Render/invariant test (tsx + renderToString, temp file removed):
  188 PASS — 8 templates, 8–10 sections each, every claimed section
  renders with its own sample block, sample blocks only for claimed
  sections, suggestion ids unique, effects in the known vocabulary,
  block cards target claimed sections, 8 distinct Timings texts /
  headlines / FAQ card labels, no testimonial/rating/superlative
  text; published render: empty blocks hidden, no sample copy.
- Seed test on a copied DB with simulated admin edits
  (salon-classic price ₹1,234/tier PAID/active off + stale
  sections/suggestions/description/palette; salon-signature
  ₹777/BASIC): after reseed, price/tier/active preserved in both
  directions, stale content updated (9 sections, 10 suggestions),
  still 8 templates. Real dev.db untouched.
- `tsc --noEmit` clean.
- Not done: screenshot/visual QA of the deeper previews (no browser
  in this subagent; CI screenshot job is the path, docs/55).
  Honest score for templates alone: ~7.8/10 — depth/distinctiveness
  now real, visual proof still missing. Overall product gate
  unchanged: below 8 until visual QA + external items land.
