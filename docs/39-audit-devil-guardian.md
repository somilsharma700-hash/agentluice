# 39 — Devil's Advocate + Guardian Audit: Louis Agent Phase 1 (PDF product, live preview)

**Date:** 18 December 2026 (late night IST)
**Roles:** Devil's Advocate + Guardian (standing roles, independent of builders/research authors)
**Scope audited:** The PDF product as built and live — https://agentluice.vercel.app
(marketing site; Website / WhatsApp / Social Media / Ads plans monthly/yearly; inquiry/order
into admin CRM; client dashboard with domain setup and services as **Active / Upgrade**;
template-first builder, basic templates included, paid premium templates, fixed prompt
suggestions per template, ~9-minute draft target; admin/team + client platforms).
**Evidence read:** brief (`~/workspace/your_files/agent-louis-complete-brief.md`), quality
gates, 50-mistakes list, research docs 23–34, delivery doc `29-pdf-phase1-delivery.md`,
live homepage fetched 18 Dec 2026 (~23:44 IST), and the code in `~/workspace/agentluice-phase1`
(catalogue seed `src/lib/catalog.ts`, renderer `src/components/site-preview.tsx`, service page,
checkout/plans/FAQ/trust/terms/privacy pages). No code was changed for this audit.
**Evidence rule:** every number is copied from those sources with its status (sourced in
docs 23–34 / seed assumption / judgement). No new market numbers are introduced.
Kill-criteria thresholds are **proposed decision rules**, not market facts.

---

## 0. Verdicts up front (Guardian can block — and does, twice)

| Question | Verdict | One-line reason |
|---|---|---|
| **Live preview** (public, test mode, no real money/data) | **CONDITIONAL GO** | Test-mode labelling is genuinely good; three claim fixes in §3.3 must land before the preview is shown to prospects as a sales demo. |
| **Real customers** (real payment, real domain, real business data) | **NO-GO** | Simulated payment/domain/AI, SQLite preview DB that may reset, no GST/refund/cancel machinery, unstaffed service promises, unpriced delivery. Taking money now would break Gates 3, 5 and 6. |
| **External claims** (ads, pitches, social posts, "only/first/9-minute/premium template" language) | **NO-GO** | The only honest external sentence today is: "Phase 1 preview in test mode; prices are starting prices; no real payment yet." Everything stronger is unproven (§3.2). |

**Devil's one-line summary:** what is live is a well-labelled *demonstration of the shape*
of four businesses (builder + template store + agency services + CRM), not yet one business.
The research (docs 23–34) proved the shape is plausible; nothing yet proves an owner will
pay, renew in month 2, or choose a paid template — and the one paid thing already built
(the premium template) is, on inspection, the same page in a different colour (§1.5).
That single fact is the audit's most important finding.

**What changed since docs 27/34:** the simple model got built and deployed, test-mode
labels survived contact with the live site, and doc 34's freeze conditions were partly
honoured (9-minute kept as "target", no fake reviews/stats found anywhere on the live
homepage). What did **not** change: prices are still seed assumptions now displayed
publicly, GEO/AI is still undefined yet sellable-looking, delivery/support is still
unstaffed, and paid-template differentiation got *worse* than the plan — doc 23 demanded
paid = visibly + functionally better; the shipped renderer makes paid = palette only.

---

## 1. Devil's Advocate — attack the product and the business

Each objection: **Attack** → **Strongest honest answer** (best defence that does not lie) →
**Product change demanded** → **Residual risk** → **Kill criteria / test**.

### 1.1 Wrong product? — "A bundle in search of a validated problem"

**Attack.** Mistake #1 on the user's own list: building the wrong product correctly.
No segment is chosen (brief: "pehla target customer segment kaun sa?" still open), no owner
interviews, no willingness-to-pay evidence. The PDF defines features, not a problem.
Doc 34 §1.1 already showed "no verified competitor sells exactly this bundle" is a
definitional gap, not demand; doc 29's 7/10 positioning score is about the *idea's shape*.
Meanwhile the product has flipped direction twice in one day (bundle → AI brief platform →
PDF bundle again, brief timeline), which is what unvalidated products do: they follow the
latest document, not the customer. The brief/consultant code still sits in the repo
(delivery doc: "removed from marketing… not the product front door") — two products, one
codebase, zero validated users for either.

**Strongest honest answer.** The underlying pains are real and researched: local owners
do struggle with websites, WhatsApp enquiries, social posting and ads, and Boost360's
existence (plus its trust complaints, doc 30) proves owners pay *someone* for this bundle.
A simple working model was the user's explicit instruction ("simple working model first;
improvements later"), and a labelled preview is the cheapest possible validation surface —
cheaper than another month of research. The flip-flopping is a process risk, not proof the
PDF direction is wrong; the user has now locked it.

**Product change demanded.** Freeze the direction in writing (PDF product is Phase 1;
brief platform is parked, not co-developed). Pick **one** pilot segment + locality
(e.g. salons/spas in one Jaipur area — judgement, owner decides) and run the 5-owner
concierge pilot docs 27/34/33 all demand, before any new feature. Every roadmap item must
name the pilot observation that justifies it.

**Residual risk.** Even a good pilot in one segment doesn't validate "all local
businesses"; the bundle may still be four mediocre offers instead of one sharp one.

**Kill criteria.** If, after 10–15 owner conversations in the chosen segment, fewer than
~1 in 3 can name a current painful problem this bundle solves better than what they do
today (proposed rule), the bundle thesis is dead — narrow to the one service owners
actually asked for, or stop.

### 1.2 Why not Wix / ChatGPT / a freelancer? — the substitutes are free, cheap, or human

**Attack.** Three substitutes, each fatal to a different plan:
- **Wix/Hostinger vs Website ₹999/mo:** doc 34 §1.2 anchors — Wix India Light ₹250/mo,
  Core ₹500/mo (yearly, ex-tax); Hostinger ₹139–₹149/mo on 48 months upfront renewing
  ₹449/mo. Louis Website at ₹999/mo is ~2× Wix Core for a builder with 8 templates, one
  renderer, no live AI, no real domain yet. On software alone this loses on sight.
- **ChatGPT (free) vs the builder/AI copy:** an owner can ask ChatGPT for website copy,
  captions and ad text free, in Hinglish, today. Louis's "AI generation" is currently
  labelled template-based draft copy with no live AI key — i.e. *less* capable than the
  free substitute it will be compared against in the owner's head.
- **Freelancer/agency vs Social ₹4,999 / Ads ₹5,999:** doc 29 §4.8 (via doc 34) puts
  freelancer/small-agency social at ₹15,000–₹50,000/mo. Louis at ₹4,999 is either a much
  thinner deliverable than owners expect from "Social Media plan", or a money-losing one.
  A local freelancer also brings a face, a phone number and accountability — the exact
  trust Louis has not yet earned.

**Strongest honest answer.** Louis is not selling software; doc 29/34's conclusion stands:
sell **done-with-you** — template-first (no blank page, no prompt skill needed), fixed
suggestion cards instead of open prompting, a human team behind WhatsApp/Social/Ads, one
dashboard, monthly billing, domain in the owner's name, no invented reviews. Wix sells a
tool the owner must operate; ChatGPT sells text with no website, domain, dashboard or
accountability; a freelancer sells effort with no system, no continuity and no dashboard.
The wedge is real *if* the human service is real.

**Product change demanded.** Make the service visible in the product, not just the copy:
named deliverables with caps per plan (posts/month, revisions, response target), a
monthly report the owner actually receives (the "monthly report placeholder" commit
admits this is a placeholder), and before/after proof from the pilot. Until then, do not
price-compare against Wix in any pitch — compare against "doing it yourself / freelancer
chaos", where the wedge lives.

**Residual risk.** "Done-with-you" is a staffing business wearing SaaS clothes; the wedge
evaporates the first month delivery is late or generic (doc 30's complaint themes).

**Kill criteria.** In pilot sales conversations, if owners consistently say "my nephew /
ChatGPT / Wix does this" *after* seeing the done-with-you offer and price, and fewer than
~2 of 5 pilot owners convert to a paid month 1 (proposed rule), the wedge is imaginary at
these prices.

### 1.3 Pricing assumptions — seed numbers wearing a price tag

**Attack.** The PDF gives no prices. The live site shows Website ₹999, WhatsApp ₹1,499,
Social ₹4,999, Ads ₹5,999/mo, yearly = 10× monthly, paid templates ₹3,999/₹4,999 — all
seed assumptions (`src/lib/catalog.ts` header says so; `/admin/catalog` says so; doc 34
§1.2 calls them "incoherent in both directions"). Specific incoherence, from doc 34:
WhatsApp ₹1,499 sits at/below AiSensy's ₹1,500/mo entry *before* per-message charges
(₹1.09/marketing message via AiSensy; ~₹0.949–₹0.970 via Interakt; Meta base ₹0.8631 +
GST — figures as recorded in docs 27/29/33, never reconciled in one place), so one
broadcast can make the plan loss-making if messages are "included"; Social ₹4,999 vs the
₹15,000–₹50,000 freelancer range (above); Website ₹999 vs Wix Core ₹500. GST treatment is
nowhere in checkout (grep: no GST logic; `/plans` says taxes "shown separately before any
real payment" — a promise, not a mechanism). Yearly = 10× is an unexamined 17% discount
on services whose costs are monthly human time. And the homepage shows the four prices
with **no** "starting price" qualifier next to them (only `/plans` and FAQ carry it) —
a prospect screenshot of the homepage is a price commitment the owner never made.

**Strongest honest answer.** The numbers are labelled where it matters most: test-mode
notices on home/plans/checkout, "starting prices for this preview" on `/plans`, FAQ "Are
prices final? — starting prices", admin-editable catalogue, no real payment taken. As
*pilot test prices* they are reasonable anchors to learn from — monthly, round, below
Boost360's annual lock-in (official salon plans ₹34,999–₹79,999/year + tax per the
corrected research in memory/brief). The sin would be selling at them uncosted, not
testing at them.

**Product change demanded.** (1) Owner pricing decision + one-page costing sheet per plan
(delivery minutes × loaded cost + pass-through charges + support allowance) before any
real invoice — doc 34 condition 2, still open. (2) One reconciled WhatsApp per-message
figure, stated on the plan card. (3) "Starting price" qualifier adjacent to every public
price, homepage included. (4) GST-inclusive/exclusive stated at checkout before Razorpay
goes live; invoice totals = checkout totals = dashboard totals (doc 33 §1 evidence test).

**Residual risk.** Even costed prices may simply be wrong for the segment; only pilot
payment behaviour settles it. Yearly discount on human services remains structurally
risky until delivery cost is known.

**Kill criteria.** If honest costing shows negative margin at prices pilot owners accept
(doc 34's proposed rule), that plan is repriced, rescoped or cut before selling more —
not subsidised in hope of scale.

### 1.4 Month-2 churn — why would the owner pay again?

**Attack.** Month 1 sells hope; month 2 sells evidence. What evidence does the owner get?
Website: a static page they could get from Wix — after launch, the ₹999/mo buys what,
exactly? (Hosting? Edits? The plan description doesn't say.) WhatsApp: "setup" is a
one-time act billed monthly. Social/Ads: deliverables exist but quality/attribution is
unproven, and there is no monthly report yet (placeholder), no leads/orders attribution
in the client dashboard, no renewal/cancel self-serve (grep: "renews <date>" is displayed;
no cancel flow exists), no dunning, no save-offer. Doc 33 §7 (retention) and doc 30
(Boost360-style lock-in complaints) both warn: annual lock-in is how competitors keep
money and lose trust; Louis's monthly honesty means churn shows up immediately — which is
good for learning and brutal for revenue. There is also no auto-pay/mandate machinery, so
month 2 requires the owner to actively re-pay — the hardest possible renewal.

**Strongest honest answer.** Monthly billing + domain in owner's name + no lock-in is
precisely the trust wedge against Boost360-style annual contracts (docs 29/30). If the
service visibly produces enquiries/bookings/posts every month and reports them plainly,
renewal is a rational purchase, not a trap. Churn honesty is a feature: it forces the
product to earn month 2.

**Product change demanded.** Define the month-2 artefact per plan before selling month 1:
Website = edits/hosting/uptime + enquiry log; WhatsApp = enquiry/booking count;
Social = posts delivered + reach; Ads = spend + leads. Ship the monthly report (real,
not placeholder) and a cancel/renew flow that works without phoning anyone. Track
month-2 payment as the pilot's headline metric.

**Residual risk.** Attribution for local businesses is genuinely hard (walk-ins, calls);
owners may churn despite value they can't see, or stay despite none.

**Kill criteria.** Doc 34's proposed rule stands: month-2 payment <50% of pilot clients
→ fix or cut that plan before selling more. A plan nobody renews is a setup fee in
disguise — price it as one or kill it.

### 1.5 Paid templates — willingness to pay for a colour change

**Attack.** This is the audit's hardest finding, verified in code, not opinion.
Doc 23's rule: paid must be *visibly and functionally* better — richer sections, stronger
art direction, more presets. Shipped reality: one renderer
(`src/components/site-preview.tsx`) for every template; a template is a palette, a
surface colour and metadata. The paid Salon Signature (₹3,999) advertises "Premium layout
with membership and package sections" and lists sections [Hero, About, Services,
Memberships, Packages, Gallery, FAQ, Contact] — **the renderer does not render
Memberships, Packages or Gallery at all**; it renders hero/about/CTA/services/offers/FAQ
for every template. On the live homepage, Salon Classic (Included) and Salon Signature
(Paid · ₹3,999) previews show identical headline, identical body text, identical "Service
one / Service two" — only the header colour differs. Boutique Rail (₹4,999) is the same
story. An owner asked to pay ₹3,999–₹4,999 on top of ₹999/mo — against Wix/Hostinger
templates bundled free (doc 23/24) and an Indian anchor of zero for separate template
payment (doc 34 §1.5) — will see through this in one scroll. Worse: it teaches the first
customers that "premium" at Louis means a paint job, poisoning every future upsell.
This is mistake #10 (fake functionality) in embryo: the card promises sections the
product cannot show.

**Strongest honest answer.** The mechanics around it are right and honest: try-before-buy
(build/preview free, publish gated on purchase — delivery doc), demo content labelled,
no fake ratings, one-time price stated on the card, licence "for one business website"
in terms. As a *test-mode placeholder* for the Shopify-style mechanic, it proves the
flow. It proves nothing about willingness to pay, and must not be mistaken for a
premium product.

**Product change demanded.** Either (a) make paid templates actually different — distinct
layout, the advertised sections rendered (memberships/packages/gallery/collections),
better typography/art direction, doc 23 §9 checklist signed per listing — or (b) remove
the paid tier and the section claims until (a) exists. Do not take real money for
Salon Signature/Boutique Rail in current form under any circumstances. Run doc 34's
blind test: owners choose between Louis paid preview and a Wix/Hostinger equivalent
without labels; charge only if they pick Louis and can say why.

**Residual risk.** Even genuinely better templates may not command separate payment from
Indian local owners (doc 34 §1.5: global proof, Indian anchor zero) — the honest outcome
may be "premium included in a higher Website tier" instead of a template store.

**Kill criteria.** If <~1 in 5 pilot owners who publish choose a paid template when the
difference is real and visible (proposed rule), kill the separate template store; fold
premium designs into plan tiers.

### 1.6 Template quality & maintenance — 8 listings, 1 layout, no design team

**Attack.** Shopify's bar (doc 23) is an ecosystem: reviewed themes, presets, demo stores,
support, updates. Louis has 8 listings (6 basic + 2 paid) across 7 categories, all one
layout, demo content ("Service one, Service two"), no photos, no timings/maps/reviews
sections rendered despite doc 23 calling Call+WhatsApp+Maps+timings+price-list the
winning local pattern. Every new category (the PDF implies many) needs design, copy,
suggestion cards and QA; every template needs maintenance as the renderer evolves.
Who designs template #9? Who checks template #3 still looks right after a renderer
change? There is no design owner, no template QA checklist in the repo evidence, and
suggestion cards are the same 6 generic cards per template with the category name swapped
(`sug()` in `catalog.ts`) — "fixed prompt suggestions per template" is currently fixed
suggestions per *everything*.

**Strongest honest answer.** Doc 23's plan was deliberately small: 8 design systems → 20
listings via presets, quality bar over catalogue size. 8 listings for a preview is
defensible; one renderer is actually good engineering for consistency and maintenance
*if* templates differ by layout/sections/presets on top of it. The suggestion-card
mechanic (each card says what it changes; no invented offers/prices) is a genuinely
differentiated, honest pattern vs open prompting (doc 34 builder score 6/10, ahead on
paper).

**Product change demanded.** Adopt doc 23 §9 checklist per listing (mobile-first, real
Indian demo content, Call/WhatsApp/Maps/timings, no lorem, no fake ratings); add the
missing local sections to the renderer before adding listings; make at least the paid
templates layout-distinct; name a template owner + update policy ("updates while plan
active" or not — say it on the card, doc 23 §1.4). Cap the catalogue at pilot-segment
categories until quality is proven.

**Residual risk.** Design quality is the moat and the bottleneck; AI-generated templates
risk the exact "AI slop" the user banned, and owners judge the whole company by the
preview grid.

**Kill criteria.** Blind test (above): if owners can't distinguish Louis templates from
free Wix/Hostinger ones, or rate them lower, stop adding templates; invest in 2–3
excellent ones for the pilot segment only.

### 1.7 Service delivery — staffing and cost of the human promise

**Attack.** Three of four plans are people, not software: WhatsApp setup, Social posts
"planned and delivered by the Louis Agent team… you approve before anything is
published", Ads "set up and watched by our team". In the product, an Active service shows
a status string and a note ("Our team is setting this up…") from a `serviceTask` row —
there is no delivery queue depth, assignment, SLA, approval flow for posts, ad-account
access process, WhatsApp Business API onboarding, or content calendar in evidence.
Doc 34 §1.3 named this "the unstaffed promise". Do the arithmetic the docs avoided:
Social ₹4,999/mo must cover strategy, design, captions, revisions, approval chasing and
support — at even a modest loaded cost per hour, that is a handful of hours per client
per month, before Ads management at ₹5,999 (plus the owner's ad spend, plus platform
account issues). One unhappy client consuming support can erase the margin of several
happy ones. There is no named owner per service, no caps, no SOP, no support hours
published (trust page promises a refund rule *later*; support promise is unstaffed).

**Strongest honest answer.** Concierge/manual delivery is the correct Phase 1 move —
docs 27/33/34 all recommend selling the Website slice with concierge help and logging
minutes before automating. The admin CRM (leads/orders/invoices/delivery queue) exists
in test mode, which is the right skeleton. Manual is not dishonest; *unlabelled* manual
pretending to be automated would be — and the copy mostly says "our team", which is
honest.

**Product change demanded.** Before selling any service: named owner, deliverable caps,
turnaround target, approval flow, and a minutes-log per client (delivery + support) from
client #1. Label any service that cannot be staffed as inquiry/waitlist, not Active.
Publish support hours + response target that staffing can actually meet. Price from the
costing sheet (§1.3), not from competitor envy.

**Residual risk.** Founder-delivered concierge doesn't scale and hides true cost; the
pilot must cost founder time at a market rate or the margin is fiction.

**Kill criteria.** Doc 34's proposed rules: delivery on-time <90% or negative per-client
margin after honest time costing → fix or cut that plan before selling more. If Social
cannot be delivered profitably at a price owners accept, it becomes an add-on for Website
clients only, or dies.

### 1.8 The 9-minute claim — target today, liability tomorrow

**Attack.** "Our target is a working website in about 9 minutes" (how-it-works) and FAQ
"about 9 minutes from choosing a template to a finished draft website". Credit: it says
*target*, domain delay is disclosed, builder shows measured draft-generation seconds.
But: generation seconds ≠ owner minutes. The 9 minutes must include choosing a template,
entering business details/services, applying suggestion cards, reviewing, refining,
publishing — with a real owner, on a phone, possibly in Hinglish, with photos they
haven't taken and prices they haven't decided. No real user has been timed; live AI isn't
connected, so the draft they'll refine is template copy. The first owner who takes 40
minutes will quote the 9 back. Mistake #45 (false time estimate) is on the user's list
for a reason.

**Strongest honest answer.** As worded today — target, draft, domain excluded and
disclosed — it is an aspiration, not a guarantee, and delivery doc explicitly refused
the claim "until measured with real users/AI". That discipline is exactly right and rare.

**Product change demanded.** Keep "target" wording everywhere (check ads/pitches never
drop it); in the pilot, time 5 owners end-to-end (template choice → published draft) and
publish the median + worst case internally; only then decide if "9 minutes" survives,
becomes "same sitting", or dies. Define what "finished" means (draft vs live on own
domain) in the FAQ.

**Residual risk.** Even a true median misleads the slowest owners, who are precisely the
target customers least able to self-serve.

**Kill criteria.** Pilot median >~20 minutes to published draft, or >1 of 5 owners needs
rescue to finish (proposed rules) → retire the 9-minute line from all copy.

### 1.9 Scope = four businesses — builder + store + agency + CRM (+ a parked fifth)

**Attack.** Doc 27 objection 6, still true after the build: Phase 1 contains a website
builder, a template store with checkout, a WhatsApp service, a social-media agency, an
ads agency, a GEO/AI service (undefined, ₹1,499, hidden on homepage but present in
catalogue/sidebar/FAQ/contact — doc 34 condition 1, still open), domain registrar flows,
invoices, an admin CRM, support, and the parked AI-brief platform in the same repo.
Each has its own competitors, costs, failure modes and support burden. "Simple working
model" described the *code*; the *business* scope never shrank. Attention is the scarcest
resource: every hour on GEO copy is an hour not spent making one salon's website
undeniably good. Doc 34 §1.9 warned the research itself (30 avoid-rules, 13 missing
pieces, 12 library rows) becomes the bloat mechanism if the freeze list isn't enforced.

**Strongest honest answer.** The bundle *is* the PDF and the user's locked direction;
owners do want one dashboard/one bill (Boost360 proves the appetite). Building the
skeleton of all four in test mode was cheap and de-risks integration later. Scope of
*building* ≠ scope of *selling*: Louis can sell one slice while the rest stays preview.

**Product change demanded.** Enforce the freeze: sell only the pilot slice (Website +
concierge, per docs 27/34 fallback); WhatsApp/Social/Ads/GEO shown as inquiry/waitlist
until staffed and costed; GEO defined in one sentence with a deliverable or removed from
catalogue/sidebar/FAQ. One scope owner; any addition names what it displaces.

**Residual risk.** The dashboard's Active/Upgrade design constantly tempts upselling
unstaffed services; one bad Ads month can churn a happy Website client.

**Kill criteria.** If pilot delivery minutes show the team cannot keep one service
excellent, the other three stay waitlisted regardless of demand signals — demand for an
undeliverable service is a liability, not validation.

### 1.10 Distribution — who visits, and why trust a preview?

**Attack.** Doc 27 objection 11: the PDF assumes clients visit the website. No channel is
named — no local partnerships, no Google Business Profile strategy for Louis itself, no
referral loop, no content. The live site has no proof assets (correctly — no fake
testimonials), which means a cold visitor sees prices, demo templates and test-mode
notices, and must trust an unknown brand with their shopfront. Boost360 has distribution;
Wix has brand; the freelancer has a face. Louis currently has a URL.

**Strongest honest answer.** For a pilot, distribution is deliberately manual: founder-led
local outreach to one segment/locality, demo on the owner's phone, concierge setup.
That is how trust is earned before brand exists, and the honest preview is actually a
sales asset in person ("no lock-in, domain in your name, see it before you pay").

**Product change demanded.** Name the pilot channel and owner (who visits how many
owners per week); instrument the funnel (visit → inquiry → pilot → paid → month 2) in
admin metrics (doc 33 §6); do not buy ads for Louis until month-2 retention is proven —
paying to fill a leaking bucket is mistake #44 (unbounded cost).

**Residual risk.** Founder-led sales may not transfer to a repeatable channel; pilot
success could be founder charisma, not product.

**Kill criteria.** If 15–20 qualified owner conversations produce <2 paid pilots
(proposed rule), the problem is offer/trust/price — fix before building anything else.

---

## 2. Guardian — rules, gates, and honesty check

### 2.1 What passes (evidence, not vibes)

- **Test-mode labels: PASS, genuinely.** Homepage ("Phase 1 preview: checkout, domain
  purchase and AI generation are in labelled test mode. No real payment is taken"),
  footer preview note, plans, checkout ("Confirm order (test mode)"), dashboard, builder,
  domain page ("Check connection does not really verify DNS" — admirably blunt), signup,
  terms/privacy draft notices, trust page (refund rule, email placeholder, backup limits
  all disclosed). This is Gate 3's labelling rule honoured across surfaces, not one banner.
- **No fake social proof: PASS.** No invented testimonials, ratings, customer counts or
  results found on the live homepage or in marketing code; demo content labelled "Demo
  content — your business details will appear here"; "No invented reviews, prices or
  results on your website" is both claimed and, in the generator, true.
- **9-minute discipline: PASS (for now).** Wording is "target", domain delay disclosed,
  measured generation time shown in builder. See §1.8 for the expiry condition.
- **Approval budget: PASS.** This audit: 0 approval cards, no code changes, one doc.
  The build history (batched feature commits) shows the lesson from 18 Dec was applied.
- **Ownership/security skeleton: PASS for preview.** Server-side authz, ownership-scoped
  queries, cross-user isolation in flow tests (delivery doc: smoke 17/17, PDF journey
  34/34; earlier flow+security 35/35), admin purpose-bound content access with audit log,
  no self-register admin, demo credentials removed from login (commit `cdd2697`).
- **Benchmark scorecard honesty in research: PASS.** Doc 34 scored the *plan* ~5/10,
  labelled planned-not-shipped, and explicitly discounted doc 29's 7/10. That is Gate B
  done properly.

### 2.2 What fails or needs correction

1. **Paid-template claim vs renderer (Gate 3 fail — fake functionality, mistake #10).**
   Salon Signature promises Memberships/Packages/Gallery sections the renderer cannot
   render; paid vs included previews are visually near-identical on the live homepage.
   Until fixed, "premium templates" language is an unproven claim, and charging for them
   would be a Guardian block. (§1.5)
2. **Homepage prices without qualifier (Gate 3 / mistake #9 risk).** Seed-assumption
   prices displayed bare on the homepage; "starting prices" qualifier exists only on
   /plans + FAQ. A price the owner never decided is being published as if decided.
3. **GEO/AI still undefined yet purchasable-looking (scope, Gate 0/1).** In catalogue
   (₹1,499), dashboard sidebar, FAQ and contact form; hidden only on homepage. Doc 34
   condition 1 ("define or remove") remains open. An undefined service with a price is a
   claim without a deliverable.
4. **"Your domain stays in your name" (claim ahead of mechanism).** True as intent;
   today no real domain is registered at all, registrar route undecided, transfer-out
   process unpublished (doc 34 support/trust gap). Fine in preview with test-mode labels;
   must not be used in a sales pitch until the registrar flow + ownership + exit terms
   are real and written.
5. **Data safety for real customers (Gate 5 fail — correctly self-declared).** SQLite
   preview DB, data may reset, no PostgreSQL+RLS, no production backups, email provider
   absent (reset/notification gaps), Privacy/Terms are drafts. The site discloses this;
   disclosure does not make it safe for real data. NO-GO stands until doc 33 §13/§4 pass.
6. **Money machinery absent (Gate 5).** No Razorpay/KYC, no GST logic, no refund rule
   published, no cancel/renew/dunning, invoices are test-mode artefacts. Simulated
   checkout is labelled — good — but there is no path from "Confirm order (test mode)"
   to a lawful real charge yet.
7. **Scorecard drift risk (Gate B).** The ~5/10 in doc 34 rates the *plan*. The shipped
   preview is behind the plan on templates (palette-only paid tier) and equal elsewhere;
   quoting 7/10 (doc 29 positioning) or even 5/10 as *product* quality externally would
   be dishonest. Internal score for the shipped preview: **~4/10** vs best-in-class per
   area (judgement; template library 3/10 shipped vs 4/10 planned, support/trust 4/10,
   builder flow 5/10 shipped vs 6/10 planned — no live AI, unmeasured timing). No score
   improves without pilot evidence.
8. **Two products, one repo (scope/memory, mistakes #37/#42).** Brief-platform code and
   routes (`/dashboard/w/...`) remain reachable while marketing says PDF product. Not a
   user-facing lie today, but a confusion and maintenance tax; park it explicitly
   (routes gated or clearly internal) so a prospect never lands in the wrong product.
9. **Service promises without staffing (Gate 1 risk unowned).** Social/Ads/WhatsApp copy
   promises team delivery; no named owners, caps, SOPs or support hours exist in
   evidence. Selling them now would repeat doc 30's complaint pattern.
10. **Research ageing (mistake #6).** Competitor prices/counts in docs 23–34 are dated
    18 Dec 2026 and several are UNVERIFIED; none may be quoted externally without live
    primary-source re-check (doc 34 condition 8). India all-in-one competitors remain
    unverified hands-on (doc 34 §1.6).

### 2.3 Gate-by-gate verdict

| Gate | Verdict | Evidence / blocker |
|---|---|---|
| 0 Understand | **Conditional** | PDF scope locked by user; segment/problem still unvalidated (§1.1) |
| 1 Plan + risk | **Conditional** | Research + freeze list exist; freeze not fully enforced (GEO, 4 services sellable-looking) |
| 2 Approval budget | **Pass** | 0 cards for this audit; batched commits in build |
| 3 Verified build, no fake claims | **Fail for paid templates + bare homepage prices; pass elsewhere** | §2.2 items 1–3 |
| 4 Test evidence | **Pass for preview** | Smoke 17/17, PDF journey 34/34, earlier 35/35 (delivery doc); no real-user timing/quality tests yet |
| 5 Security / data | **Pass for preview; Fail for real data** | Ownership checks + audit; SQLite/reset/no RLS/no backups |
| 6 Live verify | **Pass** | Live homepage fetched and checked against code for this audit; login/demo flows per delivery doc |
| 7 Report + memory | **Pass** | This doc; brief already records direction correction + limits |
| B Benchmark | **Pass internally; Fail if quoted externally** | Doc 34 ~5/10 plan; shipped ~4/10 judgement; no pilot evidence |

### 2.4 Guardian verdicts (binding until conditions pass)

- **Live preview: CONDITIONAL GO.** Conditions before showing it to prospects as a sales
  demo: (a) paid-template section claims removed or sections actually rendered, and
  "premium" copy softened to match reality; (b) "starting price" qualifier next to
  homepage prices; (c) GEO/AI defined or removed from catalogue/sidebar/FAQ/contact.
  Internal/team preview may continue as-is.
- **Real customers: NO-GO.** Blockers: Razorpay + KYC, GST + refund + cancel/renew
  machinery, PostgreSQL + RLS + backups, real domain route with client ownership,
  live AI or honest non-AI positioning, staffed + costed service delivery, final
  Privacy/Terms, owner-approved prices. Any one missing = still NO-GO for that slice.
- **External claims: NO-GO** beyond the honest preview sentence in §0. Specifically
  banned until proven: "9-minute website" without "target", "premium templates",
  "only/first bundle", any competitor price/rating, any result/ROI language, final-price
  language for seed prices.

---

## 3. Smallest honest next moves (in order; each is cheap, none is optional theatre)

1. **Claim fixes (one small batch, no new features):** homepage price qualifier;
   paid-template copy/sections honesty; GEO define-or-remove. Re-verify live (Gate 6).
2. **Owner decision batch (one batch, plain language):** pilot segment + locality;
   final test prices + yearly discount + setup fee; paid-template price/refund stance;
   support hours; service caps + named owners; GST/Razorpay readiness; registrar route.
3. **Costing sheet per plan** (minutes × loaded cost + pass-through + support) — before
   any real invoice; reconcile the one WhatsApp per-message figure.
4. **5-owner concierge pilot, Website slice only:** log time-to-published-draft (median +
   worst), edits/rescues, invented-content incidents (target zero), delivery/support
   minutes, paid-template choice (only if templates are genuinely differentiated),
   month-1 payment, month-2 payment. Judge against §1 kill criteria.
5. **Template truth:** doc 23 §9 checklist per listing; render the advertised local
   sections; blind test vs Wix/Hostinger before charging for any template.
6. **Money/data gates before first real rupee:** Razorpay, GST invoices, refund/cancel
   published, PostgreSQL + RLS + backups, final legal pages, domain ownership + exit.
7. **Verify 2–3 emerging Indian all-in-ones hands-on** (doc 34 §1.6) or record accepted
   risk with owner + date.

**Closing line (Devil + Guardian, jointly):** The preview is honest, the research is
disciplined, and the bundle thesis is plausible — but plausibility is not a business.
Louis Agent becomes a business on the day five real owners pay month 2 for a service
that was delivered profitably and a website they are proud to show. Until then: preview
yes (with claim fixes), customers no, claims no. Build nothing new until the pilot
speaks.
