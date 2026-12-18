# 25 — Gap Audit: Current Live Build vs Corrected PDF Direction

Date: 18 Dec 2026 (night). Audit only — no code was changed, nothing deployed or pushed.
Benchmark for this audit = the corrected strategy PDF itself
(`~/workspace/your_files/AgentLuice_Strategy_Fixed.pdf`, 3 pages). Scorecard at the end.

## How this audit was done (evidence)

- Read the corrected PDF in full.
- Inspected current code in `~/workspace/agentluice-phase1` (HEAD `6c06577`):
  all routes under `src/app`, `prisma/schema.prisma`, `src/lib/*`, `src/components/*`,
  `scripts/*`, docs 09, 18, 21, 22.
- Fetched the live home page `https://agentluice.vercel.app` (crawl 18 Dec 17:35 UTC):
  it matches the current code — idea → consultant → brief, "No payment in Phase 1",
  "Not a website or ads tool", test-mode fallback notice.
- Inspected the retired PDF-based build read-only in git history:
  commit `5c2065f` (marketing + bundle/plan checkout + builder + client/admin dashboards,
  31 routes) and commit `af9b192` which retired it (2,296 lines deleted).
  No checkout, no destructive git operation was performed.

## The corrected PDF direction (summary)

1. Client visits marketing site (7–12 pages, common header/footer, separate from builder),
   selects a plan monthly/yearly: **Website, WhatsApp, Social Media, Ads**
   (GEO/AI appears in the dashboard sidebar example).
2. Every inquiry/order reaches **Platform A — Admin + team**: CRM/leads, orders, invoices;
   services and invoices are provided from here. (PDF allows a paid CRM for this.)
3. **Platform B — Client + team dashboard**: Step 1 domain setup for every plan
   (AgentLuice subdomain / buy a .com domain / own domain), Step 2 connect
   (manual DNS, Namecheap, Cloudflare), Step 3 purchased service shows **Active** in the
   sidebar, others show **Upgrade** (visible, not highlighted).
4. Website builder: template library first (basic included, paid premium Shopify-style
   templates with purchase + checkout), fixed prompt suggestions per template,
   generate/refine, connect domain, go live, ~9 minutes.
5. PDF gives **no prices**. It also says the domain step applies "whether the client buys
   a Website, WhatsApp, Ads, Social Media or another plan such as GEO … or comes with an idea."

## Headline verdict

- **Current live build matches ~15% of the PDF direction** (weighted, method below).
  On pure product surface (excluding reusable foundation) it is ~7%.
  This is not a quality judgement — the live build is a polished version of a
  *different* product (idea → AI consultant → business brief), and its own copy
  explicitly contradicts the PDF: "Not a website or ads tool", "Phase 1 takes no
  payment. Pricing has not been decided yet" (home page + terms).
- **~55–65% of the corrected build already exists somewhere** — part in the current
  codebase (foundation), part in the retired commit `5c2065f` (the actual PDF product).
  The remaining ~35–45% is integration, premium-English redesign of the retired
  screens, real payment/domain/AI wiring, and QA. Estimates, not measurements;
  reasoning in the reusability section.

## Gap table (screen / module by module)

| # | PDF requirement | Current live build | Retired build (`5c2065f`) | Gap |
|---|---|---|---|---|
| 1 | Marketing site 7–12 pages, common header/footer, separate from builder | 1 home page + `/privacy` + `/terms`. Header/footer exist (`src/components/ui.tsx`) but nav has no Services/Pricing/Templates/Contact; home sells the brief, not plans | 10 marketing pages: home, 4× `/services/[slug]`, `/templates`, `/templates/[slug]`, `/pricing`, `/how-it-works`, `/contact` + terms/privacy/refund | **Missing.** Structure recoverable from retired commit; copy/design must be redone premium English |
| 2 | Plans: Website/WhatsApp/Social/Ads, monthly + yearly presentation | None. FAQ says pricing undecided, no payment | `/pricing` with monthly/yearly toggle, 4 single plans + 3 bundles, GST-inclusive totals, exclusions stated | **Missing.** Prices in retired seed are assumptions (PDF has none) — owner decision needed |
| 3 | Plan selection + checkout + order → admin | None. No checkout route, no Order model | `/checkout` + `/checkout/[id]`: plan/bundle/paid-template orders, setup-fee logic, test payment success/failure, idempotent confirm, invoice only after PAID, renewal stacking, cancel-at-period-end, 15-day grace | **Missing in live; logic recoverable.** Payment was test-mode only — real Razorpay/KYC still to wire |
| 4 | Admin Platform A: CRM/leads, orders, invoices, service delivery | Admin exists but for the other product: Overview (activity + AI usage/cost), Users, Workspaces, AI Config, Support, Feedback, Audit Log. No leads/orders/invoices/tasks | `/admin` overview (clients, subs, orders, paid total, new inquiries, pending tasks, domain queue) + inquiries+status, orders, invoices, clients, delivery tasks (auto-created on purchase), domains, plan/template price edit, audit | **Wrong admin for PDF; right shell.** Current admin shell/nav/metrics/audit/support are reusable; CRM modules must come back from retired code. Neither version has lead pipeline stages, assignment, or notes — PDF's "paid CRM" option stays open |
| 5 | Client dashboard: domain Step 1 (subdomain / buy .com / own) + Step 2 connect (manual DNS, Namecheap, Cloudflare) | None. Dashboard = idea workspace list; no Domain model | `/dashboard/domains`: all 3 options; buy = request queue (test-mode label); own domain = real DNS TXT verification with Manual/Namecheap/Cloudflare instructions; subdomain via builder publish | **Missing in live; flow recoverable.** Caveats: buy-domain was a manual queue, not registrar API; verified own domain did not actually serve the site (no custom-domain routing/SSL) |
| 6 | Client sidebar: purchased = Active, others = Upgrade (incl. GEO/AI) | No sidebar, no service status. Dashboard layout is a bare auth guard | Service cards "Chalu hai / Chalu karo" + GEO interest tile + WhatsApp wallet; top tabs, not a sidebar | **Missing.** Retired logic (subscription state active/grace/expired in `src/lib/core.ts`) maps directly; sidebar UI is new work |
| 7 | Template library: categories, basic included, paid premium, preview, purchase + checkout | None (the word "template" in live code = brief generation templates) | `/templates` + detail, 8 templates (4 free, 4 paid ₹1,999–₹4,999), palette/layout preview, paid gate server-side, template checkout. Business-type label shown, but no category filter UI | **Missing in live; seed + flow recoverable.** Quality gap: 8 palette-swap templates are not yet "premium Shopify-style themes" — design investment needed |
| 8 | Builder: fixed prompt suggestions per template, generate/refine, publish to domain, ~9 min | None. Consultant chat is not a site builder | `/dashboard/builder` + `[id]`: template-first, 9 fixed chips per template + 6 required answers, generate → desktop/phone preview → refine → publish to subdomain, elapsed timer vs ~9-min target, public `/site/[subdomain]` | **Missing in live; flow recoverable.** Caveats: generator was deterministic template-fill labelled test-mode (no live AI), publish only to subdomain path, Hinglish UI copy |
| 9 | Auth, data isolation, design system, components, tests | **Strong and current**: bcrypt + hashed session tokens, rate limiting, password reset, role guard (ADMIN never self-registers), owner-scoped queries, purpose-bound admin access grant + audit, "consultant desk" design system (Fraunces + Inter, teal accent, `globals.css` tokens), UI kit (Button/Badge/Card/Table/Notice/Header/Footer), smoke 7/7 + flow 60/60 per doc 22 | Older auth (no reset/rate-limit), Hinglish "bahi-khata" design, smoke 18/18 + flow 29/29 at the time | **Reusable as-is (current).** This is the foundation the corrected build should stand on |
| 10 | Team access: Platform A = admin + team, Platform B = clients + team | Roles are only `CLIENT \| ADMIN` | Same, only `CLIENT \| ADMIN` | **Missing in both.** A TEAM role with scoped permissions is new work either way |
| 11 | Idea path ("or comes with an idea") | This is the entire live product: workspaces, consultant, memory facts with evidence labels, versioned brief, gated recommendations, export/print | Absent | **Exists, but its place in the PDF product is undecided** — options below |

## % match — method

Weighted by PDF emphasis (weights sum to 100):

| Area | Weight | Live score | Points |
|---|---|---|---|
| Marketing pages 7–12 + header/footer | 12 | 25% (home + legal + chrome, wrong offer) | 3.0 |
| Plans + monthly/yearly pricing | 10 | 0% | 0 |
| Checkout + order → admin | 12 | 0% | 0 |
| Admin CRM (leads/orders/invoices/delivery) | 14 | 20% (admin shell, users, support, audit) | 2.8 |
| Client dashboard (domain + Active/Upgrade) | 16 | 5% (authenticated dashboard shell only) | 0.8 |
| Template library + purchase | 12 | 0% | 0 |
| Builder (prompts/generate/refine/publish) | 14 | 0% | 0 |
| Foundation (auth/isolation/design/tests) | 10 | 85% | 8.5 |
| **Total** | **100** | | **≈15%** |

Excluding foundation, product-surface match is 6.6/90 ≈ **7%**.

## Reusable assets for the corrected build

### From the current live codebase (keep, build on top) — est. 30–35% of corrected build
- Auth hardening: `src/lib/auth.ts` (sessions, rate limit, reset, role guards),
  signup/login/forgot/reset screens.
- Design system: `src/app/globals.css` tokens, Fraunces + Inter, `src/components/ui.tsx`
  kit, `reveal.tsx`, header/footer chrome (nav links to be extended).
- Admin shell: `admin-nav.tsx`, overview metrics pattern (`src/lib/admin-metrics.ts`),
  users/support/feedback/audit screens, purpose-bound access grant + audit log.
- AI layer: `src/lib/ai.ts` (provider call, usage logging, caps), prompt/model config
  with versioning + rollback (`/admin/config`) — directly reusable for builder AI + GEO.
- Support tickets + feedback loop (client ↔ team) — fits Platform B.
- Test harness pattern: `scripts/smoke.mjs` + `scripts/flow-test.mjs` (HTTP + server
  actions, isolation/injection/gate checks), preview-seed + Vercel deploy pipeline.
- Consultant engine (`src/lib/consultant.ts`, workspace/brief models) — reusable
  depending on the idea-module decision below.

### From the retired commit `5c2065f` (recover and adapt, not drop-in) — est. 25–30%
- Schema models: Plan, Template, Order, Subscription, Invoice, TemplatePurchase,
  Inquiry, Domain, BuilderProject, ProjectVersion, DeliveryTask (+ AuditLog).
- Money logic: `src/lib/core.ts` (paise, GST split, subscription state/grace,
  reserved subdomains), checkout actions (idempotent pay, invoice-after-paid,
  renewal stacking, cancel-at-period-end).
- 8 templates in `prisma/template-seed.json` (salon, cafe, clinic, boutique, gym,
  coaching, spa, restaurant; 9 fixed chips each) + seed plans/bundles.
- Builder flow + generator skeleton (`src/lib/generator.ts`), domain flow with real
  DNS TXT verification, admin CRM screens, client service cards, GEO interest tile.
- Its flow test (29 checks: bundle checkout → invoice → services active → tasks →
  builder → publish → paid-template gate → domain queue → admin) as a test blueprint.
- **Adaptation cost is real**: Hinglish copy throughout (premium English rewrite),
  old design tokens, auth/schema drift vs current hardening, deterministic
  generator instead of live AI, test-mode payment/domain-buy. Recover the logic,
  rebuild the surfaces in the current design system.

### Genuinely new work — est. 35–45%
Integration of the two halves into one schema/app; sidebar Active/Upgrade UI;
category filtering + premium template designs; real Razorpay + webhook fulfilment;
registrar API for buy-domain; custom-domain serving + wildcard SSL; live AI site
generation behind the fixed prompts; TEAM role/permissions; lead pipeline depth
(or paid-CRM integration per PDF option); pricing decision + legal finalisation;
Postgres/RLS/backups before real customer data (already flagged No-Go in doc 22);
full QA + live verification.

**Reusable total: ~55–65% exists somewhere; ~35–45% is new/integration.**
Current live code alone covers roughly a third of the corrected build — almost
all of it foundation, almost none of it PDF product surface.

## Idea/brief consultant — options (no decision imposed)

The PDF mentions the idea path once ("or comes with an idea"), so keeping it is
compatible with the PDF; where it sits is an owner decision.

| Option | What it means | Pros | Cons |
|---|---|---|---|
| A. Entry / onboarding front door | Free "start with your idea" on marketing site → brief → recommended plan (Website/WhatsApp/…) → checkout | Differentiator vs Boost360-type sellers; brief data pre-fills builder answers + CRM lead context; reuses live product as-is | Longer funnel before payment; AI cost on free users (caps exist); message must not confuse plan buyers |
| B. Module inside client dashboard | Sidebar item (e.g. "Business Brief") alongside Website/WhatsApp/GEO/Ads/Social, Active for all or as an add-on | Fits PDF sidebar pattern exactly; value for existing clients (growth planning); no marketing-site confusion | Only paying clients see it — loses lead-gen value; sidebar grows to 6 items |
| C. Separate standalone product | Keep live site as its own product/landing, link both ways | Zero interference with PDF build; preserves current positioning and tests | Two products to maintain/market; split focus and AI cost; brand story gets complicated |
| D. Retire / hide | Remove from UI, keep code + data in repo | Fastest, cleanest PDF build; no AI cost | Throws away the most polished, tested part of the current build; PDF's "comes with an idea" path unserved |

## Decisions the corrected build needs from the owner

1. **Prices** — PDF has none. Retired assumptions: Website ₹999, WhatsApp ₹1,499,
   Social ₹4,999, Ads ₹5,999/month; yearly 10x/11x; setup ₹1,999 monthly-only;
   bundles Shuruaat ₹1,999 / Badhat ₹6,999 / Poora ₹11,999. Keep, change, or drop bundles
   (bundles are not in the PDF)?
2. **GEO/AI** — sell as a plan, or interest-only tile like the retired build?
3. **Idea consultant** — option A/B/C/D above.
4. **Admin CRM** — build in-house (recover retired screens) or paid CRM as PDF allows?
5. **Real-money wiring** — Razorpay KYC, registrar account, live AI key, own domain +
   wildcard SSL, Postgres: which are ready, which stay labelled test-mode for now?
6. **Template bar** — are the 8 recovered templates acceptable at launch, or is
   premium Shopify-grade design a launch requirement (bigger design effort)?

## Benchmark scorecard (benchmark = corrected PDF)

| Dimension | Live build vs PDF | Score |
|---|---|---|
| Offer clarity (plans/pricing) | Absent; copy says opposite | 0/10 |
| Marketing site completeness | 3 of 7–12 pages, wrong offer | 2/10 |
| Checkout/order flow | Absent | 0/10 |
| Admin CRM | Wrong modules, strong shell | 2/10 |
| Client dashboard (domain/Active-Upgrade) | Absent | 0/10 |
| Template library + builder | Absent | 0/10 |
| Foundation (auth/design/tests/deploy) | Premium, tested, live | 8/10 |
| **Overall match to PDF direction** | | **≈15% (≈1.5/10)** |
| **Reusable for corrected build** | Current foundation + retired product logic | **≈55–65%** |

Next step to close the gap (for the parent/owner to approve, not done here):
decide the six items above, then merge retired product logic onto the current
foundation in the premium English design system, slice by slice with tests.
