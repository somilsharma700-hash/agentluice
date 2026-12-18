# 33 — What the Prompt Missed: Missing Pieces for Louis Agent Phase 1

**Date:** 18 December 2026
**Workstream:** 5 — Missing pieces audit
**Scope (locked):** PDF Phase 1 only — marketing site; Website / WhatsApp / Social Media / Ads plans, monthly/yearly; admin CRM (leads, orders, invoices); client dashboard (domain setup + Active/Upgrade); template-first AI builder (basic templates included, paid premium templates, fixed prompt suggestions, ~9-minute target).
**User instruction applied:** Keep Phase 1 a simple working model. Improvements later. Do not bloat.
**Evidence base:** Docs 23–28 in this folder (Shopify template research, builder competitors, gap audit, build plan, Devil's Advocate, Guardian) and doc 29 (current delivery state). Competitor numbers below are cited to those docs, which carry the dated sources. Anything not sourced there is marked **PROPOSAL** or **OWNER DECISION** — never presented as fact.

---

## 0. Verdict — best direction in one page

- The PDF/prompt describes **surfaces** (pages, plans, builder, dashboards) very well and **the business underneath** (prices, delivery, support, trust, renewal) almost not at all. Doc 27's verdict stands: *"unfinished in exactly the places where money is lost."*
- **Best direction:** Phase 1 = one simple, honest, working model: **Website plan is the real product** (template → fixed prompts → preview → domain → live), sold with human Hindi/Hinglish help; WhatsApp / Social / Ads are **manual, capped services** behind the same dashboard and bill — delivered by a named person against a one-page checklist, not fake automation. Everything else in this doc is the minimum wrapping that makes that sellable without refunds, disputes, or silent losses.
- The 13 missing pieces below are **not 13 new features**. Most are one page of policy, one checklist, or one small setting. The rule for every item: *smallest version that prevents a real failure in the first 10–20 clients; everything beyond that is Later.*
- **Classification key:**
  - **P1 — Essential:** must exist (in its smallest form) before the first real paying client, or the model breaks / trust breaks / money leaks.
  - **P1 — Simple:** a basic version belongs in Phase 1 because it is cheap now and expensive to retrofit; the advanced version is Later.
  - **Later:** explicitly out of Phase 1. Naming it here protects Phase 1 from it.

### Summary table

| # | Missing piece | Class | Smallest Phase 1 version (one line) |
|---|---|---|---|
| 1 | Pricing & packaging | **P1 Essential** | One price table: inclusions, caps, exclusions, GST-inclusive total, renewal price — prices owner-set, not invented |
| 2 | Onboarding, first 5 minutes | **P1 Essential** | Preview-with-my-business before payment + assisted setup checklist; domain step never blocks first value |
| 3 | Support model | **P1 Essential** | WhatsApp + email, stated hours, 1-business-day response target, existing ticket queue, 10-question FAQ |
| 4 | Trust / legal | **P1 Essential** | Four one-page policies (refund, domain ownership, data export/exit, terms/privacy) in plain language, CA/lawyer-checked before real money |
| 5 | SEO for marketing site | **P1 Simple** | Correct titles/descriptions, sitemap, robots, fast mobile pages, Google Business Profile; no blog/content machine |
| 6 | Analytics & metrics | **P1 Simple** | ~10 funnel events + weekly one-page numbers sheet; no analytics dashboard build |
| 7 | Retention, month 2 | **P1 Essential** | Monthly one-page WhatsApp report (work done, enquiries, next step) + renewal reminder; track month-2 payment as core metric |
| 8 | Service delivery ops (WhatsApp/Social/Ads) | **P1 Essential** | One-page SOP + caps + approval step + named owner per service; ad spend in client's own account; WhatsApp message caps |
| 9 | Template quality bar | **P1 Essential** | Acceptance checklist per template (doc 23 §9) + preview with client's own details; few excellent > many average |
| 10 | Accessibility & mobile | **P1 Simple** | Mobile-first on low-end Android, big tap targets, contrast, alt text, keyboard basics; formal WCAG audit Later |
| 11 | Payments & KYC | **P1 Essential** (before real money) | Razorpay KYC + UPI, webhook-confirmed orders, GST invoice, test-mode labels until live; manual payment-link fallback |
| 12 | Email & notifications | **P1 Simple** | Transactional emails only (verify, reset, order, invoice, renewal, domain expiry, support reply) from a verified domain |
| 13 | Backups & security basics | **P1 Essential** (before real data) | PostgreSQL + row-level security, daily backup + one restore test, roles, audit log, rate/cost caps |

**Benchmark scorecard (mandatory gate):** Benchmark = Shopify/Wix/Hostinger/Boost360 combined behaviour as documented in docs 23–24, judged on *completeness of the business model around the product*, not feature count.

| Dimension | Benchmark behaviour | PDF prompt as written | Score /10 | Gap-closing step |
|---|---|---|---:|---|
| Offer clarity (price + inclusions) | Published prices, inclusions, renewal terms (Wix/Hostinger; Boost360 is the anti-example) [Doc 24 §2, §3.9] | No prices, no inclusions, no caps | 2 | §1 below |
| First-run experience | Free subdomain/preview before payment [Doc 24 §4] | Domain-first dashboard flow | 4 | §2 below |
| Trust & exit | Domain/licence/refund terms stated pre-payment [Doc 23 §4, §7.3] | Silent | 1 | §4 below |
| Delivery & support model | Assisted go-live (Boost360) or self-serve help centres (Wix/Hostinger) [Doc 24 §3.9] | "Services provided from admin" only | 2 | §3, §8 below |
| Retention mechanics | Renewal pricing + ongoing value reporting | Monthly/yearly toggle only | 2 | §7 below |
| **Overall prompt completeness** | | | **≈3/10** | This doc's P1 items lift it to a simple, sellable ≈7/10 without adding features |

---

## 1. Pricing & packaging — P1 Essential

**Why it matters:** The PDF has no prices, no inclusions, no caps (doc 25, doc 27 §0). Without them every sale is a negotiation, every plan is "unlimited" in the client's head, and human-service plans (Social/Ads/WhatsApp) can lose money on every client (doc 27 §13). Price is also the trust signal: opaque pricing is exactly the Boost360 wound Louis Agent differentiates against.

**Competitor evidence:**
- Price floor is public and brutal: Wix India Light ₹250/mo, Core ₹500/mo (yearly, ex-tax); Hostinger AI Builder ₹139–₹149/mo on 48-month upfront, renewing ₹449/mo [Doc 24 §1–2; Doc 27 §1]. Louis Agent cannot win as builder software — price must buy *service*, and the plan card must say so.
- Boost360 pricing is conflicting/opaque (₹5,770/yr listing vs ₹0/yr display vs ₹29,999–₹69,999/yr brochure) — the anti-pattern: never quote one number, never hide taxes [Doc 24 §3.9].
- Paid templates are proven one-time purchases elsewhere (Shopify $100–$500, Framer mostly $39–$99) but at global prices; Indian local willingness-to-pay is **UNVERIFIED** until pilots [Doc 24 §1; Doc 23 §7.2].
- Current seed prices in the build (Website ₹999, WhatsApp ₹1,499, Social ₹4,999, Ads ₹5,999/mo; yearly = 10×; paid templates ₹3,999/₹4,999) are labelled assumptions, admin-editable [Doc 29] — they are a starting hypothesis, not a decision.

**Smallest Phase 1 version:**
- One pricing page/table, owner-set numbers, each plan showing: monthly price, yearly price (total + per-month equivalent), **GST-inclusive total payable**, renewal price, what's included (with counts/caps), what's excluded, one-time fees (setup, template, domain) as separate line items [Doc 23 §8].
- Monthly stays a real, cancellable door; yearly is a discount, never the only affordable option [Doc 24 §4].
- No "unlimited" anywhere. Every plan has written caps (posts, messages, revisions, generations) and an overage price or "ask us" path.
- Paid template card states: one-time, per one business website, GST treatment, refund/switch rule, what happens on plan lapse [Doc 23 §4 checklist].
- **OWNER DECISIONS:** final plan prices, yearly discount, setup fee yes/no, template prices, whether one paid template is bundled into yearly Website plan (test hypothesis, doc 23 §7.2).

**Later:** bundles beyond one simple combo, EMI/instalments, discount codes, reseller/agency pricing, usage-based billing, A/B price tests at scale.

**Done evidence:** pricing page screenshot with totals matching checkout totals; no price anywhere that differs from the admin catalogue.

## 2. Onboarding — first 5 minutes — P1 Essential

**Why it matters:** The PDF flow starts with domain setup for every plan. For a non-technical owner, DNS before value = abandonment and support calls (doc 27 §14). The first five minutes decide whether the owner feels "my website is ready" or "this is complicated."

**Competitor evidence:**
- Industry-standard ladder: free subdomain/preview instantly → pay → custom domain [Doc 24 §4]. Wix, Hostinger, Squarespace, GoDaddy, Durable all do some version of preview-before-payment.
- Shopify's try-before-buy: preview the paid theme with *your own* products/colours, pay only to publish [Doc 23 §3.9]. Doc 23 calls this "the single most copyable UX idea."
- Boost360's real product is assisted go-live: team connects domain + Google profile + WhatsApp + social in one sitting [Doc 24 §3.9].
- Speed claims (Durable "30 seconds") measure draft generation, not a publishable site; drafts have shipped invented testimonials/placeholder phones [Doc 24 §3.4]. Louis's ~9 minutes must be defined as *template chosen → draft preview on subdomain*, with content-check and domain timed separately [Doc 24 §4].

**Smallest Phase 1 version:**
- Order of first run: pick category → pick template (2–3 relevant shown first, pre-filtered) → enter business basics (name, phone/WhatsApp, area, services, timings) → fixed prompt suggestions → **mobile preview with their own details** → then plan/domain/checkout. Domain choice (subdomain / buy / own) comes after the owner has seen their site.
- One assisted path always visible: "Stuck? WhatsApp us / book a 15-minute setup call" (Hindi/Hinglish). In Phase 1, concierge onboarding *is* the product for early clients [Doc 27 §12].
- Progress in plain words ("Step 2 of 4: your services"), save-and-resume, no dead ends; every AI-filled field marked "check this" until owner confirms; no invented prices/reviews ever [Doc 24 §5].
- Measure honestly: time-to-preview for the first 10 real owners (median + worst case) before any "9 minutes" wording is used publicly [Doc 28 §2].

**Later:** self-serve video onboarding library, in-app tours, multi-language onboarding, import-from-Instagram/Google auto-fill.

**Done evidence:** 5-owner test — each reaches preview unaided or with one WhatsApp assist; drop-off step recorded.

## 3. Support model — P1 Essential

**Why it matters:** The PDF has a support surface in admin but no promise: who answers, in what language, how fast, what is covered. Support load is also a cost line that can erase a ₹999 plan. Unstated support = clients assume 24/7 everything; stated support = trust.

**Competitor evidence:**
- Shopify requires paid-theme developers to reply within **two business days** and price support into the theme fee [Doc 23 §3.8] — support is a costed obligation, not a favour.
- Boost360 complaint pattern: service drops after payment [Doc 27 §1] — the exact fear a stated, kept support promise answers.
- Global builders are English-first/self-serve; Hindi done-with-you help is Louis Agent's open gap [Doc 24 §4].

**Smallest Phase 1 version:**
- Channels: WhatsApp (primary) + email + in-dashboard ticket (already built, doc 29). No phone promise unless staffed.
- Stated hours (e.g. Mon–Sat, business hours IST — **OWNER DECISION**), response target **1 business day** as a target to validate, not a guarantee until staffing proves it [Doc 23 §7.3].
- Coverage line on every plan: template/builder help, domain-connect help, plan questions included; custom design, content writing, photography, ad-account recovery = paid/separate, stated up front.
- 10-question FAQ (Hindi summary + English) covering: price/GST, domain ownership, refund, how long to go live, what we need from you, cancellation, export, support hours, template licence, renewal.
- Internal: every ticket tagged (builder / domain / billing / service) so support minutes per client are visible in the pilot [Doc 27 §16].

**Later:** live chat widget, help-centre articles/videos, 24/7 or priority support tier, community group.

**Done evidence:** support promise visible on pricing + dashboard; pilot log shows response times vs target.

## 4. Trust / legal — refund, domain ownership, data export, terms/privacy — P1 Essential

**Why it matters:** Silence on exit reads as hostage-taking in this market (doc 27 §8). These four policies are the cheapest trust Louis Agent can buy and the difference from Boost360-style lock-in. They must exist *before* the first invoice, not after the first dispute (doc 27 §11 hard gate; doc 28 §7).

**Competitor evidence:**
- Shopify: licence = one store, final sale, but try-before-buy makes final-sale fair [Doc 23 §3.3–3.4]. Louis can be more generous (switch credit) because it also sells the ongoing plan [Doc 23 §7.3 — PROPOSAL].
- Domain trust: every serious competitor shows registrant, renewal price, connect steps before payment; Boost360's custom-domain-as-premium + unclear ownership is the cautionary tale [Doc 24 §1, §3.9].
- GST basics (general information, not tax advice): services registration threshold ₹20 lakh aggregate turnover; most services 18%; Rule 46 tax-invoice fields [Doc 27 §1, §11]. Confirm with a CA.

**Smallest Phase 1 version — four one-page policies, plain English + Hindi summary, linked at checkout and in dashboard:**
1. **Refund/cancellation:** how to cancel, effective when, refund rule per item (plan / template / domain — domains are typically non-refundable once registered; say so before payment), refund timeline and route. Exact generosity = **OWNER DECISION** (options in doc 23 §7.3; doc 27 §8 suggests first-month/pro-rata fairness as a trust buy).
2. **Domain ownership:** domain registered in the **client's name/email**, renewal price shown before purchase, transfer-out allowed, DNS records exportable, expiry reminders [Doc 28 §7]. Guardian recommendation: reject any model where the client cannot leave with their domain.
3. **Data export / exit:** on cancellation, client can export their content, leads and invoices (CSV/ZIP, manual fulfilment within a stated number of days is fine in Phase 1); site behaviour on lapse stated (grace period, then offline; purchased template restored on reactivation without repurchase — PROPOSAL, doc 23 §7.3).
4. **Terms & privacy:** plan inclusions/exclusions, no results guarantees (especially Ads/Social), ad spend in client's own account, WhatsApp opt-in requirement, what data is collected and why, AI-generated content is owner-checked before publish, demo content is sample-only.
- One CA/lawyer review pass over the four pages + invoice format before real money. Version + "last updated" date on each page; acceptance recorded at checkout/onboarding.

**Later:** full DPDP compliance programme, DPA templates, trademark/brand protection, insurance, multi-state tax automation.

**Done evidence:** four pages live and linked pre-payment; CA confirmation noted; zero sales language promising guaranteed leads/results.

## 5. SEO for the marketing site — P1 Simple

**Why it matters:** The marketing site's Phase 1 job is credibility for people already sent there (in-person demos, referrals, WhatsApp links), not winning Google against Hostinger/Wix ad budgets (doc 27 §12). But basic SEO hygiene is nearly free now and painful to retrofit; generated client sites also need sane defaults or owners blame Louis Agent for invisibility.

**Competitor evidence:** Durable generates SEO/schema/sitemap by default [Doc 24 §3.4]; Wix documents Google Business Profile booking connection as a checklist item [Doc 24 §3.2]. Nobody wins local owners on blog content in this set — assisted presence (site + Google profile + WhatsApp) is the bundle.

**Smallest Phase 1 version:**
- Marketing site: unique title + description per page, clean URLs, sitemap.xml, robots.txt, Open Graph tags (so WhatsApp shares look right), fast mobile pages, one Google Business Profile for Louis Agent itself.
- Client sites: title/description from business basics, sitemap, mobile-first, call/WhatsApp/map actions — generated by default, no SEO promises or "rank #1" language anywhere.
- No keyword stuffing, no fake reviews/schema ratings. Ever.

**Later:** city/category landing pages at scale, blog/content engine, GEO/AI-search product (undefined in PDF — define or drop, doc 28 §1), backlink/PR work.

**Done evidence:** sitemap submitted in Search Console; share-preview checked on WhatsApp; Lighthouse mobile score recorded.

## 6. Analytics & metrics — P1 Simple

**Why it matters:** Without ~10 numbers, Phase 1 cannot answer its only real questions: Do owners reach preview? Do they pay? Do they pay month 2? What does delivery/support cost per client? Doc 27's kill-criteria all depend on these measurements.

**Competitor evidence:** Credits/meters are how competitors measure (and confuse) — Louis Agent measures internally, sells outcomes externally [Doc 24 §1, §5]. Boost360 puts Google-profile analytics in the dashboard [Doc 24 §3.9] — client-visible value numbers matter for renewal (§7), but a full analytics product is not Phase 1.

**Smallest Phase 1 version:**
- Track a short funnel event list only: visit → template viewed → preview generated → checkout started → paid → domain connected → site live → month-2 paid. Plus internal counters: support tickets/minutes per client, delivery tasks on-time %, AI cost per site (once real AI is connected).
- Weekly one-page numbers sheet (spreadsheet is fine) reviewed by the owner: leads, previews, paid, live sites, month-2 renewals, refunds, support minutes, delivery on-time %.
- Privacy-respecting: no invasive tracking of clients' customers; client-site analytics limited to basics the owner can understand (visits, call/WhatsApp clicks if measurable honestly).

**Later:** analytics dashboard product, call tracking numbers, attribution modelling, cohort/BI tooling.

**Done evidence:** one real weekly sheet produced from actual events; month-2 renewal rate is a named, tracked number.

## 7. Retention — month 2 — P1 Essential

**Why it matters:** Month 1 sells itself (website goes live). Month 2 is where monthly plans die: "ab kis baat ke paise?" (doc 27 §8). Acquisition cost is only recovered if owners renew, and owners renew visible work, not dashboards they never open.

**Competitor evidence:** Annual lock-in (Boost360, Hostinger 48-month) solves churn by trapping — and creates the resentment/refund pattern Louis Agent differentiates against [Doc 24 §4; Doc 27 §8]. The alternative proven in the bundle set is visible monthly value: bookings, reviews, profile analytics (Durable/Boost360) [Doc 24 §3.4, §3.9].

**Smallest Phase 1 version:**
- **Monthly one-page WhatsApp report** per client, simple Hindi/English: work done this month, enquiries/calls/WhatsApp clicks where honestly measurable, what's next month. No report = no renewal expectation [Doc 27 §8].
- Renewal reminder before charge (WhatsApp + email), renewal price unchanged-or-notified in advance, one-tap cancel path that actually works.
- Month-1 checklist that creates month-2 value: Google profile linked, WhatsApp button tested, first offer/post published, review-request message ready.
- Track cohort month-2 payment as **the** core metric; proposed pilot threshold: if <50% pay month 2 at full price, fix deliverables/reporting before scaling [Doc 27 §8 — decision rule, not market fact].

**Later:** loyalty/referral programme, win-back campaigns, annual-plan upsell automation, churn prediction.

**Done evidence:** report template exists and was sent to every pilot client; month-2 rate recorded per cohort.

## 8. Service delivery operations — WhatsApp / Social / Ads — P1 Essential

**Why it matters:** These three plans are **people operations**, not screens (doc 28 §1). The PDF sells them; nothing says who does the work, how much, how fast, or who approves. Uncapped human services at SMB prices are how agencies go broke while looking busy (doc 27 §13). An "Active" tile for an undeliverable service is a refund generator.

**Competitor evidence:**
- Boost360 assisted tiers define the go-live checklist (domain, Google profile, social, WhatsApp) with a time window [Doc 24 §3.9] — defined scope, defined window.
- WhatsApp has real per-message cost: India marketing ₹0.8631/message, utility/service ₹0.115, + GST, before provider fee (Meta rate card from 1 Oct 2026) [Doc 27 §1]. "Unlimited broadcasts" is a margin leak; quotas/packs are how Boost360 handles it [Doc 24 §3.9].
- Ads/social claims and account ownership are legal exposure: no lead guarantees, client-owned ad accounts, client-paid spend [Doc 27 §11].

**Smallest Phase 1 version — one page per service, written before it is sold ("no SOP, no sale" [Doc 27 §7]):**
- **Who:** named owner per service (person, not "team"); backup named.
- **What/caps:** e.g. Social = X posts/month from templates, Y revision rounds; WhatsApp = setup + Z template messages/month included, overage at stated per-message price; Ads = campaigns managed, minimum ad spend, management fee basis. Exact numbers = **OWNER DECISION** after costing delivery minutes.
- **Turnaround:** stated working-day targets (setup, first post, campaign launch, report date).
- **Approvals:** client approves content/creatives on WhatsApp before publish/spend; approval record kept; no approval = no publish (protects both sides).
- **Money rails:** ad spend always from client's own ad account/card; WhatsApp opt-in list only, approved templates, no purchased/spam lists (number-ban risk stated).
- **Tracking:** existing admin service-delivery queue (doc 29) with assignee + due date + client-visible status; monthly on-time % (§6). If a service cannot be staffed yet, it is sold as inquiry/waitlist or manual-pilot-only — labelled honestly, never as automation [Doc 28 §1, §3].

**Later:** scheduling/automation tools, partner/freelancer delivery network, creative studio, performance-based pricing.

**Done evidence:** three one-page SOPs exist; pilot audit shows promised vs delivered on time (proposed threshold ≥90% [Doc 27 §7]).

## 9. Template quality bar — P1 Essential

**Why it matters:** Templates are the product the owner shows customers; a bad one carries Louis Agent's brand, not a freelancer's (doc 27 §10). Paid templates additionally must visibly beat included ones, or "Wix gives 2,000 free, why pay?" kills the store [Doc 24 §1].

**Competitor evidence:**
- Shopify: paid themes pass review (features, performance, accessibility, design, documentation, support); uniqueness rule rejects colour/font clones; demo stores must be realistic, no lorem ipsum [Doc 23 §3.3, §3.5–3.6].
- Squarespace curation: ~201 good templates, one feature set under all — paid = look/sections, never locked basics [Doc 24 §3.7]. Booking/WhatsApp/domain must work on included templates too.
- Doc 23's launch shape: few design systems → more listings via presets; current build has 8 listings (6 included + 2 paid) [Doc 29], which fits "quality > count" for Phase 1.

**Smallest Phase 1 version:**
- Apply doc 23 §9 acceptance checklist to every listing before it sells: distinct art direction (not a clone), mobile-first with Call/WhatsApp bar, core sections present and prompt-editable, realistic labelled demo, working WhatsApp/call/Maps links, no fake ratings/claims, version + changelog + support owner named.
- Paid = extra modules + stronger art direction + support/updates while plan active, demonstrable in the demo — never just prettier [Doc 23 §1].
- Preview-with-my-business before payment (§2); go-live checklist + owner content sign-off before custom domain goes live [Doc 27 §10].
- Internal performance/accessibility targets set and measured (Shopify floor is Lighthouse 60 performance / 90 accessibility [Doc 23 §9] — Louis target to set higher, claim nothing publicly until measured).

**Later:** 12+8 catalogue expansion, third-party template marketplace, seasonal/festival presets, template A/B testing.

**Done evidence:** checklist signed per template; owner go-live satisfaction recorded (proposed: any site the owner refuses to share = quality-gate failure [Doc 27 §10]).

## 10. Accessibility & mobile — P1 Simple

**Why it matters:** Owners and their customers are on phones, often low-end Android on slow networks. A builder/dashboard that fails there fails the segment, however premium it looks on a laptop. Accessibility basics are also part of the template quality bar competitors enforce.

**Competitor evidence:** Shopify theme review includes accessibility/performance floors [Doc 23 §3.3, §9]; demo listings require genuinely different mobile screenshots [Doc 23 §3.5]. Mobile layout failures are part of the Boost360 complaint pattern [Doc 27 §1].

**Smallest Phase 1 version:**
- Mobile-first everything: marketing, dashboard, builder, client sites. Test on a low-end Android viewport + throttled network before launch.
- Basics: readable text without zoom, tap targets ≥ ~44px, sufficient colour contrast, alt text on meaningful images, visible focus states, forms usable by keyboard, error messages in plain words.
- Hindi/Hinglish labels where owners act (support, approvals, checklists); customer-facing site copy clean English or client-chosen language [Doc 23 §9].

**Later:** formal WCAG audit/certification, screen-reader test programme, multi-language UI.

**Done evidence:** mobile test screenshots + Lighthouse accessibility score recorded per template and key dashboard screens.

## 11. Payments & KYC — P1 Essential (before real money)

**Why it matters:** Checkout exists in test mode; real money needs gateway KYC, GST-correct invoices, and failure handling. Money bugs (double charge, paid-but-not-Active, invoice mismatch) destroy trust faster than any missing feature.

**Competitor evidence:** INR + UPI is table stakes in India (Wix reports Razorpay/PayU/Cashfree routes) [Doc 24 §3.2]; USD-only/India-payment-wall is a named weakness of Durable/Squarespace/Base44 [Doc 24 §4]. Promo-then-double renewal pricing (Wix/Hostinger) is the avoid-pattern [Doc 24 §5].

**Smallest Phase 1 version:**
- Razorpay (planned) KYC completed; UPI + cards; **test mode labelled on screen until live** [Doc 28 §3; Doc 29].
- Order truth from payment webhook, never client callback alone; idempotency/double-submit protection; entitlement flips Active only on confirmed payment [Doc 26 §5].
- GST invoice per order (format CA-checked, §4), downloadable in dashboard; refund/credit-note path defined and tested in sandbox (success, failure, double-click, refund).
- Manual fallback for early clients: payment link / bank transfer marked paid in admin with audit trail — honest and sufficient at pilot volume.
- Renewal charging only with clear prior consent + reminder (§7); failed-payment grace period stated, site not killed silently.

**Later:** auto-debit mandates at scale, EMI, wallets beyond gateway defaults, multi-currency, accounting-tool sync.

**Done evidence:** sandbox end-to-end incl. refund + failure paths passed with counts; KYC status known; no real charge before named owner approval [Doc 28 §4].

## 12. Email & notifications — P1 Simple

**Why it matters:** Owners miss dashboard-only updates; invoices, renewal warnings and domain-expiry alerts that never arrive become disputes. But a notification *system* is bloat — Phase 1 needs a short list of transactional messages that reliably land.

**Competitor evidence:** Domain expiry/renewal reminders and propagation-wait communication are part of the standard domain flow competitors document [Doc 24 §4; Doc 26 §4]. WhatsApp is the channel owners actually read — which is why reports/reminders go there (§7), with email as the record.

**Smallest Phase 1 version:**
- Transactional email only, from a verified sending domain (SPF/DKIM set up so mail doesn't land in spam): verify email, password reset, order confirmation, invoice, renewal reminder, payment failed, domain expiry, support reply.
- WhatsApp for human moments in Phase 1 (setup help, approvals, monthly report, renewal nudge) — sent manually/by template with opt-in, not an automation platform.
- Every message: plain subject, one action, support contact. No marketing newsletters in Phase 1.

**Later:** WhatsApp Business API automation, drip/onboarding sequences, push notifications, marketing campaigns.

**Done evidence:** each transactional email received in a real inbox (not spam) in testing; password reset works end-to-end.

## 13. Backups & security basics — P1 Essential (before real data)

**Why it matters:** Phase 1 will hold client leads, customer lists, invoices, domain and (later) WhatsApp/ad account access. One cross-client data leak or unrecoverable loss ends the trust story permanently. Current preview runs on SQLite and may reset [Doc 29] — fine for demo, not for real clients.

**Competitor evidence:** Managed hosting with backups/SSL is bundled by every serious builder (10Web daily backups, Wix/Hostinger SSL) [Doc 24 §2]; client-owned domain/accounts + export is Louis Agent's stated anti-lock-in position [Doc 28 §7].

**Smallest Phase 1 version:**
- PostgreSQL + row-level security + cross-tenant access tests before real customer data [Doc 28 §7 — standing No-Go until then].
- Daily automated backups + **one tested restore** (a backup never restored is a hope, not a backup); restore steps written down.
- Roles: client / team / admin / owner with least privilege; admin actions audit-logged; ownership check on every data access [Doc 26 §5.3].
- Rate limits + AI/generation cost caps with kill switch; secrets out of code/logs/chat; HTTPS everywhere including client subdomains.
- Incident basics: who to call, how clients are informed, status message template. One page.

**Later:** SOC-style compliance, penetration-test programme, SSO, advanced fraud/abuse systems, multi-region hosting.

**Done evidence:** restore test logged; cross-client access tests pass; backup schedule visible in admin/hosting panel.

---

## 14. Explicitly Later — the anti-bloat list

Naming these protects Phase 1. None of them block a simple working model:

- E-commerce OS / inventory / online store for clients; AI voice calling agents; lead-generation automation; copilot. *(Long-term vision, not PDF Phase 1.)*
- GEO/AI plan as a sellable service (undefined in PDF — interest-only tile or remove until defined).
- Template marketplace for third-party designers; 20+ template catalogue.
- WhatsApp Business API automation, broadcast tooling, chatbots.
- Ads automation / auto-optimisation; social auto-posting at scale.
- Blog/content SEO machine; city landing-page factory.
- Analytics dashboard product; call tracking; attribution.
- Referral/affiliate programme; reseller/white-label tiers.
- Multi-language UI; native mobile apps.
- Idea/business-brief consultant as a front-door product (demote to internal/onboarding aid or archive — doc 27 §15).

## 15. Add this to the prompt (copy-paste addendum)

> **Phase 1 completeness rules (add to PDF scope, keep it simple):**
> 1. Every plan shows owner-set price, GST-inclusive total, renewal price, inclusions with caps, and exclusions. No "unlimited". Paid template = one-time, one business website, refund/switch and lapse rules stated before payment.
> 2. First run: category → template → business basics → fixed prompts → preview with the owner's own details on mobile → then plan/domain/checkout. Domain setup never blocks first value. WhatsApp setup help always visible.
> 3. Support promise stated: channels, hours, response target, what is covered vs paid separately.
> 4. Four plain-language policies live before first sale: refund/cancellation, domain ownership (client's name, transfer-out allowed), data export/exit, terms/privacy. No guaranteed-results language anywhere.
> 5. Marketing site SEO basics only: titles/descriptions, sitemap, robots, share tags, fast mobile. No content machine, no ranking promises.
> 6. Measure ~10 funnel events + weekly numbers sheet. Month-2 renewal rate is the core metric.
> 7. Every client gets a monthly one-page WhatsApp report: work done, enquiries, next step. Renewal reminder before every charge.
> 8. WhatsApp/Social/Ads are manual capped services: one-page SOP, named owner, turnaround, client approval before publish/spend, ad spend in client's own account, WhatsApp message caps with overage price. If it cannot be staffed, label it inquiry/waitlist — never fake automation.
> 9. No template lists without passing the quality checklist (mobile-first, distinct design, working Call/WhatsApp/Maps, honest demo, no fake ratings). Paid must visibly beat included.
> 10. Mobile-first on low-end Android; contrast, tap-target, alt-text and keyboard basics everywhere.
> 11. Real payments only after gateway KYC + CA-checked GST invoice; webhook-confirmed orders; test mode labelled until live.
> 12. Transactional email only (verify, reset, order, invoice, renewal, domain expiry, support) from a verified domain.
> 13. Real client data only on PostgreSQL + row-level security, with daily backups and a tested restore, role-based access and audit logs.
> Anything beyond this is a later phase. Do not add features to Phase 1 without removing something of equal size.

## 16. Owner decisions needed (one batch)

1. Final plan prices + yearly discount + setup fee (seed prices are assumptions).
2. Paid-template prices and refund/switch generosity.
3. Refund rule per item (plan / template / domain) and site-on-lapse grace period.
4. Support hours and response target the team can actually keep.
5. Service caps: posts/month, WhatsApp messages included + overage price, Ads minimum spend + fee basis; named owner per service.
6. GST position + invoice format (CA confirmation); Razorpay KYC readiness.
7. Domain registrar route and confirmation of client-owns-domain rule.
8. First target category/locality for the pilot (focus beats four services × all categories).

## 17. Guardian / Devil's Advocate check on this doc

- **Guardian:** No new features added; every P1 item is a policy, checklist, cap, or basic setting. Prices/terms are flagged OWNER DECISION, not invented. Test-mode and real-data No-Gos preserved [Doc 28 §3, §7]. Approval budget unchanged (this doc needs 0 approvals; decisions in §16 are one batch).
- **Devil's Advocate:** The risk is treating this list as 13 projects. It is one week of writing and small settings, mostly. If any item starts growing machinery (analytics platform, support portal, SEO engine), it has left Phase 1 — cut it back to the smallest version above. The genuinely hard parts remain delivery capacity (§8) and month-2 value (§7); everything else is wrapping.
- **Kill-criteria reminder (from doc 27):** month-2 payment <50% of pilot cohort, delivery on-time <90%, or negative per-client margin after honest time costing → fix or cut that plan before selling more. Numbers are proposed decision rules to set before the pilot, not market facts.
