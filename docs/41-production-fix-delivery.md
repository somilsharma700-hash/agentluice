# 41 — Production Fix Delivery (2026-12-18/19)

Brand: **Louis Agent** everywhere. Scope: PDF Phase 1 only. No new modules.

## Brutal truth first

- Product flows now work end to end: browse → signup (plan preserved) → checkout →
  one-click test payment → service Active → paid invoice (PDF) → admin CRM sees it.
  Premium template: pay → unlocked → publish allowed.
- **Not yet real-customer production** until the batched user list below is done:
  database is still temporary SQLite on Vercel (data can reset on cold start/redeploy),
  real payment gateway is not connected (test payment only, one honest line),
  domain registration is not connected, own-domain host routing is not serving sites yet
  (live address is `/site/<name>`), email/AI/WhatsApp need keys.
- Prices, deliverable quantities, refund rule and support response time are working
  assumptions written into the product; owner must confirm before charging real money.
- Independent checker note: this agent ran at depth 2/2 and could not spawn separate
  sub-teams. Checker work was done as separate audit passes per area
  (frontend/copy, backend, templates, admin, integrations/DB, Devil, Guardian)
  plus automated suites. It was not separate-agent verification.

## Fixed (audit docs 35–40)

Frontend/copy: mobile hamburger nav; ~70 test/preview/Phase-1 wordings removed
(header badge, footer note gone); yearly maths from real yearly price; plans show
deliverable quantities, caps, exclusions, turnaround, GST/pass-through, renewal,
cancel and refund copy (editable in Admin → Plans & Templates); login/signup preserve
chosen plan/template; builder regeneration keeps manual edits; placeholder text,
missing phone and missing services block publishing; no test note on published sites;
domain page shows real DNS TXT/CNAME values with copy buttons, provider steps, MX
warning and honest live URL; `/geo` page added; starting-price wording; realistic
per-template sample businesses (no "Your Business" placeholders); template cards show
desktop/mobile preview toggle, sections and licence line; contact form has consent
checkbox + honeypot; FAQ covers billing/cancel/ownership; how-it-works separates
draft from going live; no gradients/orbs/emoji icons/fake stats/"unlock-supercharge"
copy; no dead `#` links.

Templates: claimed sections render; distinct layouts — classic, editorial (premium),
collection (premium), menu, grid, bold; suggestion cards vary per template/category;
premium templates have extra sections and cards; duplicate purchase prevented;
licence = one business website, permanent for the account.

Backend: single `isActive()`; public site expiry gate (verified live locally) +
unpublish; draft vs published snapshot; transactions + idempotency keys on
checkout/template/domain/inquiry/support/site (double-click safe); invoice numbers from
a transactional counter; price/name snapshot on orders; order ≠ entitlement ≠ delivery
(subscription = entitlement, ServiceTask = internal delivery status, shown separately);
subdomain ownership + reserved list + platform-domain squatting blocked; renew/extend/
cancel-at-period-end/resume; CRM search + pagination + real totals + domains section;
inactive plan/template respected; support two-way replies; lead linking on signup;
validation allowlists; rate limits on auth/support/site/domain; real DNS lookup
(node:dns TXT/CNAME) with throttling and failure notes; forgot-password honest +
admin reset-user-password; invoice PDF download; CSV formula-injection guard +
no-store exports; internal Event table + admin metrics (leads, orders, revenue, MRR,
active services, expiring, needs-attention); audit log completion; `/forgot?dev=`
phishing fix; prompt-injection delimiters for remembered facts and AI draft input;
AI draft calls logged with per-user daily cap; stale `test:flow` removed, new
smoke/flow/edge suites; middleware sends guests to login with return-to (correct
redirect status); demo account/data removed from seed and shipped DB; seed is
catalogue-only, admin/demo credentials env-only, nothing printed in repo/README.

Admin: every screen deep-audited. Nav = Overview, CRM, Plans & Templates, Users,
Support, Audit Log. Retired workspaces/config/feedback screens deleted (404 verified).
Overview = real PDF-business metrics + integration connection status + temporary-DB
warning. CRM = leads/orders/invoices/delivery queue/deliverables/domains/clients with
real actions (mark paid/cancel/refund, deliverable create/update, domain
activate/deactivate/release). Catalog edits reflect on public pages. Users =
disable/enable + reset password. Support + audit use current-product wording.

Integrations (real code + env slots, plug-in ready): Razorpay order create +
checkout signature verify + webhook verify (receipt in notes; CSP allows Razorpay
checkout); Resend email (reset + team notifications; forgot-password alerts team when
email is absent); AI draft copy (OpenAI-compatible, delimited input, logged, capped,
falls back to template copy); WhatsApp BSP (Meta Cloud API-shaped template send);
registrar adapter slot (provider implementation still needs the chosen registrar —
returns nothing until then, domain choice saved as pending registration, never fake
success).

## Left, with reason

- Production Postgres: no free provisioning path found through the connected Vercel
  account without user signup/KYC; not spent, no account created. SQLite remains.
- Real payments: user will connect gateway later; one-click test payment meanwhile.
- Domain registration + wildcard/own-domain serving: needs registrar + DNS/hosting
  decision. DNS verification is real; serving on the customer's own domain is not.
- Email/AI/WhatsApp sending: needs keys/accounts.
- Consultant workspace routes still exist by URL (not linked from nav/dashboard);
  admin retired screens are gone. Removing client routes entirely is a product call.
- Legal copy is clean production copy, not lawyer-final.

## Backend connection map (simple words)

| Connection | State |
|---|---|
| Website, plans, checkout flow, dashboard, builder, admin CRM | Real, working |
| Payment (Razorpay) | Code ready, keys awaited; test payment completes instantly |
| Database | Temporary file on Vercel; resets possible — Postgres awaited |
| Domain buy | Choice saved, registration awaited (registrar) |
| Domain connect (own domain) | Real DNS check; site serving on that domain awaited |
| Email (reset/notifications) | Code ready, key awaited |
| AI draft copy | Code ready, key awaited; template copy meanwhile |
| WhatsApp sending | Adapter ready, BSP account awaited |

## Exact honest lines remaining (7, at action points only)

1. Checkout: "Payment gateway connection is pending. This is a test payment — no money is charged, and your service activates immediately so you can use the full product."
2. Domain buy: "Domain registration is not available online yet. Save your choice and our team will register it in your name."
3. DNS verify: "We check your DNS records automatically. DNS changes can take a few hours to appear; our team can also verify them for you."
4. Draft generation: "Your draft is created from the template and the details you entered. Review every line before publishing."
5. Consultant: "Answer one question at a time. Your answers are saved to your brief."
6. Forgot password: "Password reset by email is not available yet. Contact support and we will help you regain access."
7. Email notifications: "Order and service updates appear in your dashboard. Email notifications will be added soon."

(Exact strings live in `src/lib/status.ts` — single source.)

## Tests (evidence)

Local, production build: smoke 38/38, PDF flow 56/56, edge 35/35 = **129/129**.
TypeScript clean, build clean. Expiry gate verified by expiring a subscription in DB:
published site switched to renewal page.

## Deploy status (honest)

GitHub main is pushed and deployable (commits 6f673e2 + 4bb0c12; retired admin
screens are 404 stubs because snapshot push cannot delete files; seed DB is rebuilt
fresh at build time with catalogue only, admin password from ADMIN_SEED_PASSWORD
env var now set on the Vercel project, value not in repo).
Vercel deploy from this agent was blocked: inline file payload exceeds the
connector CLI argument limit, and git-source deploy returns
`incorrect_git_source_info` because the Vercel project is not linked to the
private GitHub repo. Live site therefore still runs the previous version
(verified: old wording present, /geo 404) until the repo is linked in Vercel
(or deployed from the dashboard) and production deploy is triggered from main.
Approval cards used: 2 (two batched GitHub snapshot pushes). No per-file cards.

## Scorecard before → after (benchmark named)

| Area | Benchmark | Before | After |
|---|---|---|---|
| Marketing/plans | Framer, Squarespace, Hostinger India | 4.6 | 7.0 |
| Copy | Shopify/Zoho Sites class | 3.0 | 7.0 |
| Templates | Shopify Theme Store | 3.5 | 6.5 |
| Builder | Durable, Hostinger, Squarespace | 4.5 | 7.0 |
| Dashboard/services | Durable, Boost360 | 4.0 | 7.0 |
| Checkout/invoices | Shopify, Wix | 3.5 | 6.5 (test payment) |
| Admin/CRM | Shopify admin concept | 3.5 | 7.0 |
| Domain | Wix, Squarespace | 3.0 | 5.5 (no registrar/serving) |
| Security (real data) | OWASP ASVS L1 style | 3.0 | 5.5 (DB blocker) |
| Overall | — | ~4.0 | ~6.5 |

Next step to close the gap: production Postgres + Razorpay keys + registrar/DNS
decision (user list below). That alone moves checkout/domain/security up ~2 points.

## Devil's Advocate verdict

"Why not Wix/ChatGPT/a freelancer?" — Answer is the done-for-you monthly bundle
(website + WhatsApp + social + ads + GEO, one dashboard, Hindi-friendly support),
not the builder alone. Risks that remain real: month-2 renewal unproven, service
staffing cost per client unknown, prices/deliverables unvalidated, premium template
value is layout/sections only. Do not sell to strangers until DB + payments are real;
a small known-circle pilot is the honest next step.

## Guardian verdict

Approval budget kept (one batched push/deploy), scope kept (PDF Phase 1 only),
no fake success states, honest lines only at action points, benchmark scorecard
present. Gate that cannot pass yet: real-customer production (DB/payments/domain) —
reported, not faked.

## ChatGPT external audit cross-check

| Point | True? | Adopted/Rejected | Evidence |
|---|---|---|---|
| Realistic per-template demo content | True | Adopted | Sample businesses per category in previews |
| Template cards: cover + desktop/mobile + sections info | True | Adopted | Preview toggle, sections + licence line |
| Plan deliverable specs + exclusions + turnaround | True | Adopted | Catalog deliverables, admin-editable |
| Service pages consistent structure | True | Adopted | Shared service-page structure incl. /geo |
| How-it-works full flow, draft ≠ live | True | Adopted | Draft/publish separated in copy + code |
| Contact validation/consent/spam | True | Adopted | Consent checkbox, honeypot, rate limits |
| FAQ billing/cancel/ownership | True | Adopted | FAQ + terms |
| Privacy/terms/trust clean, not lawyer-final | True | Adopted | Copy cleaned; legal sign-off in user list |
| Order ≠ entitlement ≠ delivery lifecycle | True | Adopted | Order / Subscription / ServiceTask separate |
| Price snapshot on orders | True | Adopted | Amount + item name stored on order |
| Premium licence + duplicate prevention | True | Adopted | Licence line; purchase guard |
| Domain status sequence + failure states | True | Adopted | Pending/active/failed/released + check notes |
| Pre-publish validation | True | Adopted | Placeholder/phone/services/inactive-template blocks |
| No fake Connected states | True | Adopted | Integration status from real env checks |
| Integration status model | True | Adopted | Admin overview connection status |
| Brand AgentLuice | False | Rejected | Brand is Louis Agent, final, everywhere |
| Indigo/navy design direction | False | Rejected | AI-slop direction; premium language kept |
| E-commerce builder, multi-currency, localization, full RBAC, AI delivery engine, global search | Out of scope | Rejected (roadmap) | PDF Phase 1 only, no scope creep |

## ONE batched user list (simple Hindi)

1. Database: Neon/Postgres ka free account banana ya approval dena — bina iske live data reset ho sakta hai. (Free tier se shuru ho sakta hai.)
2. Razorpay: account + KYC karke keys dena (Key ID, Secret, Webhook secret) — tabhi asli payment chalega.
3. Domain: registrar chunna (jaise Cloudflare/Namecheap/Hostinger) + account; aur `*.louisagent.site` + customer ke own domain par site chalane ka DNS decision.
4. Email: Resend (ya koi email service) account, sender domain aur team inbox confirm karna.
5. AI: provider key + model + monthly cost cap confirm karna.
6. WhatsApp: BSP/WABA number + token; per-message cost kaun dega, confirm karna.
7. Prices confirm: har plan ki monthly/yearly price, GST included ya extra, deliverable quantities (posts, campaigns, edits) aur team capacity.
8. Refund/cancel rule aur support response time (abhi: full refund agar service deliver na ho; 1 business day reply) confirm + terms/privacy lawyer se final karwana.
9. Pilot: pehle 5–10 known-circle clients ka segment/locality chunna; month-2 renewal wahi se prove hoga.
10. Cost: abhi kuch spend nahi hua. Aage sambhav cost — domain fees (customer-wise), Razorpay per-transaction fee, email/AI/WhatsApp usage, database paid tier jab free limit cross ho.

## Live links

- Home: https://agentluice.vercel.app/
- Plans: https://agentluice.vercel.app/plans
- Templates: https://agentluice.vercel.app/templates
- GEO/AI: https://agentluice.vercel.app/geo
- How it works: https://agentluice.vercel.app/how-it-works
- FAQ: https://agentluice.vercel.app/faq
- Contact: https://agentluice.vercel.app/contact
- Login: https://agentluice.vercel.app/login
- Dashboard: https://agentluice.vercel.app/dashboard
- Admin: https://agentluice.vercel.app/admin
- GitHub: somilsharma700-hash/agentluice (main)
