# 54 — Template depth + a11y/design-system (19 Dec 2026)

Scope: templates/catalog/site-preview/globals/shell only. No builder
logic, no admin/RBAC changes (one slug argument added at a builder
preview call site). No deploy/push, approvals 0.

## Template depth (8 templates)
- Catalog sections deepened, using ONLY owner-editable block names
  (EXTRA_SECTIONS), so every claimed section is real in the builder
  and hidden on published sites until the owner writes it:
  salon-classic 6→8 (+Bridal, Timings), salon-signature 8→9
  (+Timings), restaurant 6→8 (+Gallery, Timings), clinic 5→7
  (+Meet your doctor — description already promised it, +Timings),
  coaching 6→7 (+Demo class), boutique 6→7 (+New arrivals),
  gym 6→8 (+Free trial, Timings), local-services 5→6
  (+Service area — also previously promised, missing).
  Descriptions rewritten to match; matching suggestion cards added.
  NOTE: seed upsert is `update:{}` — new sections land on fresh /
  preview-seed-rebuilt DBs (build-time) or admin catalog edit, not
  by reseeding an existing DB.
- Per-template sample businesses (`TEMPLATE_DEMO` by slug): 8 distinct
  names/headlines/about/services/offers/CTAs and 4 trade-specific
  FAQs each (was per-category; both salons previewed identically).
  Sample only — never copied to a customer site.
- Distinct section treatments in SitePreview: timetable/catalogue
  rows (Batches/Courses/Treatments/Menu), area chips (Service area),
  hours+find-us cards (Timings), invitation band with booking CTAs
  (Bridal/Demo class/Free trial), collection cards + gallery,
  membership/package/plan rows on dark band, portrait+prose
  (doctor/trainers). Owner line text ("Label — detail") parsed;
  single-paragraph text still renders.
- "How to book/order/join" 3-step strip on demo AND published sites,
  derived only from contact routes the owner gave.

## A11y / design-system
- Skip link: real `.skip-link` (44px when focused), `main#main
  tabIndex={-1}` in all shells; bare published-site shell now has a
  skip link too.
- Focus: light ring on ink/dark bands (accent-on-ink was ~2:1);
  forced-colors outline rules.
- 44px: footer links (were ~20px), logo links, site-preview nav +
  footer links, FAQ summaries, footer phone is now a tel: link,
  template-detail back/pricing links, FAQ contact link, dashboard
  services summary.
- Keyboard/aria: Services dropdown Esc-close + focus return;
  mobile nav aria-controls + Esc; template filter chips aria-current
  on tier/All; expandable preview aria-controls/region + named
  labels; preview-size groups named per template; repeated
  View/Use links named per template; FAQ accordion h3→h2
  (heading-order); decorative overlay/caption numerals aria-hidden;
  no text below 11px in previews; sample-photo chip scrim darkened.
- Labels: contact form autocomplete tokens (labels already existed).
- Contrast verified by token maths: all 8 template palettes ≥5.3:1
  on their surfaces and white-on-palette ≥5.4:1 (AA).

## Evidence
- `tsc --noEmit` clean.
- Render test (tsx + renderToString, temp file removed): all 8
  templates render every claimed section, 4 FAQs, how-to strip,
  no <11px text; published render: h1, empty blocks hidden, no
  sample copy, tel: link, 13× min-h-11; 8/8 distinct sample
  businesses and headlines. PASS.
- `next build` PASS in an isolated copy (running :3100 server and
  its .next untouched); copy served on :3105 with fresh-seeded
  templates, then removed.
- `scripts/a11y-check.mjs` extended: 21 pages (13 public + 8
  template details), shell checks (lang/skip-link/main/h1-count),
  all impacts reported. Result: **0 violations on all 21 pages**
  (baseline: /faq heading-order moderate, now fixed).
  jsdom has no layout — pixel contrast/44px rest on token maths +
  classes, not axe. No screenshot QA (unchanged blocker).
