# 15 — Competitor & Design Benchmark

**Product:** Agent Louis (Louis Agent) — AI consultant conversation → structured, editable, versioned Business Brief
**Date:** 18 December 2026
**Scope:** Research only. No code edits.
**Language / tone target:** English, premium. No AI slop: no purple gradients, glassmorphism, glowing orbs, emoji-as-UI, or fake testimonials.

## Method and honesty rules

- Verified via web search on 18 Dec 2026, plus text fetch (`browser.open`) of official homepages for IdeaBuddy, FounderPal, IdeaProof, and DimeADozen's facts page.
- **Limitation:** text fetch does not render layout, colour, or typography. Where visual identity could not be sourced from a page that describes/measures it, it is marked **UNVERIFIED (visual)** rather than guessed. Hero *structure* (order of headline → subhead → CTA → proof → product) is taken from fetched page order.
- Prices/ratings are quoted only with a source and a check date. Conflicting sources are shown as conflicts, not averaged. Vendor claims (user counts, ratings, accuracy) are labelled **vendor claim — not independently verified**.
- All seven named competitors are **real and current** as of Dec 2026 crawls (see table). FounderPal is adjacent, not a direct validator: it is an AI *marketing* assistant.

## Verdict at a glance

| Product | Real/current? | Category | Core promise in one line | Pricing model (sourced) |
|---|---|---|---|---|
| IdeaBuddy | Yes — ideabuddy.com, crawled 1 day ago | Guided business planning | Bring your business idea to life | Subscription; amounts conflict across trackers — see §1 |
| ValidatorAI | Yes — validatorai.com, crawled 1 day ago | Free idea scoring | Validate your business idea, and score it. Fast! | Core free per official site; older PRO price conflicts — see §2 |
| DimeADozen.AI | Yes — dimeadozen.ai | Evidence-first validation report | Pre-build validation with receipts/citations | One-time $9 / $129 / $179 — official facts page |
| FounderPal | Yes — founderpal.ai | AI marketing assistant (adjacent) | Grow your business with a personal AI marketing assistant | One-time lifetime $29 / $49 (Nov–Dec 2026 sources) |
| LivePlan | Yes — liveplan.com | Business plan + forecast (incumbent) | Bank/lender-ready plan and forecast | $15 / $30 per mo billed annually (official pricing) |
| Upmetrics | Yes — upmetrics.co (not upmetrics.com) | AI business plan + forecast | Modern business plan software for modern founders | Free; $14 / $37 per mo billed annually (official pricing) |
| IdeaProof | Yes — ideaproof.io | Validation → launch kit | Don't build products nobody wants | One-time credit packs €19.99 / €49.99 / €99.99 (official) |

**Pattern:** the market splits into (a) *score/verdict in ~2 minutes* (ValidatorAI, DimeADozen free score, IdeaProof), (b) *guided plan + financials* (IdeaBuddy, LivePlan, Upmetrics), and (c) *do the marketing for you* (FounderPal). **None of the seven positions primarily as an ongoing AI consultant conversation that maintains a living, editable, versioned brief** — that is Agent Louis's opening, and also its explanation burden: the hero must show the brief, not just promise a score.

---

## 1. IdeaBuddy

- **Sources:** https://ideabuddy.com/homepage1/?feature=business-plan (fetched 18 Dec 2026) · pricing trackers below.
- **Positioning:** "All-in-one business planning software, powered by AI." Hero H1: "Bring your business idea to life." Subhead is a four-part checklist: build a winning business model / develop and validate / make financial projections / get a modern business plan.
- **Hero structure:** award badge above H1 ("#1 business plan software for ideation by Forbes" — vendor claim) → H1 → checklist subhead → single CTA with friction-remover ("Try for 15 days. No credit card required.") → hero product image → review-platform logos (Capterra, Forbes Advisor, G2) + "Trusted By" strip → feature sections (Guide, AI assistance, writing in nine languages, templates) → benefit cards (collaborate, export, mobile) → named testimonials with "Read full review" links to Capterra.
- **Visual identity:** UNVERIFIED (visual) — text fetch only. Layout signal: conventional SaaS feature-scroll with template cards and testimonial cards; nothing in the fetched structure suggests a distinctive editorial system.
- **Trust signals:** Forbes badge, Capterra/G2 logos, testimonials linked out to Capterra (stronger than unlinked quotes — a reader can check them).
- **Pricing presentation:** 15-day trial, no card; Free tier reported as 1 idea / 1 collaborator / 10 AI requests; Dreamer and Founder tiers, Founder adds business-plan builder + validation test; White Label by quote. **Amounts conflict:** Nov 2026 trackers report Dreamer $15/mo ($5 billed annually) and Founder $20/mo ($8–$10 annually) [https://solo.aiotfy.com/vs/ideabuddy, checked 26 Nov 2026; https://www.futurepedia.io/tool/ideabuddy], while another review citing the official blog reports Founder $25/mo ($10 annually) [https://www.indevai.com/tool/ideabuddy-2]. **Treat exact amounts as UNVERIFIED until read on https://ideabuddy.com/pricing/ directly** (prices load by script, per https://getnautis.com/compare/nautis-vs-ideabuddy).
- **Screenshot/demo:** static hero image + feature imagery; no interactive demo found in fetched text. Template cards (restaurant, hotel) show output types.
- **Onboarding:** create account → 15-day trial → guided step-by-step sections; guide answers auto-populate the plan. Low blank-page risk; validation is a later, paid-tier step, not the entry hook.

## 2. ValidatorAI

- **Sources:** https://validatorai.com/?utm_source=ventasoftware&utm_medium=referral&utm_campaign=ventasoftware-directory&utm_id=ventasoftware (search extract, crawled 1 day ago) · pricing conflict sources below.
- **Positioning:** "Validate your business idea, and score it. Fast!" / "We're the original idea validation AI tool. It's free!" Angle: behavioural data from a claimed 300,000 founders (vendor claim).
- **Hero structure:** live-data ticker ("Latest Idea Scores | E-commerce 78") → H1 → free/fast promise → idea input (implied by "It's free! 👇" — note: emoji in hero copy) → "Live Intelligence" dashboards (categories, geography, hesitation index) → tools grid → founder identity (Aron Meystedt, since 2022) → FAQ. The page sells *data theatre* as much as the tool.
- **Visual identity:** UNVERIFIED (visual). Copy/layout signal: dense, dashboard-like, SEO-heavy, exclamation-led — the opposite of premium restraint. Useful as a negative benchmark.
- **Trust signals:** "Rated 4.85 on Product Hunt" (vendor claim), "Featured in Futurepedia, ClickUp, HackerNoon, Indie Hackers, and 26,000 others!" (vendor claim; the "26,000 others" framing dilutes credibility).
- **Pricing presentation:** **Conflict — mark UNVERIFIED.** Official homepage extract (Dec 2026) says core validation and AI tools are completely free, with a paid 1-on-1 advisory service (no public price). Older/third-party sources list Standard free + PRO $25/mo with 5 reports/mo [https://www.anygen.io/showcase/validatorai/index.html, accessed 27 Aug 2026; https://startupconcept.ai/best-startup-idea-validation-tools, checked 15 Oct 2026], and one Dec 2026 check found no paid plans [https://effecthub.net/ai/validatorai, verified 11 Dec 2026]. Do not quote a ValidatorAI price without a fresh official-page read.
- **Screenshot/demo:** the product *is* the demo — free score (0–100) from a text input, plus live trend dashboards as ambient proof.
- **Onboarding:** near-zero friction: type idea → score. No brief, no persistence story in the hero. Fast, disposable, hard to charge for — which the pricing confusion reflects.

## 3. DimeADozen.AI

- **Sources:** https://www.dimeadozen.ai/facts (fetched 18 Dec 2026; page last verified 24 Sep 2026) · https://www.dimeadozen.ai/startup-idea-validation · https://www.gappsy.com/tools/dimeadozen-ai/
- **Positioning:** "Pre-build validation for founders" — a research-backed, source-cited report to decide whether to build. Explicit anti-positioning: not a chatbot, not a course, not a bank/SBA business plan. That honesty ("What DimeADozen.AI isn't") is its strongest trust device.
- **Hero structure (from search extracts):** headline promise of validation "with receipts" → idea-description form in the hero itself (optional file attach) → free preview in ~2 minutes → price ladder teaser ("From $9 · 14-day guarantee · no subscription") → what's-inside → what-it-isn't → guides/FAQ. The form *is* the hero; there is no separate marketing-to-product gap.
- **Visual identity:** UNVERIFIED (visual). Copy signal: long-form, evidence-first, citation-count-led ("typically 100+ pages, 500+ URL citations") — closer to a research publication than a SaaS landing page.
- **Trust signals:** canonical facts page with correction email; scale claims with receipts page (100,000+ ideas analysed, 3,100+ paying customers — vendor claims, but presented with an audit-trail link); published base rates (median idea scores 5/10); 14-day money-back guarantee; sample report with clickable citations.
- **Pricing presentation:** exemplary clarity — one-time only, no subscription, credits never expire: Free score / $9 Starter (7 sections, typically 20+ pages, 60+ citations) / $129 Entrepreneur (typically 100+ pages, 500+ citations) / $179 3-Pack; add-ons Investor-Ready $299, Launch Kit $149 [https://startupstools.com/tools/dimeadozen/, checked 10 Dec 2026]. Prices render from the same source checkout charges (vendor claim on facts page).
- **Screenshot/demo:** sample report + free preview of *your* idea (summary, top two risks, first section) — demo = partial deliverable.
- **Onboarding:** no account needed for free score; describe idea → preview → unlock. Email capture at report stage, not before value.

## 4. FounderPal (adjacent — AI marketing assistant)

- **Sources:** https://founderpal.ai/ (fetched 18 Dec 2026) · https://fieldtestedtools.com/reviews/founderpal-review/ (pricing checked 16 Nov 2026)
- **Positioning:** "Grow Your Business With a Personal AI Marketing Assistant" — for busy founders without a marketer. Not idea validation; included because its *assistant/co-pilot* framing is the closest to Agent Louis's consultant framing.
- **Hero structure:** avatar stack + "Trusted by 2250+ Founders" (vendor claim) above H1 → H1 → bolded-benefit subhead → "Meet your marketing co-pilot. Available 24/7." → four feature blocks (Audience Research, Unique Positioning, Brand Marketing, Distribution Strategy) each with product imagery → customer logo wall ("loved by 2238 customers" — note the two different counts on one page) → founder story section ("Hi, it's Dan") → CTA.
- **Visual identity:** partly sourced — a green CTA button is described in a FounderPal video summary (search extract); exact palette/type UNVERIFIED (visual). Layout: friendly indie-SaaS, avatar/logo heavy.
- **Trust signals:** founder-as-person story, customer logos, counts. Weakness: inconsistent counts (2250+ vs 2238) on the same page — exactly the kind of detail that breaks premium trust.
- **Pricing presentation:** one-time lifetime deal is the headline: Starter $29 (listed $49), Founder $49 (listed $99), 7-day money-back [fieldtestedtools, 16 Nov 2026; corroborated Dec 2026 at https://bestaicofounders.com/reviews/founderpal/]. Older Oct 2026 capture showed $49.5/$99.5 tiers with countdown [https://www.trybestai.com/founderpal] — crossed-out prices + countdown = discount theatre; avoid. Free tools (~60 generators) as top-of-funnel.
- **Screenshot/demo:** feature imagery per block (persona page, keyword report, chat) + free tools as hands-on demo.
- **Onboarding:** free marketing strategy / free tools without account (per FAQ extract), then workspace per business with personas/context — context persistence is part of the pitch ("It understands your context").

## 5. LivePlan (incumbent benchmark)

- **Sources:** https://www.liveplan.com/pricing · https://www.liveplan.com/features/easy-financials · https://www.liveplan.com/partner/ai-plan-builder
- **Positioning:** "The only AI plan maker created by business planning experts"; lender-ready plan + three-statement forecast. Authority from longevity (Palo Alto Software, founded 1988 per https://hokai.io/hub/tools/liveplan) and volume ("over 1 million small business owners" — vendor claim).
- **Hero structure:** outcome H1 → AI-assistance subhead → guarantee badge (35-day money-back) repeated at every CTA → feature sections (Help Me Write, forecast, lender-ready statements) → comparison table vs generic "AI Plan Generator" → sample-plan library (550+) → closing CTA with price anchor ("Start planning for $20 per month").
- **Visual identity:** UNVERIFIED (visual). Structure signal: corporate, conversion-optimised, phone number in page ("Call a LivePlan expert") — trust through human access, not minimalism.
- **Trust signals:** 1M+ owners (vendor claim), 550+ sample plans, 35-day guarantee, human expert add-on, SBA/lender framing, accounting integrations (QuickBooks, Xero).
- **Pricing presentation:** clean two-tier table with monthly/yearly toggle: Standard $20/mo monthly or $15/mo billed annually; Premium $40 / $30; Premium + Launch adds $149 one-time + state fee; Expert add-on $30/mo [official pricing page extract; corroborated 13 Dec 2026 at hokai.io]. No free plan — guarantee substitutes for trial. Note: Nov 2026 first-year 50% promo was gone by Dec 2026 [https://thecloseindex.com/tools/liveplan/pricing/] — promos churn; list price is stable.
- **Screenshot/demo:** sample plans and tutorial videos instead of a live demo; forecast dashboards shown as imagery (UNVERIFIED visual detail).
- **Onboarding:** paid from day one, de-risked by guarantee; guided Q&A ("LivePlan asks you questions about your business, you plug in the answers") — question-led onboarding, closest incumbent analogue to a consultant conversation.

## 6. Upmetrics

- **Sources:** https://upmetrics.co/pricing · https://upmetrics.co/cta/modern-software · https://help.upmetrics.co/article/163-upmetrics-pricing
- **Positioning:** "Modern business plan software for modern founders" — guided plan builder, automated financials, 400+ templates. Note: upmetrics.co (planning) is a different product from upmetrics.com (nonprofit impact measurement) [https://checkthat.ai/brands/upmetrics/pricing].
- **Hero structure:** H1 → three-part subhead → proof chips (400+ sample plans, 15-day guarantee, 4.9 rating — vendor claim, source of rating not stated in extract) → testimonials → "How it works" 3 steps (answer questions → generate plan & financials → refine) → pricing on homepage → feature grid → FAQ.
- **Visual identity:** UNVERIFIED (visual). Structure: standard SaaS scroll, testimonial-forward.
- **Trust signals:** 110,000+ founders (vendor claim via about page, read 13 Dec 2026 [https://hokai.io/hub/tools/upmetrics]), named testimonials, support/expert-call offer, 15-day guarantee.
- **Pricing presentation:** Free tier (no card, "nothing expires") + Premium $19/mo or $14 billed annually + Professional $49 / $37; add-ons priced openly (extra workspace, team members, white-label $249/$185) [official pricing]. "Most Popular" badge on Premium; annual saving stated in dollars. One conflict: some Oct 2026 sources say no free plan [https://aidigitalspace.com/upmetrics-ai-review/] vs current official pricing showing Free — official page wins; free tier appears recent.
- **Screenshot/demo:** plan-builder imagery + 400+ sample plans as proof-of-output; free AI generator as try-before-buy.
- **Onboarding:** answer guided questions → AI draft → refine. The 3-step "answer → generate → refine" framing is the clearest onboarding story in this set.

## 7. IdeaProof

- **Sources:** https://ideaproof.io/ (fetched 18 Dec 2026) · https://ideaproof.io/pricing
- **Positioning:** "Don't build products nobody wants." Validation in 120 seconds, full launch kit in ~30 minutes. Negative/pain-led H1 — the sharpest headline in the set.
- **Hero structure:** pain H1 → speed subhead ("Complete validation in 120 seconds. Real data. Real fast.") → Free/Private chips → "What you actually get back" deliverable section with a real example report (idea: "No-Code App Builder", app-style chrome `app.ideaproof.io/validation`) → numbered how-it-works with per-step time/credit costs → "validation engine, not a chatbot" → data-moat sections → 13-tools grid with agency-price comparisons → testimonials → pricing → FAQ with honest limits.
- **Visual identity:** UNVERIFIED (visual) for colour/type. Copy/layout signal: editorial, italic-accent headlines ("Idea in. Decision out. *In ~2 minutes.*"), numbered steps, mono-style credit labels — the most designed-feeling structure of the seven, and also the most claim-dense.
- **Trust signals:** mixed. Strong: explicit limits ("score is an AI assessment—not proof of demand"; 89% match rate labelled internal/uncertified on the page itself). Weak: "59,628+ Validated" / "50,000+ founders" / 4.8/5 with 10,000 ratings in structured data (all vendor claims, mutually inconsistent), beta-cohort testimonials with first-name+initial, agency-price anchoring ($500+–$15,000+ per asset). Lesson: honesty copy and hype copy on the same page cancel each other.
- **Pricing presentation:** one-time credit packs, no subscription, credits never expire, VAT included: Starter €19.99 (150 credits, 1 idea) / Builder €49.99 (1,400 credits, 2 complete ideas, "Most Popular") / Founder €99.99 (4,500 credits, 7 ideas); 40 free credits = 1 validation, no card [official homepage + pricing, fetched 18 Dec 2026]. Per-step credit costs published (validation 40, market 50, plan 100, brand 50, visual 150, marketing 250) — transparent, but credit math is cognitive load; they mitigate by also selling "complete ideas".
- **Screenshot/demo:** real generated report shown end-to-end — best demo approach in the set. Show the deliverable, not a dashboard mockup.
- **Onboarding:** describe idea in one sentence or URL (20s) → analysis (60s) → report; progress saves at checkpoints; free first validation before card.

---

## Premium SaaS design benchmarks (design language only)

### Linear — restraint as the brand
- Near-black canvas (#08090a), text #f7f8f8, **one** accent (indigo #5e6ad2) spent on brand/focus/single primary action; depth from 4–5 surface lifts + hairline borders at 5–8% white, not shadows or gradients [https://uiscanner.com/blog/linear-design-language-explained; https://www.getdesignmd.org/design/linear-app].
- Inter Variable with OpenType features on, signature weight ~510, aggressive negative tracking at display sizes; Berkeley Mono for technical labels.
- Dense, keyboard-first layout; strict 4/8pt spacing rhythm. **Lesson for Louis:** one accent, hairlines, type hierarchy doing the work. **Do not copy:** dark-only canvas (a brief/document product reads better light) and the indigo-violet accent family (too close to AI-slop purple).

### Stripe — light, precise, warm authority
- White canvas, deep navy headings (#061b31) instead of black, one saturated accent (#533afd), light display weight (300) with negative tracking, blue-tinted multi-layer shadows, conservative 4–8px radii [https://lobehub.com/skills/galyarderlabs-galyarder-framework-design-md-stripe].
- One message per section; proof placed at hesitation points; transparent pricing [https://www.bighuman.com/blog/fintech-web-design-trust-compliance-growth].
- **Lesson for Louis:** light canvas + navy-ink + light-weight large headlines = premium without decoration. **Do not copy:** the animated gradient hero (banned by our no-gradient rule and now a cliché) and the violet accent.

### Mercury — quiet private-bank confidence
- Dark indigo-black homepage (#171721) flipping to light product pages (#fbfcfd), single indigo action colour (#5266eb) in exactly one pill CTA per band, custom Arcadia type at light variable weights (360–480, nothing bold), soft 12px cards separated by fill not borders/shadows, generous section spacing [https://www.shadcn.io/design/mercury; https://www.aiwebstyle.com/styles/mercury.html].
- Trust move: interactive demo with sample data, no signup [https://www.bonaccistudio.com/blog/how-fintech-websites-earn-trust-fast-11-examples-from-leading-global-brands].
- **Lesson for Louis:** light weights + size (not boldness) for presence; one filled CTA per band; demo with realistic sample data beats screenshots. **Do not copy:** pill-everything softness (reads fintech-consumer) and dark hero for a document product.

**Shared premium grammar across all three:** one accent colour, light/medium type weights at large sizes, tight tracking, hairline structure, generous whitespace, product shown real and early, proof adjacent to claims, pricing plain. None uses emoji, glass, orbs, or testimonial walls as primary proof.

---

## What Agent Louis should learn / avoid

### Learn
1. **Show the deliverable in the hero** (IdeaProof's real report; DimeADozen's free preview). For Louis: a real, labelled sample Business Brief beside/under the H1 — sections, version history, an edited field — not a chat mockup alone. Chat is the input; the brief is the product.
2. **Pain-led, specific H1** (IdeaProof) over category-led H1 (IdeaBuddy/Upmetrics). Louis angle: the brief stays current as thinking changes — e.g. direction: "Your business idea, kept sharp." (copy to be tested, not a claim).
3. **Form/conversation as hero** (DimeADozen, ValidatorAI): one input, immediate start, account after first value. Louis: "Describe your idea" field in hero → consultant's first question → brief skeleton appears. No card, no signup wall before the first exchange.
4. **Honest limits as trust** (DimeADozen "what it isn't"; IdeaProof's uncertified-metric label). Louis: state plainly that the brief is decision support, assumptions are flagged, nothing is invented — and show assumption/evidence labels inside the sample brief.
5. **Question-led onboarding** (LivePlan, Upmetrics 3-step): "Answer → brief builds itself → refine." Name the steps with honest time expectations; save progress at checkpoints (IdeaProof).
6. **Pricing clarity** (DimeADozen one-time ladder; LivePlan two tiers; Upmetrics free tier + dollar savings): few tiers, billing toggle, guarantee/trial terms next to CTA, per-unit cost in plain language. If credits are ever used, also state "what one idea costs" (IdeaProof's mitigation).
7. **Checkable proof** (IdeaBuddy testimonials linking to Capterra; DimeADozen receipts page): until Louis has real users, proof = sample brief, method page, founder note with a real name, and explicit "early product" honesty. No invented counts.
8. **Context persistence as the differentiator** (FounderPal's "understands your context", but executed properly): versioned brief, change history, "what changed and why" — none of the seven leads with this.

### Avoid
1. **AI-slop visuals:** purple/violet gradients (Stripe/Linear/Mercury accents included — do not borrow their hue), glass cards, glowing orbs, emoji in UI/hero (ValidatorAI), avatar stacks as proof (FounderPal).
2. **Fake or inconsistent social proof:** mismatched counts on one page (FounderPal 2250+ vs 2238; IdeaProof's several totals), first-name testimonials with outcome claims, "featured in … and 26,000 others", unlabelled ratings (Upmetrics 4.9 with no source in extract).
3. **Discount theatre:** crossed-out prices, countdowns, lifetime-deal framing (FounderPal), promo prices that churn monthly (LivePlan Nov vs Dec 2026).
4. **Score theatre:** a 0–100 verdict as the whole product (ValidatorAI) and accuracy claims without independent study. If Louis shows readiness, show *completeness/assumption coverage* of the brief — something true by construction.
5. **Claim-dense pages:** agency-price anchoring, "world's leading", data-moat dashboards (ValidatorAI live tickers, IdeaProof signal harvest) that a new product cannot substantiate.
6. **Credit-math onboarding:** per-step credit tables in the hero path (IdeaProof) — keep metering invisible until pricing.
7. **Category-generic hero:** "All-in-one … powered by AI" (IdeaBuddy) says nothing ownable; "powered by AI" is table stakes, not positioning.

## Proposed design direction for Agent Louis

**Concept: "The consultant's desk" — an editorial document product, not an AI dashboard.**

- **Canvas:** warm paper white (e.g. #FAFAF7 direction) with ink-navy/near-black text (#14202B direction); dark ink footer/nav band optional (Mercury's night frame, without indigo). Final hex values to be set in the design system doc — these are directions, not sourced competitor values.
- **Accent:** one restrained, non-purple accent used only for primary CTA, links, and brief-change highlights — direction: deep teal-green or oxblood/ink-red (consulting/editorial register). Exactly one filled CTA per band (Mercury rule).
- **Typography:** one grotesk sans for UI (Inter-class) at light/medium weights for display with tight tracking (Stripe/Linear grammar), plus a serif for brief document headings/body to make the brief feel like a real consulting document. Mono only for version labels, timestamps, and assumption tags.
- **Structure/hairlines:** 1px rules, numbered sections (01 Idea, 02 Customer, 03 Offer…), generous whitespace, 4–8px radii, flat surfaces separated by fill/rule — no glass, no glow, no gradient.
- **Hero:** left — pain/clarity H1, one-sentence subhead (AI consultant → living Business Brief), idea input + single CTA, friction line ("Free to start. No card. Your brief is private."). Right/below — real sample brief (labelled "Sample brief") with visible version tag, an assumption flag, and a recent-change line. Proof strip only when real.
- **Product demo:** interactive sample brief (Mercury's no-signup demo, applied to a document): scroll the brief, click a section to see the consultant question that produced it, toggle version history. This demonstrates the one thing competitors don't have.
- **Onboarding:** describe idea (one sentence) → consultant asks 3–5 sharp questions → brief skeleton fills live beside the conversation → account prompt only to save/export. Progress = brief completeness, not a fake score.
- **Trust:** method/limits section ("What Louis does not do"), privacy line, founder note, sample brief with sources/assumptions labelled. Testimonials only when real, named, and linkable.
- **Pricing page:** two/three tiers maximum, monthly/yearly toggle, plain per-brief/per-workspace language, guarantee terms beside CTA, no crossed-out anchors or countdowns. (Actual prices: product decision — none proposed here.)

## Benchmark scorecard (per quality gates)

Benchmarks: IdeaProof (deliverable-led hero), DimeADozen (honesty/pricing clarity), Stripe+Mercury (premium design language). Agent Louis today is pre-launch with no public marketing surface in scope of this research, so scores rate the *proposed direction vs benchmark*, not a shipped page.

| Dimension | Benchmark | Louis direction | Score /10 | Next step to close gap |
|---|---|---|---|---|
| Hero clarity | IdeaProof pain H1 | Pain/clarity H1 + brief visual | 7 | Test 2–3 H1s against sample-brief hero |
| Deliverable demo | IdeaProof real report; Mercury live demo | Interactive sample brief | 8 | Build labelled sample brief with version history |
| Trust honesty | DimeADozen facts/receipts | Limits + assumption labels | 8 | Publish method page before launch claims |
| Pricing clarity | DimeADozen ladder; LivePlan tiers | Plain tiers, no theatre | 6 | Decide pricing model; keep metering invisible |
| Premium design language | Stripe/Mercury/Linear grammar | Paper/ink/serif-brief system | 7 | Lock tokens in design-system doc; visual QA vs benchmarks |
| Differentiation | None leads with living brief | Versioned editable brief | 9 | Make version/change story visible in hero demo |

**Overall: 7.5/10 direction vs benchmark** — ahead on differentiation and honesty, behind until the sample brief, method page, and pricing decision exist as real artefacts.

## Unverified / open items

- Visual identity (exact colour/type) for all seven competitors: UNVERIFIED — text fetch only; needs live visual inspection before any "copy/avoid this exact look" claim.
- IdeaBuddy exact tier amounts and ValidatorAI current paid pricing: conflicting sources — re-read official pricing pages directly before quoting.
- All user counts, ratings, and accuracy figures above are vendor claims unless a third-party source is cited; none were independently audited.
- FounderPal green CTA: single video-summary source; treat as indicative only.
