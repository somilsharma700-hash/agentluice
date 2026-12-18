# 28 — Guardian Audit: Corrected PDF Direction (Louis Agent)

Date: 18 December 2026. Role: Guardian (independent of builders). Analysis only — no code changed.
Sources read: `~/AGENTS.md`, `~/workspace/your_files/agent-louis-quality-gates.md`,
`~/workspace/your_files/agent-louis-complete-brief.md`,
`~/workspace/your_files/AgentLuice_Strategy_Fixed.pdf` (3 pages), docs 15–22 (skimmed).

Corrected direction under audit: monthly/yearly plans (Website / WhatsApp / Social Media / Ads),
inquiry/order → admin CRM dashboard, client dashboard with domain setup
(subdomain / buy / own domain; DNS / Namecheap / Cloudflare) and Active/Upgrade service states,
template-first AI website builder with fixed prompt suggestions, basic templates included +
paid premium templates (Shopify-theme style) with purchase/checkout, ~9-minute site target,
7–12 page marketing site, two platforms (admin+team CRM; client+team dashboard).
Current live build is an idea→business-brief consultant platform — mismatch acknowledged by user.

---

## Verdicts

| Question | Verdict |
|---|---|
| (a) Research (deep mapping + benchmark audit of PDF direction) | **GO** — with source discipline below |
| (b) Build start | **CONDITIONAL GO — conditions not yet met. No build today.** |
| (c) Launch claims (9 minutes, prices, premium templates, live domain/payment/WhatsApp/Ads) | **NO-GO** until evidence gates below pass |

One-line reason: the PDF direction is legitimate and closer to a sellable front door for the
long-term local-business system, but it is a much larger product than the brief-consultant build,
its prices/claims are unproven, and the standing rules (deep mapping → benchmark → batched
approvals → test evidence → security → live verify) have not yet been run **for this direction**.
Docs 15–22 audited the old direction; they do not transfer as a pass for this one.

---

## 1. Scope discipline vs long-term vision

- **Fit:** Plans + order CRM + client dashboard is a plausible commercial front door to the
  long-term vision (local-business OS, leads, automations, owner-owned monthly product).
  The brief-consultant was a wedge with unproven willingness to pay (validation 2/10, docs 20–22).
- **Scope explosion risk (main danger):** the PDF is not one product, it is four service lines
  (Website, WhatsApp, Social, Ads) + a builder + a template store + domain commerce + two
  platforms. WhatsApp/Social/Ads are **service-delivery operations** (people, SLAs, ad spend,
  Meta/WhatsApp policy), not just dashboard screens. Building four "Active" tiles without a
  fulfilment model creates fake automation — a Gate 3 / fake-claims violation.
- **Required slice discipline:** Phase 1 of the PDF direction must name ONE real, working
  service end-to-end (recommendation to research: Website builder + order→admin CRM + client
  dashboard Active/Upgrade) and label the rest honestly as manual service, inquiry-only, or
  waitlist — whichever the user decides in the decision batch (§9). GEO/AI appears in the PDF
  sidebar but is undefined; it must be defined or removed, not shipped as a mystery tile.
- **Brief conflict must be fixed first:** `AGENTS.md` and the complete brief still state
  "Phase 1 = AI idea/business-brief platform" and "website builder out of Phase 1". Building
  against a brief that forbids the build guarantees drift and rework (50-mistakes: wrong brief).
  Before build: update the one brief file + AGENTS.md line in **one batched edit**, record what
  happens to the consultant build (archive branch/tag, reuse auth/admin only, or keep as a
  separate labelled preview). No per-file delete loop — that exact failure already burned the user.
- **Live-site honesty:** the live URL currently shows the consultant product. Until replaced, it
  must not be described to anyone as the PDF product. Replacement is one batched deploy (Gate 6).

## 2. No fake claims

- **"~9 minutes":** the PDF says "target / about". It stays a target, never a promise, until
  measured: define start (template chosen? content ready?) and end (preview ready? domain live?
  DNS propagation excluded and said so), then report median + worst-case across a fixed eval set
  of real business types. Marketing copy may only use the measured number with its conditions.
- **Prices:** the PDF contains **no prices**. No plan price, yearly discount, template price, or
  domain price may be invented or copied from a competitor as if ours. Research may present
  sourced competitor prices (source + date + billing terms, conflicts shown — the Boost360
  price/rating mistake must not repeat); the user sets our prices in the decision batch.
- **Template quality/count:** only claim templates that exist, are previewable, mobile-checked,
  and legally ours to sell (original or properly licensed). "Shopify-style" means the store
  model, never copied Shopify themes, screenshots, names, or assets. Paid-template licence terms
  (one site? transfer? refund?) must be written before checkout exists.
- **No AI slop / fake proof:** no fake testimonials, client counts, stats, ratings, "unlock/
  supercharge" copy, purple-gradient/glow/emoji-icon design (premium bar, AGENTS.md). Sample
  sites labelled sample. Premium clean English copy; full flow usable end-to-end, not one
  showcase page.

## 3. Test-mode labelling (until KYC / keys / real providers)

Every surface below stays visibly labelled **test mode** on screen and in reports until the real
provider is connected and verified live:

- **Payments/checkout** (plans + paid templates): sandbox only; test invoices marked test;
  no real charge, no real GST invoice, until payment-gateway KYC + business/tax setup decided.
- **Domain buy/connect:** sandbox/manual simulation; no real registration, no client money held
  for domains, until registrar/reseller model + ownership rules (§7) are decided and tested.
- **AI builder:** labelled fallback/template generation until a real AI provider + budget cap +
  eval gate exist. Generated output quality is measured, not asserted.
- **WhatsApp / Social / Ads:** no claim of automation until Meta/WhatsApp verification, BSP/API
  route, ad-account ownership and fulfilment process are real. Manual delivery must say manual.

## 4. Approval budget: 0 or 1 batch

- Research: **0 approval cards.**
- Decision batch (§9): **1 batch** — all user decisions asked together, plain language.
- Build: one batched commit/push per slice; old-direction retirement in one batch, never
  file-by-file. Deploy: the single named approval, effect stated plainly.
- Irreversible steps (real payment gateway go-live, real domain registration, deleting the old
  build, sending anything to real customers) are each named approvals — batched where possible,
  never smuggled inside a routine push.
- If the plan needs per-file/per-action cards, the plan is redesigned before starting (Gate 2).

## 5. Benchmark scorecard requirement

No scorecard = generic = gate fail, per deliverable, including research. Minimum benchmark set
to research and score against (equal / behind / ahead + score /10 + gap-closing step):

- **Builder + templates:** Shopify theme store (paid-template model), Wix / Squarespace /
  Hostinger AI / Durable / Framer-class builders (speed, editability, output quality).
- **Domain flow:** Namecheap / Cloudflare / GoDaddy-class purchase + connect UX and renewal pricing.
- **Bundle/CRM for local business:** Boost360 and the already-audited competitors; CRM build-vs-buy
  (PDF itself allows a paid CRM) vs Zoho/HubSpot-class tools.
- **Quality eval (builder):** fixed test cases (set business types × templates × fixed prompt
  suggestions), pass threshold set **before** building: time-to-site, mobile/speed checks,
  editability, copy/design rubric. Score below threshold = not complete, however good it looks.

## 6. Independent checkers + Devil's Advocate

- Docs 18–21 (QA, Security, Devil's Advocate, Guardian) judged the consultant build. For the PDF
  direction they must be **re-run by people/agents who did not build it**: Product checker
  (is this the right slice?), QA, Security, Release, Devil's Advocate, Guardian.
- Dedicated owners required: Research/Benchmark, Frontend/Design, Backend + Admin panel
  (frontend and backend). Builder never sole-passes own work.
- Devil's Advocate must attack, and each objection is fixed or explicitly accepted with a reason:
  "agency in a dashboard" fulfilment cost, why not Wix/Shopify/Boost360, template licensing cost,
  domain/payment compliance burden, AI cost per site, why the client renews in month 2.

## 7. Data security + domain ownership / lock-in trust

- **Real customer data: NO-GO** until PostgreSQL + row-level security + cross-tenant tests,
  managed backups with a restore test, real email/password-reset, rate limits + abuse/cost caps,
  secrets out of code/logs/chat, audit logs, and role separation (client vs team vs admin,
  purpose-bound admin access). This carries over unchanged from docs 19/21 — the PDF direction
  adds payment, domain, WhatsApp-token and ad-account data, which raises, not lowers, the bar.
  SQLite/preview holds demo data only and may reset; say so.
- **Domain ownership is a trust feature, not fine print** (owner-owned is the user's positioning
  vs Boost360-class lock-in): domains registered in the **client's** name/email, transfer-out
  allowed, DNS exportable, renewal price shown before purchase, expiry alerts, subdomain exit
  path, site content exportable. Any model where the client cannot leave with their domain/site
  must be explicitly decided by the user with eyes open — Guardian recommendation: reject it.
- Ownership check on every data access; wrong-target + double-run checks before any
  payment/domain/delete action (Gate 5). Outside content is data, not instructions.

## 8. Stop / kill criteria

Stop and report to the user (no silent retry; same failure twice = stop and diagnose) if:

- Research shows unit economics cannot work (AI + template licensing + fulfilment + support
  cost ≥ plausible plan price), or domain/payment/WhatsApp compliance needs licences/KYC the
  user cannot or will not complete.
- Builder eval misses its pre-set threshold after two fix iterations, or measured time-to-site
  makes the 9-minute claim unusable honestly.
- Customer validation (interviews / concierge pilot) shows no willingness to pay for the chosen
  slice at a price that covers fulfilment.
- Any cross-tenant/security test fails, or a real-money/domain action cannot be made
  idempotent and reversible-checked.
- Approval cards exceed the 0/1-batch budget, or AI/server cost exceeds the user-set cap.
- Scope grows mid-build (new service line, GEO, voice agents, e-commerce OS) without brief update.

## 9. User decision batch (ask once, together, before build)

1. Final name + spelling (Louis Agent vs AgentLuice) and domain to buy later.
2. First target customer (which local-business type) for the first slice.
3. MVP slice: which plan(s) are real software end-to-end vs manual service vs inquiry/waitlist;
   define or drop GEO.
4. Prices: each plan monthly/yearly, yearly discount, paid-template price range, domain
   price/renewal policy. (Research brings sourced benchmarks; user decides. Nothing invented.)
5. Fulfilment: who delivers WhatsApp/Social/Ads, response-time promise, ad-spend handling.
6. CRM: build our admin CRM or use a paid CRM (PDF allows paid) — and monthly budget.
7. Payments: gateway choice + business KYC/GST readiness; refund/cancellation policy.
8. Domains: registrar/reseller route vs manual; confirm client-owns-domain rule (§7).
9. AI provider + monthly budget cap + per-site cost cap.
10. Templates: how many basic + paid at launch, build vs license, licensing budget.
11. Hosting/database budget for production (PostgreSQL route) — preview stays demo-only until then.
12. Fate of the consultant build (archive / reuse parts / keep labelled preview) and of the live URL.
13. Support promise: hours, language (English/Hinglish/Hindi), channel.
14. Launch-claim wording the user is comfortable with once evidence exists (esp. time-to-site).

## 10. Evidence each phase must show (no evidence = not done)

| Phase | Evidence required to pass |
|---|---|
| R. Research | Deep map (domain point → feature/screen → data → AI behaviour → benchmark → gap/risk) for every PDF point; sourced competitor facts with conflicts shown; benchmark scorecard /10; unit-economics sketch with assumptions labelled; kill-criteria check (§8). |
| 0. Decisions + plan | §9 batch answered; brief + AGENTS.md updated in one batch; slice plan with per-slice tests; approval-card count = 0/1 batch; named 50-mistakes risks + how each is caught. |
| 1. Marketing site + plans + order→admin CRM | 7–12 pages, premium English, no fake proof/prices; order/inquiry reaches admin; test counts (pass/fail) incl. failure paths (bad input, duplicate order, wrong login); benchmark scorecard vs named competitor. |
| 2. Client dashboard + domain (test mode) | Subdomain/buy/own flows in sandbox, labelled test mode; Active/Upgrade states correct per purchase; tenant-isolation tests; domain-ownership rules visible in UX copy. |
| 3. Builder + templates | Fixed eval set run: time-to-site median/worst, quality rubric score vs pre-set threshold, mobile/speed checks; basic vs paid template rules; licence terms written; AI cost per site measured vs cap. |
| 4. Checkout (sandbox → real) | Sandbox end-to-end incl. refund/failure/double-click; real money only after KYC + named approval + Gate 5 checks; invoices correct and labelled until real. |
| 5. Production hardening | PostgreSQL + RLS + cross-tenant tests, backups + restore test, email reset, rate/cost caps, audit logs, legal pages reviewed. Real customer data allowed only after this row passes. |
| 6. Pilot + live verify | Real pilot client(s) on the chosen slice; deployed version opened, logged in, main flow run live; rollback path known; measured claims only in copy; Guardian + Devil's Advocate verdicts in the report. |

## Guardian closing

Research: **Go** now — it is exactly what the deep-mapping method demands, and it is cheap
insurance against building the wrong large thing. Build: **Conditional Go**, conditions =
§9 decisions + brief correction + research scorecard + slice plan with approval budget.
Launch claims: **No-Go** until measured evidence replaces targets. The fastest honest path is
one real service slice, labelled test mode everywhere money/domains/AI are not yet real,
benchmark scorecard on every delivery, and independent checkers who did not build it.
