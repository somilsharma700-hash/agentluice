# 157 — Leads & revenue chart + funnel aesthetic (2026-12-21)

User: chart looked like plain lines, make it proper/aesthetic; funnel
reference-like; all admin screens/options/categories arranged best.

## Changed (2 files, presentation only)
- Admin Overview `src/app/admin/page.tsx`: Leads & revenue is now a
  soft plot panel — dashed gridlines, rounded gradient lead bars on
  light tracks with value labels, revenue as smooth sky line + area
  fill + dots, hover day columns with exact title, today highlighted.
  Zero data: flat baseline + honest note, no fake bumps. Leads by
  stage is a centered funnel (gradient steps, count inside, % side,
  Lost in red tint; empty state shows the funnel skeleton at 0).
- Analytics `src/app/admin/analytics/page.tsx`: funnel paragraph is
  now a visual funnel panel (Leads → Converted → Clients) with the
  different-periods/cohort honesty note kept below.

## All-screens arrangement audit
11 admin screens screenshot-checked at 1440 + 390 (Overview,
Analytics, CRM Leads, Orders, Delivery, Support, Clients, Catalogue,
Users, Audit, Settings): navy sidebar with categories (Owner
Workspace / Operations / Product & Team / System), options/search/
filters grouped at top of each screen, overflow 0 on all 22 shots.
No further arrangement defect found this round; internals of CRM/
Delivery/etc. remain as previous rounds left them.

## Evidence
- tsc exit 0, `next build --webpack` exit 0, local smoke 93/93.
- Screenshots: workspace/your_files/agentluice-shots-chart-2026-12-21/
  (local render, demo data; widths exactly 1440 / 390, no zoom).
- NOT TESTED: authenticated live visual, real iPhone, dark chart.
- Score not raised: 6.0/10, 8 gate FAIL.
