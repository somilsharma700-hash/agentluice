# AgentLuice Phase 1 — Architecture, Loopholes & QA Spec

**Date:** 18 Dec 2026 · **Source:** `workspace/user/files/AgentLuice_Strategy__1_.pdf.pdf` (3 pages)
**Role:** Lead Architect + QA review, written BEFORE coding. Every gap in the PDF gets a locked default below so developers never guess or stall. Defaults marked **ASSUMPTION** are editable in one seed/config file, never hard-coded in pages.

## 0. Honest verdict first

- The PDF is a strategy sketch, not a build spec: no prices, no plan inclusions, no auth/payment/refund/renewal rules, no definition of "AI generation", no domain-registrar or WhatsApp/Ads delivery mechanics.
- A complete working product **today** is feasible as one full-stack app where every flow works end-to-end in **test mode** (mock payment, mock domain purchase, deterministic builder engine with an AI-key adapter slot, service-delivery task queue for WhatsApp/Social/Ads).
- It is **not** honest to claim production-ready real payments, real domain registration, real WhatsApp sending or real ad delivery today: those need the owner's KYC/accounts/keys (Razorpay, registrar, Meta/WhatsApp Business, Cloudflare). The build must show "Test mode" badges wherever a mock is used, and flipping to production must be an env-key change, not a rewrite.
- GEO/AI appears in the PDF only as an example ("another plan such as GEO") and an inactive sidebar row. **Locked:** show GEO/AI as a visible "Coming soon / Register interest" card in the client dashboard; it is NOT sellable in Phase 1. Selling an undefined service is loophole #1 avoided.

## 1. Locked scope

### In scope (Phase 1, only this)
1. Marketing site, 10 pages (PDF says 7–12), common header/footer.
2. Four plans — Website, WhatsApp, Social Media, Ads — monthly/yearly billing.
3. Inquiry + order flow; every inquiry/order lands in the admin dashboard.
4. AI website builder: pick template → fixed prompt suggestions per template → generate → preview/refine → publish; ~9-minute target measured and shown honestly.
5. Template library: free (included) + paid premium templates with purchase/checkout.
6. Client dashboard: domain setup (free subdomain / buy domain / connect own domain), services Active vs Upgrade.
7. Admin/team platform: CRM/leads, orders, service delivery tasks, invoices.
8. Auth, roles, seed data, demo accounts, test-mode adapters (Section 9).

### Explicitly OUT of scope (do not build, do not promise in UI copy)
- AI voice calling agents, inventory/e-commerce OS, copilot, repeat-order automation, lead auto-calling.
- Real payment capture, real domain registration, real DNS changes, real WhatsApp message sending, real Meta/Google ad creation, real social posting — adapters + queues only (Section 9).
- Native mobile apps, multi-language UI (builder output can be Hindi/English content; app UI is English with Hinglish-friendly copy), GST e-invoicing/IRN, accounting integrations.

## 2. Stack decision (ONE stack, for today, in this VM)

VM verified: Node v24.22.1, npm 10.9.4, Python 3.12.3. Build a single deployable monolith — no microservices, no separate API server, no Docker dependency for today.

| Layer | Choice | Why this, today |
|---|---|---|
| Framework | **Next.js (App Router) + TypeScript** | Marketing pages (SSG/SEO), dashboards, API routes and generated client sites in one codebase/process; one `npm run build` to verify |
| Styling | **Tailwind CSS v4** + CSS variables for brand tokens | Fast, consistent, no generic component-library look; custom design tokens avoid "AI-generated template" feel |
| Components | Hand-built components + **lucide-react** icons; **framer-motion** only for marketing micro-animation | PDF/owner explicitly reject generic AI look; no shadcn-default styling left untouched |
| Database | **SQLite via Prisma ORM** (`prisma`, `@prisma/client`) | Zero setup in VM, file DB survives restarts, schema is the contract; swap `DATABASE_URL` to Postgres later with same schema |
| Auth | **Auth.js (next-auth) credentials provider** + **bcryptjs** password hashing, JWT session with role claim | Email/password today; Google OAuth is a later env-key add, not a rewrite |
| Validation | **zod** on every API input + **react-hook-form** + `@hookform/resolvers` on forms | One schema shared client/server; kills most edge-case bugs at the boundary |
| Payments | Adapter interface; **razorpay** SDK wired behind `PAYMENTS_MODE=test\|live` | Test checkout works today; live needs owner KYC + keys |
| Email | Adapter interface; **resend** SDK behind env key, console-log fallback | Notifications never block a flow when no key exists |
| Dates/money | **date-fns**; money stored as integer paise everywhere | No float rupees, no timezone bugs (store UTC, display Asia/Kolkata) |
| IDs | `cuid()` via Prisma defaults | No guessable sequential IDs in URLs (IDOR defence) |
| Testing | **vitest** for state-machine/adapter unit tests; manual acceptance script (Section 11) | State transitions are where money bugs hide |

**Rejected for today:** separate Express API + React SPA (double auth/CORS work), Firebase/Supabase (external account dependency, owner has none set up), WordPress/WooCommerce (builder + dashboards don't fit), paid CRM embed (PDF floats it; building the CRM inside keeps data ownership and avoids another subscription — the admin platform IS the CRM).

### Folder structure
```
agentluice-phase1/
  docs/                      # this spec + build log
  prisma/schema.prisma       # single source of truth for data model
  prisma/seed.ts             # plans, templates, demo users, sample leads/orders
  src/app/(marketing)/       # 10 public pages, shared header/footer
  src/app/(auth)/            # login, signup, forgot-password (test-mode reset)
  src/app/dashboard/         # client dashboard + builder + domain setup
  src/app/admin/             # admin/team CRM, orders, tasks, invoices
  src/app/s/[slug]/          # published generated client sites (subdomain simulation)
  src/app/api/               # route handlers: auth, orders, payments, builder, domains, admin
  src/lib/adapters/          # payments.ts, registrar.ts, ai.ts, email.ts, whatsapp.ts, ads.ts
  src/lib/state-machines.ts  # allowed transitions, single place, unit-tested
  src/lib/pricing.ts         # reads seed/config prices; GST + totals math
  src/components/            # ui/, marketing/, dashboard/, admin/, builder/
  src/templates/             # template definitions: sections, fixed prompts, theme tokens
  .env.example               # every placeholder, documented, no real secrets
```

## 3. Seed pricing (ASSUMPTION — PDF gives no prices)

All prices live in `prisma/seed.ts` + admin-editable plan records. Yearly = 10× monthly ("2 months free"), stated on the pricing page. GST 18% shown as a separate line at checkout and on invoices; prices displayed ex-GST with "+ GST" label. **Owner must confirm before taking real money.**

| Plan | Monthly | Yearly | Phase-1 deliverable definition (what client actually gets) |
|---|---|---|---|
| Website | ₹999 | ₹9,990 | Builder access, free templates, free subdomain, publish 1 site, basic edits |
| WhatsApp | ₹1,499 | ₹14,990 | WhatsApp Business setup assistance + broadcast/campaign service via team task queue; **Meta conversation charges extra, billed at actuals** — stated at checkout |
| Social Media | ₹4,999 | ₹49,990 | 12 posts/month design+caption service via team task queue, 2 platforms; client approves before posting |
| Ads | ₹3,999 | ₹39,990 | Campaign setup + management service via team task queue; **ad spend is client's, paid to Meta/Google directly, never included** — stated at checkout |

- Paid templates: one-time ₹1,999 / ₹2,999 / ₹4,999 by tier (ASSUMPTION), licence = use on 1 site, non-transferable, stated before purchase.
- Domain (.com): test-mode price ₹899/year (ASSUMPTION); real price comes from registrar API later and must be re-confirmed at checkout before capture.
- No hidden renewal jump: renewal price = same plan price unless admin edits plan; price change applies only to new orders, existing subscriptions keep their locked price (store `pricePaise` snapshot on subscription).

## 4. Roles & permissions

| Capability | Visitor | Client | Team member | Admin |
|---|---|---|---|---|
| Browse marketing, templates, pricing | ✅ | ✅ | ✅ | ✅ |
| Submit inquiry | ✅ | ✅ | — | — |
| Buy plan/template/domain | signup first | ✅ own only | — | — |
| Builder, publish site, domain setup | — | ✅ own only | view if assigned | ✅ all |
| See own orders/invoices/services | — | ✅ | — | ✅ all |
| CRM leads: view/assign/update | — | — | ✅ | ✅ |
| Orders: fulfil, create delivery tasks | — | — | ✅ assigned | ✅ |
| Issue/void invoice, mark paid (offline) | — | — | — | ✅ |
| Edit plans/prices/templates | — | — | — | ✅ |
| Manage team accounts, view audit log | — | — | — | ✅ |

Rules: every dashboard/admin API checks session role **and** ownership (`clientId` from session, never from request body). Team cannot see payment secrets or edit prices. Admin actions write to `AuditLog`. Demo accounts seeded: `admin@agentluice.test`, `team@agentluice.test`, `client@agentluice.test` (passwords in README, test only, forced-change note for production).

## 5. User journeys (locked)

**J1 Visitor → inquiry:** Landing → service page → "Talk to us"/inquiry form (name, phone/WhatsApp, business, service interested, message) → saved as Lead `NEW` → admin/team notified (email adapter or console) → thank-you state with expected response time copy. Spam guard: honeypot field + rate limit per IP/phone; duplicate inquiry from same phone within 24h merges into existing lead with a note, not a second lead.

**J2 Visitor → buy plan:** Pricing → choose plan + monthly/yearly → signup/login (account created BEFORE payment so a failed payment never orphans money; cart intent preserved across signup via return URL) → checkout summary (plan, period, GST line, total, what's included/excluded, ad-spend/Meta-charges warning where relevant) → test payment → success: Order `PAID`, Subscription `ACTIVE`, Invoice issued, redirect to dashboard with next-step checklist. Failure: Order stays `PAYMENT_FAILED`, service NOT activated, retry button reuses same order (no duplicate orders on double-click — idempotency key per checkout attempt).

**J3 Client → website in ~9 minutes:** Dashboard → Website Builder (Active) → template library (free usable, paid shows price + Buy) → pick template → fixed prompt suggestions for THAT template (business name, category, tagline, services list, phone/WhatsApp, address, colours, tone) with sensible prefilled examples → Generate (progress steps shown; timer displayed honestly, target ~9 min is a target, not a guarantee in copy) → preview (desktop/mobile toggle) → refine (edit text fields, swap colour theme, regenerate section) → Publish → live at `/s/<slug>` today, `slug.agentluice.com` when real DNS exists. Draft auto-saves; leaving mid-way resumes. One active published site per Website subscription in Phase 1 (ASSUMPTION, stated in UI).

**J4 Client → domain (3 options, skippable):** PDF makes domain "Step 1" for every buyer — loophole: a WhatsApp-only buyer has no site to attach a domain to. **Locked:** domain setup is required only to publish a website; other services activate without it; dashboard shows it as a checklist item, never a blocker.
- *Free subdomain:* choose slug → validated (lowercase, hyphens, 3–30 chars, reserved words blocked: admin, www, api, app, mail, agentluice…) → uniqueness check → reserved instantly.
- *Buy domain:* search → test-mode availability + price (deterministic mock, labelled Test mode) → add to order → payment → domain record `REGISTERED_TEST` with expiry +1 year. Real registration later via registrar adapter; UI copy must not claim a real domain was registered in test mode.
- *Connect own domain:* enter domain → show exact DNS records to add (A/CNAME + TXT verification token) with copy buttons and Namecheap/Cloudflare/manual instructions (PDF names these three) → "Verify" runs a real DNS lookup (`node:dns`) for the TXT record → `PENDING_DNS` until found, `VERIFIED` after; honest "DNS can take up to 24h" copy; re-check button, no fake success.

**J5 Client → upgrade:** Dashboard sidebar shows all services; purchased = Active (opens service), not purchased = Upgrade button → same checkout as J2 → on payment that service flips Active. GEO/AI card = "Register interest" → creates Lead, no payment. Downgrade/cancel: client can request cancellation (creates admin task + sets `CANCEL_AT_PERIOD_END`); no instant mid-period downgrade/refund automation in Phase 1 (policy page states terms).

**J6 Admin/team fulfilment:** New lead/order appears in admin → assign to team member → for WhatsApp/Social/Ads, payment auto-creates a Delivery Task with checklist (e.g. Ads: collect ad account access → creative approval → campaign live → report) → team updates task status + notes → client sees status in dashboard (no black box) → admin issues invoice (auto-generated on payment; manual invoice for offline payments) → invoice PDF/print view with GST breakup.

**J7 Renewal/expiry:** Subscription has `currentPeriodEnd`; dashboard banner at 7/3/1 days before expiry; no auto-charge in Phase 1 (no stored cards — honest manual renewal): Renew button → checkout → period extends from old end date if renewed early (no lost days). Expired: service `EXPIRED`, builder site stays published for 15-day grace with banner, then unpublished (data retained 90 days, stated in terms). Template purchases never expire.

## 6. Page / route list

**Marketing (10):** `/` home · `/services` overview · `/services/website` · `/services/whatsapp` · `/services/social-media` · `/services/ads` · `/templates` (public gallery, free/paid badges) · `/pricing` (monthly/yearly toggle) · `/about` · `/contact` (inquiry form) — plus legal: `/terms`, `/privacy`, `/refund-policy` (required before real payments; Phase-1 drafts marked as such). Common header (logo, Services, Templates, Pricing, About, Contact, Login, Get started) + footer (services, company, legal, contact, "Test mode" note while applicable).

**Auth:** `/login`, `/signup`, `/forgot-password` (test-mode: reset link logged/shown only in test mode; real email via adapter later).
**Client:** `/dashboard` (checklist + service cards Active/Upgrade) · `/dashboard/builder` (library) · `/dashboard/builder/[projectId]` (prompts → generate → preview/refine) · `/dashboard/domain` (3 options + DNS instructions + verify) · `/dashboard/services/[service]` (status + delivery progress) · `/dashboard/orders` · `/dashboard/invoices` · `/dashboard/settings` (profile, business details, change password).
**Admin:** `/admin` (KPIs: leads, orders, revenue test-mode, expiring soon) · `/admin/leads` (CRM pipeline) · `/admin/orders` · `/admin/tasks` (delivery queue) · `/admin/clients` · `/admin/invoices` · `/admin/plans` (price editing) · `/admin/templates` · `/admin/team` · `/admin/audit`.
**Public generated sites:** `/s/[slug]` renders the client's published site (simulates `slug.agentluice.com`; wildcard subdomain routing is a deployment/DNS step, documented, not faked).
**API:** `/api/auth/*`, `/api/inquiries`, `/api/orders`, `/api/payments/test-confirm` (+ `/api/payments/webhook` stub with signature check slot), `/api/subscriptions`, `/api/templates/purchase`, `/api/builder/projects`, `/api/builder/generate`, `/api/domains/check`, `/api/domains/connect`, `/api/domains/verify`, `/api/admin/*`. Every handler: zod validation, role+ownership check, consistent error shape `{error:{code,message}}`.

## 7. Data model (Prisma entities)

`User(id, name, email unique, passwordHash, role CLIENT|TEAM|ADMIN, phone, businessName, createdAt)` · `Plan(id, service WEBSITE|WHATSAPP|SOCIAL|ADS, name, monthlyPaise, yearlyPaise, inclusions[], exclusions[], isActive)` · `Order(id, clientId, items Json snapshot, subtotalPaise, gstPaise, totalPaise, status, idempotencyKey unique, createdAt)` · `Payment(id, orderId, provider, providerRef, amountPaise, status, rawPayload Json)` · `Subscription(id, clientId, planId, service, status, pricePaise snapshot, period MONTHLY|YEARLY, currentPeriodStart/End, cancelAtPeriodEnd)` · `Invoice(id, number unique sequential per FY, clientId, orderId, lines Json, gstPaise, totalPaise, status, issuedAt)` · `Lead(id, name, phone, business, serviceInterest, message, source, status, assignedToId, notes[])` · `DeliveryTask(id, subscriptionId, title, checklist Json, status, assignedToId, clientVisibleNote)` · `Template(id, slug, name, category, tier FREE|PAID, pricePaise, themeTokens Json, sections Json, promptSuggestions Json, previewImage)` · `TemplatePurchase(id, clientId, templateId, orderId, licenceSiteId)` · `SiteProject(id, clientId, templateId, answers Json, generatedContent Json, status, slug, publishedAt, generationStartedAt/FinishedAt)` · `Domain(id, clientId, type SUBDOMAIN|PURCHASED|CONNECTED, name unique, status, verificationToken, expiresAt)` · `AuditLog(id, actorId, action, entity, entityId, meta Json, createdAt)`.

Money = integer paise. Order items snapshot name+price at purchase (later price edits never rewrite history). Soft-delete only (`deletedAt`) for clients/sites; hard delete is an admin-only, audit-logged, post-Phase-1 feature.

## 8. State machines (enforced in `src/lib/state-machines.ts`, unit-tested)

- **Order:** `CREATED → PAYMENT_PENDING → PAID | PAYMENT_FAILED | CANCELLED`; `PAYMENT_FAILED → PAYMENT_PENDING` (retry, same order); `PAID → REFUNDED` (admin only, manual). No `PAID → CREATED`, no double-pay on a `PAID` order.
- **Payment:** `INITIATED → SUCCESS | FAILED`; webhook/test-confirm is idempotent — replaying the same `providerRef` changes nothing.
- **Subscription/Service:** `PENDING_PAYMENT → ACTIVE → EXPIRING_SOON (derived, ≤7 days) → EXPIRED | CANCELLED`; `ACTIVE → CANCEL_AT_PERIOD_END → CANCELLED`; renewal `EXPIRED → ACTIVE` (new period) allowed within data-retention window.
- **Domain:** subdomain `RESERVED → ACTIVE`; purchased `SEARCHED → PAYMENT_PENDING → REGISTERED_TEST` (later `REGISTERED`); connected `PENDING_DNS → VERIFIED → ACTIVE`, `PENDING_DNS → FAILED` after re-checks with reason shown.
- **Template purchase:** `UNOWNED → PAYMENT_PENDING → OWNED`; owned paid template usable in builder immediately; refund (admin) → `REVOKED` and site using it flagged, not silently broken.
- **Builder project:** `DRAFT → GENERATING → GENERATED → PUBLISHED`; `GENERATING → FAILED` (retry keeps answers); edits after publish → `PUBLISHED` with `hasUnpublishedChanges`; unpublish → `GENERATED`.
- **Lead:** `NEW → CONTACTED → QUALIFIED → CONVERTED | LOST` (lost requires reason). **Invoice:** `DRAFT → ISSUED → PAID | VOID`. **Delivery task:** `TODO → IN_PROGRESS → WAITING_ON_CLIENT → DONE`.

## 9. External dependencies — honest test-mode design

| Capability | Real requirement (owner must provide) | Phase-1 today behaviour | Switch to live |
|---|---|---|---|
| Payments | Razorpay account + KYC + keys + webhook secret | Mock checkout page (clearly badged "Test payment — no real money"), success/failure simulation, full order/invoice/subscription flow | `PAYMENTS_MODE=live` + keys; webhook signature verification already stubbed |
| Domain purchase | Registrar reseller account (e.g. Namecheap/Cloudflare/ResellerClub) + balance | Deterministic availability mock (some names taken), test price, `REGISTERED_TEST` status, copy says test mode | Registrar adapter implementation + real price re-confirm at checkout |
| Own-domain DNS | Client controls their DNS; wildcard DNS + SSL for subdomains | Real TXT lookup via `node:dns`; exact records + Namecheap/Cloudflare/manual steps shown | Deployment step: wildcard `*.agentluice.com` + TLS; `/s/[slug]` already proves rendering |
| AI generation | LLM API key + per-generation budget | Deterministic template engine: fixed prompts + answers → real, editable site content (copy assembled from answers, category-aware sections); if `AI_API_KEY` present, adapter enriches copy; UI labels mode honestly, never claims "AI" when engine-only | Add key + rate limits + cost cap per client |
| WhatsApp delivery | Meta WhatsApp Business account, number, template approvals | Service activation creates delivery task + client checklist (number, catalogue, opt-in list); no messages sent, none claimed | WhatsApp Cloud API adapter behind same task UI |
| Social/Ads delivery | Client's Meta/Google ad accounts + access grants; ad spend from client | Delivery task queue with approval steps; client sees progress; no posting/ad creation claimed | Meta/Google APIs later; access-ownership policy already in terms |
| Email | Resend/SMTP key + verified domain | Console-log adapter; in-app notifications list so nothing is silently lost | Add key |

`.env.example` lists: `DATABASE_URL`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `PAYMENTS_MODE`, `RAZORPAY_KEY_ID/SECRET/WEBHOOK_SECRET`, `REGISTRAR_MODE/API_KEY`, `AI_API_KEY/AI_MODEL`, `RESEND_API_KEY`, `SUPPORT_EMAIL`, `SUPPORT_WHATSAPP`. No real secret ever committed; test-mode badges driven by these flags so the UI can never accidentally claim live.

## 10. Loophole register (gap → risk → locked fix)

1. **No prices/inclusions in PDF** → selling undefined services, disputes. → Seed pricing + inclusions/exclusions per plan (Sec. 3), admin-editable, snapshot on order.
2. **GEO/AI undefined but in sidebar** → charging for vapour. → Interest-capture card only, not sellable.
3. **Domain forced as Step 1 for all buyers** → WhatsApp-only client blocked. → Domain only gates website publishing (J4).
4. **Auth timing unspecified** → guest payment orphans, duplicate accounts. → Signup before payment, intent preserved, email unique, login merges intent.
5. **Payment failure/double-click/webhook replay** → double charge or paid-but-inactive. → Idempotency keys, order reuse on retry, idempotent confirm, activation only on `PAID` transition, unit tests.
6. **GST/tax absent** → wrong invoices, compliance risk. → 18% GST line everywhere, invoice numbering per FY, "draft legal pages" flagged until owner/CA confirms GSTIN etc.
7. **Ad spend / Meta charges not mentioned** → client expects ads "included". → Explicit exclusion copy at pricing, checkout and invoice notes.
8. **Account ownership (domain, ad account, WhatsApp number)** → lock-in complaints (the exact Boost360 fault found in prior research). → Terms + UI: domain/ad accounts in client's name; AgentLuice gets access, not ownership. This is a selling point, state it.
9. **"9 minutes" as promise** → false-advertising risk when AI/DNS is slow. → Copy: "target ~9 minutes"; UI shows real elapsed timer; generation budget + timeout + retry with answers preserved.
10. **Fixed prompt suggestions undefined** → builder becomes free-text chaos or generic output. → Per-template prompt schema in `src/templates/` (fields, examples, validation, Hindi/English content allowed); generation is template-bound as PDF requires.
11. **Paid template licence/refund undefined** → sharing disputes, broken sites on refund. → 1-site licence stated pre-purchase; refund revokes + flags site, admin-mediated.
12. **Subdomain abuse/collision** → reserved-word squatting, brand impersonation. → Reserved list, slug validation, uniqueness, admin takedown (unpublish + audit).
13. **Own-domain verification fake-success risk** → site "connected" but unreachable. → Real TXT DNS lookup, `PENDING_DNS` honesty, propagation copy, re-check.
14. **Multiple businesses/services per client** → data model dead-end. → Client can hold many subscriptions; Phase 1 = 1 published site per Website subscription (stated), model allows more later.
15. **Renewal/cancel/refund policy absent** → churn disputes, silent expiry. → Manual renewal, 7/3/1-day banners, grace period, cancel-at-period-end, refund policy page (ASSUMPTION draft: 7-day refund on unused services, templates non-refundable after use — owner to confirm).
16. **Admin CRM = "paid CRM can be used"** → extra cost, data split. → Built-in CRM (leads/orders/tasks/invoices) in same DB; export CSV for leads/orders so owner is never locked in.
17. **Delivery black box for WhatsApp/Social/Ads** → client pays, sees nothing. → Delivery tasks with client-visible status + notes (J6).
18. **Security: IDOR, role escalation, upload abuse** → client sees another's invoices/site. → Ownership checks from session, cuid IDs, zod everywhere, no file uploads in Phase 1 except logo/image URLs or size/type-checked uploads to local folder (decide: URL-only today, uploads later with storage).
19. **Spam inquiries / abuse** → CRM flooded. → Honeypot, rate limit, 24h duplicate-merge.
20. **Content liability for generated sites** → client publishes false claims. → Terms place content responsibility on client; admin unpublish power; builder prompts avoid superlative claims by default.
21. **Notifications** → team misses orders. → In-app notification list + email adapter; admin dashboard "new since last login" counts.
22. **Backup/data loss** → SQLite file is the business. → README backup command + daily copy script slot; Postgres migration path documented.
23. **Generic AI look (owner's explicit reject)** → product feels fake. → Custom brand tokens, real copy about Jaipur/local businesses, template previews as designed mock sections (not stock-photo soup), no lorem ipsum anywhere, empty states designed.
24. **SEO/analytics for marketing + generated sites** → invisible product. → Metadata per page, sitemap, semantic HTML; generated sites get title/meta from answers; analytics = env-key slot (Plausible/GA), off by default.

## 11. Acceptance checklist (testable — all must pass today)

**Marketing:** ☐ 10 pages + 3 legal render, common header/footer, mobile responsive ☐ pricing toggle monthly/yearly updates all 4 plans + GST note ☐ template gallery shows free/paid badges + prices ☐ inquiry form creates Lead visible in admin; duplicate phone merges.
**Auth:** ☐ signup/login/logout; wrong password rejected; client cannot open `/admin` (redirect); team cannot edit prices; client A cannot fetch client B's order/invoice/site by ID (403/404).
**Commerce:** ☐ buy each plan monthly + yearly in test mode → order PAID, subscription ACTIVE, invoice issued with correct GST math (paise-exact) ☐ simulated payment failure → service inactive, retry succeeds on same order, no duplicate ☐ double-submit checkout → one order ☐ upgrade from dashboard flips service to Active ☐ GEO card creates lead, takes no payment ☐ paid template purchase → usable in builder; unpaid paid-template blocked with buy prompt.
**Builder:** ☐ pick free template → fixed prompts shown → generate → preview desktop/mobile → edit text/colour → publish → `/s/[slug]` publicly renders with client content ☐ draft resumes after logout/login ☐ generation failure path keeps answers + retry works ☐ elapsed-time display present; no "guaranteed 9 minutes" copy anywhere.
**Domain:** ☐ subdomain slug validation + reserved words + duplicate rejection ☐ buy-domain test flow labelled test mode, expiry shown ☐ connect-domain shows exact DNS records; verify fails honestly for a domain without TXT, succeeds logic unit-tested with mock resolver.
**Admin:** ☐ lead pipeline move + assign + lost-reason required ☐ order list + detail; manual invoice issue/void; mark offline paid ☐ delivery task auto-created on WhatsApp/Social/Ads purchase; client sees status change ☐ plan price edit affects new orders only, old subscription price unchanged ☐ audit log records admin actions ☐ CSV export leads/orders.
**Honesty/UI:** ☐ every mock surface badged Test mode ☐ no lorem ipsum, no fake testimonials/stats/client logos ☐ empty states + loading + error states on every list/form ☐ `npm run build` passes; seed runs from clean DB; README has run + demo-login + backup instructions.

## 12. Build order by developer role (today)

1. **Lead Architect/QA (this spec):** schema, state machines, seed pricing, acceptance tests; reviews each merge against Sec. 11; owns honesty badges.
2. **Backend dev:** Prisma schema + seed, auth/roles, orders/payments/invoices/subscriptions APIs, adapters (payment/registrar/email/AI), admin APIs, CSV export. *First, because frontend contracts depend on it.*
3. **Frontend dev (marketing):** design tokens, header/footer, 10 pages + legal, pricing toggle, template gallery, inquiry form. Parallel with backend using seed data shapes from schema.
4. **Builder dev:** template definitions (≥6 templates: salon/spa, restaurant/café, clinic, coaching, retail/shop, services — Jaipur-local-business relevant), fixed prompt schemas, generation engine, preview/refine/publish, `/s/[slug]` renderer.
5. **Dashboard/Admin dev:** client dashboard + domain flows, admin CRM/orders/tasks/invoices/plans/team/audit.
6. **Integration + QA (all):** end-to-end J1–J7 walkthrough on seeded demo accounts, acceptance checklist, build fix, README + `.env.example`, build log with screenshots/notes for owner.

Dependency rule: schema + state machines freeze first; nobody invents a status string outside `state-machines.ts`; prices only from seed/plan records; copy claims checked against Sec. 9 before shipping.

## 13. Risks & owner decisions (defaults locked, confirm before real money)

- **Prices/GST/refund policy are assumptions** — owner confirms; changing them is a seed/admin edit, not code.
- **Brand assets absent** (logo, colours, support email/WhatsApp, legal entity name/GSTIN) — placeholder brand system built today; swap tokens + footer details when provided.
- **Live money/domains/WhatsApp/ads** blocked on owner accounts+KYC (Sec. 9) — timeline is owner's, not code's.
- **AI quality/cost** — engine-only mode is deterministic and free today; LLM enrichment needs key + monthly cap decision.
- **Hosting/deployment** — today runs in this VM (`npm run build && npm start`); production domain, wildcard DNS, SSL and Postgres are a defined follow-up, not silently assumed done.
