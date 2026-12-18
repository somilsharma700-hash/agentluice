# 27 — Devil's Advocate: Attack on the Corrected PDF Direction

**Role:** Devil's Advocate (standing role, per user order 2026-12-18)
**Date:** 18 December 2026
**Scope:** Research/analysis only. No code changes.
**Direction under attack:** `~/workspace/your_files/AgentLuice_Strategy_Fixed.pdf` — monthly/yearly plans (Website, WhatsApp, Social Media, Ads) for Indian local businesses; AI web builder with template library (basic included, paid premium Shopify-style templates sold separately); fixed prompt suggestions per template; ~9-minute site; domain setup in client dashboard (subdomain / buy .com / bring own domain; DNS manual / Namecheap / Cloudflare); Active/Upgrade sidebar; admin + team CRM for leads/orders/invoices; 7–12 page marketing site.
**Contrast:** Current live build is an idea → business-brief AI consultant platform, which is *not* what the PDF sells.

> **How to read this document.** Every objection gets five parts: **Attack** (strongest honest case against), **Strongest honest answer** (best defence that does not lie), **Change it demands** (product/plan change, not a slogan), **Residual risk** (what remains even after the fix), **Kill-criteria / test** (observable evidence that would prove the objection right). Numbers from the web are dated and sourced; anything not verified is marked **UNVERIFIED**. Proposed pilot thresholds are *decision rules we set*, not market facts — they are labelled as such.

---

## 0. Verdict up front

**The PDF direction is not stupid. It is unfinished in exactly the places where money is lost.**

- The PDF describes *surfaces* (plans, builder, dashboard, CRM, marketing pages) and almost none of the *economics*: no prices, no plan inclusions, no delivery cost per client, no support load, no acquisition channel, no refund/ownership terms. A direction with no prices cannot be called validated; it can only be called plausible.
- The builder cannot win as software. Hostinger/Wix/GoDaddy/Durable/Base44 already sell generation + hosting + domain cheaper than Louis Agent can build it. The only defensible product is **done-with-you service wrapped in software**: Hindi/Hinglish human help, content collected for the owner, WhatsApp + Google presence wired in, one bill, monthly cancellable, client owns domain/accounts. If the team is not willing to run a service business, the PDF direction should be killed, not built.
- The "~9 minutes" claim, paid-template store, and four simultaneous services are the three most dangerous promises in the PDF. Each is fixable by narrowing, and each will create refunds and bad reviews if shipped as written.
- Keeping the current idea/brief platform as the *main* product is weaker than the PDF direction for Indian local businesses, because a brief is not a thing a salon owner can show a customer. But killing it outright wastes working assets (auth, dashboard, admin, AI plumbing, audit logs). Correct move: **demote it to an internal/onboarding tool** (idea → plan → what services to sell this client), not the headline product.
- **Recommendation: do not build the full PDF. Run the smallest honest paid pilot in §16 first.** The pilot tests willingness to pay, delivery time, support burden, and template acceptance before the expensive machinery (template store, 4-service CRM, domain resale) exists.

### Benchmark scorecard (mandatory gate)

Benchmark = best market example per layer, not one competitor for everything.

| Layer | Benchmark | Louis Agent (PDF as written) | Score /10 | Next step to close gap |
|---|---|---|---:|---|
| DIY builder price/features | Hostinger AI Builder India: ₹149/mo on 48-mo term, renews ₹449/mo (Hostinger India page, search result read 18 Dec 2026) | No price, no editor spec, no hosting spec | 2 | Stop competing here; sell service, not builder |
| Template quality | Shopify Theme Store paid themes $320–$500 one-time, free Dawn/Horizon (Theme Store prices checked 7 Dec 2026 by multiple roundups) | "Premium in style of Shopify" with no designer, no update policy | 2 | 3 excellent vertical templates, not a store |
| Local-business bundle | Boost360 (NowFloats): website+booking+social sync for salons etc.; pricing opaque/conflicting (see §1) | Same bundle idea, monthly promise is the differentiator | 5 | Publish price + inclusions + exit terms Boost360 hides |
| Done-for-you trust | Local freelancer/agency known to owner (**UNVERIFIED** price range; varies by city) | Unknown brand, no proof, no reviews | 3 | Paid pilot + named local proof before ads |
| AI generation speed | Durable (site+CRM+bookings, Launch $22/mo yearly / $25 monthly, Dec 2026 checks); Base44 Starter $16/mo yearly | Fixed prompts per template — narrower, possibly more predictable | 4 | Prove output quality on real businesses, not demos |
| **Overall vs benchmark** | — | **Behind on software, potentially ahead on service+trust if executed** | **3/10 as written; 6/10 if narrowed to service-led pilot** | Pilot (§16) before build |

No scorecard = generic = gate fail. This is the scorecard; the rest of the document is the evidence.

---

## 1. Evidence base (dated, sourced, conflicts kept visible)

| Claim used | Source / date | Status |
|---|---|---|
| Hostinger AI Builder India Premium ₹149/mo, ₹7,152 for 48 months upfront, renews ₹449/mo; Unlimited ₹249/mo renews ₹649/mo | Hostinger India AI Builder page via search, read 18 Dec 2026; corroborated by India pricing roundups checked Oct–Dec 2026 | Verified as listed; sale prices move |
| Wix India Light ₹250/mo, Core ₹500/mo, Business ₹900/mo, Business Elite ₹1,800/mo, billed yearly, before tax | Wix plans page as read from India, 20 Nov / 9 Dec 2026 roundups | Verified as listed |
| GoDaddy India classic builder Basic ₹249/mo, Premium ₹599/mo, Commerce ₹899/mo (monthly term); Airo AI Builder Starter ₹699/mo billed annually | GoDaddy India pages via review read 21 Oct 2026 + GoDaddy page read 18 Dec 2026 | Verified as listed; two builders coexist — confusion is itself a finding |
| Durable Launch $22/mo billed yearly / $25 monthly; Base44 Starter $16/mo billed yearly / $20 monthly | Vendor pricing pages checked 5–17 Dec 2026 by roundups | Verified as listed (USD, before tax/FX) |
| Shopify paid themes $320–$500 one-time, lifetime licence for one store; Dawn/Horizon free; Theme Store lists 800+ themes | Shopify Theme Store prices checked 7 Dec 2026 | Verified as listed |
| Boost360 pricing | **Conflicting:** app listing says plans from ₹5,770/year; salon/pricing pages checked 8 Oct 2026 show "from ₹0/year, taxes extra" and publish no clear plan prices; hotel vertical lists ₹59,999–₹1,49,999/year + GST | **UNVERIFIED / opaque** — treat opacity itself as the lesson, do not quote one number as truth |
| Boost360 user complaints pattern: poor service after payment, bugs, mobile layout, social updates not posting | App-review summaries, Nov 2026 | Pattern evidence only; not a rating claim |
| DNS propagation: record changes minutes–hours, nameserver changes up to 24–48h (registry TTL) | Wix deployment guide + DNS guides, read 18 Dec 2026 | Verified general behaviour |
| WhatsApp Business Platform India rates from 1 Oct 2026: marketing ₹0.8631/message, utility/auth/service ₹0.115/message, first 1,000 service/month free, + GST, before provider fee | Meta INR rate card via multiple provider guides checked 8–17 Dec 2026 | Verified as listed; Meta can change rates quarterly |
| GST: services registration threshold ₹20 lakh aggregate turnover (₹10 lakh in Manipur/Mizoram/Nagaland/Tripura); most services 18%; tax invoice fields under Rule 46; SAC e.g. 998314 IT design/development, 998361 advertising | CGST Act summaries checked Nov–Dec 2026 | General information, **not tax advice**; confirm with CA |
| .com renewal in India roughly ₹1,300–₹1,599/year + GST at big registrars | Registrar price roundups, Sep–Dec 2026 | Indicative only; check registrar cart |

**What we do NOT have (UNVERIFIED, must not be invented):** Louis Agent prices (PDF has none), willingness-to-pay of Jaipur owners for paid templates, churn rate for comparable Indian SMB bundles, customer acquisition cost, AI cost per generated site in production, support minutes per client. Every place below that needs one of these says so and turns it into a pilot measurement.

---

## 2. Objection 1 — "9-minute website" is a lie waiting for its first real client

**Severity: Critical (trust + refunds).**

### Attack
Nine minutes from what, to what? The PDF says "about 9 minutes from template choice to finished site." A finished site for a real salon/clinic/café needs: business name spelling, services + prices, timings, address + map pin, phone/WhatsApp number, photos of *their* shop (not stock), logo or at least colours, offers, reviews/testimonials they are allowed to use, and owner approval. None of that is in the template. Then domain: buying is fast, but connecting an existing domain means registrar login (owner may not remember password, or a previous freelancer owns it), DNS records, and propagation that is minutes-to-hours for records and up to 24–48 hours for nameserver changes. Client indecision is the biggest clock: "photo achhi nahi hai, colour change karo, price abhi decide nahi kiya" — each loop is human time. Durable/Base44 can claim "site in seconds/minutes" because they generate a *draft with invented content*; the owner still has to fix it. If Louis Agent repeats the claim, the first client who takes 3 days will call it fraud, and in a local market one angry owner in a traders' WhatsApp group costs more than any ad.

### Strongest honest answer
Generation really can be minutes *if* content is collected before the clock starts and the template constrains choices. Fixed prompt suggestions per template are actually a strength here: fewer free-form prompts = fewer broken layouts. The honest claim is "**first draft in about 9 minutes after we have your details and photos; live on your domain typically same day, domain connection can take up to 48 hours in the worst case.**" That is still a strong claim versus a freelancer taking weeks — without lying.

### Change it demands
- Split the promise into three clocks on the marketing site and in the dashboard: (1) draft generation, (2) owner review/content, (3) domain go-live. Show status per clock; never show "9 minutes" next to "go live."
- Pre-collection checklist before generation: a Hindi/Hinglish form + WhatsApp photo upload, with "use stock photos for now" as an explicit choice the owner ticks.
- Default launch path = subdomain first (instant), custom domain connected in parallel. Owner sees a live link in minutes; DNS wait stops blocking the wow moment.
- Cap included revision rounds in the plan (e.g. 2 rounds — *proposed term, to price*), extra rounds paid or next month.

### Residual risk
Owners will still hear "9 minute" and ignore qualifiers. Sales calls will overpromise under target pressure. Content collection remains the bottleneck no AI removes.

### Kill-criteria / test
In pilot, timestamp: details-complete → draft shown → owner-approved → live on subdomain → live on custom domain. **Kill/rename the claim if median details-complete→approved exceeds 1 working day, or if >1 in 3 clients needs >2 revision rounds.** Publish the measured median instead of 9 minutes.

---

## 3. Objection 2 — Template quality vs Shopify/Wix: you have no design team, they have an ecosystem

**Severity: Critical (core product quality).**

### Attack
Shopify paid themes at $320–$500 are built by specialist studios, reviewed by Shopify, updated for years, and carry hundreds of reviews (e.g. Impulse/Prestige ~90%+ positive in Dec 2026 checks). Wix/Hostinger ship hundreds of templates maintained by large design teams. Louis Agent proposing a "template library" with basic + paid tiers implies: designing many templates, keeping them responsive/accessible/fast, updating them when browsers/APIs change, fixing bugs per template, and supporting clients whose site breaks after a template update. A small team will produce 10 mediocre templates that all look like the same AI layout with different colours — exactly the "AI slop" the user banned. Worse: local businesses in the same market (two salons in one Jaipur locality) on the same template will look identical, and owners notice competitors' sites.

### Strongest honest answer
Louis Agent does not need 800 templates; it needs a few templates that are *right for Indian local service businesses* in ways global templates are not: WhatsApp button + click-to-call first, price-list sections in ₹, Hindi/Hinglish copy blocks, Google Maps + timings prominent, festival-offer banner, UPI/payment-link slot, fast on cheap Android phones and patchy data. Shopify themes are commerce-first and overkill for a salon that needs calls. Depth in 2–3 verticals beats breadth.

### Change it demands
- Launch with **3 templates maximum** (one per pilot vertical, or 3 variants of one vertical), each with a named owner responsible for maintenance, a changelog, and a visual regression check before updates reach live clients.
- Every template ships with real demo content for a fictional-but-realistic Indian business (real prices, real timings), never lorem ipsum or foreign stock people only.
- Template updates are versioned and opt-in for live sites (preview → apply), never silent breakage.
- Design bar: side-by-side blind comparison against a Wix/Hostinger/Durable site for the same business before launch; if ours looks cheaper, it does not ship.

### Residual risk
Even 3 great templates age. Without a designer on retainer, quality decays and the paid tier becomes embarrassing. Same-template collisions in one locality remain.

### Kill-criteria / test
Blind test: 10 owners (pilot prospects) see our template site vs Hostinger/Wix-generated site for the same fictional business, logos removed. **If fewer than half pick ours as "more trustworthy / would call this business," template quality is not ready to charge for.** Track template bug reports per live site per month; >2 design-breaking bugs/month across pilot = maintenance model failing.

---

## 4. Objection 3 — Why pay Louis Agent when Hostinger/Wix/Base44/GoDaddy are direct and cheap?

**Severity: Critical (existence of the business).**

### Attack
Do the maths the owner will do. Hostinger: ₹149/mo headline (48 months upfront, renews ₹449). Wix Light ₹250/mo yearly. GoDaddy classic Basic ₹249/mo. Durable ~$22/mo, Base44 $16/mo yearly. All include hosting, SSL, templates/AI generation, and a known brand. The PDF has **no prices at all**, so any Louis Agent price above ~₹500/mo for "Website" looks like a markup on a commodity — unless the service wrapper is real. "Hindi support" alone is weak: Hostinger/GoDaddy already market in India with INR billing/UPI/GST invoices, and owners have nephews/freelancers. "WhatsApp integration" is a button + link anyone can add. If the pitch is software, Louis Agent loses on price, features, brand, and reliability simultaneously. That is not a market position; it is a slower, dearer copy.

### Strongest honest answer
The owner is not buying a builder; he is buying **not having to do it**. The gap in doc 04's research stands: DIY tools are cheap but the owner must collect content, learn the editor, connect DNS, write posts, and remember renewals — most never finish. Agencies/Boost360 do it but with annual lock-in and opaque pricing. The defensible wedge is: *team does it with you in Hindi, monthly cancellable, price published, you own domain/accounts, one dashboard/bill for website+WhatsApp+social+ads, progress shown every month.* That is a service business with software leverage, and it must be priced and staffed as one. The moment sales sells "AI builder," the wedge is gone.

### Change it demands
- Marketing copy sells outcomes + done-with-you, never builder features. Comparison page must honestly show Hostinger/Wix prices and say "if you can do it yourself, buy them — cheaper. Pay us if you want it done."
- Plan inclusions must list human deliverables per month (e.g. content updates, posts, review replies — exact counts to be priced), not just "Website Active."
- Monthly billing must be genuinely monthly (no 48-month upfront trick), with yearly as a discount option, and renewal price printed before purchase.
- Every client gets an exit/export promise in writing (domain in client's name, content export, account handover) — the anti-Boost360 trust weapon.

### Residual risk
Service-led means cost scales with clients; margins depend on delivery discipline. A competitor (or Hostinger's own done-for-you upsell) can copy the wrapper. Price-sensitive owners will still churn to DIY after the site is built ("ab site ban gayi, ab khud kar lunga") — retention must come from monthly value, not hostage-taking.

### Kill-criteria / test
Pilot sales test: pitch 20 qualified owners with published price; record objections verbatim. **If the dominant objection is "Hostinger/Wix sasta hai" and close rate at a price that covers delivery cost is near zero, the wedge is not enough — kill or reposition.** Also test month-2 renewal: if clients cancel once site is live, the monthly value story is false.

---

## 5. Objection 4 — Paid premium templates: will Indian local owners pay separately?

**Severity: High (revenue assumption + checkout friction).**

### Attack
Shopify owners pay $320–$500 for themes because the store earns online revenue and design directly affects conversion; even there, free Dawn/Horizon exist. A Jaipur salon owner paying monthly for a website plan will ask: "Plan liya hai, phir template ke alag paise kyun?" Paid-template checkout adds friction at the exact moment of onboarding, creates a two-class product (basic = deliberately worse?), and invites the suspicion that basic templates are crippled to force upsell — Boost360-style distrust. **UNVERIFIED:** no evidence in the PDF or our research that Indian local service owners pay separately for templates. Building a template store (checkout, licences, refunds, updates per paid template) before proving anyone buys is machinery before demand — a named failure mode in the user's own gates.

### Strongest honest answer
Paid templates *can* work if the free/basic set is genuinely good and premium means visibly more (booking flow, gallery, offer engine, multi-location) rather than prettier colours — and if priced as a small one-time or bundled-in-higher-plan upgrade, not Shopify-level pricing. Some owners do pay for looking premium versus the shop next door. But this is a hypothesis, not a plan.

### Change it demands
- No template store in pilot. Include all pilot templates in the plan; test willingness-to-pay with a *manual* upsell offer (one premium variant, one price, offered after draft is shown) and measure take rate.
- Never cripple basic templates (speed, mobile, WhatsApp button, SEO basics) to force upgrade; premium = extra sections/features + design.
- If paid templates ever launch: one-time price, licence terms, refund window, and update policy in plain Hindi+English before checkout; template stays usable if plan downgrades (or state clearly if not).

### Residual risk
Even with take rate >0 in pilot, template revenue may be too small to fund design maintenance (§3). Upsell pressure can poison trust built by transparent pricing.

### Kill-criteria / test
Offer premium variant to every pilot client at a stated test price (labelled hypothesis). **If <1 in 5 buys, or buyers ask for refund/feel misled, kill the paid-template line** and fold premium design into a higher plan tier instead.

---

## 6. Objection 5 — Domain + support burden: DNS hand-holding, renewals, disputes, ownership

**Severity: High (support cost + legal/trust).**

### Attack
The PDF's dashboard flow (subdomain / buy .com / own domain; DNS manual / Namecheap / Cloudflare) reads simple and hides a support swamp:
- "Own domain" often means: domain bought by a previous freelancer/agency, in *their* account, owner has no login; or expired; or registered with wrong email. Louis Agent inherits that fight.
- "Buy a domain" through Louis Agent raises: whose name on registration? Who pays renewal in year 2 (₹1,300–₹1,599/yr + GST indicative for .com)? What if client leaves — transfer out free or hostage? What if domain is disputed/trademarked by another business?
- DNS changes can break existing email (MX records) — owner blames Louis Agent when Gmail/Workspace mail stops.
- Support expectation: owner calls at 9pm before a festival offer; "website nahi khul rahi" may be his data pack, DNS cache, or expired domain. Each incident is human time against a small monthly fee.
- Subdomain clients (`name.agentluice.com`) build Google presence on an address they don't own; moving later loses rankings/links — a lock-in accusation waiting to happen.

### Strongest honest answer
Domain pain is also the moat: owners *want* someone to handle this. Handled transparently — domain always registered in client's name/account where possible, renewal dates/prices shown in dashboard, DNS changes backed up and logged, email records preserved — it becomes the trust feature competitors hide. Boost360's subdomain/opacity pattern is exactly what to invert.

### Change it demands
- Written domain policy before first sale: registrant = client; Louis Agent as technical contact only; transfer-out free within X days; renewal price + date visible; grace/expiry warnings on WhatsApp+email at 30/7/1 days (*proposed terms*).
- Prefer client-owned registrar account (guided purchase on a call) over reselling domains; if reselling, publish margin and renewal price upfront.
- DNS change checklist: export existing records first, preserve MX/TXT, lower TTL before migration where possible, verify from outside network, log who changed what.
- Support boundaries in plan: channels (WhatsApp/email), hours, response-time target, what counts as included vs paid change. No 24/7 promise a small team cannot keep.
- Subdomain = trial/preview positioning, with one-click move to own domain and redirect plan; warn owner in writing not to print subdomain on boards/cards.

### Residual risk
Registrar/account recovery fights will still eat hours. A single expired-domain incident (site+email down on a peak day) can destroy local reputation regardless of whose fault.

### Kill-criteria / test
Pilot: log support minutes per client per month, split by domain/DNS vs content vs other. **If domain/support time makes delivery cost exceed plan price at pilot pricing, either raise price, narrow inclusions, or kill domain resale** (guided client-owned only). Zero tolerance test: any client domain not in client's name = process failure, stop and fix.

---

## 7. Objection 6 — Scope: builder + CRM + 4 services + invoices is four businesses, not one Phase 1

**Severity: Critical (delivery capacity).**

### Attack
Count what the PDF actually commits to: (1) AI builder + template library + template checkout, (2) client dashboard + domain system, (3) admin/team CRM + orders + invoices, (4) marketing site 7–12 pages, plus *delivering* four services monthly — Website (build+updates), WhatsApp (setup, templates, broadcasts, API costs), Social Media (content creation, posting, replies), Ads (campaign setup, creatives, optimisation, reporting). Each service has different skills, tools, failure modes, and client expectations. A small team will do all four badly, miss postings, run ads without tracking, and burn out. The PDF even says "A paid CRM can be used" — an undecided build-vs-buy at the centre of operations. This is the classic scope-creep failure the quality gates warn against: everything is Phase 1, so nothing is finished.

### Strongest honest answer
The *vision* of one dashboard/bill is right; the *sequence* is wrong. Clients can be sold a bundle story while delivery starts with one wedge service and manual operations behind a simple dashboard. CRM/invoicing can be bought (paid CRM + accounting tool) until volume justifies building. Ads/social can be partner-delivered or waitlisted until website+WhatsApp retention is proven.

### Change it demands
- Phase 1 = **one vertical, Website + WhatsApp-click/Google basics, manual ops, bought CRM/invoicing.** Social/Ads shown as "coming / waitlist" or delivered manually to pilot clients only if capacity allows — not sold as automated plans.
- Active/Upgrade sidebar must not sell what cannot be delivered well; an Upgrade button to a broken service is a refund generator.
- Every service needs a one-page delivery SOP + monthly checklist + owner (named person) before it is sold. No SOP, no sale.
- Marketing site: fewer, excellent pages (home, pricing with inclusions, proof, FAQ/terms) over 7–12 thin pages.

### Residual risk
Competitors selling the full bundle will look more complete in sales comparisons. Manual ops cap growth until systems catch up; hiring ahead of revenue is its own risk.

### Kill-criteria / test
Pilot delivery audit: promised monthly deliverables vs delivered on time. **If on-time delivery <90% (proposed threshold) with pilot-size load, scope is already too big — cut services before adding clients.** If team hours/client/month × loaded cost > price, the bundle maths fails regardless of demand.

---

## 8. Objection 7 — Churn, refunds, lock-in: the Boost360 lesson cuts both ways

**Severity: High (retention economics).**

### Attack
Boost360's pattern — opaque pricing (₹5,770/year listing vs ₹0/year display vs no published plans), annual commitment, complaints about service dropping after payment — is the market's trust wound. Louis Agent's monthly promise helps acquisition but creates brutal churn maths: owner pays month 1, site goes live, month 2 he asks "ab kis baat ke paise?" If monthly value (updates, posts, leads, reviews) is invisible, he cancels; acquisition cost is never recovered. Yearly plans fix cashflow but recreate lock-in resentment and refund fights ("service nahi mili, paisa wapas"). Refund policy is absent from the PDF. So are: what happens to site/content/data on cancellation, grace period, data export, domain transfer. Silence on exit = assumed hostage-taking.

### Strongest honest answer
Monthly + transparent exit is precisely the differentiator — *if* monthly deliverables are visible and reported (what was done, what enquiries came, what's next). Owners renew services they can see working (calls, WhatsApp chats, Google views) and cancel dashboards they never open. A fair refund rule (e.g. pro-rata / first-month guarantee — *proposed, to price*) costs little if delivery is real and buys disproportionate trust.

### Change it demands
- Publish before sale: price, inclusions, renewal price, cancellation (how, effective when), refund rule, what stays with client (domain, content, accounts, data export format), site-offline grace period.
- Monthly one-page report on WhatsApp (Hindi, simple): work done, enquiries/calls tracked where possible, next month plan. No report = no renewal expectation.
- Track cohort renewal at month 2/3 as the company's core metric, not signups.
- Yearly plan = discount for commitment with same exit/export rights, never a trap; print total + per-month equivalent.

### Residual risk
Even good service churns when business is seasonal or owner cash is tight. Visible-value reporting depends on tracking (call/WhatsApp attribution) that is imperfect; overclaiming leads will backfire.

### Kill-criteria / test
Pilot cohort: **if <50% (proposed threshold) pay month 2 at full price without discount begging, the monthly value story fails** — fix deliverables/reporting or admit it is a one-time build business and price it as such. Any refund dispute caused by unclear terms = terms rewrite before next sale.

---

## 9. Objection 8 — AI generation quality and cost: fixed prompts help, but who pays for retries?

**Severity: High (margin + quality variance).**

### Attack
Fixed prompt suggestions constrain output, but AI still invents: wrong prices, fake offers, exaggerated claims ("best salon in Jaipur"), wrong timings, stock-photo mismatches, Hindi copy errors, SEO spam text. Each generation/retry costs model tokens + image generation; heavy clients ("ek aur design dikhao" × 20) can erase margin on a small monthly plan. Quality variance means some clients get a great draft and some get slop from the same template — support then hand-fixes, converting "AI builder" into manual design at AI prices. Also: whose content is it legally if AI copies text/images? (See §11.) Competitors absorb this with scale and credit systems (Durable/Base44/GoDaddy all meter AI credits); PDF has no credit/limit concept.

### Strongest honest answer
Template-constrained generation is the right architecture for predictability: AI fills structured slots (headline, services, about, FAQ) inside a human-designed layout, rather than inventing layout/code per client. With slot validation (prices/timings/phone come from client data, never AI-invented), quality floor rises and cost per site becomes measurable. Human review before owner sees draft (in pilot) catches slop while volume is small.

### Change it demands
- Data-first generation: business facts (name, phone, timings, prices, address) injected from structured form; AI writes only connective copy; claim words ("best/#1/guaranteed") blocked by filter + review.
- Cost accounting per site: log model/image cost per generation and per client; set included generation/revision limits in plan; extra redesigns paid.
- Eval set: fixed test businesses per template, scored before any prompt/model change (benchmark gate); no prompt change ships on vibes.
- Fallback: if generation fails quality check twice, human assembles from template blocks — owner never sees broken output.

### Residual risk
Model prices/behaviour change; Hindi/Hinglish quality remains uneven; image generation can produce uncanny people/hands that owners reject. Cost per client is **UNVERIFIED** until pilot logs exist.

### Kill-criteria / test
Pilot: measure AI cost + human fix-up minutes per approved site. **If fix-up time approaches manual build time, AI is decoration — reprice as done-for-you or fix generation before scaling.** Quality: owner approval without major rewrite in ≥2 of 3 cases (proposed threshold), else generation not ready.

---

## 10. Objection 9 — When the generated site looks bad, it is Louis Agent's brand on the owner's shopfront

**Severity: High (reputation).**

### Attack
A bad freelancer site is the freelancer's fault; a bad Louis Agent template site, sold monthly with our dashboard and support, is *our* fault in every owner conversation. Failure modes: identical sites for neighbouring competitors, foreign stock photos for a local business, wrong service prices published, broken mobile layout, slow loading on cheap phones, English-only copy for Hindi customers, fake-looking testimonials. Owners will screenshot and share. Also the reverse: owner demands garish changes ("sab kuch bada bada, chamakta hua") — obey and portfolio looks cheap; refuse and client feels not served.

### Strongest honest answer
A quality gate before go-live (checklist: mobile view, speed, real photos or honest stock, prices verified by owner sign-off, WhatsApp/call buttons tested, map pin correct) prevents most public embarrassment. Owner sign-off on content/prices in writing (WhatsApp confirmation counts) shares responsibility fairly. Design guardrails (limited colour/font choices that cannot break the template) let owners personalise without destroying layout.

### Change it demands
- Go-live checklist + owner approval record mandatory; no site goes live on custom domain without it.
- Photo policy: prefer owner's real photos (guided phone photography tips in Hindi); stock clearly generic, never implying fake staff/customers; no AI-generated fake reviews/testimonials ever.
- Portfolio rule: only show client sites with permission; remove/replace examples that no longer meet bar.
- "Looks bad" recovery playbook: free redesign within X days if quality gate missed something; defined in terms so support can act without escalation.

### Residual risk
Taste disputes are irreducible. One viral screenshot outweighs ten quiet successes in a local market.

### Kill-criteria / test
Pilot: owner satisfaction at go-live (simple 1–5 + "would you show this to customers?"). **Any go-live the owner refuses to share = quality-gate failure; two such in pilot = stop sales, fix templates/process.** Track post-live correction requests caused by our errors vs owner changes separately.

---

## 11. Objection 10 — Legal / GST / invoice / claims readiness is not in the PDF at all

**Severity: High (compliance + disputes).** *General information only, not legal/tax advice; confirm with CA/lawyer before selling.*

### Attack
The PDF mentions invoices in the CRM and nothing else. Unanswered:
- **GST:** Registration threshold for services ₹20 lakh aggregate turnover (₹10 lakh in specified states); once registered, 18% on most services, Rule 46 tax-invoice fields, correct SAC (e.g. 998314 web/IT, 998361 advertising), CGST+SGST vs IGST by place of supply, e-invoicing above ₹5 crore turnover. Selling yearly plans + templates + domain resale mixes supplies with different treatment. Prices shown inclusive/exclusive of GST? Owners hate surprise +18%.
- **Consumer/contract:** refund/cancellation terms, auto-renewal consent, price-change notice, service-level promises, liability for ad spend/results.
- **Ads/social claims:** "leads badhenge" guarantees, before/after claims for clinics/salons, ad account ownership, who pays Meta/Google ad spend, WhatsApp marketing consent/opt-in and template approval, spam complaints getting client's number banned.
- **WhatsApp costs:** Meta per-message charges (marketing ₹0.8631, utility/service ₹0.115 from 1 Oct 2026, +GST, before provider fee) mean a "WhatsApp plan" with unlimited broadcasts is a margin leak; PDF defines no message limits.
- **Data/privacy:** client customer lists, leads in CRM, call/chat data — consent, security, breach responsibility, DPDP Act obligations (**UNVERIFIED** specifics for this setup; needs professional advice).
- **IP:** template licence terms, AI-generated content ownership, stock photo licences, client logo/photos usage rights.

### Strongest honest answer
None of this blocks a small pilot if handled before first invoice: CA-reviewed invoice format + GST position, plain-language terms (Hindi summary + English full), no results guarantees, ad spend always in client's own ad account paid by client, WhatsApp opt-in + message caps with pass-through pricing, data minimisation. Transparency here is again the anti-Boost360 weapon.

### Change it demands
- Pre-sale pack: terms, refund/cancellation, domain policy (§6), privacy notice, plan inclusions/exclusions, GST-inclusive price display decision — reviewed by CA/lawyer, versioned, accepted at checkout/onboarding.
- Invoice system (bought tool initially) that produces compliant invoices + credit notes for refunds; never hand-made PDFs with wrong tax split.
- Ads: client-owned ad accounts, client-paid spend, written no-guarantee + reporting cadence. Social: content approval flow, no fake engagement. WhatsApp: opt-in records, approved templates, per-message cost caps/pass-through stated in plan.
- Security basics for CRM/dashboard: role-based access for team, audit log, backups, least-privilege — client leads are the client's asset.

### Residual risk
Rules change (GST, WhatsApp pricing, ad policies); small-team compliance will always lag a large competitor's legal department. One banned WhatsApp number or ad account can still happen despite process.

### Kill-criteria / test
**Hard gate: no paid pilot sale until CA confirms GST/invoice treatment and terms/refund/domain documents exist.** Pilot test: every invoice checked against Rule 46 fields; every WhatsApp campaign has opt-in proof; zero results-guarantee language in sales calls/scripts (audit recordings/notes).

---

## 12. Objection 11 — Distribution: the PDF assumes clients visit the website. Why would they?

**Severity: Critical (go-to-market absence).**

### Attack
Journey starts "client visits the website, selects a plan." Indian local owners do not wake up searching for an unknown brand's builder. Hostinger/Wix/GoDaddy buy search/ads at scale; Boost360 has field sales/app distribution; freelancers have locality trust. Louis Agent has (per PDF) a 7–12 page marketing site and no channel: no local partnerships, no referral system, no content/SEO plan, no sales motion, no CAC budget. Building the platform first and hoping for visits is the most common SMB-software death. Also the dashboard-first flow (domain step before service value) assumes a motivated self-serve user who may not exist in this segment.

### Strongest honest answer
Local trust channels can beat ads for this segment: one locality, one vertical, in-person demos with a draft site already made for the owner's business ("yeh dekho, aapki dukaan ki website ready hai"), referrals from accountants/printers/market associations, existing client Black Scissor Spa as proof (with permission). Concierge selling also teaches objections faster than analytics. But this is founder-led sales work, not a website funnel — plan and budget for it honestly.

### Change it demands
- Pilot acquisition = manual, local, vertical-specific; marketing site supports credibility (pricing, proof, terms) rather than pretending to be the funnel.
- Demo-first asset: sample site per vertical + 2-minute Hindi demo video; owner sees finished outcome before plan talk.
- Referral terms for early clients/partners defined before scaling; track source of every pilot client.
- Self-serve checkout only after concierge flow proves owners can/will complete it; until then, assisted onboarding is the product.

### Residual risk
Founder-led sales do not scale automatically; CAC in time may exceed plan value if close rate is low. Local reputation cuts both ways (§10).

### Kill-criteria / test
Pilot: 20 qualified owner conversations → measure demo-to-paid conversion and hours per closed client. **If closing requires discounts below delivery cost, or >X founder-hours per client (set X before pilot from price maths), channel/economics fail** — reposition segment/price before building self-serve.

---

## 13. Objection 12 — Unit economics of human services (Social/Ads/WhatsApp) will eat the plan

**Severity: High (margin).**

### Attack
Website is mostly one-time build + light updates; Social/Ads/WhatsApp are recurring human labour + variable costs. Social: ideas, design, captions, posting, replies, festival calendar — per client, every month, forever. Ads: creative, targeting, optimisation, reporting, plus client expecting leads per rupee. WhatsApp: template approval, broadcast lists, replies, Meta per-message fees (§11). At SMB monthly prices (PDF: none; market anchors in §1), a few hours of skilled time per client per month can exceed revenue. Doc 04 already flagged Ads pricing far below agency market as loss-making unless tightly capped. Selling four plans before costing delivery minutes is how agencies go broke while looking busy.

### Strongest honest answer
Productised caps make it survivable: fixed post counts, template-based creatives, batch production days, ads only with minimum spend + management fee or % with floor, WhatsApp message bundles with overage pricing. AI assists drafts; humans approve. Some services may be partner-delivered with margin share until volume justifies hiring.

### Change it demands
- Cost every plan in delivery minutes + variable fees before pricing; price = cost + margin + support buffer, tested in pilot with time logs.
- Written caps per plan (posts, revisions, campaigns, messages, support) and overage prices; "unlimited" banned.
- Ads management never includes ad spend; minimum spend and reporting format fixed; pause ads service if no tracking/landing basics.
- Monthly P&L per client in pilot (revenue − delivery time cost − AI/message/tool costs). No blended hiding.

### Residual risk
Owners compare caps to "agency ne unlimited bola tha" (often a lie they later regret). Quality of templated social content may feel generic and churn (§8).

### Kill-criteria / test
**Any plan with negative per-client margin in pilot after honest time costing is repriced, capped harder, partner-delivered, or killed — before selling it to client #16.** No "scale will fix it" without evidence of falling minutes/client.

---

## 14. Objection 13 — Dashboard/Active-Upgrade/domain-first flow may confuse the very user it targets

**Severity: Medium-High (activation).**

### Attack
PDF flow forces domain selection as Step 1 for *every* plan — including WhatsApp/Social/Ads-only clients who may not need a domain yet — then shows inactive services with Upgrade buttons. For a phone-first Hindi owner, this is friction before value, plus upsell pressure in the product he just paid for. "GEO/AI" appears in the sidebar example without definition; unexplained jargon erodes trust. Admin/team CRM + client dashboard sharing ("Clients and AgentLuice team" both use platform B) raises permission risk: team member sees/edits wrong client, client sees internal notes.

### Strongest honest answer
A single dashboard with clear Active services is genuinely valuable once trust exists — owner sees what he pays for, reports, invoices, renewal dates in one place. Upgrade visibility is fine if inactive services are informative, not nagging, and every term is explained in simple Hindi/English.

### Change it demands
- Onboarding order by purchased service: value first (draft site / WhatsApp setup), domain when needed for go-live, never as a gate for unrelated services.
- Sidebar labels in plain language with one-line explanation; remove/define GEO before showing it to clients.
- Role/permission matrix tested: client sees only own data; team access scoped + audit-logged; internal notes never client-visible.
- Mobile-first dashboard; WhatsApp-delivered reports for owners who never log in (§8).

### Residual risk
Owners may still never open dashboard; value must travel to WhatsApp. Permission bugs are low-frequency, high-damage.

### Kill-criteria / test
Pilot usability: owner completes key task (see report/invoice, request change) unaided on phone. **If most need hand-holding for basic tasks, dashboard is internal tool + WhatsApp reports, not a client product** — stop investing in client-facing polish until activation proves out.

---

## 15. Objection 14 — Keep vs kill the current idea/brief AI consultant platform

**Severity: High (focus + sunk cost).**

### Attack on keeping it as main product
A business brief is not a customer-facing asset for a salon/clinic/café owner; willingness-to-pay is **UNVERIFIED** and the buyer is unclear (aspiring founders? agencies?). It competes with free ChatGPT-style advice in the owner's mind ("AI se free mein pooch lunga"). Keeping two headline products (brief platform + PDF bundle) splits team, marketing, and story — exactly the one-project-one-brief discipline the user demanded after the December confusion. Every week polishing briefs is a week not proving local-business revenue.

### Attack on killing it outright
Working assets exist: auth, dashboard, admin, AI conversation, structured versioned briefs, usage/cost monitoring, audit logs (per memory/brief). Deleting working, tested code to chase an unproven PDF repeats the same whiplash in reverse. The brief engine could power onboarding: owner idea/business details → structured profile → template content + service recommendation. That is real reuse, not sentiment.

### Strongest honest answer
**Demote, don't delete; freeze, don't feature.** PDF direction becomes the customer-facing bet (pilot-gated); idea/brief platform becomes internal onboarding/research tooling and a possible future add-on for new-business starters. No new features for it during pilot except reuse needed for onboarding. Decision revisited only with pilot revenue evidence.

### Change it demands
- One headline story everywhere (site, sales, dashboard): local-business services. Brief platform removed from main navigation/pricing until a buyer + price are proven.
- Reuse map written before build: which existing modules serve PDF pilot (auth, admin, AI plumbing, invoices?) vs parked.
- Sunk-cost rule: past build effort does not justify future spend; only pilot evidence does.

### Residual risk
Team attachment to built product; parked code rots (dependencies, security patches). Future revival may cost more than expected.

### Kill-criteria / test
During pilot, brief platform gets zero roadmap time unless it directly shortens onboarding/delivery (measured). **If pilot fails and brief platform still has no paying buyer test, kill both directions' build and return to customer discovery** — do not default back to polishing the brief platform because it exists.

---

## 16. Conditions under which this direction is right + smallest honest pilot

### 16.1 Conditions (all must hold; if several fail, direction is wrong)

1. **Service-led, not software-led.** Team accepts running a done-with-you service (sales calls, content chasing, support) with software leverage. If the goal is passive SaaS, kill PDF direction.
2. **One vertical, one geography first** (e.g. Jaipur salons/spas or clinics — pick by access/proof, including existing client relationship), where referrals and in-person demos work.
3. **Published price + inclusions + exit terms** that cover measured delivery cost; monthly genuinely monthly; renewal price upfront.
4. **Template quality passes blind test** (§3) with ≤3 templates maintained to a named-owner standard.
5. **Domain/ownership trust model** (§6) implemented before first sale; client owns domain/accounts.
6. **Legal/GST/invoice readiness** (§11) signed off by CA/lawyer; no results guarantees; WhatsApp/ad costs capped/passed through.
7. **Founder-led distribution** (§12) with measured conversion and hours-per-client that fit price maths.
8. **Brief platform demoted** (§15); one story, one roadmap during pilot.

### 16.2 Smallest honest pilot (tests riskiest assumptions, builds least machinery)

**Shape (proposed decision design, not market facts):**
- **Clients:** 10–12 paying businesses, one vertical, one city area. Paid from day one (free pilots lie about willingness-to-pay); monthly plan only, no yearly lock-in during pilot; published pilot price with GST treatment stated.
- **Offer:** Website (1 of ≤3 templates, subdomain live first, custom domain guided) + WhatsApp click-to-chat + Google Business basics check. Social/Ads: waitlist or manual add-on only if capacity; not promised as automated plans.
- **Delivery:** Concierge/manual behind simple dashboard or even structured WhatsApp + sheets/paid CRM; no template store, no domain resale (guided client-owned purchase), bought invoicing.
- **Duration:** One build cycle + 2 monthly renewals (renewal is the real test, §8). Weekly delivery/support time logs per client.

**Measure (each maps to an objection):**
| Assumption | Metric | Proposed pass bar* |
|---|---|---|
| Owners pay vs DIY (§4, §12) | Demo→paid conversion; objections verbatim | Close rate + hours/client fit price maths set pre-pilot |
| 9-minute honesty (§2) | Details→draft→approved→live timestamps | Median approved ≤1 working day; claim rewritten to measured truth |
| Template quality (§3, §10) | Blind preference; go-live satisfaction; share-willingness | ≥half prefer ours; zero unshareable go-lives |
| Paid template WTP (§5) | Manual premium upsell take rate | ≥1 in 5 buys without regret, else kill line |
| Support/domain burden (§6) | Support minutes/client/month by type | Fits margin; 100% domains in client name |
| AI quality/cost (§9) | AI cost + fix-up minutes per approved site | Fix-up clearly below manual build; ≥2/3 approved without major rewrite |
| Retention (§8) | Month-2/3 renewal at full price | ≥50% month-2 (proposed), rising with reports |
| Unit economics (§13) | Per-client P&L with honest time cost | Positive margin or clear repricing path |
| Legal readiness (§11) | Invoice/terms/opt-in audit | 100% compliant before first sale (hard gate) |

\* Pass bars are decision rules to agree *before* pilot starts, so results cannot be rationalised afterwards. Adjust numbers in planning, then freeze them.

**Kill / pivot rules:**
- Fail willingness-to-pay or renewal → do not build builder/store/CRM; revisit segment, price, or one-time-build model.
- Fail delivery/support economics → narrow services, raise price, or partner-deliver; do not add clients to a losing model.
- Pass pilot → build only the machinery pilot proved necessary (likely: onboarding/content collection, template system for winning vertical, reporting, billing), in that order.

---

## 17. Guardian-style summary for the report

- **Attack outcome:** PDF direction survives as a *service-led, narrowed, pilot-gated* bet. As written — 4 services, template store, 9-minute claim, no prices/terms/channel — it fails Devil's Advocate review.
- **Biggest residual risks:** distribution cost, month-2 churn, support burden, template maintenance without a designer.
- **Non-negotiables before selling:** published price/inclusions/exit, domain ownership policy, GST/invoice + terms sign-off, honest time claim, delivery SOP per sold service.
- **Next step:** agree pilot vertical, price hypothesis, and frozen pass bars; run concierge pilot; build nothing from the PDF that pilot does not prove necessary.

*Sources are listed in §1 with dates. Competitor prices change with sales/terms; re-check vendor pages before quoting to a client. GST/legal points are general information, not advice.*
