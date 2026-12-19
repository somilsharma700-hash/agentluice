# 48 — Admin Power / RBAC + Client Profile (19 Dec 2026)

User order: admin panel se client ki full profile khule; deep research — kaun
kis ke paas kya power honi chahiye. Benchmarks studied (vast, named examples
se aage): Shopify staff roles/permissions, Stripe team roles + custom roles,
HubSpot user permissions (view/create/edit/delete + owned/team/all scope),
GoHighLevel/Twenty/Atomic CRM patterns (pattern only, AGPL code zero),
OWASP ASVS V4 access control + Authorization Cheat Sheet.

Benchmark lessons adopted:
- Granular per-module verbs, refund/export/settings owner-tier (Shopify:
  refund-to-original-payment and customer export are separate sensitive
  permissions; Stripe: Support can refund but never sees balance/payouts/keys,
  Analyst changes nothing, team management is admin-only).
- HubSpot: view/create/edit/delete per object + record scope; permission sets
  per job, not per person.
- OWASP: server-side enforcement, deny-by-default/fail-closed, least
  privilege vertical + horizontal, log access decisions, never log secrets.

## Role matrix (implemented: src/lib/rbac.ts)

V view · C create · E edit · D delete · A approve · — denied

| Module | Owner/Admin* | Manager | Delivery | Support | Sales | Finance | Client |
|---|---|---|---|---|---|---|---|
| Leads | VCEDA | VCE | — | — | VCE | — | — |
| Clients (profile) | VCEDA | VE | V | V | V | V | own only |
| Orders | VCEDA | VE | V | V | VC | VE | own only |
| Invoices | VCEDA | V | — | V | — | VCE | own only |
| Refunds | VCEDA | V | — | — | — | VA | — |
| Plans/Templates pricing | VCEDA | VE | — | — | V | — | — |
| Delivery tasks | VCEDA | VCEA | VCE | V | — | — | approve own |
| Support | VCEDA | VE | V | VCE | — | — | own only |
| Domains | VCEDA | VE | V | V | — | — | own only |
| AI cost | VCEDA | V | — | — | — | V | — |
| Audit log | VCEDA | V | — | — | — | V | — |
| Settings | VCEDA | — | — | — | — | — | — |
| Team invite/roles | VCEDA | V | — | — | — | — | — |

\* Legacy `ADMIN` = Owner-equivalent (existing seeded account). New staff must
get a scoped role (MANAGER/DELIVERY/SUPPORT/SALES/FINANCE), never ADMIN.
Signup always forces CLIENT — staff roles are never self-registered.
No delete power below Owner anywhere (soft states instead: cancel/void/resolve).

## Enforcement (done, tested)

- `requirePermission("module:action")` server gate wired into every admin
  server action: leads, delivery, orders (refund = `refunds:approve`),
  invoices, domains (delete = `domains:delete`), catalog pricing, support,
  prompt/settings, team disable, workspace content view, bulk leads.
- Staff sessions 12h (was ADMIN-only); login routes staff to /admin.
- Disable/reset flows now refuse ALL staff targets, not just ADMIN.
- Tests: `npx tsx scripts/rbac-test.ts` → 30/30 (unauthorized blocked,
  money powers narrow, wiring checks). TypeScript clean.

## Client profile (data API done; UI = design team)

`GET /api/admin/clients/[id]?purpose=support|delivery|billing|sales|account-review`
- Staff + `clients:view` only; 401 signed-out, 403 no permission, 400 no purpose.
- Purpose-bound: audit row (`client-profile-view`, actor+role+purpose) written
  BEFORE data returns; audit fail = 503, no profile (fail-closed, same pattern
  as workspace grant).
- Field groups filtered by role: identity, services (Active/Upgrade via
  single `isActive()`), website/sites+domains, orders+invoices, delivery
  tasks+deliverables, support history, notes/activity (leads+events),
  AI usage/cost aggregate, allowed actions list. Delivery/Sales never see
  AI cost; Sales never sees support; passwordHash/sessions never selected.
- Page spec for design team: header (business, contact, verified, disabled),
  services strip Active/Upgrade, website+domain status cards, orders/invoices
  table, delivery kanban slice, support threads, notes/activity timeline,
  AI usage card (Manager/Finance/Owner only), action bar rendered ONLY from
  `actions` in API response.

## Impersonation / MFA / sessions — rules + honest gaps

- Impersonation: NOT built, by design. Never silent. If ever needed: Owner
  only, purpose + 15-min grant + audit + visible banner + client notified,
  read-only. Today staff use purpose-bound profile/workspace views instead.
- Session revoke: exists — disable user or admin password reset deletes all
  sessions in transaction; mustChangePassword enforced.
- MFA: NOT built (gap). Required before real staff beyond Owner: TOTP for
  Owner/Finance/Manager, step-up re-auth for refunds/team/settings
  (Stripe pattern). Until then: single Owner account, strong password,
  12h sessions. This caps the score below 8.
- Team invite UI: not built (gap) — roles exist in code; inviting staff is
  currently a DB/seed operation. Next: Owner-only invite with role picker,
  expiring token, audit log, quarterly access review (Shopify practice).
- Record scope (HubSpot owned/team/all): not yet — Delivery/Support see all
  clients' profile basics. Next: assignee-scoped lists once team >2.

## Devil's Advocate
- "Roles bina team ke theatre hai" — sahi partially: aaj ek hi admin hai.
  Jawab: matrix code mein hai taaki pehla hire galat power na le; cost zero.
- "ADMIN = Owner purana hole hai" — seeded account ke liye rakha; naye staff
  ko scoped role hi milega, invite UI mein ADMIN option hi nahi hoga.
- "Profile API data leak surface hai" — purpose+audit+role-filter+no-store;
  export permission kisi scoped role ko nahi di.

## Guardian / score
Scope PDF Phase 1 ke andar, fake success zero, no spend, approval 0.
Self-score nahi chalega (user gate): independent audit team + Devil se 8/10
verify hona baaki hai. Honest estimate 7.5/10 — MFA + team-invite UI +
assignee scope aate hi 8+ ka rasta clear. Real-customer gate unchanged:
Neon Postgres + Razorpay + staffed delivery.
