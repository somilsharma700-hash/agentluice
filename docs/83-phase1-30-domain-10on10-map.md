# 83 — Phase 1: 30-Domain 10/10 Map (20 Dec 2026)

User order: sirf known words par mat ruko; poora domain deconstruct karo.
Har domain: matlab simple Hindi me, status, gap, fix/user-blocker.
10/10 ka sach (doc 65): 10 = real customers renewing + 2 clean audits.
Code se 10 declare karna jhooth hai; ye map gap band karne ka rasta hai.

| # | Domain (simple matlab) | Status | Gap / blocker |
|---|---|---|---|
| 1 | Product/UX (customer ko samajh aaye kya milega) | 7/10 | Real-user 10-sec test baki |
| 2 | UI design system (har screen ek jaisi premium) | 7.5 | Template depth, user ka apna score baki |
| 3 | Frontend (pages/buttons kaam karein) | 7.5 | Form click-level fresh evidence partial |
| 4 | Mobile/responsive (phone par sahi) | 7.5 | Auth screens fresh 390 evidence partial |
| 5 | Accessibility (sabke liye usable) | 7 | Keyboard journey proof baki |
| 6 | Content/SEO/GEO (Google/AI me sahi dikhe) | 7.5 | Real domain + proof baki (user) |
| 7 | Backend/API (peeche ka logic) | 7.5 | Email/domain/payment connections (user keys) |
| 8 | Database (data safe, sahi sambandh) | 7.5 | Neon PITR console setting (user account) |
| 9 | DSA/logic | — | Domain 31 Algorithms me merged (double-count nahi) |
| 10 | Auth/identity (login surakshit aasan) | 7.5 | Google/passkey real-device proof, admin seed (user env) |
| 11 | RBAC/ownership (koi dusre ka data na dekhe) | 7.5 | Live admin role walkthrough admin login ke baad |
| 12 | Security OWASP/headers/rate-limit | 7.5 | Pentest re-run launch se pehle |
| 13 | Privacy (data ka sahi istemal) | 7 | Legal review (user/CA-lawyer) |
| 14 | Payments/billing/tax | 3 | Razorpay KYC+keys+test OFF (USER-ONLY), GST later |
| 15 | Domain/DNS/SSL | 4 | Wildcard serving + brand domain (user purchase) |
| 16 | Email/WhatsApp comms | 4 | Resend keys (user), BSP later; park-mode graceful hai |
| 17 | Admin/CRM/operations | 7.5 | Live admin login verify (user env) |
| 18 | Client dashboard | 7.5 | Profile settings is round add; real-user test baki |
| 19 | Builder/templates/AI | 7.5 | 9-min human timed test, AI key (user) |
| 20 | Analytics/metrics | 5 | Admin metrics hai; product analytics/privacy-safe events baki |
| 21 | Observability (error dikhe, alert aaye) | 5 | Health+version is round; Sentry/alerts keys baki |
| 22 | Reliability/backup/restore | 7 | Backup tables complete + restore drill PASS is round; scheduled backup evidence baki |
| 23 | Performance/CWV | 6 | Lighthouse fresh numbers baki |
| 24 | Testing/QA | 7.5 | Smoke 63, edge 39, security 41, logic 7; e2e click suite partial |
| 25 | DevOps/CI-CD/rollback | 6 | CI workflow permission, rollback drill baki |
| 26 | Legal/compliance | 6 | Refund page is round; GST/legal sign-off (user) |
| 27 | Support/onboarding | 6 | Contact details khali (user), help content partial |
| 28 | Business/pricing/unit economics | 5 | Final prices (user), delivery cost measure baki |
| 29 | Trust/proof/conversion | 5 | Real customer proof zero — fake nahi banega |
| 30 | Documentation/runbooks | 7 | Admin seed + launch runbook ek jagah consolidate baki |
| 31 | ALGORITHMS (search ranking, slug uniqueness, suggestion matching, pricing/tax, entitlement, invoice numbering, queue scheduling, dedupe, sort/pagination, template recommendation) | 8 | Search ranking simple contains (no relevance ranking yet); template recommendation = trade filter, no ML claim; baaki correctness tested (logic-test), complexity: DB-indexed lookups O(log n), lists paginated; edge cases: grace/cancel, tax inclusive/exclusive, paise rounding, Indian grouping |

## Is round ke fixes (evidence ke saath)
- Grace-cancel copy truth: grace me cancel dabane par message past date
  dikhata tha. Policy ek truth: grace = renewal window, cancel = period
  end par band (status/renewals/terms/admin count sab agree), copy fix +
  logic-test 13/13. Independent checker ne aadha-fix pakda, sudhara.
- Admin search case-insensitive (Postgres mode, SQLite safe) — 5 pages sweep.
- Backup tables: appSetting/webhookReceipt/adminAccessGrant add;
  credential tables deliberate exclude documented. Restore drill PASS
  (users 97=97, sites 58=58, sessions 0, non-empty target refuse).
- /refund apna page (Terms duplicate khatm) + smoke guard.
- Profile settings (name/phone) + change-password link dashboard me.
- Domain badge: publish se pehle "Saved — publish to go live", Active jhooth nahi.
- /api/health version (commit SHA short) — live SHA evidence tie.
- Tests fresh: build pass, tsc clean, smoke 63/63, edge 39/39, responsive 120/120 (320 header overflow fix), a11y 21 pages 0 serious/critical,
  security 41/41, logic 7/7, backup-restore PASS.

## User-only blockers (fake nahi honge)
Razorpay KYC/keys + test gate OFF + Rs1 test; final prices; real contact
details; brand domain purchase; ADMIN_SEED_PASSWORD+SEED_ROTATE_ADMIN=1 env
somil-ab2d par (connector access nahi, browser route main chat); Resend keys;
Neon PITR console toggle; legal/GST sign-off.

## Honest score
User-eye 7/10 FAIL, code 7.5/10 FAIL, real-money 3/10 FAIL.
10/10 tabhi jab real customers renew karein + 2 clean independent audits.
Phase 2 se pehle Phase 1 launch gate: admin login, real payment, contact,
prices, domain serving — ye paanch band hue bina Phase 2 nahi.

| 32 | Trust & Safety/abuse (hosted sites spam/phishing, lead abuse) | 5 | Rate limits hai; content moderation/report flow baki |
| 33 | AI safety (prompt injection, generated content) | 5 | Delimited input hai; moderation gate baki |
| 34 | Service-delivery ops/SLA capacity | 5 | Queue hai; capacity/SLA measure baki |
| 35 | GTM/sales | 4 | Client-send caveat ready; pipeline baki (user) |
| 36 | Hindi/i18n | 3 | English only abhi; Hindi later gate |
| 37 | Account deletion/data export self-serve | 4 | Manual promise hai; product flow baki |
| 38 | Migrations/vendor exit/incident comms | 5 | Backup hai; status page/runbook baki |

## Round 2026-12-20 (this push) — domain checklist delta
Frontend/UX: single shell, footer compact, mobile dashboard header, admin Today/trend/queues.
Backend/DB: Lead source+followUpAt migration; seed restores approved catalog.
Algorithms/logic: logic 13/13, pricing guard 18/18, super-admin guard 9/9, security 41/41, smoke 63/63.
Security/RBAC: client->admin blocked evidence; entitlement isActive server guards (publish/service).
Ops: mistakes-log repo, mockup gap doc87, sweep doc88, super-admin doc86.
Explicit later: Razorpay keys/KYC, domain serving, email keys, legal/GST, social connect,
support assignee, saved views, impersonation, Hindi/dark/PWA. No domain silently skipped:
remaining 38-domain statuses unchanged from map above where not listed here.
