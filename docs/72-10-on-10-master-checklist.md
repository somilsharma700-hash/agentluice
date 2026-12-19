# 72 — Agent Louis 10/10 Master Checklist (honest, domain by domain)

Date: 19 Dec 2026 · User order: team structure step by step, complete
benchmark checklist every domain, nothing missing, research how to reach
10/10, then work domain by domain. Master plan: Muse Operating
Blueprint + rulebook (`~/workspace/your_files/muse-operating-rulebook.md`).

## 0. Brutal truth first (score honesty)

- **User-eye score today: 2/10 max.** Reason: home was changed to
  B Minimal SaaS (white/blue) while other screens/logo/footer still
  carried old colours — colour inconsistency = user cannot trust it.
  Until ONE design system is verified on every screen by screenshot,
  user score stays ≤2 no matter how many tests pass (rulebook rule 9).
- Code score is reported separately and never blended.
- Earlier 6–7.7/10 ratings were inflated (code-running scored as
  user quality). That failure is recorded; it must not repeat.
- 10/10 is NOT a code-review score. 10 = real customers using,
  renewing, low support load, two consecutive independent audits with
  no material defect. Anything less is labelled honestly.
- Below 8/10 = FAIL. A gate not tested = NOT TESTED, never PASS.
- Statuses used everywhere: PASS / FAIL / BLOCKED / PARTIAL / NOT TESTED.
- Fixed ≠ Verified. Verified needs evidence: screenshot, test count,
  live check.

## 1. Scope lock (what we are building)

Phase 1 = PDF product only:
- Monthly/yearly plans: Website, WhatsApp, Social Media, Ads (+GEO page)
- Template-first builder, fixed prompt suggestions per template,
  basic templates included, premium templates paid (Shopify-theme style)
- Client dashboard: domain setup (subdomain / buy / own), purchased =
  Active, rest = Upgrade
- Admin CRM: leads, orders, invoices, catalog, delivery, support
- Marketing site 7–12 pages

NOT now (later gates §20): GST/legal wording on frontend, Hindi,
real payment gateway, permanent DB, custom-domain serving, email
provider, WhatsApp BSP, voice agents, e-commerce OS, consultation/
idea-brief platform. No fake buttons, no demo/test wording on
frontend, English only, payment click → done → redirect for now.

Brand: **Agent Louis** (exact spelling). Design direction chosen by
user: **B Minimal SaaS** (white/blue). Logo work paused by user —
existing mark only, monochrome, no new logo exploration.

## 2. Team structure (step by step, who owns what)

| # | Role | Owns | Bar |
|---|---|---|---|
| 1 | Lead / Integrator | Sequence, gates, deploy+push hand-to-hand, final report | Kills scope creep, one accountable owner |
| 2 | Product checker | Scope vs PDF, user journey, Devil questions | Independent of builders |
| 3 | Frontend/Design owner | Design system, marketing, dashboard UI | Design-engineer, system thinker |
| 4 | Typography/Placement specialist | Type scale, spacing, block placement, colour tokens | Editorial portfolio standard |
| 5 | Builder engineer | Template builder/editor | Editor interactions, autosave |
| 6 | Admin owner (FE+BE) | Admin CRM end to end | Internal-tools/CRM specialist |
| 7 | Backend lead | Orders/entitlements/delivery, data integrity | Transactional systems |
| 8 | Auth engineer | Login/signup/reset/MFA/passkey/Google | WebAuthn/OIDC |
| 9 | QA (independent) | Screenshots, click tests, regression, evidence | Breaks what builders love |
| 10 | Security checker | Ownership, secrets, abuse, rate limits | OWASP ASVS mindset |
| 11 | Copy/trust checker | Plain English, claims, price clarity | Conversion without hype |
| 12 | Devil's Advocate | Attacks product, answers own objections, demands change | Strongest honest case against us |
| 13 | Guardian | User rules, approval budget, honest score; can BLOCK delivery | Says no with evidence |

Rules: builder never sole-passes own work. Approval budget 0 or
1 batch. Same failure twice = stop, diagnose, report. One screen /
one domain slice at a time, screenshot proof, user approval before
next major screen. Deploy + GitHub push hand-to-hand after each
verified slice (push currently BLOCKED by GitHub 403 — see §19).

## 3. How 10/10 is earned (research summary)

Benchmarks (named, not generic):
- Marketing clarity: Framer / Webflow / Durable (simple promise,
  product visual, price visible)
- Commerce/checkout: Shopify + Baymard Institute checkout research
  (guest-visible summary, total before account; forced account
  creation is a documented abandonment cause —
  https://baymard.com/research-articles/make-guest-checkout-prominent)
- Templates: Shopify Theme Store (try-before-buy, honest preview)
- Builder: Webflow/Framer editor feel, Durable speed promise
- Dashboard: Shopify admin home (next action obvious), Stripe clarity
- Admin: Linear/Stripe admin, Atomic CRM patterns
- Performance: web.dev Core Web Vitals good thresholds
  LCP ≤2.5s, INP ≤200ms, CLS ≤0.1 (75th percentile)
- Accessibility: WCAG 2.2 AA (contrast ≥4.5:1 normal text,
  target size ≥24px AA minimum; we hold 44px product bar)
- Auth ease: Google/Apple sign-in, Shopify account flow

Score ladder:
- 2 = inconsistent/confusing to a real Indian shop owner (today)
- 5 = understandable, works, but generic/rough, proof missing
- 8 = benchmark-equal side-by-side, every button verified,
  screenshots 390/768/1440 independently reviewed, zero P1
- 9 = benchmark-beating somewhere visible + real-user test passed
  (new person, no help, signup→publish) + edge states designed
- 10 = 9 + real customers renewing + two clean independent audits

Overall = weakest domain, never a flattering average. One broken
link / fake claim / wrong number caps that domain until re-verified.

## 4. Universal checklist (every screen, every link)

- [ ] 5-second test: what is it, who for, price, proof, next step
- [ ] One primary CTA per screen; placement checked by eye
- [ ] Every link/button/form/dropdown click-tested, not code-read
- [ ] Loading / empty / error / success / disabled states designed
- [ ] Double-click / duplicate submit impossible
- [ ] Back / forward / refresh / logout-login / other device: no lost work
- [ ] Long text, missing image, huge numbers, 0 records, 1000+ records hold layout
- [ ] No horizontal scroll 320/360/390/430/768/1024/1280/1440
- [ ] Touch targets ≥44px, contrast ≥4.5:1, visible focus, keyboard path
- [ ] Copy plain English, zero AI-slop phrases, zero fake stats/reviews
- [ ] Console clean, no failed network requests in normal flow
- [ ] Screenshot evidence 390/768/1440 reviewed by independent eyes
Status today: PARTIAL (responsive/screenshot rounds exist; consistency FAIL)

## 5. Design system & brand consistency (FIRST domain to fix)

Benchmark: Linear/Stripe single-system discipline.
- [ ] One token set: colour, type scale, spacing, radius, shadow — B Minimal SaaS
- [ ] Same header/footer/logo (monochrome) on marketing, dashboard, admin, auth
- [ ] Logo one colour everywhere; favicon/app-icon/OG match
- [ ] Buttons/cards/inputs/badges identical components, no one-off styles
- [ ] Customer published sites carry customer brand, not Agent Louis chrome
- [ ] Colour audit: grep hex values, every colour justified by token
- [ ] Screenshot contact sheet: all key screens side by side, one family
Status: FAIL today (home B vs old screens/logo colours) → execution started
Evidence needed: contact sheet + hex audit + independent eye check
Gap step: tokens first, then screen-by-screen migration, verify each

## 6. Marketing site (/, how-it-works, faq, contact, trust, service pages)

Benchmark: Framer/Webflow clarity, Durable promise, Shopify trust.
- [ ] Offer + price + next step understood in 5 seconds (Indian owner)
- [ ] Real product visual (actual dashboard/templates), no AI/stock imagery
- [ ] No eyebrow filler lines, no long English paragraphs in hero
- [ ] Every claim provable on site; contact route real or hidden (no fake)
- [ ] Unique title/meta/OG per page, sitemap/robots correct
- [ ] Service pages (WhatsApp/Social/Ads/GEO) distinct, deliverables clear
- [ ] FAQ answers Devil objections: why not ChatGPT/Wix/agency?
Status: PARTIAL/FAIL (home improved, rest inconsistent, proof/contact weak)

## 7. Plans & checkout (/plans, /checkout, /checkout/pay)

Benchmark: Shopify checkout, Baymard, Stripe pricing.
- [ ] Monthly/yearly maths correct, labelled, rounding in rupees
- [ ] Deliverables, caps, exclusions on the plan itself
- [ ] Total due today visible before account creation (guest summary)
- [ ] Plan + premium template combined total in one line
- [ ] No surprise charges; refresh/back safe; double-submit blocked
- [ ] Payment click → done → dashboard, service Active, invoice visible
- [ ] Pending order: Pay now / Cancel, never dead end
Status: PARTIAL (guest summary + click-done verified earlier; re-verify in B style)

## 8. Templates (/templates, /templates/[slug])

Benchmark: Shopify Theme Store, Framer gallery.
- [ ] Each template visually distinct, not one layout recoloured
- [ ] 8–10 trade-specific sections, realistic sample content, no fake reviews
- [ ] Preview bounded, internal scroll, sticky CTA, clearly a template
- [ ] Basic included vs premium price unmistakable
- [ ] Preview = published output (WYSIWYG honesty diff check)
- [ ] Filter/search works; mobile preview readable
Status: PARTIAL (8 templates exist; distinctness/preview-proof re-check pending)

## 9. Builder (/builder, /dashboard/builder/[siteId])

Benchmark: Webflow/Framer editor, Durable 9-minute draft.
- [ ] Template → fixed suggestions → generate → live edit → review → publish
- [ ] Honest progress (no false done), autosave flush on leave/refresh/close
- [ ] Version history / restore / undo / rollback
- [ ] Placeholder content blocks publish with clear fix guidance
- [ ] Click-to-edit + keyboard path; media upload validated, retry states
- [ ] Timed new-user test: first publish path measured, claim only if true
Status: PARTIAL (features exist; timed real-user test NOT TESTED)

## 10. Published customer site (/site/[subdomain])

Benchmark: customer site on Shopify/Wix, zero platform chrome.
- [ ] No Agent Louis header/footer/branding on customer site
- [ ] Mobile-perfect, contact/WhatsApp actions work, fast LCP
- [ ] Unpublished/expired graceful; SEO title/meta/OG from business data
- [ ] Custom domain never claimed until it truly serves (later gate)
Status: PARTIAL (chrome-free claimed; speed/evidence re-check pending)

## 11. Client dashboard (/dashboard/*)

Benchmark: Shopify admin home, Stripe dashboard.
- [ ] Purchased = Active, rest = Upgrade, scannable in 5 seconds
- [ ] One clear next action, correct order (plan → builder → domain)
- [ ] Domain setup guided, real DNS values, honest status
- [ ] Orders/invoices numbers correct (real payments only in revenue)
- [ ] Support two-way, notifications meaningful, mobile nav/safe areas
- [ ] Authenticated screenshots 390/768/1440 (evidence, not code assumption)
Status: PARTIAL (next-step fixed; B-style + device evidence pending)

## 12. Admin CRM (/admin/*)

Benchmark: Linear/Stripe admin, Atomic CRM.
- [ ] Full client profile: orders, services, site, support, activity
- [ ] Leads/orders/invoices/delivery/catalog/support/audit/settings all working
- [ ] Search + pagination + mobile cards, no crushed tables, tabs not cut
- [ ] One consistent needs-attention total; role-appropriate views
- [ ] Every admin action audited; price/template edits reflect on frontend
- [ ] No client data beyond role; purpose-bound access where sensitive
Status: PARTIAL (modules exist; B-style + role walkthrough evidence pending)

## 13. Auth & account (login/signup/forgot/reset/verify/MFA/passkey)

Benchmark: Google/Apple ease, Shopify account.
- [ ] Signup preserves chosen plan/template; errors plain and specific
- [ ] Google login + passkey/Face ID proven on real phone (keys pending = BLOCKED)
- [ ] Password reset completes end to end; remember-me per role sensible
- [ ] Admin never passwordless; MFA recovery drill; no lockout dead end
- [ ] No ID/password shown anywhere; credentials never in chat/code/logs
Status: PARTIAL/BLOCKED (password+MFA code exists; Google/passkey proof pending)

## 14. Backend & data integrity

Benchmark: Stripe-grade state integrity.
- [ ] One source of truth; order ≠ entitlement ≠ delivery
- [ ] Price snapshot, idempotent submits, replay/race blocked
- [ ] Expiry/renew/cancel/resume/grace behave as UI promises
- [ ] Draft vs published snapshot; jobs retry/dead-letter, no silent fail
- [ ] Ownership check on every data access (IDOR tested)
- [ ] Permanent DB + backup/restore drill (later gate, BLOCKED today:
      live SQLite preview, redeploy can reset user data)
- [ ] Health endpoint truthful; logging/error tracking wired
Status: PARTIAL code / FAIL production (user score capped by data-reset risk)

## 15. Performance

Benchmark: web.dev Core Web Vitals good, mid-range Android.
- [ ] LCP ≤2.5s, INP ≤200ms, CLS ≤0.1: home/plans/templates/published
- [ ] Images optimised/lazy, font swap no shift, bundle budget
- [ ] Lighthouse mobile ≥90 performance, ≥95 SEO on key routes
Status: NOT TESTED properly (no current Lighthouse evidence set)

## 16. Accessibility

Benchmark: WCAG 2.2 AA, GOV.UK standard.
- [ ] axe zero serious/critical all routes
- [ ] Keyboard-only full journey incl. purchase; focus visible/logical
- [ ] Labels on every control, contrast ≥4.5:1, reduced-motion, 200% zoom
Status: PARTIAL (axe rounds earlier; full journey NOT TESTED)

## 17. Responsive & devices

Benchmark: real-device truth over emulator claims.
- [ ] Matrix 320→1440, 100% pass, tablet designed not stretched
- [ ] iPhone Safari safe areas/keyboard verified on real device
- [ ] Authenticated dashboard/admin screenshot-verified
Status: PARTIAL (matrix rounds pass; real-device + B-style re-run pending)

## 18. Copy, trust, SEO, basics

Benchmark: Shopify/Stripe plain English, Basecamp honesty.
- [ ] Agent Louis naming everywhere (site, metadata, repo, invoices)
- [ ] Price/total in one place; contact real or hidden; no fake proof
- [ ] Favicon, app icon, manifest, OG, sitemap, robots, 404/error, loading
- [ ] Analytics/social handles/business email only when real accounts exist
Status: PARTIAL (basics mostly present; naming/contact/proof gaps remain)

## 19. Release, deploy, GitHub, operations

- [ ] Deploy + push hand-to-hand after every verified slice
- [ ] Live smoke + main flow walked on live URL before reporting live
- [ ] GitHub push working (today BLOCKED: 403 write access; local commits safe)
- [ ] Rollback path known; framework/deploy config cannot 404 production
- [ ] Fix register: Fixed vs Verified separate, mistakes logged with gate missed
Status: PARTIAL/BLOCKED (deploy works, push blocked, 404 incident recorded)

## 20. Later gates (in order, not now)

1. Permanent DB (Neon) live + backup/restore drill — BLOCKED on login approval
2. Real payment gateway + refund proof, test payment off
3. Custom-domain serving + SSL + registrar flow
4. Email provider + SPF/DKIM/DMARC, verify/reset/notifications
5. GST invoicing + legal identity/documents, professional sign-off
6. Security hardening re-run (pentest, headers, scanners installed then)
7. Hindi option
8. WhatsApp BSP, AI provider + cost caps, support staffing, final pricing
9. Trademark/logo finalisation (only when user restarts logo work)
10. Real customer pilot, renewal proof → only then 9→10 discussion

## 21. Execution order (domain by domain)

1. §5 Design system consistency (tokens → all screens → contact sheet)
2. §6 Marketing + §18 naming/copy basics
3. §7 Plans/checkout re-verify in B style
4. §8 Templates + §9 Builder evidence
5. §11 Dashboard + §12 Admin in B style, authenticated screenshots
6. §13 Auth proof, §14 backend defects, §15/16/17 evidence runs
7. Independent audit + Devil + Guardian re-score (user-eye first)
8. Later gates §20 only on user direction / approvals needed

Each slice: deconstruct → map → build → self-test evidence →
independent check → deploy (+push when unblocked) → live verify →
register update → scorecard (code score and user score separate).

## 22. Current scorecard (honest, 19 Dec 2026)

| Domain | User-eye | Code | Status |
|---|---:|---:|---|
| Design consistency | 2 | — | FAIL, execution started |
| Marketing | 2 | PARTIAL | FAIL |
| Plans/checkout | 2 | PARTIAL | PARTIAL |
| Templates/builder | 2 | PARTIAL | PARTIAL |
| Dashboard/admin | 2 | PARTIAL | PARTIAL |
| Auth/backend prod | 2 | PARTIAL | BLOCKED (DB/payment) |
| Performance/a11y | — | NOT TESTED | NOT TESTED |
| **Overall** | **2/10** | separate | **FAIL, real money NO-GO** |

Next step to close gap: finish §5 consistency with screenshot
contact sheet, then re-score user-eye before any other claim.

## 23. Evidence appendix (19 Dec 2026 audits)

- Inventory: 50 page routes, 22 API handlers, 40 Prisma models,
  8 templates, 5 seed plans (prices admin-editable, NOT final).
- Design at HEAD: two visual products (blue home vs cream/green/gold
  rest, gold orbit logo, Louis Agent wordmark). Working-tree B
  conversion (sibling team, execution started): tokens/font/in-app
  logo/header unified white/blue, Agent Louis name. Still open:
  public/brand gold assets (two logos), pill vs rounded-xl shape
  language, old green shadows/motifs, name leftovers
  (admin@louisagent.in, louisagent.site), visually NOT TESTED.
- Backend: code breadth real (auth/RBAC/MFA/passkey, checkout/
  webhook/refund, builder/publish, CRM). Production FAIL: live
  SQLite preview (redeploy resets data), no Razorpay keys/KYC,
  email unconfigured, registrarRegister() unimplemented, no
  host-based domain serving, Google/passkey keys missing.
- Tests last green pre-B-home (doc71): smoke 38/38, pdf-flow 56/56,
  edge 35/35, security 41/41, acceptance 31/31, rbac 57/57,
  mfa 44/44, easy-auth 16/16. Current tree NOT TESTED.
  CI screenshot job is non-blocking — must gate before 8/10 claim.
- Research additions: checkout fields aim ≤8 (Baymard), premium
  template preview/customise before pay, publish blocked until
  entitlement, Active never re-sold, invoice Paid only with payment
  evidence, lead→order→invoice→Active one traceable chain.
