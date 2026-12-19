# Admin panel — full checklist (Team D, 2026-12-20)

Benchmark: Shopify / Stripe admin (left sidebar sections, real-count badges,
search everywhere, status chips, honest empty states).
Method: local dev server + seeded temp DB (catalog only), admin login,
every screen opened at 390px and 1440px, drawer opened/searched/closed,
overflow measured. Screenshots: `docs/screenshots/admin-team-d/`.
Guard: `scripts/admin-shell-test.mjs` (needs local server + temp creds file).

## Shell (new this round)
- [x] Left sidebar on desktop (sticky, sections: Main / Sales /
      Clients & delivery / Catalog / System)
- [x] Sidebar items: Overview, CRM·Leads, Orders, Invoices, Domains,
      Clients, Delivery, Support, Plans & Templates, Users,
      Team & Roles, Audit Log, Settings
- [x] Real-count badges: new leads, pending payments, open delivery,
      open tickets (permission-scrubbed server-side)
- [x] Role-aware doors (docs/48 matrix) + user name/role card + log out
- [x] Admin search in sidebar (filters screens, Enter opens first match,
      honest "no match" state)
- [x] Mobile: top bar + drawer width-capped `min(84vw,300px)`, overlay,
      Escape close, scroll lock, close on navigation, focus to close btn
- [x] Active screen highlighted; aria-current; 44px touch targets

## Per screen (existing controls verified in code + opened locally)
- Overview: queue cards w/ real counts + doors, 6 stat tiles w/ honest
  deltas, charts, connections status, recent orders/leads, quick actions
- CRM: search, lead status chips + bulk actions, add-lead form, orders
  table w/ invoice status control, delivery/deliverables/domains/clients
  sections, empty states per section
- Clients: search, filter chips (all/active/no-plan/disabled), sort
  (newest/oldest/name — new), pagination, paid totals real-only,
  full profile page per client (services/orders/invoices/sites/domains/
  support/timeline/actions)
- Delivery: kanban tasks + deliverables, move/assign/due-date/note forms,
  overdue flags, create-deliverable form, search (new), empty columns
- Catalog: plan price/deliverable/availability forms w/ validation,
  template controls, search (new), step-up field for sensitive edits
- Users: search, pagination, role badges, disable/reset controls
  (permission-gated), phone/count minimisation
- Support: search, status chips w/ counts, reply forms, empty states
- Audit: search, pagination, dead-job requeue (Owner/Admin), empty state
- Settings: own permissions visible, MFA setup/disable, Team & Roles
  table (role change, can-open modules), business/connections controls
- States: loading skeleton per route (+ overview, new), admin error
  boundary w/ retry (new), notice/error banners, status badges

## Known gaps / NOT TESTED
- Bulk actions exist for leads only (orders/users bulk = later, needs
  careful permission design)
- Detail drawers: client profile is a full page (better for depth);
  no slide-over drawers elsewhere
- Sort: clients only; other lists are newest-first by design
- Live admin login NOT TESTED (seed rotation pending, parent-owned)
- Screenshots use empty catalog-only DB; populated-data density and
  long-name wrapping NOT TESTED this round
- No push by Team D (parent batches)

## Operating completeness (agency OS, added same round)
Direction lock: Admin = agency OS (all clients/CRM/orders/invoices/
delivery/catalog/roles/audit, dense console). Client dashboard = single
client, guided. Verified: fresh client signup -> /admin redirects to
/dashboard; client + anon CSV export blocked (307); anon /admin -> login.
- Client profile: identity, services+operate, delivery tasks/deliverables,
  orders+invoices (mark paid/cancel/refund/invoice status), websites/
  domains, support reply/resolve, leads stage, team notes, timeline,
  account actions (reset/disable w/ confirm + step-up)
- NEW subscription operate: Extend days / Pause at period end / Resume
  (orders:edit + step-up + confirm + audit + client notify). E2E proven:
  period 2026-12-29 -> 2027-01-28 (+30d), audit `subscription-extend`
- NEW CSV export clients/leads/orders (permission per dataset, 5000 cap,
  formula-injection safe, audit `export-csv`) + buttons on Clients/CRM
- Confirm dialogs: subscription apply, disable/enable account
  (refund/mark-paid already step-up gated server-side)
- Lead stage+assignee+bulk, delivery assign/status/due, catalog edit
  (step-up), role assign/create/disable staff, audit search+requeue
- Guard: scripts/admin-ops-test.mjs — 11/11 PASS local prod build
### Explicit later list (Phase 2, not Phase 1 edits)
- Support ticket assignee (needs schema field + migration)
- Bulk actions beyond leads (orders/users) — permission design first
- Saved views / custom columns; detail slide-over drawers
- Impersonate-client (security review required, deliberately absent)

## Exhaustive click audit (Slice B, 2026-12-20, builder+checker sequential — same agent, noted)
Method: `scripts/click-audit.mjs` local prod build, 21 public routes incl.
`/site/demo` at 390 + 1440: status, horizontal overflow, dead `#` links,
tap-target height, console errors. Result: 42/42 PASS (no overflow/dead).
Routes: / /plans /templates /templates/salon-classic /builder /whatsapp
/social-media /ads /geo /how-it-works /faq /contact /trust /login /signup
/forgot /privacy /terms /site/demo /pricing /refund.
Logged-in: dashboard + orders + admin screenshots 390/1440 in
`docs/screenshots/slice-abc/` (local test users; admin promoted in local
dev.db only). Dashboard shell guard 25/25, slice guard 11/11.
Defects found + fixed root+sweep+guard:
- Maps embed blank: CSP frame-src lacked google.com -> added in
  next.config.ts + guard check in scripts/slice-abc-test.mjs.
- Demo banner links 20px tap height -> min-h-11.
- Orders mobile card: tall stack, empty right half -> .crm-cards 2-col
  grid (sweeps every mobile table-card: dashboard + admin CRM).
- Bottom nav Overview/Menu same grid icon -> House vs Menu icons.
- Header clipping: html scroll-padding-top 88 -> 104px.
Known small: /refund inline text links 17px (in-copy links, tap-inline
elsewhere); skip-link 1px until focus (by design). Empty states verified:
dashboard 0 services honest, orders "No orders yet". Loading/error:
admin loading.tsx + error.tsx present (Team D). NOT TESTED this pass:
builder publish flow end-to-end, checkout payment, live site (parent
browser verify after push), admin palette screenshot (build contention).
Devil's Advocate: demo phone is invented — mitigated inert+labelled, but
user may still read it as real; banner is the answer. Palette duplicates
sidebar search (Team D) — kept: Ctrl+K is the Shopify/Linear habit.
Guardian: no prices/GEO/contact changed, no secrets in diff, no fake
data, demo labelled, GST honest. Verdict: PASS to push, live verify owed.
