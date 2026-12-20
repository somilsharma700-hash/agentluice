# 145 — Demo toggle, tenant isolation test, reports count truth (2026-12-21 night)

Base live 57b4e11. Re-audit P0-8 (demo data in numbers), P0-9
(reports), NOT COVERED tenant isolation.

## Demo-data toggle (Admin Analytics)
- Default **Real only**: seeded demo leads/clients/orders excluded
  from every headline count (leads, converted, clients, orders,
  pending, refunded, funnel, active/renewing subscriptions), each
  card labelled "N demo excluded".
- `?demo=include` ("Include demo data") shows demo rows in counts,
  labelled "includes N demo". Range links preserve the toggle.
- Revenue/MRR stay real-only in both modes; demo money remains a
  separate excluded note, never added.
- Demo markers are the seed's own: demo.*@example.com users,
  @example.com / demo-seed- leads, demo-seed- order idem/paymentRef.
- Not done: Overview work queues still list demo work items (they
  are a work queue, demo rows labelled in their lists); CRM/clients
  lists still show demo rows. Toggle scope is Analytics numbers.

## Tenant isolation — now tested
- New `scripts/tenant-isolation-test.ts` (`npm run test:tenant`):
  two clients with marked site/order/invoice/subscription/lead/
  ticket/deliverable/notification/domain. Asserts, both directions
  and all report ranges: report contains own markers, none of the
  other tenant's, admin CRM lead hidden; scoped lookups by the other
  tenant's ids miss; cross-tenant update/delete affect 0 rows;
  account-export query shape contains only the owner.
- Result: **15 passed, 0 failed** (throwaway SQLite).
- Acceptance suite stale assertions fixed to the honest test-order
  wording (doc 144) and its DB setup no longer needs network:
  **31 passed, 0 failed**.

## Reports
- Already live before this round (verified in code): daily/weekly/
  monthly, day-by-day chart whose buckets sum to totals, CSV export,
  summary numbers tap through to source sections, test payments
  excluded and labelled, not-connected metrics not shown as zero.
- Fixed here: lead count was the capped row list (take 200), so
  >200 leads in a period would under-count. Summary/section now use
  a real count query and say "showing latest 200" when capped;
  "new" count is also a count query, not a capped-list filter.

## Tests
- TypeScript clean. Tenant 15/15, acceptance 31/31,
  security-regression 55/55.
- NOT TESTED: authenticated Analytics toggle click-through and
  phone visual (parent browser), live report with >200 leads.
- Score: builder does not score. Independent rubric+caps recheck
  requested separately; 8 gate FAIL until that says otherwise.
