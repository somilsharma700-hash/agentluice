# 65 — Louis Agent 10/10 Gates & Requirements (Master)

Date: 19 Dec 2026 · Owner order: honest 10/10, every link, every screen,
every entity, every part. First fix the gates, then teams work to them.
Top-notch only. No score inflation: the builder never scores own work;
an independent audit team + Devil's Advocate + Guardian score it.

## 0. Scope lock (current phase)

- Phase 1 = PDF product only: monthly/yearly Website, WhatsApp, Social,
  Ads (+GEO page) plans; template-first builder with fixed prompt
  suggestions; basic templates included, premium paid; client dashboard
  (domain setup, purchased = Active, rest = Upgrade); admin CRM
  (leads/orders/invoices/catalog/support).
- NOW: frontend first — smooth, user-friendly, beautiful, zero AI slop,
  English only, backend system basics so every flow works.
- LATER gates (listed in §17, not now): GST, legal, security hardening,
  real payment gateway, Hindi. Frontend must not show GST/legal terms or
  any demo/test/preview wording. No fake buttons: every control does its
  real job or does not exist. Payment click → done → redirect, presented
  as a live product.
- Brand: **Louis Agent** everywhere. Domain bought later by user.
- Standing rules: approval budget 0/1 batch; deploy + GitHub push
  hand-to-hand after every fix; responsive every device; benchmark
  scorecard with every delivery; Fixed ≠ Verified.

## 1. What 10/10 means (global rubric)

| Score | Definition (all must hold) |
|---|---|
| 7 | Works end to end, looks professional, but a trained eye finds generic/template traces, rough edges, or unverified screens. |
| 8 | Benchmark-equal: side-by-side with the named benchmark, no screen embarrasses us; every button verified; screenshots at 390/768/1440 reviewed by independent eyes; zero known P1 defects. |
| 9 | Benchmark-beating in at least one visible way per domain; real-user test passed (new person, no help, signup→publish); performance/a11y budgets met with evidence; edge states (empty/long/error/offline/refresh/logout) all designed, none accidental. |
| 10 | 9 + real customers using it, renewing, support load low, no P1/P2 open, independent team + Devil cannot find a material defect in two consecutive audits. 10 is earned in the market, not in code review. |

Rules of scoring:
- Overall = lowest domain score weighted, never a flattering average.
  One broken link caps its domain at 6 until fixed+verified.
- Evidence or it did not happen: screenshot, test output, live URL check.
- "Verified" only after actual test pass; code change alone = "Fixed".
- Any fake claim, fake button, demo/test wording, or invented number =
  automatic domain fail (≤5) until removed and re-verified.

## 2. Universal gates (every screen, every link)

Benchmark: Linear/Stripe product polish; Apple HIG touch targets;
Baymard UX research for commerce flows.

Measurable pass criteria:
1. Every link/button/form/dropdown tested by clicking, not reading code.
2. Loading, empty, error, success, disabled states designed for every
   data surface; double-click/duplicate submit impossible.
3. Back/forward/refresh/logout-login/other-device: state consistent,
   no lost work, return-to preserved.
4. Long text, missing image, huge numbers, zero records, 1000+ records:
   layout holds (truncate/paginate, never overflow).
5. Touch targets ≥44px; text contrast ≥4.5:1; visible focus ring;
   keyboard-only path complete; reduced-motion respected.
6. No horizontal scroll at 320/360/390/430/768/1024/1280/1440.
7. Copy: plain professional English, no AI-slop phrases
   (unlock/supercharge/seamless/revolutionize), no fake stats/testimonials.
8. Console clean; no failed network requests in normal flow.

Evidence: responsive matrix run (routes × widths, pass count),
screenshot set per screen (390/768/1440), click-test log, axe report.
Owner: Frontend Lead (top-2%: design-engineer who ships production
React/Next, owns design system + interaction details, portfolio at
Linear/Stripe standard). Devil: tries to break every control, hunts
fake buttons. Guardian: blocks delivery if any criterion lacks evidence.

## 3. Marketing site (/, /how-it-works, /faq, /contact, /trust, service pages)

Benchmark: Framer/Webflow marketing clarity; Shopify plain-language trust;
Durable onboarding promise.
- 10/10: visitor understands offer, price, and next step in 10 seconds;
  one primary CTA per screen; real product visuals (actual templates/
  dashboard), no stock/AI imagery; every claim provable on the site;
  contact route obvious; SEO metadata unique per page; OG image correct.
- Evidence: 10-second test with 3 fresh people (recorded answers),
  per-page metadata check, screenshot set, Lighthouse SEO ≥95.
- Owner: Product Designer + Copy Lead (top-2%: conversion copy without
  hype; typography/spacing systems). Devil: "why not just ChatGPT/Wix?"
  must have an on-page answer. Guardian: no unverified claim ships.

## 4. Plans & checkout (/plans, /checkout, /checkout/pay)

Benchmark: Shopify checkout (guest-visible summary, total before account),
Baymard (login wall = abandonment), Stripe pricing clarity.
- 10/10: monthly/yearly maths correct and labelled; deliverables,
  caps, exclusions on the plan itself; total due today visible before
  account creation; template+plan combined total in one line; no
  surprise charges; checkout survives refresh/back; payment click →
  done → redirect to dashboard with service Active; invoice visible.
- Evidence: price-maths test cases, guest-checkout screenshot, full
  purchase walkthrough recording/log, double-submit test.
- Owner: Commerce Frontend Engineer (top-2%: checkout/funnel specialist).
  Devil: hunts hidden costs and dead ends. Guardian: seed prices marked
  admin-editable internally; no GST/legal wording on frontend now.

## 5. Templates (/templates, /templates/[slug])

Benchmark: Shopify Theme Store (try-before-buy, honest previews),
Framer template gallery.
- 10/10: each template visually distinct (not one layout recoloured);
  8–10 trade-specific sections; preview bounded with internal scroll +
  sticky CTA (user never forgets it is a template); basic included vs
  premium price unmistakable; preview = what publish produces (WYSIWYG
  honesty); filter/search works; mobile preview readable, not shrunk desktop.
- Evidence: side-by-side template screenshots, preview-vs-published
  diff check, sticky-CTA mobile screenshot.
- Owner: Template Designer (top-2%: editorial web design per trade).
  Devil: "would a salon owner pay for this vs free Wix?" Guardian:
  sample content realistic, no fake reviews/ratings.

## 6. Builder (/builder, /dashboard/builder, /dashboard/builder/[siteId])

Benchmark: Webflow/Framer editor feel; Durable 9-minute promise.
- 10/10: choose template → fixed prompt suggestions → generate → edit
  with live preview (typing reflects instantly) → review → publish;
  honest progress (no false "done"); autosave never loses last edits
  (leave/refresh/tab-close flush); version history/restore/undo;
  click-to-edit + keyboard path; placeholder content blocks publish
  with clear fix guidance; first publish ≤9 minutes for a new user.
- Evidence: timed new-user test, autosave kill-test (close mid-edit),
  live-preview test suite, builder screenshots 390/1440.
- Owner: Editor/Builder Engineer (top-2%: canvas/editor interactions,
  state sync). Devil: tries to lose work and publish junk. Guardian:
  no fake AI claims; generation limits honest in UI behaviour.

## 7. Published customer site (/site/[subdomain])

Benchmark: customer's own site on Shopify/Wix — zero platform chrome.
- 10/10: no Louis Agent header/footer/branding on customer site;
  fast (LCP <2.5s), mobile-perfect, contact/WhatsApp actions work;
  unpublished/expired state graceful; SEO basics (title/meta/OG) from
  business data; custom-domain serving = later gate (§17), never
  claimed before it truly serves.
- Evidence: published-site screenshots, Lighthouse on a sample site,
  chrome-absence check. Owner: Frontend Lead. Devil: looks for platform
  leakage. Guardian: sample sites labelled internally only, customer
  sites never carry demo wording.

## 8. Client dashboard (/dashboard/*)

Benchmark: Shopify admin home (next action obvious), Stripe dashboard
clarity.
- 10/10: purchased = Active, rest = Upgrade, instantly scannable;
  one clear next action; domain setup guided step-by-step with real
  DNS values and honest status; orders/invoices correct numbers
  (paid-this-month = real payments only); support two-way works;
  notifications meaningful; mobile bottom nav + safe areas correct;
  session expiry returns user to where they were.
- Evidence: authenticated screenshots 390/768/1440 (currently the
  biggest evidence gap), number-accuracy tests, journey walkthrough.
- Owner: Dashboard Product Engineer (top-2%: SaaS dashboard UX).
  Devil: "why would the user return tomorrow?" Guardian: no wrong
  numbers, ever — wrong number = domain cap 6.

## 9. Admin CRM (/admin/*)

Benchmark: Linear/Stripe admin; Atomic CRM patterns.
- 10/10: full client profile opens from CRM (orders, services, site,
  support, activity); leads/orders/invoices/delivery kanban/catalog/
  support/audit/settings all fully working, no read-only decoration;
  search + pagination + mobile cards (no crushed tables); one
  consistent "needs attention" total; role-appropriate views;
  every admin action audited; prices/templates editable and reflected
  on frontend immediately.
- Evidence: admin click-test log per module, mobile admin screenshots,
  totals-consistency test. Owner: Admin Panel Owner, frontend+backend
  (top-2%: internal-tools/CRM specialist). Devil: tries every module
  as each role. Guardian: no client data exposure beyond role.

## 10. Auth & account (/login, /signup, /forgot, /reset, /verify, MFA, passkey)

Benchmark: Google/Apple sign-in ease; Shopify account flow.
- 10/10: signup preserves chosen plan/template; Google login and
  Face ID/passkey work on real phone; remember-me sensible per role;
  password reset actually completes; errors plain and specific;
  admin never passwordless (easy ≠ open); no ID/password shown anywhere.
- Evidence: real-device login test, reset walkthrough, error-state
  screenshots. Owner: Auth Engineer (top-2%: WebAuthn/OIDC).
  Devil: lockout and account-confusion paths. Guardian: credentials
  never in chat/code/logs/repo.

## 11. Backend system (flows behind the frontend)

Benchmark: Stripe-grade state integrity, invisible to user.
- 10/10 (current scope = basics that make frontend truthful): one
  source of truth per fact; order ≠ entitlement ≠ delivery kept
  separate; price snapshot at purchase; idempotent submits; expiry/
  renew/cancel/resume behave as UI promises; draft vs published
  snapshot; jobs retry, no silent failure; health endpoint truthful.
- Evidence: flow/edge test suites green with counts, state-machine
  tests. Owner: Backend Lead (top-2%: transactional systems).
  Devil: double-submit, replay, race conditions. Guardian: UI never
  promises what backend cannot do.
- Permanent database, real gateway, email, registrar, WhatsApp BSP:
  later gates (§17) — until then honest internal status, clean
  frontend presentation.

## 12. Performance

Benchmark: web.dev Core Web Vitals "good" on mid-range Android.
- 10/10: LCP <2.5s, CLS <0.1, INP <200ms on home/plans/templates/
  published site; images optimised/lazy; no layout shift from fonts/
  banners; bundle budget enforced; Lighthouse Performance ≥90 mobile.
- Evidence: Lighthouse reports per key route, field-check on phone.
  Owner: Performance Engineer (top-2%: Next.js rendering/bundle).
  Devil: slow-3G walkthrough. Guardian: no perf regression ships
  without note in fix register.

## 13. Accessibility

Benchmark: WCAG 2.2 AA; GOV.UK service standard.
- 10/10: axe zero serious/critical on all routes; keyboard-only full
  journey; screen-reader labels on every control; focus visible and
  logical; contrast ≥4.5:1; reduced-motion; 200% zoom holds layout.
- Evidence: axe report, keyboard walkthrough log. Owner: A11y
  Specialist (top-2%: inclusive design + ARIA). Devil: keyboard-only
  purchase attempt. Guardian: a11y regression = blocker.

## 14. Responsive & devices

Benchmark: Apple/Google responsive guidance; real-device truth.
- 10/10: 320→1440 matrix 100% pass (no overflow/wrap/cut buttons);
  tablet designed, not stretched phone; iPhone Safari safe areas,
  viewport, keyboard behaviour verified on real device; dashboard/
  admin authenticated screens screenshot-verified, not code-assumed.
- Evidence: matrix run output, real iPhone screenshots.
  Owner: Frontend Lead. Devil: smallest phone + largest monitor.
  Guardian: "code-audited mobile" never reported as verified.

## 15. Copy & trust

Benchmark: Shopify/Stripe plain English; Basecamp honesty.
- 10/10: every sentence earns its place; prices/totals in one place;
  contact route real and answered; no fake proof — real customer
  proof only when real; consistent Louis Agent naming everywhere
  (repo description included); FAQ answers the objections Devil raises.
- Evidence: copy audit checklist per page, claim-by-claim verification.
  Owner: Copy Lead. Devil: reads as sceptical shop owner. Guardian:
  unverified = removed or marked internally, never shipped as fact.

## 16. Team structure & responsibilities

| Role | Owns | Top-2% bar |
|---|---|---|
| Lead | Gates, sequencing, deploy+push hand-to-hand | Ships whole product, kills scope creep |
| Frontend/Design | §2–8,12–14 visual+interaction | Design-engineer, system thinker |
| Typography/Placement specialist | Type scale, spacing, block placement per screen | Editorial design portfolio |
| Builder Engineer | §6 editor | Editor/canvas interactions |
| Admin Owner (FE+BE) | §9 | CRM/internal tools |
| Backend Lead | §11 | Transactional integrity |
| QA (independent) | Evidence, regression, screenshots | Breaks what builders love |
| Product/Copy checker | §3,15 | Conversion + honesty |
| Devil's Advocate | Attacks product, answers own objections | Strongest honest case against us |
| Guardian | User rules, gates, honest report; can block delivery | Says no with evidence |

Process per slice: deconstruct → map (domain→screen→data→behaviour→
benchmark→gap) → build → self-test with evidence → independent check →
deploy+push → live verify → fix register update (Fixed/Verified) →
scorecard. Same failure twice = stop, diagnose, report.

## 17. Later gates (not now, in order)

1. Permanent database live + backup/restore drill.
2. Real payment gateway + refund proof; test payment off.
3. Custom domain serving + SSL; registrar flow.
4. Email (verify/reset/notifications) with SPF/DKIM/DMARC.
5. GST invoicing + legal identity/documents (CA/lawyer sign-off).
6. Security hardening round (pentest re-run, headers, rate limits).
7. Hindi language option.
8. WhatsApp BSP, AI provider caps, support staffing, pricing final.
Until each passes: internal status honest, frontend clean, no claim.

## 18. Current honest position (19 Dec 2026, pre-bundle)

Estimates from independent rounds (docs 57/59/64); re-score after
current frontend bundle deploys. Not builder self-scores.

| Area | Now | Gap to 10 (top items) |
|---|---|---|
| Marketing | ~7.5 | Screenshot-verified polish, 10-second test, real visuals |
| Plans/checkout | ~8 direction | Live verify guest summary, purchase walkthrough evidence |
| Templates | ~7.8 | Distinctness depth, preview=published proof |
| Builder | ~7.3 | Timed new-user test, editor feel, kill-test evidence |
| Published site | ~7 | Chrome-free verify, speed proof |
| Client dashboard | ~7 | Authenticated device screenshots (biggest gap) |
| Admin CRM | ~8 | Mobile cards/pagination evidence, role walkthrough |
| Auth | ~7.5 | Real-phone passkey/Google proof |
| Backend system | 8 code / 6.5 prod | Permanent DB + connections (later gates) |
| Performance | unverified | Lighthouse per route |
| Accessibility | partial | Full axe + keyboard journey |
| Responsive | 117/120 | 100% matrix + real iPhone |
| Copy/trust | ~7 | Claim audit, contact proof, real proof |
| **Overall** | **~7.7 FAIL 8 gate** | Frontend bundle + evidence, then independent re-audit |

Path: 7.7→8.5 frontend evidence+polish (now) · 8.5→9 real-user tests +
edge states · 9→10 real customers renewing + later gates (§17).
