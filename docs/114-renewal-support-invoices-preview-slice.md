# 114 — Renewal value + support triage + invoices fix + preview E2E

Tareekh: 2026-12-20 shaam IST. Scope lock: PDF Phase 1, prices locked.
Score sach: user-eye 7.5/10, code 7.5/10, overall 7/10 — 8 gate FAIL.
Builder apna score nahi badhata; independent re-audit baki.

## Kya bana
- Client dashboard renewal-value section ("What your renewal keeps
  running"): har active plan ka price, renew date + din bache, included
  deliverables (plan record se), is mahine ke asli deliverable/approved
  counts, website published count. Demo/fake number nahi; khaali ho to
  "nothing recorded yet this month" saaf likhta hai.
- Support priority/assignee: SupportTicket.priority (HIGH/MEDIUM/LOW,
  default MEDIUM) + assignee (staff email, "" = unassigned) schema +
  Postgres migration 20261220030000_support_triage. Admin support page:
  badge, assigned label, triage form (priority + staff select, sirf
  active staff accept, server-side support:edit + audit), ?p=HIGH
  filter, sort HIGH pehle phir oldest unanswered.
- /admin/invoices 404 fix: redirect /admin/crm#orders (ek hi door
  design, CRM permission khud check karta hai).
- Preview https-only fix: cleanPreviewUrl pehle http bhi accept karta
  tha jabki error text https bolta tha — ab sach me https-only,
  username/password wala link bhi refuse.
- Delivery/CRM client picker: name-sorted take-200 cap naye client ko
  chhupa deta tha — ab newest first.

## Test evidence (local fresh build, test payments)
- scripts/preview-e2e.mjs naya: 17/17 PASS — signup, Social test-buy
  Active, renewal section, admin login, deliverable+preview add,
  http preview refused, client ko "Preview the work" approve se pehle,
  approve, /admin/invoices no-404, support ticket -> HIGH triage +
  assignee + filter.
- smoke 63/63, edge 39/39, security-regression 46/46, tsc clean,
  build PASS.

## NOT TESTED
Live-browser authenticated visual, live Lighthouse, real-device,
real payment (test mode ON owner order), human 9-minute builder run,
proof/reviews zero. Devil: renewal section asli record dikhata hai par
renewal proof ab bhi zero — section se score nahi badhega.
Guardian: demo/review PASS caveats; real customer/money NO-GO.
