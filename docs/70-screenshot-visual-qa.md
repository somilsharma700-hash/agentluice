# 70 — Screenshot Visual QA (10/10 gates evidence)

Date: 19 Dec 2026. Method: Playwright Chromium, viewport + full-page
screenshots, 390/768/1440, screens: home, plans, templates,
template-detail, builder, login, signup, checkout, dashboard
(authenticated), admin, admin CRM, admin catalog. 72 PNGs in
docs/screenshots/qa-20261219/ + report.json. Images read by eye.
Gates: docs/65. Weakest first: builder/dashboard/published/copy.

## Defects found by eye → fix → status

| # | Screen | Defect | Fix | Status |
|---|---|---|---|---|
| 1 | Plans 390/768 | Sticky counter card covered ~40% of screen, hiding plan rows (01/Recommended cut) | Explanatory text lg-only, compact bar, short CTA label on mobile, nowrap | Verified (re-screenshot plans-390) |
| 2 | Template detail 768 | Price card floated top-right, title pushed to bottom-left, huge empty space (items-end) | items-start | Verified (re-screenshot template-detail-768) |
| 3 | Dashboard (new user) | "Your next step: Set up domain" before buying any plan — wrong order | Priority: no plan → See plans; draft → builder; then domain | Verified fresh-DB signup → dashboard "No service bought yet" + screenshot dashboard-390-fix.png |
| 4 | Admin CRM 390 | Tab strip cut at right edge ("Deliverable…") | Tabs wrap on mobile (flex-wrap, rounded-3xl), single row sm+ | Fixed, tsc+build clean |
| 5 | Checkout 390 | Manual/offline copy | "Confirm your order here — you complete payment on the next screen and your plan activates right away." | Verified in rendered checkout HTML + screenshot checkout-390-fix.png |
| 6 | Home 768 | Eyebrow right text wraps under left | Middle span lg-only, right span nowrap | Verified DOM: both spans same top (132px), overflow 0; headless screenshot image-layer compositing artifact noted |

## Clean by eye
Home 390/1440, templates 390/768, login/signup 390, builder landing
390, dashboard 1440 (Active/Upgrade scannable, numbers 0 correct),
admin 390 (nav wraps, no hidden items), catalog 390 (editable prices).
No AI-slop phrases, no GST/legal/demo wording on frontend screens shot.
Overflow: none in report (scrollWidth = viewport all 36 captures).

## Evidence limits (honest)
- First run: local server build changed mid-run (parallel team),
  1440 admin captures invalid; re-run on isolated build copy.
- Authenticated shots needed fresh DB: stale dev.db made signup fail
  generically — signup verified working on fresh preview-seed DB
  (303 → /dashboard). Stale-DB failure mode noted for backend owner.
- Brand/logo changed mid-run by brand team (gold-dot L); screenshots
  span two logo states. Brand final = Agent Louis (11:01 IST) —
  re-shoot after brand bundle lands.
- Deploy/push: shared tree dirty (brand team, 100+ files) — solo
  deploy unsafe; fixes committed in dc276f4 bundle + dashboard fix
  in tree, deploy with bundle hand-to-hand.

## Scorecard vs benchmark (docs/65)
- Marketing/templates visual: ~7.8 (Framer/Shopify direction)
- Plans/checkout: ~7.8 after counter fix
- Dashboard: ~7.2 (next-step fixed; real-data screenshots pending)
- Admin: ~7.8 (CRM tab hint open)
- Overall: ~7.7 — 8 gate still FAIL until bundle deploy + independent
  re-audit + real-device shots. No inflation.
