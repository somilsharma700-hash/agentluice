# Louis Agent — Phase 1: Team, Delivery & QA Plan

**Date:** 18 Dec 2026 · **Role:** Delivery Manager + QA Lead · **Status:** PLAN ONLY — no coding until owner approves this plan
**Product name:** **Louis Agent** (owner-confirmed 18 Dec 2026). The source PDF spells it "AgentLuice"; docs 01–03 use that spelling. **Locked:** all user-facing branding, copy, emails and invoices say **Louis Agent**. Code/repo folder may stay `agentluice-phase1` internally, but domain examples become `slug.louisagent.com` (final domain = owner decision D-02). A rename sweep is a defined task in Milestone 1, not an afterthought.
**Sources:** `workspace/user/files/AgentLuice_Strategy__1_.pdf.pdf` (3 pages) + `docs/01-architecture-loopholes-qa.md` + `docs/02-frontend-design-system.md` + `docs/03-backend-data-security.md`.
**Scope lock:** Phase 1 = PDF only. Marketing site 7–12 pages, 4 plans (Website / WhatsApp / Social Media / Ads) monthly+yearly, template-first AI website builder with fixed prompt suggestions (~9-min target), free+paid templates, client dashboard (subdomain / buy domain / connect own domain, Active vs Upgrade), admin/team platform (CRM inquiries, orders, invoices, delivery). **Out:** voice agents, inventory/e-commerce OS, copilot, repeat orders, GEO as a sold product (interest-capture tile only).

---

## 0. Honest verdict (read this first)

- **"Complete working today" is honestly achievable only as:** one full-stack app where every Phase-1 flow works end-to-end in **labelled test mode** — mock/test payment, domain purchase as pending-queue, deterministic builder engine with AI-key adapter slot, WhatsApp/Social/Ads as team delivery-task queue. Every mock surface carries a visible **Test mode** badge.
- **Not honestly claimable today, regardless of team size:** real money capture (Razorpay live needs owner KYC), real domain registration (registrar account + balance), real WhatsApp sending (Meta Business verification + number + template approval), real ad/social delivery (client ad-account access), real tax invoices (seller GSTIN/legal entity), production hosting with wildcard DNS + SSL. These are **owner-account dependencies, not coding effort**. The plan builds adapters so going live is env keys + KYC, not a rewrite.
- **Effort reality:** this is a ~25–35 person-day product for a human team to production quality (Section 5). Compressing into one day is possible only with the AI developer team working in parallel on a frozen spec, accepting test-mode externals, and cutting nothing from the PDF scope but deferring polish items listed in §5.4. Anyone promising more than that today is faking something — QA's job is to make sure we don't.
- **Docs 01–03 disagree with each other in 6 places** (auth library, grace period, GST inclusive/exclusive, price display, team role, domain-step blocking). Section 10.2 logs each conflict with a recommended resolution. **Coding must not start until the owner (or Delivery Manager on owner's behalf) signs the decision log** — otherwise frontend and backend will build two different products.

---

## 1. Ideal team roster

Eight roles. For Phase 1, one person/agent may hold two roles, but **no role may be unowned**, and QA must never be the same person who wrote the code being tested.

### 1.1 Product Manager / Product Owner (PM)
- **Skills:** requirements writing, scope control, pricing/packaging logic, Indian SMB (local business) domain knowledge, Hinglish copy sense, acceptance-criteria writing, saying "no" to Phase-2 creep.
- **Tools:** docs 01–03 + this plan as spec; decision log (§10); simple tracker (GitHub Issues/Projects or spreadsheet — no heavyweight Jira for Phase 1).
- **Responsibilities:** owns scope lock, plan inclusions/exclusions, seed pricing assumptions, copy claims check (nothing promised that test mode can't do), owner-review checkpoints, final go/no-go with QA.
- **Delivers:** signed decision log, plan/template catalogue content, acceptance sign-off per milestone.

### 1.2 Product Designer (UI/UX)
- **Skills:** design systems, editorial/ledger-style identity ("Digital Bahi-Khata", doc 02), mobile-first UX for low-tech owners, accessibility (WCAG 2.2 AA), form/wizard design, template design (the 6+ website templates are design products, not code leftovers).
- **Tools/libraries:** Figma (or coded prototypes), Tailwind v4 tokens, Fraunces/Plus Jakarta Sans/IBM Plex Mono/Hind via `next/font`, lucide-react icon set, Radix primitives as behaviour layer.
- **Responsibilities:** design tokens, every screen's layout + all states (loading/empty/error/success), builder wizard UX, template visual design + palettes, anti-generic gate (§7.6).
- **Delivers:** token file, component specs, template designs, screenshot sign-off at 1280px + 360px per screen.

### 1.3 Frontend Developer
- **Skills:** Next.js App Router + TypeScript, React Server Components vs client components, Tailwind v4, accessible components, forms, responsive/mobile patterns, SEO metadata, performance budgets.
- **Libraries:** `next`, `react`, `tailwindcss`, Radix (`dialog, dropdown-menu, tabs, accordion, select, switch, tooltip, popover, progress, separator, avatar, slot`), `class-variance-authority/clsx/tailwind-merge`, `lucide-react`, `react-hook-form` + `zod` + `@hookform/resolvers`, `@tanstack/react-query`, `@tanstack/react-table` (admin), `zustand` (builder draft only), `motion`, `sonner`, `date-fns`. (Recharts only if admin charts survive scope cut; embla only if template gallery needs it.)
- **Responsibilities:** marketing site, auth screens, checkout UI, client dashboard, builder wizard, domain wizard, admin UI, generated-site renderer, all UI states.
- **Delivers:** routes in doc 01 §6 / doc 02 §2.1, component inventory doc 02 §13.

### 1.4 Backend Developer
- **Skills:** Next.js route handlers/server actions, Prisma + SQL, auth/session security, payments (Razorpay + webhooks + idempotency), GST/invoice rules, DNS verification, state machines, adapter design, rate limiting, audit logging.
- **Libraries:** `prisma`/`@prisma/client`, `bcryptjs`, Node `crypto` (opaque session tokens — see decision D-03), `zod`, `razorpay` SDK, `resend` or `nodemailer`, `sharp` (image validation/resize), Node `dns/promises`, `date-fns`. Money = integer paise, dates UTC.
- **Responsibilities:** schema + seed, auth/roles, entitlements, orders/payments/invoices/subscriptions, template purchase gate, builder generation/versioning/publish, domains, admin APIs, adapters (payment/registrar/AI/email), CSV export, health endpoint.
- **Delivers:** `prisma/schema.prisma`, `src/lib/*` services (doc 03 §1.1), API surface doc 03 §4, `.env.example`.

### 1.5 QA Engineer (independent of builders)
- **Skills:** test planning, traceability, API testing, security testing (IDOR, auth, XSS, payment replay), exploratory testing, device/browser testing, defect reporting with reproduction steps.
- **Tools/libraries:** `vitest` (unit/integration), Playwright (E2E, if time), curl/Postman-style API scripts, browser devtools, screenshot comparison at 360/390/768/1024/1280.
- **Responsibilities:** this plan's §7, acceptance checklist execution, loophole regression (doc 01 §10 + doc 03 §14 = 52 checks), honesty audit (test-mode badges, no fake claims), release recommendation.
- **Delivers:** test evidence per milestone, defect list with severity, final QA sign-off or explicit no-go.

### 1.6 DevOps / Release Engineer
- **Skills:** deployment (Vercel/Railway/VPS), env/secret management, Postgres migration, wildcard DNS + TLS, backups + restore drills, monitoring/uptime, CI.
- **Tools:** Git + GitHub Actions (build + vitest on every merge), host dashboard, Cloudflare DNS, Sentry (when live customers exist).
- **Responsibilities:** repo/branch rules, CI gate, staging vs production envs, SQLite→Postgres switch, backup script + tested restore, domain/SSL, rollback plan.
- **Delivers:** deploy runbook, `.env.example` verified, backup/restore evidence.

### 1.7 Content / Copywriter (Hinglish)
- **Skills:** owner-simple Hinglish, analogy-per-technical-term, plan/template descriptions, FAQ, legal-page plain-language drafts, fixed prompt-suggestion sets per template, generated-site default copy per business type.
- **Tools:** doc 02 §10 seed structures (`PlanSeed`, `TemplateSeed`), shared copy sheet.
- **Responsibilities:** all marketing copy, service inclusions/exclusions wording, builder prompt chips, email/notification text, terms/privacy/refund drafts (owner/CA approves before real money).
- **Delivers:** copy deck + seed content files; zero lorem ipsum, zero fake testimonials/stats.

### 1.8 Support / Operations (Service Delivery)
- **Skills:** WhatsApp Business setup, Meta/Google ad-account basics, social content operations, domain/DNS hand-holding, invoice/GST operations, client communication in Hindi.
- **Tools:** admin CRM itself (inquiries/orders/tasks), WhatsApp, email outbox.
- **Responsibilities:** defines delivery-task checklists for WhatsApp/Social/Ads, inquiry response process, manual domain-registration queue process, renewal/expiry follow-up process, refund handling process.
- **Delivers:** SOPs for each service, task checklists seeded in admin, response-time commitments the UI may claim.

### 1.9 RACI (R=does, A=accountable, C=consulted, I=informed)

| Work item | Owner (user) | PM | Design | Frontend | Backend | QA | DevOps | Content | Support/Ops |
|---|---|---|---|---|---|---|---|---|---|
| Scope & Phase-1 lock | A | R | C | C | C | C | I | C | C |
| Prices, GST, refund policy | A | R | I | I | C | C | I | C | C |
| Design identity & templates | I | A | R | C | I | C | I | C | I |
| Marketing site | I | A | C | R | C | R(test) | I | R(copy) | C |
| Auth, roles, security | I | A | I | C | R | R(test) | C | I | I |
| Orders/payments/invoices | I | A | I | C | R | R(test) | C | C | C |
| Builder + generation | I | A | C | R | R | R(test) | I | R(prompts) | I |
| Domains (all 3 kinds) | C | A | C | R | R | R(test) | C | C | R(manual queue) |
| Admin CRM | I | A | C | R | R | R(test) | I | I | C |
| Delivery SOPs (WA/Social/Ads) | I | A | I | I | C | C | I | C | R |
| Deployment, backups, DNS/SSL | C | A | I | I | C | C | R | I | I |
| Go-live (real money) decision | A | R | I | I | C | R(evidence) | C | I | C |

---

## 2. Needed now (Phase 1) vs later

| Role | Phase 1 (now) | Later trigger |
|---|---|---|
| PM | **Full** — scope/pricing/decisions are the critical path | Ongoing |
| Designer | **Full** — identity + 6 templates + all screens | Template library growth |
| Frontend dev | **Full** (largest surface: ~25 routes) | Second FE dev if builder gets drag-drop editing |
| Backend dev | **Full** (money path + security cannot be part-time) | Dedicated payments/integrations dev at live-money stage |
| QA | **Full, independent** — starts at spec stage, not after coding | Automation engineer when regression suite grows |
| DevOps | **Part** — CI, envs, backup, deploy runbook; wildcard DNS/SSL at go-live | Full at production scale / Postgres / multi-instance |
| Content | **Part→Full during build** — copy + prompt chips block frontend | Ongoing for templates/SEO |
| Support/Ops | **Part** — SOPs + checklists before admin build finishes | Full once first paying clients onboard |
| Not needed Phase 1 | Mobile dev, ML/AI engineer (adapter + fallback only), data analyst, separate CRM vendor (admin **is** the CRM) | Voice/inventory/copilot phases |

**Minimum viable team to start coding:** PM + Designer + 1 Frontend + 1 Backend + QA (5). DevOps/Content/Ops can be part-time hats but must be named people/agents with deliverables, not "someone will do it".

---

## 3. How work splits without conflicts

### 3.1 Ownership map (one owner per path; others propose, owner merges)
| Path / module | Owner | Notes |
|---|---|---|
| `prisma/schema.prisma`, `prisma/seed.ts` | Backend | Schema freeze before parallel build (M2 gate) |
| `src/lib/*` services (auth, entitlements, money, numbering, domains, builder, ai, mail, audit, ratelimit) | Backend | All business logic here; pages are thin wrappers |
| `src/lib/state-machines.ts` | Backend, QA reviews | Nobody invents a status string outside this file |
| `src/lib/validation/*` (zod schemas) | Backend defines, Frontend imports | Single schema shared client+server |
| `src/app/(marketing)/*`, `src/components/marketing/*` | Frontend | Content supplies copy; no price hard-coding |
| `src/app/dashboard/*`, `src/components/dashboard/*`, builder UI | Frontend | Builder state via zustand + API contracts §3.2 |
| `src/app/admin/*`, `src/components/admin/*` | Frontend | TanStack Table; role-gating mirrors backend |
| `src/app/s/[slug]/*` generated-site renderer | Frontend + Designer | Renders structured JSON only, never raw HTML |
| `src/templates/*` definitions + prompt suggestions | Designer + Content | Backend consumes; schema for template JSON frozen in M2 |
| `src/components/ui/*` primitives + tokens | Designer defines, Frontend builds | Anti-generic gate §7.6 |
| `src/lib/adapters/*` (payments/registrar/ai/email) | Backend | Test-mode badges driven by env flags |
| Tests `tests/*`, acceptance scripts | QA | Builders write unit tests for own state machines; QA owns E2E/security |
| CI, deploy, env, backups | DevOps | `.env.example` is a contract; secrets never in repo |
| `docs/*`, decision log, build log | PM / Delivery Mgr | Every decision dated + owner named |

### 3.2 Frontend↔Backend contracts (freeze before parallel coding)
1. **API shape:** every handler returns data or `{error:{code,message}}`; zod schema per endpoint in `src/lib/validation/` is the contract — frontend types are inferred from it, never hand-duplicated.
2. **Auth contract:** session cookie (httpOnly), role from session only; frontend never sends `role` or `userId` or price/amount — server derives all three. Any request containing them is ignored/rejected (mass-assignment test §7.4).
3. **Money contract:** integer paise over the wire; formatting (₹, GST lines) is frontend display only; totals always recomputed server-side.
4. **Status contract:** order/payment/subscription/domain/template/builder/lead/invoice/task statuses come only from `state-machines.ts` enums (doc 01 §8); UI maps enum → stamp/pill, never invents labels for unknown states (unknown = error state, logged).
5. **Entitlement contract:** frontend asks `GET /api/entitlements` for Active/Upgrade rendering; backend re-checks on every mutating action. Hidden button ≠ security.
6. **Seed-data contract:** plans/templates/prices come from DB seed/admin, never hard-coded in pages; `null`/placeholder price renders honest "jald aa raha hai / test price" state per decision D-05.
7. **Test-mode contract:** `PAYMENTS_MODE`, `REGISTRAR_MODE`, `AI_MODE` etc. exposed via a public config endpoint; UI badges render from flags so UI can never claim live while backend is mock.
8. **Change rule:** contract change = update zod schema + state machine + this doc in same PR + QA notified. No silent contract drift.

### 3.3 Branch/merge rules
- `main` always builds (`npm run build` + vitest in CI). Short-lived feature branches per milestone slice. PR needs: owner review + QA checklist link + screenshots (1280/360) for UI. Schema changes only via Prisma migration files, never `db push` to shared/prod DB.

---

## 4. Delivery plan — milestones, order, checkpoints

Effort = person-days (pd) for a competent human team; AI-team compression notes in §5.3. Order is dependency-driven: contracts before parallel build, money path before polish.

### M0 — Plan approval & decision lock (0.5 pd) ⛔ GATE
- Owner reviews this plan + docs 01–03 summary; signs decision log §10.2 (6 conflicts) and ranked owner decisions §10.3 (at minimum: name/domain, price approach, GST approach).
- **Checkpoint C0 (owner):** approve plan / change scope / stop. *No coding before C0 — per owner's instruction.*
- Exit: signed decisions, team roster named, repo + tracker ready.

### M1 — Foundations (2–3 pd)
- Repo scaffold: Next.js + TS + Tailwind v4 tokens (Bahi-Khata), fonts, lint/format, CI (build+vitest), `.env.example`, Louis Agent rename sweep in copy/config.
- Design tokens + UI primitives (button/input/stamp/pill/empty/error/skeleton) passing anti-generic gate.
- **Checkpoint C1 (owner, visual):** home hero + dashboard shell screenshots — "generic lag raha hai ya apni pehchan hai?" Fix identity here, cheap; later, expensive.

### M2 — Data & contracts freeze (2 pd) ⛔ GATE
- Prisma schema (doc 03 §3), seed (4 plans, 6+ templates, demo admin/client), state machines + unit tests, zod contracts, API list frozen (§3.2).
- Content: plan inclusions/exclusions, template prompt-suggestion sets, legal drafts.
- Exit: schema + contracts frozen; frontend/backend can build in parallel without guessing.

### M3 — Backend core: auth + commerce (4–5 pd)
- Custom session auth, roles, lockout, reset; entitlements; orders + idempotency; test-payment adapter + Razorpay test-mode wiring + webhook stub with signature check; subscriptions (period maths, stacking, expiry derivation); invoices (numbering at fulfilment, GST split, PROFORMA marking); audit log; rate limits.
- QA in parallel: security tests §7.4, money-path tests §7.5.
- **Checkpoint C2 (owner, functional):** demo — signup → buy plan (test) → Active stamp → invoice. Owner sees test-mode honesty badges.

### M4 — Frontend: marketing + auth + checkout (4 pd, parallel with M3 after M2)
- 10 marketing pages + 3 legal, pricing toggle, template gallery/detail, inquiry form → Lead, auth screens, checkout receipt UI, all states, mobile + a11y pass.
- **Checkpoint C3 (owner, visual+copy):** full marketing walkthrough on phone width; copy claims approved.

### M5 — Builder + templates + generated sites (5–6 pd) — longest pole
- 6+ templates (salon, café, clinic, boutique, coaching, services) with palettes/sections/prompt chips; builder wizard 5 steps; deterministic generation engine + AI adapter slot; preview/refine; publish + `/s/[slug]` renderer; versioning; paid-template gate; elapsed timer honesty.
- **Checkpoint C4 (owner, functional):** owner personally builds a site in the builder, timed. If owner can't finish unaided, UX fails regardless of code quality.

### M6 — Client dashboard + domains (3 pd)
- Services ledger Active/Upgrade (+GEO interest tile), domain wizard (subdomain validation/reserved words, buy-domain pending queue, connect-own-domain DNS instructions + real TXT verification), billing/invoices, settings, delivery-progress view.
- **Checkpoint C5 (owner):** domain flows demo incl. honest pending states.

### M7 — Admin CRM + ops (3–4 pd)
- Overview, inquiries pipeline, orders, delivery tasks (auto-created for WhatsApp/Social/Ads), invoices (manual issue/void/mark-paid with audit), clients, plans/templates admin (price editing future-only), team, audit log view, CSV export. Support SOPs + checklists seeded.
- **Checkpoint C6 (owner/ops):** admin walkthrough — inquiry → order → task → invoice, no black box for client.

### M8 — Integration, hardening, QA sign-off (3 pd) ⛔ GATE
- E2E journeys J1–J7 (doc 01 §5), full acceptance checklist §7.3, security suite, device matrix, performance budget, backup+restore drill, README + runbook + demo accounts, fresh-clone setup test.
- **Checkpoint C7 (owner):** QA evidence review → accept test-mode-complete product, list go-live blockers (KYC/accounts) separately. **Definition of done §7.7 must be met; QA can veto.**

### M9 — Go-live (owner-dependent, not code-dependent)
- Razorpay live KYC + keys, registrar account, seller GSTIN/legal pages final, production hosting + Postgres + wildcard DNS/SSL, real prices, email domain verification, WhatsApp/Meta setup. Each is an adapter/env switch + re-test of that path.
- **Checkpoint C8 (owner):** first real transaction end-to-end with real invoice.

**Total M0–M8: ≈ 26–32 pd.** Critical path: M0 → M2 (contracts) → M3 (money path) → M5 (builder) → M8 (QA gate). Marketing (M4) and admin (M7) float around it; builder templates (design+content) are the hidden critical path — start template design in M1.

## 5. "Complete working today" — honest scope

### 5.1 Included today (test-mode complete)
All PDF flows working: marketing site, inquiry→CRM, signup, plan/template checkout with test payment, Active/Upgrade, builder generate/refine/publish to `/s/[slug]`, subdomain claim, own-domain DNS verification (real TXT lookup), buy-domain as labelled pending queue, admin orders/invoices/tasks, renewal/cancel logic, audit log, demo accounts, README/runbook.

### 5.2 Not included today (needs owner accounts/KYC — §0)
Live payments, real domain registration, real WhatsApp/social/ads delivery, real tax invoices, production wildcard subdomains/SSL, LLM generation without key (fallback engine instead, labelled honestly).

### 5.3 One-day compression (AI developer team)
Feasible **only** if: M0 decisions signed immediately, specs 01–03 treated as frozen, roles run in parallel per §3 ownership, QA tests continuously (not at end), and §5.4 deferrals accepted. Checkpoints C1–C7 become same-day screenshot/demo reviews in chat. Risk: integration defects concentrate at M8; mitigation = contract freeze (M2) + state-machine unit tests early.

### 5.4 Deferrable without breaking PDF scope (cut these first if time squeezes)
Admin charts (recharts), template preview hover-scroll, QR share, CSV export polish, email sending (outbox+console suffices), password-reset email (test-mode link), multi-language UI, dark mode, OTP login. **Never cut:** auth/ownership checks, idempotency, invoice numbering integrity, test-mode badges, builder publish path, Active/Upgrade correctness.

## 6. Communication & reporting cadence (owner updates)

Owner asked: *"mujhe batate rehna, ek-ek cheez pata rehna chahiye"* — in simple Hindi bullets, no jargon without analogy, nothing faked.
- **Per milestone:** one update — kya ban gaya, kya test hua (evidence), kya atka hai, owner se kya chahiye. Screenshot/demo at C1–C7.
- **Per blocker:** immediate, with options + recommendation, not just problem.
- **Decision needed:** ranked list §10.3, one decision at a time with default if owner doesn't reply (defaults pre-agreed at C0 so work never stalls silently).
- **Template:**
  - ✅ Ban gaya: …
  - 🧪 Test hua: … (pass/fail sach mein)
  - ⚠️ Atka hai / risk: …
  - 👉 Aapse chahiye: … (nahi mila toh default … chalega)
  - ⏭️ Agla step: …
- **Honesty rule:** "working" means QA-verified per §7; "live" means real money/domain; the two words are never swapped.

---

## 7. QA strategy

### 7.1 Test types & where they run
| Type | Tool/method | Covers | When |
|---|---|---|---|
| Unit | vitest | State machines, money/GST maths, period/stacking maths, slug/domain validation, numbering | Every PR (CI) |
| Integration/API | vitest + scripted HTTP | Auth, entitlements, order→payment→fulfil, invoice allocation, IDOR, webhook replay | M3 onward, CI |
| E2E journeys | Playwright or scripted manual | J1–J7 (doc 01 §5) on seeded demo accounts | M8 gate + smoke per milestone |
| Security | Manual + API scripts (§7.4) | 28 loopholes doc 03 §14 | M3, M8 |
| Visual/UX | Screenshots 1280+360, anti-generic checklist | Every screen, all states | Each UI PR |
| Device/browser | Matrix §7.6 | Mobile-first reality of owners | M4, M6, M8 |
| Honesty audit | Checklist §7.3-H | Test-mode badges, no fake claims/prices/testimonials | M8 gate, QA veto power |
| Ops drill | Backup restore, fresh-clone setup, health endpoint | Recoverability | M8 |

### 7.2 Entry/exit criteria
- **Test entry:** build green in CI, seed runs from clean DB, demo accounts work, test-mode flags visible.
- **Release exit:** §7.3 all pass or defects logged with severity + owner-accepted deferral; zero open Severity-1 (money/security/data-loss) defects; README fresh-clone verified by someone who didn't write it.

### 7.3 Acceptance checklist with PDF traceability
Every PDF requirement → feature → test. (PDF p.1 = Overview/Plans/Builder, p.2 = Template library/Two platforms, p.3 = Client dashboard.)

| ID | PDF requirement | Feature | Acceptance test |
|---|---|---|---|
| T-01 | "Client visits website, selects plan monthly/yearly" (p.1) | Marketing + pricing toggle + checkout | Buy each of 4 plans monthly AND yearly in test mode → order PAID, subscription ACTIVE, invoice issued, GST maths paise-exact |
| T-02 | "Manages purchased services from dashboard" (p.1) | Client dashboard services ledger | Purchased = ACTIVE stamp opens service; unpurchased visible muted with UPGRADE; matches subscription dates in all states (active/expiring/expired/cancelled) |
| T-03 | "Every inquiry and order reaches admin dashboard" (p.1) | Inquiry form → Lead; orders in admin | Submit inquiry → appears in admin <5s; duplicate phone <24h merges; order appears with client/item/amount/status |
| T-04 | "Team delivers services and raises invoices" (p.1) | Delivery tasks + invoices | WhatsApp/Social/Ads purchase auto-creates task; status change visible to client; invoice auto on payment + manual issue/void/mark-paid with audit row |
| T-05 | 4 plans monthly/yearly (p.1 §2) | Plan catalogue | Exactly Website/WhatsApp/Social/Ads sellable; GEO not purchasable (interest lead only, no payment path) |
| T-06 | "Picks template, builds with AI prompts" (p.1 §3) | Builder steps 1–2 | Template-first enforced; fixed prompt suggestions shown per template; answers validated; draft autosaves + resumes after logout/login |
| T-07 | "Working website in about 9 minutes" (p.1 §3) | Generate→preview→refine→publish | Timed owner walkthrough; elapsed timer shown; copy says target not guarantee; generation failure keeps answers + retry works |
| T-08 | "Basic templates included, premium paid separately" (p.2) | Template library free/paid | Free usable with Website plan; paid blocked server-side until purchased (crafted request also rejected); purchase → usable immediately; owned forever |
| T-09 | "Template purchase and checkout" (p.2) | Template order flow | Buy paid template once; second purchase blocked; licence (1 site) stated pre-purchase |
| T-10 | "Marketing site 7–12 pages, common header/footer" (p.2) | 10 marketing + 3 legal pages | All render, shared header/footer, mobile responsive, no lorem ipsum, prices only from DB/config |
| T-11 | "Admin/team platform: CRM, orders, invoices" (p.2 §4A) | Admin CRM | Lead pipeline NEW→CONTACTED→QUALIFIED→CONVERTED/LOST (lost needs reason); assign; orders; invoices; clients; plans/templates admin; audit log; CSV export |
| T-12 | "Client dashboard: services bought" (p.2 §4B) | Client dashboard | Client sees only own data; cross-client ID access → 404 on project/order/invoice/domain (IDOR suite) |
| T-13 | "Step 1 domain: subdomain / buy / own" (p.3) | Domain wizard 3 tiles | Subdomain slug validation + reserved words + duplicate rejection (race-safe); buy = labelled test/pending + expiry shown; own-domain entry validated |
| T-14 | "Step 2 connect: DNS manually / Namecheap / Cloudflare" (p.3) | Connect tabs + verify | Exact records shown with copy buttons; verify fails honestly without TXT, passes only on real TXT/CNAME match; PENDING_DNS copy honest |
| T-15 | "Step 3 service status Active/Upgrade, inactive visible not highlighted" (p.3) | Sidebar/ledger | Exact PDF semantics incl. GEO/AI row as coming-soon; upgrade checkout flips to Active |
| T-16 | End-to-end journey (p.1 diagram) | J1–J7 | Full walkthroughs on demo accounts incl. renewal stacking (no lost days), cancel-at-period-end, expiry grace → paused site, data retained |

**H — Honesty checks (all must pass):** every mock badged Test mode · no fake testimonials/logos/stats/ratings · no "guaranteed 9 minutes / #1 on Google / income" claims · ad-spend & Meta-charges exclusions at pricing+checkout+invoice · domain/ad-account ownership in client's name stated · placeholder prices flagged until owner sets real ones · invoices PROFORMA until real GSTIN set.

### 7.4 Security tests (from doc 03 §14 — minimum suite)
Role mass-assignment (`role:ADMIN` in signup payload → still CLIENT) · admin never self-registered · client calling admin actions → 403 · IDOR read/edit/publish/verify/download across clients → 404 · price tampering (browser sends amount) → server price wins · bad payment signature → no fulfilment · webhook/callback replay → single fulfilment · amount mismatch → flagged not fulfilled · entitlement bypass (no Website plan → create/generate/publish rejected; paid template without purchase rejected at create AND publish) · stored XSS via inquiry/business-name/prompt/AI output rendered escaped everywhere incl. public site · upload attacks (non-image, SVG script, oversized, traversal name, EXIF) rejected/stripped · subdomain impersonation (support/billing/brand) rejected · domain hijack (connect without TXT proof) never VERIFIED · login lockout + generic errors (no enumeration) · session cookie flags + hashed tokens + reset kills sessions · CSRF origin checks · rate limits on login/inquiry/builder · audit rows for price change/manual-paid/grant/revoke/suspend · secrets absent from client bundle/repo/logs.

### 7.5 Payment / domain / builder edge cases
- **Payment:** double-click, refresh mid-checkout, back-button, payment success but browser closed (webhook fulfils), failure→retry same order (no duplicate), yearly/monthly upgrade stacking, early renewal no lost days, expired renewal starts at payment, invoice numbers gapless across failed checkouts, GST CGST/SGST vs IGST by state, totals sum exactly in paise.
- **Domain:** reserved/duplicate/race claim, invalid slug (uppercase/underscore/too short), DNS not propagated (pending, re-check), wrong TXT token, domain already connected to another client, purchased-domain expiry warnings 30/7d, subdomain release delay after expiry.
- **Builder:** no-plan gate, paid-template gate, generation timeout/failure retry with answers intact, publish pins version (later edits don't change live site), rollback, unpublish, HTML/script in answers escaped, generation caps (cost abuse), fallback generator with no AI key, mobile preview correctness.

### 7.6 Device/browser matrix + anti-generic gate
- Widths 360 / 390 / 768 / 1024 / 1280, no horizontal scroll, tap targets ≥44px, inputs 16px (no iOS zoom). Browsers: Chrome Android (primary — owners' reality), Safari iOS, Chrome desktop, Edge desktop. Slow-4G throttling for marketing LCP <2.5s budget; builder draft survives offline/reconnect.
- Anti-generic gate (doc 02 §12): banned list (purple gradients, glassmorphism, default shadcn zinc, identical feature cards, stock photos, emoji icons, hype copy) + required list (ledger identity, Fraunces/Jakarta/Plex Mono, asymmetric layout, Hinglish copy, coded previews, all states). Screenshot sign-off 1280+360 per screen in PR.

### 7.7 Definition of Done (per feature and for Phase 1)
Feature done = code merged to `main` + CI green + unit/integration tests for its state transitions + all UI states + mobile/keyboard pass + anti-generic sign-off + copy claims checked + docs/decision log updated.
**Phase 1 done =** §7.3 T-01…T-16 + H pass with evidence, zero Sev-1 defects, fresh-clone README setup verified, backup restore drilled, demo accounts show full Active/Upgrade story, go-live blockers listed separately as owner-account items (not hidden as "almost done").

---

## 8. Risk register

| # | Risk | Impact | Likelihood | Mitigation (owner) |
|---|---|---|---|---|
| R1 | Coding starts before decisions locked → frontend/backend build different products | Rework, missed today-deadline | High if rushed | M0 gate, decision log §10 (PM) |
| R2 | Test mode mistaken/sold as live (payments/domain/WhatsApp) | Client disputes, trust loss, legal | Medium | Badges from env flags, honesty audit, QA veto (QA) |
| R3 | Prices/GST/refund assumed, then real money taken | Tax/legal exposure | Medium | PROFORMA invoices, placeholder flags, owner sign-off before M9 (Owner/PM) |
| R4 | Builder quality generic → owner rejects look (explicit requirement) | Product feels fake, rework | Medium | Bahi-Khata identity, C1/C4 checkpoints, anti-generic gate (Design) |
| R5 | Money-path bug: double charge / paid-but-inactive / invoice gaps | Revenue + trust | Medium | Idempotency, state machines, §7.5 suite (Backend/QA) |
| R6 | IDOR/security hole exposes client data | Severe trust/legal | Low-Med | Ownership scoping, §7.4 suite (Backend/QA) |
| R7 | Domain loss: purchased domain expires unnoticed / subdomain impersonation | Client business down | Low | Expiry warnings, admin expiring list, reserved words (Ops/Backend) |
| R8 | Scope creep: voice/inventory/copilot pulled into Phase 1 | Nothing finishes today | High (owner vision is big) | Scope lock, Phase-2 parking list, PM says no (PM) |
| R9 | Template design/content underestimated → builder demo looks empty | Weak first impression | Medium | Start templates M1, 6 types, prompt chips by Content (Design/Content) |
| R10 | SQLite data loss / no backup | Business data gone | Low | Backup script + restore drill M8, Postgres at M9 (DevOps) |
| R11 | AI generation cost abuse / poor output | Cost, bad sites | Medium | Caps, fallback engine, honest labelling (Backend) |
| R12 | Owner unavailable for checkpoints → team stalls or guesses | Delay / wrong product | Medium | Pre-agreed defaults §10.3, async screenshot reviews (PM) |
| R13 | WhatsApp/Social/Ads over-promised as automation | Refund disputes | Medium | Team-delivered copy, delivery-task transparency (Ops/PM) |
| R14 | Name/domain confusion (Louis Agent vs AgentLuice) in branding/invoices | Rebrand rework, client confusion | Medium | Rename sweep M1, D-01/D-02 decisions (PM) |

---

## 9. What QA will NOT sign off (explicit no-go list)
Fake payment/domain/WhatsApp success screens · unbadged mocks · placeholder prices presented as final · real-looking tax invoice without GSTIN · client data visible across accounts · paid template usable without purchase · "9 minute guaranteed" or ranking/income claims · admin accessible to client role · build passing only on builder's machine (fresh-clone unverified).

---

## 10. Decisions

### 10.1 Decision log template
| ID | Date | Decision | Options considered | Chosen | Decided by | Revisit when |
|---|---|---|---|---|---|---|
| D-xx | YYYY-MM-DD | … | A / B | … | Owner/PM | trigger |

Rule: a decision not in this log does not exist; code comments link decision IDs where assumptions live (seed prices, grace period, GST).

### 10.2 Conflicts in docs 01–03 — recommended resolutions (sign at M0)
| ID | Conflict | Doc 01 | Doc 02/03 | Recommendation |
|---|---|---|---|---|
| D-01 | Product name | AgentLuice | AgentLuice | **Louis Agent** everywhere user-facing (owner-confirmed); internal folder unchanged |
| D-02 | Domain | agentluice.com | agentluice.com | Owner picks final domain; examples use placeholder until bought |
| D-03 | Auth | Auth.js + JWT | Custom session, hashed opaque tokens (doc 03 §5) | **Custom session** (doc 03): fewer deps, role control, admin short sessions |
| D-04 | Grace period after expiry | 15 days site published | 3 days read-only grace (doc 03 §7.2) | **7 days** compromise: site up + banner, builder locked; owner confirms |
| D-05 | Prices | Seed assumptions ₹999/1,499/4,999/3,999, yearly 10× | `null` → "jald aa raha hai", never fake (doc 02 §10) | Seed assumptions **labelled test/placeholder in admin + README**, admin-editable; never presented as final; owner sets real before M9 |
| D-06 | GST | 18% added ex-GST display | GST-inclusive, server splits (doc 03 §8.2) | **GST-inclusive display** (SMB-friendly), split on invoice, stated on pricing |
| D-07 | Roles | CLIENT/TEAM/ADMIN | ADMIN/CLIENT only (doc 03 §2) | **ADMIN/CLIENT now**; team = admin accounts with audit; TEAM role later if needed |
| D-08 | Domain step | Skippable, gates publish only | Dashboard card first, dismissible/skip (doc 02 §4) | Skippable checklist; only publishing requires domain |
| D-09 | CRM | Built-in | Built-in (PDF's paid CRM rejected) | Built-in admin CRM + CSV export (agreed all docs) |
| D-10 | GEO/AI tile | Interest-capture only | Coming-soon/omit | Interest-capture tile, not sellable (agreed) |

### 10.3 Open owner decisions, ranked (default applies if no reply, so work never stalls)
1. **Final domain name** (louisagent.in/.com availability + purchase) — default: placeholder domain in config, `/s/[slug]` routing.
2. **Real plan + template prices** — default: D-05 seed assumptions, labelled placeholder.
3. **Seller legal name, GSTIN, address, state** — default: PROFORMA invoices, no real tax invoice.
4. **Refund + grace policy** — default: 7-day refund on unused services, templates non-refundable after use, 7-day grace (D-04); legal pages marked draft.
5. **Razorpay account/KYC** — default: test mode + manual-payment marking with audit.
6. **Domain registrar choice + margin** — default: buy-domain = pending queue, team registers manually.
7. **AI provider + monthly budget cap** — default: deterministic fallback generator, honestly labelled.
8. **Support email/WhatsApp number + response-time promise** — default: config-hidden until provided; UI claims nothing.
9. **Hosting choice** (Vercel/Railway/VPS) — default: runs in current VM for demo; production at M9.
10. **Brand assets** (logo, colours beyond Bahi-Khata system) — default: doc 02 identity ships as-is.

---

## 11. Immediate next steps (after owner approves this plan)
1. Owner signs M0: decision log §10.2 + ranked defaults §10.3 (or changes them).
2. PM names team members per role §1 (min. 5 core), DevOps creates repo + CI + branch rules.
3. M1 foundations + template design start in parallel; C1 identity checkpoint same day.
4. M2 contracts freeze → parallel build M3/M4 → M5 builder → M6/M7 → M8 QA gate.
5. Updates to owner per §6 template at every checkpoint; QA evidence attached, nothing claimed without test.
