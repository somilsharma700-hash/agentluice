# 151 — Client dashboard redesign (blue/white, 2026-12-21)

User decision: colours/design = AgentLuice own blue/white (paper
#f8fafc, surface #ffffff, ink #0b1220, accent #2563eb). Reference
board = placements/UI-UX only — NOT green/ivory. Presentation/layout
only; no logic touched. No push by this lane; parent pushes.
Light theme only — client dashboard has no dark toggle to extend
(admin dark untouched).

## Design layer (src/app/globals.css, appended at end, .dash-* scoped)
- .dash-shell: panel radius 18 + larger h1 for every client screen
  (orders/reports/support/domain/builder/settings/service inherit;
  their files untouched — other lane owns counts/cancel/date logic).
- .dash-welcome soft blue radial wash card; .dash-chip date pill;
  .dash-card radius 18 + soft shadow; .dash-card-hover lift + blue
  border (reduced-motion safe); .dash-icon 42px accent-soft chip
  (+ muted variant); .dash-next blue-gradient next-step band;
  .dash-kpi icon KPI card hover; .dash-quick action tile;
  .dash-preview/.dash-preview-body website preview frame;
  .dash-side white gradient sidebar; .dash-bottomnav glass fixed
  bottom bar with safe-area padding. Admin/public sections untouched.

## Overview (src/app/dashboard/page.tsx, JSX/classes only)
Reference order: welcome header (date chip + "Welcome, {name}" +
See plans) → Your next step band → Quick Actions (Builder / Domain /
Orders & invoices / Support — real doors only) → This month icon KPI
cards (Active services / Paid this month / Deliverables / Waiting
for approval, test-payment exclusion note kept) → Daily & weekly
report card → 5 service status cards (icon chip, truthful status
badge: Active / Active·renew soon / Pending payment / Expired /
Cancelled / Not purchased — never a vague "Not active" hiding the
real state; price + after-buying details, Upgrade/Renew/Open links
unchanged) → renewal-value card → Your Website preview card (browser
frame with real site name/template/Published-Draft/address, site list
+ View live kept) beside Your domain card → Service Delivery
progress (setup steps + real % kept, plus per-service task stage
segments from real task status: Setting up → In progress → Waiting
for you → Live, no invented %) → Recent Activity (recent orders,
test payment label + invoice numbers kept).

## Shell (layout.tsx classNames only + mobile-bottom-bar.tsx)
- Wrapper gets .dash-shell + mobile bottom padding for the fixed nav;
  sidebar panel → .dash-side. Nav data/badges/counts untouched.
- Mobile: sticky top header kept (menu, name/status, bell+unread);
  tab row moved to a fixed bottom nav (Overview / Reports / Services
  sheet / Support / More sheet) with icons, active accent-soft pill,
  56px targets, safe-area inset. Same handlers/sheets/destinations.
- Mobile cards: KPI 2-col, quick actions 2-col, services 1-col —
  no squeezed tables introduced.

## Preserved exactly
- Active/Upgrade truth, checkout/renew links + billing params,
  cancel/resume (not touched), renewal dates computation, billing
  Manage route, reports data, builder links, support, settings tabs,
  permissions/RBAC, test-payment wording/exclusion, no admin data,
  no fake metrics/buttons/screenshots.
- Files NOT touched: admin/**, public pages, settings/service/
  orders/reports/billing logic files, builder editor.

## Verification (this lane)
- `npx tsc --noEmit` exit 0 (after other lane's in-progress
  service-page edit settled; its transient JSX-comment error was
  theirs and is gone).
- Grep green/ivory/emerald/cream in changed files: none.
- Grep .pub-/.admin- classes in changed dashboard files: none.

## NOT TESTED
- Authenticated visual phone + laptop (welcome, KPI cards, 5 service
  cards, website preview, delivery segments, bottom nav overlap) —
  parent browser.
- Live build/deploy — parent pushes and verifies.
- Score: builder does not score.
