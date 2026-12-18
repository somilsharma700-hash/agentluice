# 15 — Domain Deconstruction & Mapping: Agent Louis Phase 1

Date: 18 December 2026. Purpose: before any premium redesign, deconstruct (1) what the
user actually intends, (2) the domain Phase 1 operates in, and (3) map every domain
element to a product feature, its data, its AI behaviour, the benchmark competitor
best at it, and the risk — so design and copy trace to this map, not to generic
AI-product templates.

Sources read first: `~/workspace/your_files/agent-louis-complete-brief.md`,
`~/workspace/your_files/agent-louis-phase1-build-pack.md`,
`~/workspace/your_files/ai-ki-galtiyon-ki-list.md` (the 50 AI mistakes, cited below
as M1–M50), `docs/14-pre-development-risk-direction-audit.md` (Conditional Go;
customer validation 2/10; launch readiness 2/10).

Evidence rule used throughout (user's standing instruction): every claim is labelled
**Verified** (stated by user / in a fetched source), **Inferred** (reasoned from
verified material), or **Unknown** (not established; do not design or copy as if true).
Competitor facts below come only from web sources fetched on 18 Dec 2026, cited inline.
Where sources conflict — especially prices, which change often and differ by billing
toggle/currency — the conflict is shown and the figure is marked **Unverified** rather
than picking the convenient number. No ratings are quoted: none were verified from a
primary source in this pass, and quoting one would repeat mistake M9 (the Boost360
price/rating error the user already caught once).

---

## 1. User intent deconstruction

### 1.1 The long-term vision (in the user's terms)

- **Verified:** The end-state the user describes is a complete system for local
  businesses: AI voice calling agents, a complete e-commerce/business OS whose backend
  manages inventory and the whole business, brings in leads, talks to leads, provides
  support and a copilot, brings repeat orders, and runs automations.
- **Verified:** The positioning ambition is an owner-owned, trustworthy monthly
  product — the business owner keeps ownership of their data/customers rather than
  renting them back from a platform. A prior competitor audit (Boost360 as benchmark)
  concluded nobody in India sells that full vision as one trustworthy monthly,
  owner-owned product. (Audit conclusion as reported to the user; the underlying
  market claim itself is **Inferred** from that audit, not independently re-verified
  in this document.)
- **Verified:** The user's working method, stated 18 Dec 2026: understand the domain,
  understand the user's intent, deconstruct it, deep-map it, audit/research every
  mapping point seriously against benchmarks, and only then design/build so the work
  traces to the mapping. Generic AI-generated work is explicitly rejected.
- **Verified:** Quality gates are mandatory in every chat: understand → plan+risk →
  approval budget 0/1 batch → verified build → test evidence → security → live verify
  → honest report, with a benchmark scorecard for every substantial deliverable.

### 1.2 Phase 1 (current, do not drift)

- **Verified:** Phase 1 is an AI idea / business-intelligence platform. A person
  brings a business idea; an AI consultant converses with them with persistent memory;
  every material claim is labelled Verified / Inferred / Unknown; the output is a
  structured, editable, versioned, exportable **Business Brief**; recommendations are
  **sufficiency-gated** (given only when enough is known, with reasons and
  confidence); an admin side covers AI usage/cost, prompt/model configuration, support
  escalation, and audit logs. Multiple idea workspaces per user; auth with rate
  limiting; support tickets with human escalation.
- **Verified:** Explicitly **out** of Phase 1: website builder/generation, WhatsApp /
  social / ads automation, payments, voice calling agents, inventory/e-commerce OS,
  and any salon/spa pilot. Black Scissor Spa is a separate client engagement, not the
  Phase 1 segment.
- **Verified:** Current state is a live preview (agentluice.vercel.app) with the
  consultant on labelled test-mode/fallback — no real AI key connected yet, preview
  data may reset, no production database/RLS yet, no email provider, Privacy/Terms
  still draft. Tests reported: build pass, smoke 6/6, flow+security 35/35.
- **Verified:** Doc 14 verdict is Conditional Go for the foundation, No-Go for public
  launch and for real customer data until: beachhead segment chosen + validation
  evidence (15 problem interviews, 5 concierge consultations, kill criteria), AI
  provider + budget + caps decided, prompt/eval regression gate running, and
  PostgreSQL + real RLS + admin purpose-based access + tested restore.

### 1.3 How Phase 1 is the entry wedge for the long-term vision

- **Inferred:** Phase 1 earns the right to build the OS later, in three specific ways.
  First, *trust*: the long-term product asks a local owner to hand over leads,
  inventory, and customer conversations; an evidence-labelled brief that visibly
  refuses to guess is the cheapest possible proof that this company does not bluff —
  the exact opposite of the overstated-marketing pattern the user has already seen in
  this market. Second, *the brief is the seed record*: customer, offer, pricing,
  channels, and unit economics captured in Phase 1 are precisely the configuration a
  future lead/voice/inventory OS would need on day one, so Phase 1 data compounds
  instead of being thrown away. Third, *distribution*: people with an idea today are
  the owners of local businesses tomorrow; a workspace they keep returning to as the
  idea matures is a warmer pipeline than cold-selling an OS.
- **Inferred:** The wedge only works if Phase 1 is genuinely useful standalone. A
  brief that merely funnels users toward a future OS would be a lead magnet wearing a
  product's clothes, and users would feel it (M1: building the wrong product
  correctly; M7: sycophancy — telling the user their idea is great to keep them).
- **Unknown:** Whether idea-stage users and established local-business owners are the
  same people in the user's reachable market, and whether either group will pay for a
  brief. No interviews or willingness-to-pay evidence exist yet (doc 14: customer
  validation 2/10). This is the single largest unknown in the whole plan and no
  redesign can substitute for it.

### 1.4 Where Phase 1 must NOT drift

Each of these is a drift the project has already flirted with once, which is why they
are named:

1. **Back into the bundle/builder product** (website/WhatsApp/ads plans, 9-minute
   site builder). That version was built, tested, and retired by the user's own
   correction. Re-adding any of it "because competitors have it" re-opens a closed
   decision (M4 scope creep, M39 forgetting earlier decisions, M40 self-contradiction).
2. **Into a score machine.** Competitors below mostly sell a 0–100 score and a
   GO/NO-GO verdict in about two minutes. Copying that shape would trade away the
   differentiator (evidence labels + sufficiency gate) for a commodity (M1, M12
   confidence in the wrong place).
3. **Into generic chat.** A consultant with no structured memory, no labels, and no
   brief is a ChatGPT wrapper — doc 14 risk PRD-01/02, rated Critical.
4. **Into salon/spa or any single vertical** before a segment is chosen on evidence.
   The user explicitly corrected this once (M3 misunderstanding the user).
5. **Into claiming live capability that is test-mode.** Until a real AI provider,
   production database, and email exist, every surface must label preview/test state
   (M10 fake functionality, M21 silent fallback, M31 preview-as-production).
6. **Into premium-looking emptiness.** The redesign the user wants is premium English
   and non-AI-slop; premium is a property of specificity and restraint, not of
   gradients. A beautiful page making unverified claims fails Gate 3 and M9/M10.

### 1.5 Intent summary, labelled

| Claim | Label |
|---|---|
| Long-term: voice agents + full business/e-commerce OS for local businesses, owner-owned, monthly | Verified (user) |
| Nobody in India sells the full vision as one trustworthy owner-owned monthly product | Inferred (prior audit conclusion; not re-verified here) |
| Phase 1 = idea → consultant conversation → evidence-labelled, editable, versioned brief → gated recommendations | Verified (user + build pack) |
| Phase 1 excludes builder/WhatsApp/ads/payments/voice/inventory/salon-spa | Verified (user) |
| Phase 1 brief data becomes the seed configuration for the future OS | Inferred |
| First segment (new founder vs expanding owner vs student/creator) | Unknown — user decision pending |
| Willingness to pay, price point, free pilot vs paid from start | Unknown — user decision pending |
| AI provider and monthly budget cap | Unknown — user decision pending |
| Final name: AgentLuice vs Louis Agent | Unknown — user decision pending |

---

## 2. Domain map: business-idea validation & consulting

### 2.1 Who has ideas, and what they actually need

- **Inferred (from competitor positioning fetched below):** The buyers of this
  category cluster into four jobs, and competitors split cleanly by which job they
  serve: (a) *gut-check* — "is this idea obviously bad?" in minutes (ValidatorAI,
  free score); (b) *document* — a written report/plan to show a co-founder, bank, or
  investor (DimeADozen, LivePlan, Upmetrics); (c) *structured thinking* — a guided
  canvas/plan the founder fills in over days (IdeaBuddy, Upmetrics); (d) *launch
  assets* — brand, marketing plan, personas (FounderPal, IdeaProof's later steps).
  Phase 1's job is closest to (c) with (b) as output, but conversational rather than
  form-driven, and evidence-labelled rather than score-driven.
- **Unknown:** Which of these jobs the user's first segment actually has, in India, at
  what price. Global competitor existence proves the category exists; it does not
  prove local demand (M5 launching before the customer is proven).

### 2.2 What a real consultant does

The established frameworks, verified from fetched sources:

- **Customer Development (Steve Blank).** A startup is a search for a repeatable,
  scalable business model; customer discovery tests hypotheses about the problem,
  interest in the solution, and viability before building, and customer validation
  tests viability through actual purchases. Source:
  https://alumni.kluniversity.in/events/event/341483.dz (summary of Blank/Ries;
  **Verified** as a faithful summary of the well-known framework; primary texts not
  fetched in this pass — treat fine detail as **Inferred**).
- **Lean Canvas (Ash Maurya, 2010).** A one-page, nine-box adaptation of the Business
  Model Canvas for startups — Problem, Customer Segments (with early adopters named
  explicitly), Unique Value Proposition, Solution, Channels, Revenue Streams, Cost
  Structure, Key Metrics, Unfair Advantage — designed to state riskiest assumptions
  explicitly and iterate on evidence. Source:
  https://umbrex.com/resources/frameworks/strategy-frameworks/lean-canvas/
  (**Verified** from fetched page).
- **Hypothesis discipline.** Document beliefs as testable statements with confidence
  and evidence; prioritise validation by risk × impact (fatal-if-wrong + low
  confidence first); design experiments that can prove you wrong; ask about past
  behaviour, not future intentions (the "Mom Test" principle). Sources:
  https://osr-web.kindrock-caaab1a2.centralindia.azurecontainerapps.io/marketplace/guia-matthieu-clawfu-skills-customer-discovery
  and https://orbit.skillsfolio.co.ke/lesson?o=20760 (**Verified** as fetched;
  these are secondary teaching summaries, so framework attribution is Verified,
  exact wording is not quoted as primary).

Translated into consultant behaviour, a real consultant: (1) discovers before
prescribing — who is the customer, what problem, how severe, what do they do today;
(2) separates facts from assumptions and says which is which; (3) sizes the market
with stated assumptions, not asserted totals; (4) names competitors and existing
alternatives including "do nothing"; (5) works unit economics — price, cost to serve,
acquisition cost, margin, break-even volume; (6) surfaces risks and the riskiest
assumption; (7) ends with next steps that are tests, not tasks — what evidence would
change the decision, by when, at what cost. A consultant who skips discovery and
produces a confident plan from a one-paragraph prompt is performing consulting, not
doing it. That distinction is the domain's central quality line, and it is exactly
where most AI tools below sit on the wrong side.

### 2.3 What a decision-grade business brief contains

**Inferred** (synthesised from Lean Canvas boxes + competitor report structures
fetched below; no single fetched source defines "decision-grade brief" verbatim):

1. Idea in one sentence; customer segment and named early adopter.
2. Problem, severity, and existing alternatives.
3. Offer / unique value proposition; why this founder, why now.
4. Market: size estimate with method and assumptions shown, or explicitly Unknown.
5. Competition: named competitors/alternatives, or explicitly Unknown.
6. Business model: revenue streams, pricing hypothesis, channels.
7. Unit economics: price, variable cost, margin, break-even — each input labelled.
8. Cost structure and resources required (money, time, skills, licences).
9. Risks and riskiest assumption; what would kill the idea.
10. Evidence register: every material claim labelled Verified / Inferred / Unknown
    with its source (user said it, document, web source, AI inference).
11. Recommendation — only if sufficiency gate passes — with reasons, confidence, and
    what evidence would change it.
12. Next tests: smallest experiments to convert Unknowns into evidence, in priority
    order.

A brief missing item 10 is a narrative. A brief with item 11 but no item 10 is a
verdict without a trial. Phase 1's brief is defined by items 10–12; competitors
mostly ship 1–9 plus a score.

### 2.4 Where AI helps vs where it hallucinates

- **Helps (Inferred, consistent with competitor feature sets):** structured
  questioning that doesn't repeat itself; remembering and organising what the user
  said across sessions; drafting and restructuring text; arithmetic on user-supplied
  inputs; generating hypotheses, personas-as-hypotheses, and test ideas; summarising
  sources the user provides; consistency-checking (narrative vs numbers).
- **Hallucinates (Verified risk, doc 14 AI-01 Critical):** market sizes, competitor
  facts, prices, regulations, and local demand — precisely the numbers a brief most
  needs. The canonical failure named in doc 14: inventing a "₹50 lakh Jaipur market"
  claim without evidence. Also: sycophantic validation (M7), confident tone
  uncorrelated with accuracy (M12), and silent fallback to canned answers when the
  real model is unavailable (M21).
- **Trust/evidence requirements that follow:** labels on every material claim;
  citations or "no source" stated plainly; arithmetic shown with inputs; refusal to
  recommend below the sufficiency threshold; user-editable everything (the user is
  the final authority on their own facts); version history so changes are auditable;
  cost/usage transparency so the operator can see what each consultation actually
  costs (doc 14 FIN-01: cost per consultation above any viable price is Critical);
  privacy terms that customer content is not trained on, verified with the provider
  before real data (doc 14 No-Go condition).

### 2.5 Competitor landscape (fetched 18 Dec 2026; prices Unverified where sources conflict)

**IdeaBuddy** — guided business planning: one-page canvas, step-by-step guide,
financial plan (5-year P&L/cash flow from user assumptions), business-plan builder,
questionnaire-based validation score after completing the guide, AI assistance with
per-plan request allowances, PDF/Word/Excel export on paid plans, collaborators.
Free tier reported as 1 idea / 1 collaborator / 10 AI requests. Prices conflict
across fetched sources (Dreamer $15/mo monthly, ~$5/mo annual; Founder $20–$25/mo
monthly, ~$8–$10/mo annual; one source in euros) — **Unverified**, check vendor page
before quoting. Sources: https://www.generatecontent.ai/best-ai-tool-reviews/ideabuddy ,
https://solo.aiotfy.com/vs/ideabuddy , https://upmetrics.co/tools/ideabuddy .

**ValidatorAI** — free AI idea scorer: describe the idea, receive a 0–100 score across
customer clarity, problem specificity, founder–market fit, market size/realism, and
monetisation, with feedback; free companion tools (market-size estimator, customer
feedback simulator, pivot assistant, founder readiness); paid 1-on-1 advisory as the
upsell. Scoring weights not published; no source citations described. Sources:
https://vettoz.si/blog/ideabrowser-vs-validatorai-vs-dimeadozen ,
https://saaspicks.org/blog/best-ai-tools-to-validate-startup-ideas/ ,
https://gonogo.team/alternatives .

**DimeADozen** — one-time paid validation reports: free 4-dimension score (market
size, competition, timing, execution); Starter $9 (7 sections, typically 20+ pages,
60+ URL citations); Entrepreneur $129 (typically 100+ pages, 500+ URL citations across
100+ named sources, named comparable companies, unit economics, risk analysis);
3-pack $179. Citation depth is its stated differentiator. Sources:
https://www.dimeadozen.ai/blog/dimeadozen-vs-validatorai (vendor's own comparison —
treat comparative claims as vendor claims), https://startupstools.com/compare/dimeadozen-vs-validatorai/ ,
https://saaspicks.org/blog/best-ai-tools-to-validate-startup-ideas/ .

**FounderPal** — AI marketing strategy, not validation: marketing strategy generator
(personas up to 3, positioning, pricing ideas, channel mix, content calendar) in about
five minutes per vendor claim, plus persona/positioning/slogan generators, deep
research and content allowances, workspaces. One-time/lifetime pricing, but figures
conflict across sources ($29/$49 promotional vs $69/$199) — **Unverified**. Outputs
are AI-generated text with no real-world validation, per fetched comparisons.
Sources: https://bestsoftwares.com/founderpal/ , https://www.trybestai.com/founderpal ,
https://trybuild.co/compare/trybuildco-vs-founderpal .

**LivePlan** — established business-plan software (Palo Alto Software): guided plan
sections with AI writing help, linked financial forecast (P&L, balance sheet, cash
flow), 550+ sample plans (per fetched sources), Plan Review checking narrative against
financials, QuickBooks/Xero sync and industry benchmarks and up to 10 forecast
scenarios on Premium, lender/SBA orientation. Prices reported $15/mo annual / $20/mo
monthly Standard, $30/mo annual Premium — single-source-family, **Unverified** until
checked on vendor page. Sources: https://serpastra.com/blog/best-business-plan-software ,
https://www.serplark.com/blog/best-business-plan-software-startups/ ,
https://toolsdepth.com/reviews/ai-business-plan-software-2026 .

**Upmetrics** — budget planning workspace: guided plan builder with AI writing
(Premium), lean canvas / strategy canvas, financial forecasting (7-year Premium),
pitch-deck builder, 400+ sample plans (per fetched sources), plan-vs-actual tracking.
Prices conflict ($7–$9/mo Starter reported in one source, discontinued with $19/mo
Premium as entry in another) — **Unverified**. Sources:
https://serpastra.com/blog/best-business-plan-software ,
https://www.serplark.com/blog/best-business-plan-software-startups/ ,
https://toolsdepth.com/reviews/ai-business-plan-software-2026 .

**IdeaProof** — credit-pack validation-to-launch journey: viability score 0–100 with
GO/NO-GO signal and risk flags, TAM/SAM/SOM market analysis, competitor map, business
plan, brand strategy, visual identity, marketing suite — six steps, one-time credit
packs (Starter €19.99, Builder €49.99, Founder €99.99 per its pricing page as fetched;
40 free credits = one validation). Publishes a weighted scoring formula (problem–
solution fit 17%, value proposition 15%, competition 14%, timing 12% among ten
criteria, per fetched summary) and labels its "89% match rate" as an internal,
uncertified metric, not an independent accuracy study — a rare piece of honesty in
this category, worth copying in spirit. Sources: https://ideaproof.io/pricing ,
https://ideaproof.io/faq , https://aiideavalidator.com/tools/ideaproof/ ,
https://bigideasdb.com/ideaproof-alternative .

**Pattern across the category (Inferred):** everyone sells speed to a verdict or
speed to a document. Nobody fetched sells a persistent, evidence-labelled
conversation whose output stays editable and versioned, and nobody fetched refuses to
recommend when information is insufficient — the sufficiency gate and the
Verified/Inferred/Unknown register are genuinely unoccupied positions in this set.
Conversely, everyone fetched beats Phase 1 today on at least one of: real AI actually
connected, financial modelling depth, citation-backed research, sample-plan libraries,
brand/marketing assets, and a working payment rail. Honesty about that gap is part of
the positioning (§4).

---

## 3. Mapping table: domain → product → data → AI behaviour → benchmark → gap/risk

Audit note per row is the serious check: what would make this row fail in reality.
Mistake numbers refer to the 50-mistakes list.

| # | Domain element | Product feature / screen | Data needed | AI behaviour | Benchmark best at it | Audit / research note | Gap / risk + mistakes |
|---|---|---|---|---|---|---|---|
| 1 | Idea capture: who, what, why now | Workspace creation; opening consultant exchange | Idea statement, founder context, stage | Asks clarifying questions; restates idea for confirmation; labels restatement Inferred until user confirms | ValidatorAI (one-sentence entry, free) | Frictionless entry is table stakes; a signup wall before any value loses to free scorers | If entry demands a full form, abandonment. M1, M5 |
| 2 | Discovery: customer, problem, severity, alternatives | Consultant conversation with persistent memory | Segment, early adopter, problem, current alternatives, evidence user has | Mom-Test style: asks about past behaviour, not intentions; never repeats answered questions; records each answer with label | None fetched does conversational discovery with memory; IdeaBuddy guide is closest (form-based) | This is the core differentiator and the hardest to fake; eval set must test repeat-question and leading-question failures | Sycophancy turns discovery into applause. M7, M12, M36 |
| 3 | Evidence discipline | Verified/Inferred/Unknown labels everywhere claims appear | Claim, label, source, timestamp, who asserted it | Labels own inferences as Inferred; downgrades user assertions without source to "user-stated"; never upgrades silently | IdeaProof (publishes formula; labels its accuracy metric uncertified); DimeADozen (citations) | Labels are only credible if the UI shows them at the claim, not in a footer; label accuracy needs eval cases | Label theatre: everything "Verified" by default. M9, M10, M12 |
| 4 | Market sizing | Brief market section | Geography, segment size inputs, price, method | Shows arithmetic and assumptions; outputs range or Unknown; never asserts a total without inputs | DimeADozen (cited research); IdeaProof (TAM/SAM/SOM step) | Phase 1 has no research/citation engine; honest Unknown beats invented TAM | Invented market numbers are the named Critical risk (doc 14 AI-01). M8, M9 |
| 5 | Competition & alternatives | Brief competition section | Named competitors, substitutes, do-nothing option | Elicits from user; suggests categories to check; marks AI-suggested names Inferred | DimeADozen (named comp-set from sources) | Without web research, AI-named competitors may not exist locally | Hallucinated competitors. M8, M12 |
| 6 | Offer & value proposition | Brief offer section; positioning statement | Customer outcome, differentiation, unfair advantage | Drafts from discovery answers; offers variants; user edits and owns final wording | FounderPal (positioning/persona generators) | FounderPal shows demand for this output; Phase 1 must not drift into marketing-asset generation | Scope creep into brand/ads. M4 |
| 7 | Business model & pricing | Brief model section | Revenue streams, price hypothesis, channels | Structures options; flags untested price as Unknown; asks what evidence exists | IdeaBuddy (guided model + financial plan) | Pricing hypothesis ≠ pricing evidence; brief must keep them separate | Treating a guessed price as validated. M9, M12 |
| 8 | Unit economics | Brief economics section with shown arithmetic | Price, variable cost, fixed cost, acquisition cost, volume | Computes only from labelled inputs; sensitivity: "if price falls 20%, break-even rises to X" | LivePlan (linked 3-statement forecast, scenarios, benchmarks) | Phase 1 will not match LivePlan modelling; scope to break-even + margin honesty, and say so | Fake precision from guessed inputs. M9, M10, M13 |
| 9 | Risks & riskiest assumption | Brief risk section; assumption register | Risks, fatal-if-wrong assumptions, confidence | Ranks by risk × confidence (Blank/Maurya discipline); proposes cheapest test per assumption | IdeaProof (risk flags, weighted criteria); ValidatorAI (dimension scores) | A risk list without a test plan is decoration; each top risk needs a next test | Generic risk boilerplate. M1, M23 |
| 10 | Recommendation | Recommendation panel, sufficiency-gated | Sufficiency criteria per brief section; confidence; reasons | Recommends only past threshold; below it, states what's missing and asks; gives reasons + what would change the call | Nobody fetched gates recommendations; all score/verdict immediately | The gate is the trust product. It must be visible and occasionally frustrating, or it isn't real | Gate quietly bypassed to please users / demo well. M7, M10, M21 |
| 11 | Next steps as tests | Brief next-tests section | Unknowns ranked; test, cost, deadline, pass/fail signal | Converts Unknowns into smallest falsifiable experiments | Customer-discovery framework (Blank); no fetched competitor centres this | This is where brief becomes decision-grade rather than a document | Task lists ("build website") instead of tests. M1, M4 |
| 12 | Brief as owned document | Brief editor: edit, version history, restore, export | Sections, versions, diffs, export format | Drafts and restructures; never overwrites user edits silently; marks AI-drafted text | IdeaBuddy / Upmetrics (plan builder + export); LivePlan (lender-ready export) | Export quality is where "premium" is judged by third parties (co-founder, bank) | Export that looks worse than the app; silent overwrite. M18, M29 |
| 13 | Multiple ideas, comparison | Workspaces list; archive/rename | Workspaces, status, last activity, brief completeness | Summarises each idea's state and biggest Unknown | IdeaBuddy (idea slots by plan); FounderPal (workspaces) | Completeness indicator must reflect evidence, not word count | Vanity progress bars. M10, M12 |
| 14 | Trust & privacy | Privacy/terms, data controls, honest test-mode labelling | Consent, retention, provider terms | States limits plainly in-product | IdeaProof (uncertified-metric honesty) as tone benchmark | Real customer data is No-Go until Postgres+RLS+provider terms (doc 14) | Preview data treated as production. M24, M26, M31 |
| 15 | Operator control & cost | Admin: usage/cost per user/workspace, prompt/model config, audit log | AI calls, tokens, cost, prompt version, admin access log | Hard caps; labelled fallback on failure, never silent | None fetched exposes operator cost transparency to this degree (Inferred) | FIN-01: if cost/consultation > viable price, product dies; admin is a survival feature, not back-office | Uncapped spend; silent fallback. M21, M22, M44 |
| 16 | Human escalation | Support tickets; escalation from consultant | Ticket, context, purpose-based admin access | Recognises out-of-scope/high-stakes questions; hands to human with context | ValidatorAI (paid 1-on-1 advisory upsell) | Escalation path also de-risks advice liability; admin reading private chats needs purpose + log | Admin browsing private ideas without trace. M24, M27 |
| 17 | Onboarding & first value | Public site → first workspace → first brief section | Segment (Unknown), entry idea | First exchange produces a visible, labelled brief skeleton quickly | ValidatorAI / IdeaProof (free first validation, ~2 min claim) | Free-first-value is the category norm; Phase 1 pricing is undecided (Unknown) | Charging before value, or free with uncapped AI cost. M5, M44 |
| 18 | Quality assurance of the AI itself | Eval set + regression gate (internal) | Test cases: repeat questions, invented numbers, sycophancy, gate bypass | Must pass eval threshold before prompt/model changes ship | IdeaProof publishes score formula (transparency benchmark); no fetched competitor publishes evals (Inferred) | Without evals, every prompt tweak is unmeasured (doc 14 condition) | Shipping prompt changes on vibes. M11, M14, M15, M16 |

**Cross-cutting audit findings:**

- Rows 2, 3, 10 are the product. If any of them is weak, Phase 1 is a wrapper with
  good typography (M1). Rows 4, 5, 8 are where hallucination does financial damage;
  their honest-Unknown behaviour is a feature to demonstrate, not a gap to hide.
- Every competitor benchmark above is ahead of Phase 1 on shipped depth in its row;
  Phase 1's claim is a different shape (conversation + evidence + gate), not greater
  depth. Copy must never imply parity on financial modelling, cited research, or
  sample libraries (M9, M10).
- The two undecided inputs that block rows 17 and 15 respectively: segment/pricing
  and AI provider/budget. Design can proceed; launch claims cannot (doc 14).

### Benchmark scorecard (Phase 1 today vs category benchmark)

Scoring is judgement against fetched competitor capability, not measured product
testing — labelled **Inferred**. 10 = category best.

| Dimension | Benchmark | Us today | Score /10 | Gap-closing next step |
|---|---|---|---|---|
| Conversational discovery + memory | None fetched (IdeaBuddy guide closest) | Designed, test-mode only | 4 | Real AI + eval cases for repeat/leading questions |
| Evidence labelling & honesty | IdeaProof / DimeADozen | Designed (V/I/U), unproven | 5 | Label-accuracy eval; show labels at claim level |
| Sufficiency-gated recommendation | None fetched | Designed | 5 | Gate-bypass eval; visible "not yet" state |
| Brief edit/version/export | IdeaBuddy / Upmetrics / LivePlan | Built in preview | 6 | Export polish; diff/restore test evidence |
| Financial modelling | LivePlan | Break-even scope only | 2 | Keep scope honest; shown arithmetic |
| Cited market research | DimeADozen | None | 1 | Unknown-labelling now; research engine is a later phase decision |
| Speed to first value | ValidatorAI / IdeaProof (free, minutes) | Signup + conversation | 3 | Brief skeleton in first exchange; pricing decision |
| Operator cost transparency | None fetched | Admin designed | 5 | Real provider + caps + per-consultation cost report |
| Trust/privacy readiness | — | Draft terms, preview data | 2 | Postgres+RLS, provider terms, final legal (doc 14) |
| Customer validation | — | No interviews yet | 2 | 15 interviews + 5 concierge (doc 14) before launch claims |

Overall: **behind** the category on shipped depth, **ahead in design only** on the
three differentiating rows. No score above reflects a live, real-AI product yet.

---

## 4. Positioning conclusion

- **Who Phase 1 is for (Inferred, pending user's segment decision):** a person with a
  business idea they are serious enough to interrogate before spending money — most
  plausibly a first-time founder or an existing local-business owner considering a new
  line — who wants a clear-eyed brief they own, not a score that flatters them.
  Explicitly not for: someone wanting a website, ads, a logo, or a lender-ready
  financial model today; competitors serve those jobs and Phase 1 must say so.
- **One-line promise (premium, specific, no slop):**
  > "Bring your business idea. Leave with a brief that shows what you know, what
  > you're assuming, and what to test next."
  Alternatives in the same register: "A consultant that labels its guesses." /
  "No verdict until the evidence earns one." Banned vocabulary for all copy: unlock,
  supercharge, AI-powered, revolutionise, seamless, game-changing, "in minutes"
  speed claims we cannot evidence, and any number we have not verified.
- **Deliberate differentiators:** (1) evidence labels on every material claim;
  (2) editable, versioned brief the user owns and can export; (3) recommendations
  gated on sufficiency, with reasons and confidence; (4) cost transparency on the
  operator side and honest test-mode labelling on the user side. Each differentiator
  is a refusal as much as a feature — that is what makes it credible.
- **Where behind, stated plainly:** no real AI connected yet; no cited research
  engine; financial modelling far behind LivePlan; no sample-plan library; no brand/
  marketing assets; no payments; segment and pricing undecided; customer validation
  not yet done. The redesign must not paper over any of these (M10, M23).

---

## 5. Design traceability: how surfaces must trace to the mapping

Every screen and line of copy should be answerable to a mapping row. Concrete
implications:

**Hero / public site**
- Headline = the §4 promise or a direct variant (rows 2, 3, 11). Subhead names the
  mechanism: conversation → labelled brief → gated recommendation. No score, no
  GO/NO-GO, no speed claim, no invented user counts or ratings (M9).
- Show the product's distinctive artefact, not a generic chat mock: a brief excerpt
  with visible Verified / Inferred / Unknown labels and one honest "Unknown — test:
  talk to 10 shop owners" line (rows 3, 11). If the screenshot is of test-mode data,
  it must look like a sample, not a customer (M10).
- A "What this is not" section is on-brand and differentiating: not a website
  builder, not an ads tool, not a verdict machine (drift list §1.4). Competitors
  never say this; that is the point.
- Sections in domain order: discovery → evidence → brief → gate → next tests
  (rows 2, 3, 12, 10, 11), each with one concrete example line, not feature
  adjectives.
- Pricing section cannot be designed until the user decides segment/pricing
  (Unknown). Placeholder must be labelled as such, never invented numbers (M9).

**Dashboard / workspaces**
- Each workspace card shows: idea one-liner, biggest current Unknown, brief
  completeness by evidence (not word count), last activity (row 13).
- Empty state teaches the job: "Start with the idea as you'd say it to a friend.
  We'll ask the questions a consultant would." (row 1).

**Consultant**
- Memory is visible: a "What we know so far" panel with labels, updating as the
  conversation proceeds; user can correct any item, and corrections stick (rows 2, 3;
  M36 — never re-ask).
- The consultant visibly declines: below sufficiency, the recommendation area states
  what is missing instead of filling space with advice (row 10). This state is a
  designed screen, not an error.
- Test-mode/fallback state is labelled in the conversation surface itself until real
  AI is connected (row 14; M21).

**Brief**
- Every section carries its labels inline; Unknowns render as first-class content
  with their next test attached, not as blanks (rows 3, 11).
- Version history and restore are one click from the brief header; AI-drafted vs
  user-edited text is distinguishable (row 12).
- Export is the premium moment: clean typography, labels preserved, evidence
  register included. An export that drops labels destroys the differentiator at the
  exact moment a third party reads it (row 12).

**Admin**
- Cost per consultation and per workspace are headline numbers, with caps and
  failure counts; prompt/model version is shown on every AI output's audit record;
  admin access to a user's workspace requires a stated purpose and is logged
  (rows 15, 16).

**Copy rules (all surfaces)**
- Specific nouns and verbs; numbers only when verified and sourced; "Unknown" is
  acceptable copy and often the most premium word on the page.
- No banned slop vocabulary (§4). No competitor comparisons in public copy until
  claims are re-verified on vendor pages at publication time (prices above are
  already conflicting — M6, M9).
- Hindi/Hinglish remains the language for reporting to the user; product copy is
  premium English per the user's redesign instruction. Do not mix the two registers.

---

## Open decisions this document cannot make

1. First segment; free pilot vs paid; price. (Blocks hero pricing + onboarding copy.)
2. AI provider + monthly budget + per-user caps. (Blocks rows 2, 10, 15 going live.)
3. Final name: AgentLuice vs Louis Agent. (Blocks all brand copy.)
4. Validation evidence: 15 problem interviews, 5 concierge consultations, kill
   criteria (doc 14). (Blocks launch claims regardless of design quality.)
