# Louis Agent Phase 1 — Delivery Notes

Date: 18 Dec 2026. Master plan: docs/09-master-plan.md + bundle update.

## Team
- Build Lead (coordinator): contracts, backend, frontend integration, QA gates
- Content + Template Designer (subagent): prisma/template-seed.json — 8 templates
- Independent QA (subagent): scripts/smoke.mjs + docs/10-qa-checklist.md
- Pehle ki planning team ke docs 01–08 istemal hue

## Kya bana hai
- Marketing: home, 4 service pages, templates + detail, pricing
  (bundle upar, phir alag plan, monthly/yearly), how-it-works, contact
  (inquiry DB me + honeypot), terms/privacy/refund drafts
- Auth: signup/login/logout, ADMIN self-register nahi hota, role guard,
  IDOR-safe ownership har client query me
- Checkout: single plan, bundle (ek order → saari included service
  chalu), paid template; setup fee logic, GST-inclusive total, test
  payment success/failure, idempotent confirm, invoice sirf PAID ke baad
  (GST split, bundle line + included services), renewal stacking,
  cancel-at-period-end (service aur bundle level), 15 din grace
- Builder: Website subscription gate, paid template gate server-side,
  6 zaroori jawab + taiyaar chips, structured JSON generation, desktop/
  phone preview, refine, subdomain publish (reserved/unique check),
  public site route, timer
- Domains: subdomain, buy request queue (test mode label), apna domain
  Manual/Namecheap/Cloudflare instructions + asli DNS TXT verification
- Client dashboard: Chalu hai/Chalu karo, GEO interest, WhatsApp wallet
  balance, bundle sambhalo, websites, progress, billing, settings
- Admin: overview, inquiries+status, orders, invoices, clients,
  delivery tasks (purchase par auto-bante hain), domain queue,
  plan/bundle/template keemat edit, audit log
- Seed: 3 bundle + 4 plan, 8 template, demo admin/client, sample
  order/invoice/task/inquiry, live demo site /site/demo-salon

## Test evidence
- `npm run build` pass (31 routes), `tsc --noEmit` pass
- `scripts/smoke.mjs`: 18/18 PASS
- `scripts/flow-test.mjs`: 29/29 PASS — signup → Badhat bundle checkout
  (₹8,998 = 6,999 + 1,999 setup) → payment → invoice → 3 service chalu →
  tasks → builder generate → publish → public site → paid template locked
  → domain queue → admin → client admin-blocked
- Ek bug mila aur fix hua: khaali content par builder preview crash
  (palette undefined) — ab content validity check hai

## Sachchai wali seema
- Payment/domain-buy/AI/WhatsApp test mode me hain, UI me label hai.
  Asli live ke liye owner ke accounts/KYC chahiye (README checklist).
- Local DB SQLite hai (Neon account abhi nahi); schema Postgres-ready hai.
- Prisma engine download is VM ke proxy par atka tha — engine curl se
  lakar local rakha, scripts me env var hai. Normal CI par zaroori nahi.
- Prices assumption hain (research-based), admin se badal sakte ho.
- Legal pages draft hain, CA/vakeel se final karna hai.
- GitHub push parent karega — repo taiyaar hai, secrets committed nahi
  (.env, dev.db, generated client gitignored).
