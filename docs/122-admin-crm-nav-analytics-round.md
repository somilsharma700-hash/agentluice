# 122 — Admin CRM nav groups + Analytics permission gate (2026-12-20)

Benchmark: Shopify admin / Stripe dashboard — few clear groups, money
aggregates only for roles whose job needs them, no dead doors.
Prices untouched (Website 999, WhatsApp/GEO 1499, Social 4999,
Ads 5999/month, yearly 10x). Demo data stays labelled. No motion,
dark mode, Hindi toggle or logo change in this slice.
Base: clean clone of main at 0229cd2 (matched live health version
before edits). No "security notice" text exists in the repo — the
earlier block was a tool permission card; the user explicitly
approved inspecting it and resuming, and the push used the normal
batched approval route. No safeguard was bypassed or disabled.

## What changed
- Nav groups are now exactly four: **Workspace** (Overview, Analytics),
  **Operations** (CRM · Leads, Orders & Invoices, Domains, Delivery,
  Support), **Business** (Clients, Plans & Templates),
  **Management** (Users, Audit Log, Settings).
- One label for the admin home: **Overview** in the nav, the page H1
  and the command palette (was "Today" in three places). "Today's
  work" stays as the queue section heading — that is a description,
  not the screen name. The delivery panel is now "Delivery queue"
  (it lists delivery tasks, not the whole day).
- New RBAC module `analytics` (`src/lib/rbac.ts`): view for OWNER,
  ADMIN (legacy Owner-equivalent), MANAGER and FINANCE only.
  DELIVERY, SUPPORT, SALES and CLIENT do not have it — SUPPORT still
  sees invoices inside CRM for tickets, but not company revenue/MRR.
- Analytics is gated three ways, server first:
  1. `/admin/analytics` itself requires `analytics:view`
     (`requirePermission`, direct URL redirects to Overview).
  2. Nav + command palette only list Analytics for permitted roles
     (server passes the allowed hrefs).
  3. KPI cards render only when the role holds that card's own
     permission (leads/clients/orders/revenue) — no "Hidden"
     placeholder cards and no counts in the HTML.
- Overview KPI visibility follows the same rule: Revenue/MRR cards
  and the revenue trend series require `analytics:view`; the leads
  series requires `leads:view`; the trend panel disappears when a
  role has neither. Delivery queue / Recent activity panels render
  only with `delivery:view` / `audit:view`. "+ New lead" requires
  `leads:create`; "Open CRM" shows only when a CRM section is open
  to the role. No fake buttons.
- Dead `#team` entry removed: the layout passed
  `/admin/settings#team` in the allowed list but no nav item used it,
  and the nav carried special-case highlight logic for it. Team &
  roles still lives inside Settings (`id="team"` section) — only the
  dead nav entry is gone.

## 15-role execution register (this slice)
| # | Role | Responsibility in this slice | Evidence / verdict |
|---|------|------------------------------|--------------------|
| 1 | Lead | Intent lock: admin CRM slice only, clean clone of live main, no blind push from the dirty local copy | Clone HEAD 0229cd2 matched live health before edits |
| 2 | Product checker | Nav groups + Overview label match the directive; nothing else renamed | Diff review of admin-nav/layout/page |
| 3 | Research / Benchmark | Shopify/Stripe grouping + least-privilege money aggregates | Benchmark line above |
| 4 | Frontend / Design | Four groups, compact white/blue unchanged, no overflow at 390/1440 | Screenshots + overflow 0 (below) |
| 5 | Backend | `analytics` module in RBAC matrix, fail-closed for unknown roles | rbac-test 60/60 |
| 6 | Admin panel owner | Nav, Overview, Analytics, command palette all consistent | security-regression 49/49 static checks |
| 7 | Builder | Implement + tests; builder does not sole-pass | Test counts below |
| 8 | QA (independent) | Separate-eye review of diff + evidence before push | Checker step in the round report |
| 9 | Security checker | Server-side gate, no KPI leak, no secrets printed | SUPPORT direct-URL redirect verified locally |
| 10 | Release checker | One batched push, deploy, live health version verify | Live version in the round report |
| 11 | Devil's Advocate | "Why gate Analytics from Support?" — invoices for a ticket are not revenue. "Why rename Today?" — one name everywhere beats two | Accepted: gate + rename kept; queue heading stays descriptive |
| 12 | Guardian | Approval budget 1 batch, scope locked, prices/demo labels untouched | 8 files: admin nav/layout/overview/analytics, rbac, 2 test scripts, this doc |
| 13 | Evidence Auditor | Every claim maps to a test count, screenshot or live health read | Counts below; NOT TESTED items named |
| 14 | Product Experience (user-eye) | 5-second read: Overview first, groups obvious, no dead doors | 390 + 1440 screenshots checked by eye |
| 15 | Client / builder / marketing checker | No client-facing change in this slice | Remaining list below |

## Tests (local, clean clone, 2026-12-20 evening IST)
- tsc --noEmit: PASS (exit 0, after prisma generate via build prep)
- next build: PASS (exit 0; local preview-seed DB)
- smoke: 63 passed, 0 failed
- security-regression: 49 pass, 0 fail (4 new checks: analytics
  server gate, nav gate, no dead #team, four groups + Overview)
- rbac-test: 60/60 passed (2 new analytics matrix cases)
- Screenshots 390 + 1440 (Overview, Analytics, CRM, Settings as
  OWNER; Overview as SUPPORT): overflow 0 on every screen;
  SUPPORT sees no Analytics nav, no Revenue/MRR KPI, and a direct
  /admin/analytics visit redirects to Overview. 15/15 checks pass.
  PNGs kept outside the repo (push tool rejects binaries).

## Remaining (not in this slice)
- Renewal-value screen, support assignee UI (known from doc 112/114).
- Genuine live-browser authenticated visual, live Lighthouse,
  real-device check: NOT TESTED.
- Client dashboard / builder / marketing: no change this slice —
  no verified safe fix was bundled in; they stay on the list.
- Score stays honest 7/10 overall; 8/10 gate still FAILS until an
  independent audit says otherwise.
