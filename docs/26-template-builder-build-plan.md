# 26 — Louis Agent: Template Builder Architecture + Phased Build Plan

**Status:** Planning only. No code, deploy, or push authorised by this document.
**Source of truth:** `~/workspace/your_files/AgentLuice_Strategy_Fixed.pdf` (corrected direction)
**Rules:** `~/workspace/your_files/agent-louis-quality-gates.md` (Gates 0–7 + Benchmark Gate B)
**Current code:** `~/workspace/agentluice-phase1` — Next.js 16 + TypeScript, Prisma/SQLite preview, premium design system, auth, admin, flow tests reported 60/60. Existing models: User, Session, Workspace, Message, MemoryFact, Brief/BriefVersion, Recommendation, AiCallLog, PromptConfig, SupportTicket, AuditLog, AdminAccessGrant, etc. **No builder, template, domain, plan, order, or invoice models exist yet.**
**Hard constraints carried into every phase:**
- Approval budget **0 or 1 batch** per phase (Gate 2). Per-file/per-action cards = redesign.
- **Test-mode labelling** on screen + in reports until: Razorpay KYC live, registrar account live, real AI key live. No fake success presented as real.
- **No fake claims/prices/ratings.** PDF gives no prices — therefore this plan invents none. All price fields are admin-configured; UI shows "Price to be confirmed" / test-mode until owner sets real prices.
- **Real customer data No-Go** until PostgreSQL + Row-Level Security (RLS) + backups verified (Gate 5/6). SQLite preview = demo data only.
- Benchmark scorecard per phase (Gate B). No scorecard = generic = gate fail.
- Stop rules: same failure twice → stop + diagnose + report; cost over cap → stop; scope change → update brief/plan first; gate fail → report incomplete honestly.

---

## 0. Product shape (from PDF, deconstructed)

| # | PDF requirement | System piece |
|---|---|---|
| 1 | Marketing site 7–12 pages, common header/footer | Public site (reuse design system) |
| 2 | Plans: Website, WhatsApp, Social Media, Ads (+ GEO/AI in sidebar example), monthly/yearly | Plan catalogue + entitlements |
| 3 | Inquiry/order → admin dashboard; team delivers, raises invoices | Platform A: admin + team CRM / leads / orders / invoices |
| 4 | Client dashboard; domain first (subdomain / buy .com / own), connect via manual DNS / Namecheap / Cloudflare | Platform B: client dashboard + domain service |
| 5 | Sidebar: purchased = **Active**, others visible, not highlighted, **Upgrade** on click | Entitlement-driven sidebar |
| 6 | AI web builder: choose template → fixed prompt suggestions per template → generate/refine → connect domain → go live, ~9 min target | Template library + builder + publishing |
| 7 | Basic templates included; paid premium templates (Shopify-theme style) purchasable with checkout | Template commerce |

**Non-goals for this build (explicit):** WhatsApp/Ads/Social/GEO service *delivery engines* (only catalogue, order, entitlement, admin queue, and "service in setup by team" states); e-commerce storefront for end customers; drag-and-drop freeform editor; multi-language generated sites; payments going live before KYC. Each is a later brief update, not silent scope creep.

**Reuse from current code:** design system/tokens, auth/session, admin shell, AuditLog, AiCallLog + PromptConfig patterns, support tickets, test scripts pattern (`test:flow`). **Retire/repurpose:** AI-consultant Workspace/Brief flow is not in the corrected PDF — keep code dormant behind a flag or remove in one batched commit in Phase 0 decision; do not delete file-by-file (approval budget).

---

## 1. Template data model

### 1.1 Core entities

```
Template
  id, slug (unique), name, category, tier: BASIC | PAID,
  status: DRAFT | IN_REVIEW | PUBLISHED | RETIRED,
  currentVersionId -> TemplateVersion,
  priceMinor (nullable; PAID only; admin-set; null = "not for sale yet"),
  currency (INR default), tags[], sortOrder, createdBy, timestamps

TemplateVersion            -- immutable once published
  id, templateId, version (semver-ish int), changelog,
  sectionsSchema (JSON, validated), designTokens (JSON),
  previewAssets (JSON), promptSuggestionSetId, createdBy, createdAt

TemplateCategory           -- e.g. Salon/Spa, Restaurant, Clinic, Coaching,
  id, slug, name, sortOrder   Portfolio, Local Services (final list = owner decision)

PromptSuggestionSet / PromptSuggestion   -- see 1.4
TemplatePurchase           -- see §5
Site / SiteVersion         -- a client's generated site; pins templateVersionId
```

A client site **pins the template version** it was built from. Publishing a new template version never silently changes live client sites; upgrade is an explicit, previewed action (later phase).

### 1.2 Sections schema (the contract AI may fill, never invent structure)

Each template version declares an ordered list of sections. Each section: `key`, `type` (from a fixed registry: `hero, about, services, gallery, testimonials, pricing, faq, contact, cta, footer, …`), `required`, `fields[]` where each field has `key, kind (text|longtext|image|list|link|phone|…), maxLength, aiFillable: bool, default`. Validation (Zod, already in stack) rejects any generated content that doesn't match the schema — this is the main anti-hallucination / anti-broken-layout defence.

Rules: AI fills **field values only**; it cannot add/remove/reorder sections except where a suggestion explicitly allows a pre-declared variant (e.g. `hero.variant: split|centered`). Images: client uploads or licensed stock placeholders clearly labelled; AI image generation is out of scope until cost/licensing decided.

### 1.3 Design tokens / presets

Per template version: colour palette (named roles: primary, surface, text, muted, accent — checked for contrast), font pairing (from a small licensed/open set), radius, spacing scale, button style. Presets = named token bundles a suggestion can switch ("Warm & premium", "Clean & minimal"). Tokens map to CSS variables in the renderer (§3) — same mechanism as the existing design system, different values. No per-site arbitrary CSS (security + quality).

### 1.4 Prompt suggestion sets (fixed, per template)

```
PromptSuggestion
  id, setId, templateVersionId, stage: SETUP | REFINE,
  label (client-facing, plain language), description,
  actionType: FILL_FIELDS | REWRITE_TONE | SWITCH_PRESET |
              TOGGLE_SECTION | SET_VARIANT | GENERATE_LIST,
  targetFields[] / targetSection, instructionTemplate (server-side only),
  inputSchema (what client must supply, if anything), sortOrder, enabled
```

**Structure: suggestion → what AI changes** (shown to client before applying, e.g. "Make it sound premium → rewrites headline + about text, keeps your services/prices unchanged"). Every suggestion declares its blast radius; anything outside `targetFields` is discarded by validation. Suggestions are versioned with the template; admin edits create a new set version, never mutate history. Free-text prompt is **not** the primary path (PDF: fixed suggestions); limited free edit is §2 step 5.

### 1.5 Preview assets

Per template: desktop + mobile screenshots (generated from seed demo content, labelled "Demo content"), section thumbnails, category/tier badges, "included with Website plan" vs price (only if real price set). Previews render from the same renderer as live sites — no fake mockups that the builder can't reproduce (Devil's Advocate check).

### 1.6 Versioning & admin

Admin (dedicated admin dev owns both sides): create/edit template draft → preview with demo data → publish (immutable version) → retire. AuditLog on publish/price change. Template authoring UI is internal-only; first templates can be seeded in code/JSON and imported — building a visual template editor is explicitly deferred (machinery for one-go work = Gate 1 fail).

---

## 2. Builder flow, step by step

| Step | Client does | System does | AI or deterministic? |
|---|---|---|---|
| 1. Choose template | Filter by category/tier, preview desktop/mobile | Entitlement check: BASIC included with active Website plan; PAID → purchase flow (§5) or preview-only | Deterministic |
| 2. Business basics | Name, category, city, phone/WhatsApp, services + prices (optional), logo/photos (optional) | Validated form; saved as site draft; autosave | Deterministic |
| 3. Fixed suggestions (setup) | Picks 2–4 suggestion cards (tone, preset, sections on/off) | Records choices; shows "what will change" | Deterministic selection |
| 4. Generate | Clicks Generate | Server builds prompt from basics + suggestions + schema; AI returns field values; Zod validation; fallback defaults fill gaps; SiteVersion saved | **AI: copywriting field-fill only.** Layout, sections, tokens: deterministic |
| 5. Refine | Suggestion cards (rewrite tone, shorten, add FAQ…) + limited free edit: direct text editing of any field; optional free-text instruction mapped to nearest suggestion or rejected with explanation | Each refine = new SiteVersion (undo = restore); diff shown | AI for suggestion rewrites; direct edit deterministic |
| 6. Preview | Toggle mobile/desktop, shareable preview link (token, noindex) | Same renderer as live, draft version | Deterministic |
| 7. Domain | Subdomain / buy / connect own (§4) — can be done before or after build; PDF puts domain first in dashboard, builder must not block on DNS | Domain state machine | Deterministic |
| 8. Publish | Click Publish | Published SiteVersion pointer flips; cache purge; go-live checklist (contact info present, no demo placeholders) | Deterministic |

**Honesty line (UI copy + marketing):** "AI writes your website copy inside a professionally designed template" — never "AI designs a unique website" if it doesn't. This is both a Guardian rule (no fake claims) and the cost/quality advantage.

### 2.1 Nine-minute budget (target, to be measured — not a claim until measured)

| Segment | Budget | Notes |
|---|---|---|
| Choose template | 1:30 | Previews must load fast; category pre-filtered from basics if known |
| Business basics | 2:30 | Minimal required fields; everything else skippable |
| Suggestions | 0:45 | Cards, not typing |
| Generation wait | 0:45 | One AI call (see §6); progress state, no fake progress % |
| Refine (1–2 rounds) | 2:00 | Each refine one scoped AI call |
| Preview check | 0:30 | |
| Domain (subdomain path) + publish | 1:00 | Buy/connect-own DNS can exceed this — UI must say so honestly; site is live on subdomain meanwhile |
| **Total** | **~9:00** | Measured in QA with timed test users/scripts; marketing may say "about 9 minutes" only after evidence (Gate 4/7) |

Failure paths: AI timeout/invalid output → retry once, then deterministic fallback copy from basics + clear label "Draft copy — edit or regenerate"; never a blank site, never silent failure. Double-click Generate/Publish → idempotency keys.

---

## 3. Generated site rendering & hosting

- **Renderer:** one React component registry keyed by section `type`; input = SiteVersion content JSON + template tokens (CSS variables). Same renderer for preview, subdomain, custom domain. No client-supplied HTML/JS ever (XSS boundary); all text escaped; links allow-listed (`https:`, `tel:`, `mailto:`, WhatsApp `wa.me`).
- **Static-first:** published sites rendered statically (SSG/ISR-style cache) keyed by `siteId + publishedVersionId`; publish = pointer flip + cache invalidation. Draft/preview = dynamic, authenticated or tokenised, `noindex`.
- **Subdomain routing:** wildcard `*.agentluice.com` (final domain = owner decision) → middleware resolves host → site → published version. Reserved names blocked (`admin, www, api, app, support, …`); slug uniqueness + profanity/impersonation check; rename rules with redirect.
- **Custom domain + SSL:** domain attached to site (§4); TLS via hosting platform's managed certificates (Vercel is already connected — verify wildcard + custom-domain limits/pricing in current plan before committing; label unverified until checked). Apex + www both handled, one canonical, other redirects.
- **Editing after publish:** edits create draft SiteVersion; live site unchanged until re-publish; version history + one-click rollback; template-version upgrade = explicit previewed action (later).
- **Performance/SEO basics (per generated site):** semantic HTML, one H1, meta title/description from fields (AI-suggested, client-editable), OpenGraph tags, sitemap.xml + robots.txt per host, image resizing/compression + lazy-load, mobile-first CSS, Lighthouse budget as QA gate (target agreed in Phase 3; measured, not claimed). No SEO-ranking promises anywhere (fake-claim ban); GEO/AI plan copy likewise.
- **Isolation:** site content queries always scoped by `siteId` + ownership; host-header spoofing tests in QA; preview tokens unguessable + expiring.

---

## 4. Domain flows

State machine per domain: `PENDING → VERIFYING → ACTIVE | FAILED(reason)`, plus `RELEASED`. Every transition audit-logged; client sees plain-language status, never raw DNS errors alone.

1. **Subdomain (instant):** pick slug → availability check → reserve → ACTIVE immediately → site publishable. Free/included wording only as owner confirms.
2. **Buy a domain (registrar adapter, test mode first):** search availability → price shown **only** from registrar API response (never hardcoded/invented) → checkout (§5) → register via adapter interface `RegistrarAdapter { search, register, renew, getDns, setDns }` so provider (e.g. Namecheap/Cloudflare Registrar/other) is swappable. Until registrar account + KYC/funds live: **test mode** — simulated search results labelled "Test mode — no real domain will be registered", no real charge. Registration is irreversible-ish → Gate 2/5: confirm screen with exact domain + price + years, idempotency, double-submit protection, admin queue visibility, failure = refund/credit path defined before live.
3. **Connect own domain:** client enters domain → system shows exact records to add (type/host/value) with copy buttons → step-by-step guidance tabs: **Manual (any provider) / Namecheap / Cloudflare** (screenshots/text verified against current provider UI at build time, dated) → "Check connection" runs DNS verification (poll with backoff, show what's found vs expected) → SSL provisioning status → ACTIVE. Common-failure help: old A records, Cloudflare proxy on/off guidance, propagation wait explained honestly (minutes to hours, not "instant").
4. **Safety:** domain ownership proof via DNS record before attaching a domain that could hijack another client's site; one domain → one site; release/transfer-out path documented; expiry/renewal reminders for bought domains (admin + client) before live selling.

---

## 5. Commerce model

### 5.1 Entities

```
Plan            id, slug (website|whatsapp|social|ads|geo), name, description,
                status; prices live in PlanPrice (monthly/yearly, minor units,
                currency, effectiveFrom) -- admin-set, versioned, never hardcoded
Subscription    clientId, planId, billingCycle, status (TRIAL?/ACTIVE/PAST_DUE/
                CANCELLED/EXPIRED), currentPeriodEnd, source orderId
Entitlement     derived: clientId + service -> ACTIVE | INACTIVE (sidebar truth)
Order           clientId, items[] (plan subscription | template purchase |
                domain purchase), totals, status, idempotencyKey, testMode flag
Invoice         orderId, number (sequential, gapless policy decided with CA/GST
                needs), line items, tax fields (GST treatment = owner/CA decision,
                not invented here), status (DRAFT/ISSUED/PAID/VOID), PDF
Payment         provider (Razorpay planned), providerRef, status, testMode flag;
                webhook-verified, never trust client callback alone
TemplatePurchase clientId, templateId (+version at purchase), orderId, status;
                grants use of that template (licence terms = owner decision:
                per-site vs per-account -- must decide before selling)
Lead / Inquiry  source (marketing form, plan CTA, builder), contact, interest,
                status pipeline, assignee, notes, convertedOrderId
ServiceTask     orderId, service, queue status, assignee, SLA/due, client-visible
                updates -- how WhatsApp/Ads/Social/GEO delivery is tracked
Role / Permission  see 5.3
AuditLog        existing; extend to orders, invoices, domain, template publish,
                entitlement changes, impersonation (if ever allowed -- default NO)
```

### 5.2 Flows

- **Plan purchase:** marketing pricing page (prices from DB; if unset → "Talk to us" inquiry path, not fake price) → signup/login → checkout (Razorpay **test mode labelled** until KYC) → webhook confirms → Subscription ACTIVE → entitlement flips sidebar → admin order queue + invoice issued.
- **Inquiry (no checkout):** form → Lead in Platform A → team follows up → admin can create order/invoice manually → payment link/manual mark-paid with audit.
- **Paid template:** preview → Buy → checkout (can bundle with plan order) → TemplatePurchase → template unlocked in builder. Refund policy = owner decision before live; test mode until then.
- **Active/Upgrade sidebar:** server-derived from entitlements (never client-side only); Inactive click → upgrade page for that service; route guards enforce entitlement on every service API (QA: direct-URL access test).
- **Renewal/expiry:** period-end job → PAST_DUE grace → entitlement downgrade with warnings; generated site behaviour on lapse (stay live read-only? subdomain suspended?) = **owner policy decision required before live selling** — plan flags it, doesn't invent it.

### 5.3 Roles & permissions (Platform A + B)

| Role | Can | Cannot |
|---|---|---|
| Client | Own dashboard, sites, domains, orders/invoices | Anyone else's data (RLS + app checks) |
| Team member | Assigned leads/orders/service tasks, client-visible updates | Prices, refunds, user management |
| Admin | Catalogue/prices, templates publish, invoices, refunds (test-mode aware) | — (still audit-logged) |
| Super-admin/owner | Roles, provider keys config, destructive actions | — |

Every data access ownership-checked (Gate 5); admin access grants already exist in schema — reuse pattern.

### 5.4 Admin CRM queues (Platform A, dedicated admin dev)

Queues: **Leads** (new → contacted → qualified → converted/lost), **Orders** (pending payment → paid → in delivery → completed), **Service delivery** (per service, assignee, due), **Invoices** (draft/issued/overdue), **Domains** (pending verification/failed), **Templates** (draft/review/published), **Support** (existing tickets). Each queue: filter, assign, status, client-visible note vs internal note, audit trail. "A paid CRM can be used" (PDF) — decision point in Phase 0: build-in (recommended for entitlement/order coupling) vs external CRM sync; do not do both.

---

## 6. AI generation: cost, limits, fallback, quality

### 6.1 Cost model (approach; all numbers labelled assumptions until measured)

- One generation = **1 AI call** (all fields in one structured response); each refine = 1 scoped call. No per-section call fan-out.
- Per-site cost estimate formula: `(inputTokens × inputRate + outputTokens × outputRate) × callsPerSite`, computed from **AiCallLog actuals** (existing pattern: log model, tokens, latency, cost, siteId, suggestionId) once a real key is live. Before that, any rupee figure in docs/UI is marked **ASSUMPTION — unverified** and never shown to clients.
- Unit-economics check before pricing plans: measured cost/site + hosting/domain cost vs plan price (owner-set). If cost > agreed % of price → stop rule, report, redesign (smaller model, fewer refines).

### 6.2 Caps & abuse limits

Per client/site: generations/day, refines/site (included count = owner policy), max input lengths, rate limits on generate/publish/domain-check; global daily spend cap with admin alert + kill switch (PromptConfig pattern). Caps shown to client before hitting them ("3 refinements left"), never surprise failure.

### 6.3 Fallback when no AI key (current reality)

Labelled **"Demo mode — sample copy"**: deterministic template copy filled from business basics (name/city/services interpolated), every generated field editable, banner in builder + preview, sites publishable only to subdomain with demo label decision by owner (recommend: publish allowed, banner only in dashboard, but marketing must not claim AI generation until key live). Same fallback path serves AI-outage handling — one code path, tested.

### 6.4 Eval / quality checks for generated sites

Fixed eval set before AI goes live: ~20 business briefs across categories (salon, restaurant, clinic, coaching…) × template/suggestion combos. Checks: schema-valid output rate, no invented prices/phone/address (field-provenance: AI may not introduce numbers not in basics), length limits, tone match (human-scored sample), Hindi/English mix handling if offered. Pass threshold set in Phase 4 plan; scorecard reported; regression = gate fail. Tooling (promptfoo/DeepEval) only when this phase starts, small test first (per gates file). Generated-site QA also: broken-link check, placeholder-left check, contrast check, mobile screenshot check.

---

## 7. Phased build order (small slices)

Team on every phase: Lead, Product checker, Builder(s) — Frontend/Design, Backend, **dedicated Admin dev (frontend+backend)**, independent QA, Security checker, Release checker, Devil's Advocate, Guardian. Builder never sole-passes own work. Each phase: 1 batched approval max (merge/deploy), test evidence with pass/fail counts, benchmark scorecard, honest report. **Phase order is dependency-driven; do not parallel-start phases that share schema.**

### Phase 0 — Decisions + foundations (no client-facing build)
- **Scope:** Owner decisions list closed or explicitly deferred: final domain name, plan prices (or inquiry-only launch), template licence terms, site-on-lapse policy, GST/invoice treatment, CRM build-vs-buy, retire-vs-flag AI-consultant code, registrar choice, Razorpay KYC start. PostgreSQL + RLS + backup/restore drill (real-data No-Go lift). Schema design for §§1/4/5 reviewed.
- **Benchmark:** Shopify (themes + store admin), Wix/Hostinger AI builder (speed), Durable (AI site in minutes) — qualitative teardown, sources cited, no invented prices. Scorecard: us = 0/10 product, plan completeness scored instead.
- **Tests/gates:** RLS cross-client access tests; backup restore evidence; Gate 0/1/2 sign-off.
- **Approval budget:** 1 batch (decisions + infra). **Roles:** Lead/Product/Security heavy; Devil's Advocate attacks scope; Guardian verifies decisions aren't silently invented.

### Phase 1 — Marketing site + plans + inquiry → admin leads
- **Scope:** 7–12 pages, common header/footer, plan pages (DB-driven prices or inquiry CTA), inquiry forms → Platform A lead queue (assign/status/notes), admin catalogue editing. Reuse design system/auth.
- **Benchmark:** Boost360 + local-business competitors (existing audit) for offer clarity; best-in-class SaaS pricing pages for layout. Scorecard: pages, clarity, mobile, speed (Lighthouse measured).
- **Tests:** form validation, lead reaches admin, spam/rate-limit, no fake price/claim scan, regression flow tests still pass.
- **Approval:** 1 batch deploy. **Roles:** Frontend + Admin dev + independent QA.

### Phase 2 — Client dashboard shell + entitlements + orders/invoices (test mode)
- **Scope:** Platform B shell, Active/Upgrade sidebar from entitlements, checkout in **Razorpay test mode (labelled)**, orders, invoices (PDF), admin order/invoice queues, manual order creation, webhook handling, idempotency.
- **Benchmark:** Shopify admin orders; Razorpay checkout UX. Scorecard: checkout steps, invoice completeness, admin queue usability.
- **Tests:** webhook signature, double-submit, entitlement flip, direct-URL guard, invoice numbering, test-mode label visible everywhere.
- **Approval:** 1 batch. **Roles:** Backend + Admin dev; Security checker mandatory (money path, even test mode).

### Phase 3 — Template library + deterministic builder + subdomain publish (no AI yet)
- **Scope:** Template model (§1), 3–5 seed templates across categories (quality > count), preview assets, builder steps 1–3/5(direct edit)/6–8, renderer, subdomain routing + SSL, version history/rollback, demo-copy fallback (§6.3) labelled.
- **Benchmark:** Shopify theme store (preview/purchase UX), Wix templates (category browsing), Framer (preview quality). Scorecard: template quality, preview fidelity, publish time, Lighthouse.
- **Tests:** schema validation, host routing + reserved slugs, XSS/escaping, cross-client site access, publish/rollback, mobile rendering.
- **Approval:** 1 batch. **Roles:** Frontend/Design + Backend + Admin dev (template admin); QA independent; Devil's Advocate: "is this just a form with templates?" — answer must be design quality + speed evidence.

### Phase 4 — AI generation + fixed suggestions (real key, eval-gated)
- **Scope:** Suggestion sets per template, generation + refine calls, AiCallLog cost tracking, caps/kill switch, eval set + threshold (§6.4), 9-minute timed measurement.
- **Benchmark:** Durable / Hostinger AI builder / Wix AI (generation speed + output quality, hands-on where possible, sources cited). Scorecard: time-to-site, schema-valid rate, human quality score, cost/site (measured).
- **Tests:** eval suite pass/fail counts, invented-number check, timeout/fallback, cap enforcement, cost cap stop.
- **Approval:** 1 batch (AI key config is owner's, via secure flow — never in chat/code). **Roles:** Backend + Product; QA owns eval; Guardian blocks "9 minutes / AI" marketing claims until measured.

### Phase 5 — Paid templates + domain buy/connect
- **Scope:** Template purchase/checkout + licence enforcement, registrar adapter (test mode → live only with account/KYC), connect-own DNS flow with Namecheap/Cloudflare/manual guidance, verification polling, SSL status, renewal reminders.
- **Benchmark:** Shopify theme purchase; Cloudflare/Namecheap domain connect UX. Scorecard: checkout steps, DNS success rate in QA, guidance clarity.
- **Tests:** purchase unlock, refund path (per owner policy), DNS verification success/failure states, domain hijack attempt, double-register protection.
- **Approval:** 1 batch; live-money/registrar switch is its own explicit owner approval (irreversible/high-risk, Gate 2). **Roles:** Backend + Admin dev; Security mandatory.

### Phase 6 — Service delivery queues + hardening + live verify
- **Scope:** WhatsApp/Ads/Social/GEO service tasks + client-visible status, renewal/past-due flow, admin reporting (orders, AI cost, domain failures), performance/SEO polish, full regression + security pass, live verification (Gate 6) with rollback path.
- **Benchmark:** Boost360 service model (existing audit) — where we are equal/behind/ahead, honestly. Scorecard overall /10 + gap-closing next steps.
- **Tests:** end-to-end journey (visit → plan → domain → build → publish → invoice), failure paths, load sanity on published sites.
- **Approval:** 1 batch (go-live). **Roles:** all; Release checker owns live verify; Guardian final verdict before user is told "live".

**Sequencing note:** Phases 1–3 deliver a demonstrable, honest product (marketing + leads + dashboard + template builder on subdomain, test-mode money, demo copy labelled) before any AI/money/registrar dependency can block progress.

---

## 8. Guardian section — plan vs user rules

| Rule | Verdict | Condition / evidence in this plan |
|---|---|---|
| Gates 0–7, evidence or stop | ✅ Pass | Each phase names tests + pass evidence; stop rules restated in header |
| Benchmark scorecard, no generic work | ✅ Pass with condition | Benchmark named per phase; scores must be **measured at delivery**, not pre-filled here |
| Approval budget 0/1 batch | ✅ Pass | 1 batch/phase; live-money switch = separate explicit approval; no per-file deletes |
| No fake claims/prices/ratings | ✅ Pass | PDF has no prices → none invented; DB-driven pricing; "9 minutes" and AI claims blocked until measured (Phase 4) |
| Test-mode labelling | ✅ Pass | Razorpay, registrar, AI demo copy all labelled on screen + reports until live |
| Real data No-Go until PostgreSQL+RLS | ✅ Pass | Phase 0 gate; SQLite = demo only |
| Independent QA/Security, builder ≠ sole passer | ✅ Pass | Named per phase; Security mandatory on money/domain phases |
| Devil's Advocate + Guardian standing roles | ✅ Pass | Objections must be fixed or accepted-with-reason in each phase report |
| Premium bar, no AI slop | ⚠️ Condition | Seed templates (Phase 3) are the make-or-break; design review vs benchmark before build-out; no purple-gradient/emoji-icon/fake-testimonial patterns |
| One project = one chat + one brief | ⚠️ Condition | This plan joins the existing brief; scope changes update brief first |
| Honest reporting, uncertainty marked | ✅ Pass | Assumptions labelled (§6.1); owner decisions listed, not guessed (§7 Phase 0) |

**Guardian verdict: PLAN APPROVED TO PROCEED TO PHASE 0 ONLY**, subject to conditions:
1. Owner decisions in Phase 0 are answered by the owner (or explicitly deferred with inquiry-only/test-mode consequences accepted) — team must not invent prices, licence terms, or lapse policy.
2. No phase starts coding until its slice plan names which of the 50 failure modes could bite and how each is caught (Gate 1).
3. No marketing claim ("9 minutes", "AI-built", prices, SEO/GEO results) goes public without measured evidence attached.
4. Real customer data, real payments, and real domain registration stay blocked until their respective gates (PostgreSQL+RLS, Razorpay KYC, registrar account) pass with evidence.
5. Any phase failing its benchmark threshold or tests twice → stop, diagnose, report — no third identical retry, no weakened tests.

**Open owner decisions (blocking later phases, not Phase 0 start):** final brand/domain spelling (Louis Agent vs AgentLuice), plan prices, template licence scope, site-on-lapse policy, GST/invoicing, CRM build-vs-buy, registrar choice, refund policy, refinement allowance per plan.
