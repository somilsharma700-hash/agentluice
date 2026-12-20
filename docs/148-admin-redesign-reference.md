# 148 — Owner Admin redesign (reference image, 2026-12-21)

Reference placement/UI-UX only; colours/design stay AgentLuice own
white/blue (user correction 2026-12-21). Soft rounded cards,
icon KPI cards, Action Centre, trend + funnel, delivery queue,
recent lists, mobile bottom nav. Light + dark both designed.

## Audit (functionality preserved, nothing removed/invented)
- Overview: queues, KPIs (real/demo/test separated), 14-day trend,
  delivery queue, recent activity/orders/leads, MFA banner, RBAC scrub.
- CRM Leads/Orders/Domains: filters, search, bulk, status/assign,
  invoice actions, domain states — untouched logic.
- Clients + Client360, Delivery, Support: tables/forms/actions kept.
- Analytics: range + demo toggle, KPI cards, what-sold, buyers,
  subscriptions/renewals, funnel line.
- Catalogue: plan/template edit forms, category filter, preview.
- Users & Roles, Audit Logs (jobs/requeue), Settings (security/team/
  business/connections) — field names, step-up, confirm flows kept.
- Feedback/Workspaces/Config are 404 stubs; Invoices redirects to
  CRM Orders. Not resurrected in nav.

## Design system (globals.css, scoped .admin-shell)
- Tokens: own B Minimal SaaS white/blue (paper #f8fafc, surface
  #ffffff, ink #0b1220, accent #2563eb/#1d4ed8), white sidebar.
- Dark: [data-admin-theme="dark"] navy/blue tokens; toggle in
  sidebar + mobile top bar, persisted in localStorage.
- .panel radius 16, .admin-kpi hover lift, .admin-icon-chip,
  .admin-action queue cards, blue chart series, focus rings,
  44px targets, phone tables stack to labelled cards (existing).
- Sidebar groups: Owner Workspace / Operations / Product & Team /
  System; counts badges; user + role footer; grow card.
- Mobile: top bar + drawer + bottom nav (Overview/Leads/Orders/
  Delivery/Menu), safe-area padding.

## Per-screen
- Overview rebuilt to reference order: welcome header + date pill,
  amber 2FA banner, KPI icon cards, Action Centre, trend + real
  lead-stage funnel (groupBy status), delivery/activity, recent
  orders/leads. All numbers real; demo/test excluded as before.
- Analytics KPI separated into icon-style cards; headings renamed
  Analytics / Catalogue / Users & Roles / Audit Logs / Delivery /
  Support to match nav.
- Remaining screens inherit shell/tokens/panels/tables/inputs;
  their purpose-specific layouts (CRM table-cards, delivery board,
  support queue, catalog accordions, settings sections) preserved.

## NOT TESTED
- Authenticated visual (phone/laptop, light/dark) — parent browser.
- Local next build: symlinked node_modules breaks Turbopack root
  resolution in this tree (pre-existing); tsc clean.
- Score: builder does not score. 8 gate FAIL stands until re-audit.
