# 20 — Devil's Advocate + Product Checker: Agent Louis Phase 1

Date: 18 December 2026. Role: attack hard, then answer my own attacks honestly.
Report only — no code was edited for this document.

Read first: `docs/15-domain-deconstruction-mapping.md`,
`docs/16-competitor-design-benchmark.md`, `docs/17-github-references.md`.
Inspected in the working tree (uncommitted redesign included, as built):
home (`src/app/page.tsx`), dashboard (`src/app/dashboard/page.tsx`), workspace
(`src/app/dashboard/w/[id]/page.tsx` + export/print), admin
(`src/app/admin/page.tsx` + sub-pages), consultant engine
(`src/lib/consultant.ts`), AI adapter (`src/lib/ai.ts`), actions
(`src/lib/actions.ts`), privacy/terms/login/signup, seed.
Ran the actual brief/recommendation/extraction functions on sample and
adversarial inputs (results quoted below). No live site was opened; this is a
code-and-copy audit, and visual judgement is limited to classes/tokens.

Locked user decisions incorporated (18 Dec 22:47 IST): **(1)** final name is
**Louis Agent** (UI rebrand pending); **(2)** segment is broad by design — new
founder, existing owner expanding, anyone with an idea, all business types;
positioning "broad door, one sharp promise": *"Turn a business idea or growth
plan into a clear, decision-ready brief."*; **(3)** pure professional English
everywhere; **(4)** every objection below carries its strongest honest answer,
the product change it demands, and the residual risk.

Severity scale: **Critical** = kills trust, money, or the reason to exist if
shipped as-is. **High** = blocks paid launch. **Medium** = fix before scale.
Disposition: **Fix now** / **Accept with reason** / **User decision**.

---

## Verdict up front

The honesty *positioning* is real and the copy discipline is unusually good —
no banned slop vocabulary, no invented user counts, test mode labelled in most
places. But the built product underneath is currently a **9-slot form wearing a
consultant's clothes**: extraction is regex, the brief is a template that pastes
the user's own words back, recommendations are four hard-coded sentences with
hard-coded confidence percentages, and even with a live AI key connected, only
the chat reply becomes AI — brief and recommendations stay templates forever.
The homepage sample brief is materially better than anything the product can
generate. That gap — premium promise, template reality — is the single most
dangerous thing in this build, because the entire brand is "we do not bluff."

**Product checker score: 3.5/10 as a shipped product today vs DimeADozen
(best evidence-led competitor) at ~8/10 on the same job.** Ahead in design
intent on exactly three rows (evidence labels, sufficiency gate, living
versioned brief); behind on everything a paying user can touch today: real AI,
cited research, financial depth, free entry, payments, proof. Detail in §4.

None of this says stop. It says: the differentiators are currently *asserted
in copy* more than *enforced in code*, and the next slice of work must close
that gap before any launch claim, any price, or any more design polish.

---

## 1. Brief-quality rubric (defined here) and scores

A brief is "decision-ready" (the locked promise) only if a third party could
act on it. Rubric, 100 points, pass = 75, pilot-worthy = 60:

| Dimension | Pts | What earns full marks |
|---|---:|---|
| Discovery specificity | 15 | Named early adopter, problem severity, current alternatives, why-now |
| Evidence integrity | 20 | Every material claim labelled *correctly*; user assertion ≠ verified fact; sources or explicit Unknown |
| Market & competition | 10 | Sized with shown method/assumptions or honest Unknown; named competitors/alternatives incl. do-nothing |
| Unit economics | 15 | Price, variable cost, margin, break-even — arithmetic shown, inputs labelled |
| Risk & riskiest assumption | 10 | Ranked risks, fatal-if-wrong assumption named, kill criteria |
| Recommendation quality | 10 | Specific to this idea, reasoned, confidence calibrated, what-would-change-it stated |
| Next tests | 10 | Smallest falsifiable experiments, cost, deadline, pass/fail signal |
| Ownership | 10 | Editable, versioned, restorable, export preserves labels, AI-vs-user text distinguishable |

**Scored: the homepage sample brief** (Jaipur clothing label, `page.tsx`
SAMPLE): Discovery 9, Evidence 12, Market 4, Economics 2, Risk 6,
Recommendation 2, Next tests 7, Ownership 7 → **49/100**.
It fails its own promise: no price, no unit cost, no margin, no break-even,
no recommendation, and the Budget row says *"Starting budget stated by the
founder. Unit cost per shirt not yet worked out."* labelled **Verified** —
a verified label on a number that is not even shown.

**Scored: an actual generated brief** (ran `buildBriefSections` +
`buildRecommendations` on equivalent facts: idea, customer, problem, offer,
location, ₹5 lakh budget, revenue): Discovery 7, Evidence 8, Market 3,
Economics 1, Risk 2, Recommendation 3, Next tests 4, Ownership 8 →
**36/100**. The generated risks section is literally
*"Abhi unknown: Timeline, Competitors. In par bina jaankari ke faisla mat lo."*
and next steps are the same four generic lines for every idea ever entered.
Ownership is the only dimension that is genuinely built.

**Strongest honest answer:** 36/100 is a *foundation* score, not a fraud —
the skeleton (sections, labels, versions, export) is the hard-to-retrofit
part, and content quality is supposed to arrive with real AI + better prompts.
**Product change demanded:** adopt this rubric (or a revised version) as the
eval gate from doc 15 row 18: 20 fixed idea scenarios, briefs scored blind,
no prompt/model change ships if the mean drops; decision-ready claim is not
used in copy until a generated brief (not the hand-written sample) scores ≥75.
**Residual risk:** rubric scores are my judgement on one sample; they need a
second scorer and real user briefs before they mean anything statistically.

---

## 2. Objections, answered

### O1. There is no moat vs ChatGPT-with-a-prompt. Severity: Critical.

**Evidence.** A user can paste one good prompt into a general chatbot and get a
richer brief in one reply than this product's template produces after nine
questions — with market discussion, unit-economics arithmetic, and competitor
names (some invented, which is our opening, but the user may not care). Our
engine today: `extractFacts` is regex + "whatever you typed fills the slot I
asked about"; `buildBriefSections` pastes facts back; `buildRecommendations`
returns the same four titles for a Jaipur clothing label and for a hospital
SaaS (verified by running both: identical titles, identical confidences
80/75/65/70). Even live, `consultReply` sends only facts + latest message —
no conversation history, no structured extraction, no post-check that the
reply labelled anything or invented nothing; and `askedSlot` tracking still
comes from the fallback logic, so if the live AI asks a different question
than the fallback would have, the user's answer is filed under the wrong slot.
Memory, projects, and canvas editing — our supposed structural advantages —
already exist in general chatbots.

**Strongest honest answer.** The moat was never intelligence; it is
*enforcement*. A prompt cannot refuse to recommend below a sufficiency bar,
cannot maintain a claim-level evidence register that survives editing and
export, cannot version every change with restore, cannot cap cost per user,
and cannot be audited by an operator. A business owner handing over leads and
inventory later (the long-term vision) needs a record, not a chat. That is a
real wedge — *if* enforcement is actually in the code.

**Product change demanded.** Make the three differentiators mechanical, not
rhetorical: (a) structured extraction with label assignment validated in code
(user assertion stored as "user-stated", never Verified — see O6); (b) brief
generation that synthesises (AI or rules) beyond paste-back, with
AI-drafted vs user-edited text distinguishable (doc 15 row 12, currently
absent — sections are plain textareas); (c) recommendation engine whose
output demonstrably differs by idea and whose confidence is derived, not
hard-coded (O7). Until then, do not claim a moat in any external copy.

**Residual risk.** Even enforced, a determined competitor (or a chatbot
platform shipping "business brief mode") can copy the shape in a quarter.
Defence then is segment trust, local-language/service layer, and the future
OS data — none of which exist yet. **Disposition: Fix now** (enforcement
slice before launch claims).

### O2. Why would a user return after the first brief? Severity: Critical.

**Evidence.** Nothing in the product creates a second visit: no next-test
tracker (tests are prose inside the brief), no due dates, no reminders (no
email provider at all), no "what changed since last time", no progress state
after brief generation. Recommendations can be Accepted/Dismissed — and then
nothing happens; acceptance creates no task, no follow-up question, no brief
update prompt. The dashboard checklist even marks *"Export and share it"* as
done the moment a brief exists (`done: hasBrief`), i.e. the product declares
the journey finished at exactly the point retention should start. Admin
"Returning users" is defined as messages on >1 calendar day **or owning >1
workspace** — a user who creates two ideas in one sitting and never returns
counts as returning. That metric will lie to the operator in the comforting
direction.

**Strongest honest answer.** The return loop is latent in the design: brief →
next tests → results → brief v2 → new recommendation. A living brief is
precisely a document you revisit as evidence arrives; competitors' one-shot
reports cannot do this. The loop just has not been built — only its first
node has.

**Product change demanded.** Build the smallest loop before launch: each next
test becomes a trackable item (test, cost, deadline, pass/fail signal,
result); recording a result prompts a brief update and re-runs the gate;
dashboard card shows "next test due / biggest unknown" instead of only a
percentage. Fix the returning-user definition to require activity on a later
day, full stop. Email/reminders only after an email provider decision.

**Residual risk.** Idea-stage users may simply not do the tests; a tracker
for behaviour that never happens is shelfware. Only concierge pilots (doc 14:
5 consultations) can show whether anyone comes back with results.
**Disposition: Fix now** (loop + metric); retention itself is
**Accept-with-reason as unproven** until pilot data exists.

### O3. Cost per brief vs willingness to pay — the unit economics are unexamined. Severity: High.

**Evidence.** Internal cost model (`ai.ts`): flat *"₹0.50 per 1k tokens"*
regardless of model or input/output split — an invented constant, not a
provider price. Caps: 50 calls/user/day, 30/workspace/day; `maxTokens`
default 700. Arithmetic at the internal rate: a consultation of ~10 turns at
~1k tokens/turn ≈ **₹5 per brief**; a heavy user at cap ≈ ₹25/day. Sensitivity
(same arithmetic, labelled as scenarios, not market prices): at 5× the
internal rate a brief costs ~₹25, at 20× ~₹100 — before support, hosting, or
the human escalation the product promises. Meanwhile willingness to pay in
the target market is **Unknown** (doc 15): global anchors from doc 16 are
DimeADozen $9 one-time / $129 report, IdeaProof €19.99–€99.99 packs,
LivePlan $15–30/mo — none of which evidences what a Jaipur founder or shop
owner pays, and the free tier of ValidatorAI/IdeaBuddy sets the entry price
expectation at zero. Admin "Cost per brief" divides all-time estimated cost
by brief count — including users who never made a brief, and counting
template brief-generation as an "AI call" at ₹0 — so the one number meant to
police FIN-01 (doc 14) is structurally flattering. Free Phase 1 with no caps
tied to a budget decision is a cost exposure the moment a real key connects:
50 calls/day × unbounded signups, no payment rail, no per-user budget kill
switch beyond daily count.

**Strongest honest answer.** At small-model prices the marginal cost per
brief is genuinely low, caps exist, cost is logged per call with prompt
version, and the operator dashboard already surfaces it — this is more cost
discipline than most competitors show. The model can work at a modest
one-time or monthly price *if* brief quality (O1, §1) justifies any price.

**Product change demanded.** Before connecting a paid key: replace the flat
constant with per-model input/output rates from the chosen provider's actual
price sheet (verified, dated); report cost per *completed consultation* and
per *activated user*, not only per brief; set a monthly budget ceiling with
an automatic stop; decide free-tier limits (e.g. one workspace / capped
turns) as part of the pricing decision. Run the concierge pilot with a
price question attached — willingness to pay is an interview finding, not a
spreadsheet assumption.

**Residual risk.** If the segment's willingness to pay is near zero (plausible
for idea-stage users), no cost optimisation saves the model; the product then
only works as a wedge into the future OS, which must be a conscious,
budgeted decision. **Disposition: User decision** (provider, budget,
pricing) with **Fix now** on cost accounting honesty.

### O4. Broad segment = a consultant who is expert in nothing. Severity: High.

**Evidence.** Locked decision: everyone, all business types, new founder and
expanding owner. The built consultant asks the identical nine questions of a
kirana expansion, a SaaS startup, and a clothing label. An existing owner has
actuals (sales, margins, repeat rate) and needs growth diagnostics; a new
founder has hypotheses and needs discovery. Same slots insult both: the owner
is asked *"Customer ki kaunsi asli pareshani ye solve karega?"* when they have
three years of till data; the founder's guesses get labelled Verified (O6).
Marketing consequence: one homepage example (Jaipur clothing) must speak to
everyone, so it speaks sharply to no one; there is no channel, community, or
vocabulary to target. Doc 15 warned the segment was Unknown; "broad by
design" resolves the decision but not the underlying risk — breadth is now a
strategy that must be engineered, not a default.

**Strongest honest answer.** "Broad door, one sharp promise" is a legitimate
positioning — LivePlan and Upmetrics are broad too — *provided* the product
branches after entry. The promise ("decision-ready brief") is job-based, not
segment-based, and the future OS needs exactly this breadth. Breadth at the
door plus depth by branch is defensible; breadth all the way down is not.

**Product change demanded.** Branch early: first exchange establishes stage
(new idea vs existing business expanding) and type; question sets, brief
sections, and evidence expectations differ by branch (owner branch asks for
actuals and labels them differently from founder hypotheses). Homepage needs
at least two more worked examples (e.g. existing shop expanding; service
business) or the broad promise reads as clothing-label software. Track
activation/brief completion *by branch* in admin, or breadth will hide which
segment actually works.

**Residual risk.** Branching multiplies prompt/eval surface (doc 17 eval
cases per branch) and support knowledge. If one branch dominates usage, the
honest move is to narrow later — decide now that usage data can overrule the
broad-door decision. **Disposition: Accept with reason** (locked decision)
+ **Fix now** (branching + per-branch metrics).

### O5. Wrong-product risk: honesty is a feature for the operator, maybe not for the buyer. Severity: Critical.

**Evidence.** Every competitor sells a verdict, a document for a bank, or
launch assets (doc 15 §2.1, doc 16 pattern). We sell being told "Unknown"
and "not yet." The homepage FAQ asks *"Will it tell me my idea is good?"* —
because that is what users want — and answers with a lecture on gating.
Customer validation is 2/10 (doc 14): zero interviews, zero concierge
consultations, zero willingness-to-pay evidence. It is entirely possible the
real job is "give me a document that makes me feel ready / convinces my
partner or bank," in which case our refusal engine is a churn engine, and
the correct product is closer to DimeADozen with better manners. The
long-term OS vision compounds this: Phase 1 could be a beautifully honest
front door to a house nobody enters, while the actual money was in the
retired bundle/builder product users demonstrably pay for (websites, ads,
WhatsApp — the Boost360 market).

**Strongest honest answer.** The category's dirty secret (score theatre,
invented TAMs) is exactly what the user has repeatedly rejected in this
market, and doc 16 shows honesty devices working commercially for
DimeADozen/IdeaProof. A clear-eyed brief is also the only Phase 1 that seeds
the OS with trustworthy data. The bet is coherent — it is just unvalidated.

**Product change demanded.** Validation before more building, with kill
criteria written down first (doc 14 already specifies: 15 problem interviews,
5 concierge consultations). Concierge version: deliver the brief manually
with the product as scaffold, charge something or ask the price question,
measure return-with-test-results (O2). If users consistently ask for the
verdict/document/assets instead, that is the market answering — pivot the
promise, not the adjectives.

**Residual risk.** Interviews with friendly contacts will flatter the concept;
insist on strangers and on behaviour (paid pilot, returned with results)
over opinions. **Disposition: User decision** (run validation now vs build
more first) — my recommendation is validation now; every further design
slice before it is premium-washing risk (O8).

### O6. "Verified" does not mean verified. Severity: Critical.

**Evidence.** Homepage definition: *"You stated it, or it comes from a source
that can be checked. The brief treats it as fact."* That conflates assertion
with verification — doc 15 row 3 explicitly required downgrading user
assertions to "user-stated". Code confirms: any answer to the asked slot is
stored `VERIFIED, confidence 85`; a manual memory edit is `VERIFIED,
confidence 95`; seed demo facts are VERIFIED. Adversarial probe: typing
*"Market is ₹500 crore and 10 lakh customers will definitely buy"* as the
customer answer stored it as customer = that sentence **[VERIFIED]** and
additionally extracted budget = "₹500 crore" **[VERIFIED]** — the exact
invented-market-number failure (doc 14 AI-01) entering through the user,
blessed by our label. Another probe: an unrelated answer about a cousin in
Delhi filled Problem, Location, and Budget, all VERIFIED. Sufficiency counts
non-empty slots: four slots containing "x" = 67% = recommendations unlocked.
The gate measures typing, not knowledge.

**Strongest honest answer.** Labelling user-stated facts distinctly is
already designed (doc 15) and the UI shows labels at claim level; the fix is
a semantics change, not a rebuild. "Verified" can be reserved for
source-checked or evidence-backed claims, with "Stated by you" as its own
honest label — arguably a stronger trust story.

**Product change demanded.** Rename/redefine before any external user:
user assertion → "Stated" (or Inferred with source=user); Verified only with
a checkable source or recorded test result. Sufficiency must weight core
slots by minimal substance (length/quality heuristics now, eval-scored
extraction later) and must not be satisfiable by gibberish. Extraction must
not file unrelated text under the asked slot without confirmation. Update
homepage/privacy/print definitions to match — print view already defines
VERIFIED as *"stated by the owner"*, contradicting the homepage's
*"source that can be checked"* on the same product.

**Residual risk.** Stricter labels make briefs look emptier — that is the
point, but it may hurt conversion; accept it, the brand is the label.
**Disposition: Fix now.**

### O7. Recommendation confidence is invented numbers in a product that bans invented numbers. Severity: High.

**Evidence.** Hard-coded `confidence: 80/75/65/70`, rendered to users as
*"HIGH · confidence 80%"*. No calibration, no derivation, identical for every
idea (probe, O1). Homepage promises *"each carries its reason, its evidence
label, and a confidence figure"* — the figure is theatre of exactly the kind
the "Not a score machine" section mocks: *"A number without evidence is
theatre, and it will not help you decide."* By our own copy, we ship theatre.
Same pattern: fact confidences 85/90/95 hard-coded in extraction; sufficiency
percentages presented with two-significant-figure authority ("Information
67%") from counting filled boxes.

**Strongest honest answer.** The recommendations themselves (talk to
customers, pilot small, test price, study competitors) are sound default
advice, gated correctly, with reasons that quote the user's own facts. The
sin is only the fake precision wrapped around sound advice.

**Product change demanded.** Remove numeric confidence until it is derived
from evidence state (e.g. share of supporting claims that are
source-checked) and labelled as such; or replace with qualitative strength
tied to the evidence label. Same for fact confidence: hide it or derive it.
Keep "Information %" only with its honest definition adjacent (dashboard
already does this well: *"not how good the idea is"*).

**Residual risk.** Removing numbers makes the product feel less "AI" to some
users; that feeling is the premium-washing temptation — resist it.
**Disposition: Fix now.**

### O8. Premium-washing / AI-slop remnants. Severity: High.

Credit first: no purple gradients, glass, orbs, emoji-UI, fake testimonials,
invented counts, or banned vocabulary (unlock/supercharge/seamless/
AI-powered) anywhere in the inspected copy; paper/ink/teal system with
Fraunces + Inter follows doc 16's consultant's-desk direction; sample brief
is labelled sample. The remnants are subtler — polish implying substance:

- Sample brief header: *"v3 · edited by owner"* — implies a lived-in document
  history for a hand-written marketing artefact; and the sample (specific
  riskiest assumption, *"Pre-sell 20 shirts before cutting fabric"*) is
  better than any brief the generator can produce (§1: 49 vs 36, and the
  sample itself fails). This is the DimeADozen/IdeaProof "show the
  deliverable" move executed with a deliverable we cannot deliver.
- *"The consultant will ask the questions a good consultant would"* (home
  closing) — unverified; today it asks nine fixed questions in Hinglish.
- *"What you have already answered is remembered and never asked twice"*
  (home, dashboard) — false in edge cases: extraction misses, corrections,
  and live-AI question desync (O1) can all re-ask or misfile.
- *"Your first five minutes"* (dashboard checklist) — an unmeasured speed
  claim of the kind doc 15 banned ("in minutes" claims we cannot evidence).
- *"Overview — control centre"* + *"Success metrics"* (admin) — vanity
  framing over metrics that include the inflated returning-user definition
  (O2) and flattering cost-per-brief (O3).
- *"clear-eyed"*, *"earn the recommendation"*, *"Honesty, up front"* —
  repeated honesty signalling that, at this density, becomes its own slop:
  the product talks about honesty more than it demonstrates it (O6/O7).
- Motion-library hero reveal (`motion` dependency) for two fade-ups —
  premium signalling with bundle cost; harmless, but note the pattern.

**Strongest honest answer.** The design system itself is genuinely
restrained and traceable to doc 16; copy is specific, plain, and mostly
claim-disciplined. These are fixable lines, not a rotten core.

**Product change demanded.** Regenerate the homepage sample *with the actual
generator* from stated inputs (label inputs + version), or label it
"illustrative — richer than today's generated brief" until parity. Soften
absolutes ("never asked twice" → "remembered, so you should not be asked
twice — correct anything we get wrong"). Delete the five-minutes claim or
measure it. Rename admin "Success metrics" to what they are: activity
counts. **Disposition: Fix now** (copy batch, cheap).

### O9. Unverified and self-contradicting claims in shipped copy. Severity: High.

Exact quotes, each checkable against code:

1. *"every claim labelled Verified, Inferred, or Unknown"* (layout metadata,
   home hero, footer). False: brief sections are free text; after user edit
   nothing labels claims inside them; recommendation titles/reasons carry
   one label for the whole item; chat replies carry no per-claim labels.
2. *"An admin can view workspace content only after recording a purpose, and
   that access is written to an audit log"* (home FAQ; privacy similar).
   Bypassable: the admin detail page only checks a `purpose` query parameter
   is present; audit is written only by the form action. Direct URL with
   `?purpose=x` shows content, badge claims *"Access recorded in audit log"*,
   and nothing is recorded.
3. *"Your brief is private to your account"* (home) / *"safe to show a
   co-founder or lender"* (privacy) vs *"Not a lender-ready financial
   model"* (home). Pick one lender story. Privacy also overpromises while
   demo/admin credentials are printed on the login page (values not quoted
   here) and preview data may reset.
4. *"Reply language: English (change it on your dashboard)"* (workspace)
   above Hinglish fallback replies; dashboard discloses this, workspace
   contradicts it. Locked decision is pure professional English everywhere —
   currently violated by fallback replies, slot questions, brief template,
   recommendations, export footer, and error messages, all Hinglish.
5. *"Export and share it"* checklist step marked done when a brief merely
   exists (dashboard) — the product lying to the user about their own
   progress, in miniature.
6. *"the structure, memory, and honesty rules are the real product"* (home)
   and *"The brief, memory, and version history you see are real"* — real,
   yes; but brief/recommendations are templates even in live mode, which no
   surface discloses. Test-mode labelling covers the chat, not the template
   nature of the deliverable.
7. Name: UI, metadata, export, seed emails, and system prompt all say
   **AgentLuice**; locked name is **Louis Agent**; docs say Agent Louis /
   Louis Agent. Every day this ships, brand equity accrues to a dead name,
   and the export filename/footer carry it into users' files.

**Strongest honest answer.** Most claims are *directionally* true and several
surfaces (privacy draft, terms draft, test-mode banners) are models of
candour. The failures are absolutes ("every", "only", "never", "safe")
outrunning enforcement — the classic premium-copy trap.

**Product change demanded.** Claim-by-claim copy audit against code before
launch (this list is the start); fix the admin-purpose bypass in code, not
copy; remove printed demo credentials from any publicly reachable login;
complete the Louis Agent rebrand + English-everywhere pass as one batch,
including export, errors, and template text. **Disposition: Fix now.**

### O10. Test-mode honesty: strong banners, leaky edges. Severity: Medium (High if publicly reachable with real signups).

**Evidence.** Done well: home hero banner, header badge, workspace banner,
admin test-mode state, privacy/terms draft + test-mode sections, print view
badge and footer, FAQ *"Is a live AI connected right now? — No."* Leaks:
signup page has no test-mode notice (the commitment point); dashboard has no
banner (only a language-preference footnote); brief section in workspace
carries no test/template label (print does, export .md does not — the file
that leaves the building is the least labelled artefact); individual fallback
chat messages are not labelled (metadata stored, never shown); recommendations
never disclose they are templates in *both* modes; demo credentials on login
(O9.3); preview-reset warning absent from dashboard/workspace where users
actually invest effort.

**Strongest honest answer.** This is already more honest than the category
norm (doc 16: competitors hide limits or contradict them). The remaining work
is consistency, not courage.

**Product change demanded.** Test/template label on: signup, dashboard,
brief header, export file header/footer, recommendation panel. Per-message
fallback tag in chat. Preview-reset warning where data is created.
**Disposition: Fix now** (one batch with O8/O9 copy).

### O11. Competitor gaps we cannot copy our way out of. Severity: High.

**Evidence (docs 15/16).** DimeADozen: cited research (60–500+ citations),
sample report, $9 entry, guarantee. IdeaProof: free first validation, real
report in hero, published scoring formula. LivePlan: three-statement
forecast, 550+ sample plans, lender framing, human expert. IdeaBuddy/
Upmetrics: guided financials, collaborators, export depth, templates.
ValidatorAI: free, zero-friction, no signup wall. FounderPal: marketing
assets users immediately use. We have: signup wall before any value (doc 16
learn #3 violated — hero has no idea input; CTA goes to account creation),
no research, no financial model beyond a budget slot, no sample library, no
collaborators, no payments, no guarantee, no proof. Our explanation burden
is the highest in the set and our first-value speed the lowest.

**Strongest honest answer.** We are not trying to out-feature incumbents;
the wedge is the living, evidence-labelled brief (O1). Gaps in financials/
assets are deliberate scope discipline (doc 15 §1.4) and the homepage says
so plainly — that honesty is itself differentiation.

**Product change demanded.** Close only the gaps that block the wedge:
(a) value before signup — hero idea input → first consultant question →
brief skeleton, account to save (doc 16 direction, not yet built);
(b) one genuinely worked sample brief generated by the product (O8);
(c) break-even arithmetic in the brief from labelled inputs (doc 15 row 8
scope) so economics is not a blank. Do not chase citations, brand kits, or
forecasts in Phase 1. **Disposition: Fix now** (a–c); rest
**Accept with reason** (scope).

### O12. Segment/pricing/name indecision — partly locked, pricing still blocks. Severity: High.

**Evidence.** Name and segment now locked (Louis Agent; broad door) but not
yet reflected in UI/copy (O9.7, O4) — indecision has become implementation
debt. Pricing remains undecided and it blocks: hero (no pricing section,
FAQ punts — honestly, but a punt), free-tier limits (O3 cost exposure),
payment rail, guarantee policy, and the concierge pilot design (O5). AI
provider/budget likewise undecided, blocking rows 2/10/15 going live
(doc 15). Every week of building on undecided pricing/provider is building
on sand — caps, metering, and onboarding all depend on the answer.

**Strongest honest answer.** Refusing to invent a price is correct and the
FAQ says so plainly — better than discount theatre. The locked name/segment/
promise now give copy a fixed target.

**Product change demanded.** User decisions, in order: (1) pricing model for
pilot (free concierge with price interview vs paid pilot vs one-time brief
fee); (2) AI provider + monthly budget ceiling; (3) confirm rebrand +
English pass priority in the fix batch. **Disposition: User decision.**

### O13. The brief can silently destroy user work. Severity: Medium.

**Evidence.** "Regenerate from memory" overwrites brief sections with the
template (new version created, so restore is possible — but nothing warns
that edits will be replaced, and no diff is shown; doc 15 row 12 required
never overwriting user edits silently and distinguishable AI/user text).
Version history lists notes/timestamps only — no diff view, so "restore"
is blind. Export is Markdown + print view only; no PDF/Word (competitors
ship these; print-to-PDF is a workaround presented as a feature).

**Strongest honest answer.** Versioning + restore genuinely work and are
ahead of one-shot competitors; data loss is recoverable, not permanent.

**Product change demanded.** Confirm-before-regenerate with plain warning;
version diff (even line-level); label export honestly ("Markdown; print
view for PDF"). **Disposition: Fix now** (warning) / accept diff+PDF as
later.

### O14. Admin is a control centre for a product with no controlled variables yet. Severity: Medium.

**Evidence.** Admin is comparatively lavish (overview metrics, users,
workspaces, config with rollback, audit, support, feedback) while the user
product lacks branching, test tracking, and extraction quality. Metrics
flatter (O2/O3). Prompt config can be edited/rolled back with no eval gate
(doc 15 row 18; doc 17 promptfoo deferred) — an operator can silently change
consultant behaviour for all users, audited but untested. Feedback is
helpful/not-helpful with no link to brief quality or rubric.

**Strongest honest answer.** Operator cost/audit discipline is a stated
differentiator (doc 15 row 15) and support escalation needs this surface;
building it early is defensible for a trust product.

**Product change demanded.** Freeze admin feature work until user-side loop
(O2) and enforcement (O1/O6) exist; add eval gate before prompt changes
ship; tie feedback to workspace/brief version for analysis.
**Disposition: Accept with reason** (exists) + **Fix now** (freeze + eval
gate).

---

## 3. Product checker: traceability to doc 15 mapping rows

| Row | Domain element | Built? | Checker verdict |
|---|---|---|---|
| 1 | Idea capture | Partial | Signup wall before value; no hero input (O11) |
| 2 | Conversational discovery + memory | Partial | 9 fixed slots, regex extraction, misfiling (O1/O6); memory panel + correction real |
| 3 | Evidence discipline | Partial | Labels shown at claim level in brief/memory; semantics wrong (O6) |
| 4 | Market sizing | Honest-Unknown only | Correct refusal; no method/assumptions scaffold |
| 5 | Competition | Slot only | Elicited, never analysed; brief pastes it back |
| 6 | Offer/positioning | Slot only | No variants, no drafting help; correctly no marketing-asset drift |
| 7 | Business model & pricing | Slot only | Price hypothesis never separated from evidence |
| 8 | Unit economics | **Missing** | No price/cost/margin/break-even anywhere (§1) |
| 9 | Risks & riskiest assumption | Template | Lists unknown slot names; no ranking, no kill criteria |
| 10 | Sufficiency-gated recommendation | Gate real, content template | Gate bypassable by gibberish (O6); fake confidence (O7) |
| 11 | Next steps as tests | Template prose | Same 4 lines for all ideas; no tracking (O2) |
| 12 | Brief edit/version/export | **Built** | Strongest row; regenerate-overwrite + no diff (O13) |
| 13 | Multiple workspaces | Built | Biggest-unknown on card ✓; % is slot-count, defined honestly |
| 14 | Trust & privacy | Partial | Draft legal, purpose-log bypass (O9), demo creds, no self-serve delete (disclosed) |
| 15 | Operator cost/config/audit | Built, flattering | Cost constant invented; cost/brief misleading (O3) |
| 16 | Human escalation | Built | Tickets + replies + admin resolve; purpose access flawed (O9) |
| 17 | Onboarding & first value | Partial | Checklist exists; speed claim unmeasured; value after signup only |
| 18 | AI eval/regression gate | **Missing** | No eval set; prompt changes unguarded (O14) |

**Scope discipline:** good. No builder/WhatsApp/ads/payments/voice/inventory
drift; no score machine; no vertical lock-in. Minor additions beyond the
mapping — language preference, feedback, print view, onboarding checklist,
admin metrics — are small and mostly serve rows 14–17, but language
preference now conflicts with the locked English-everywhere decision and
should be removed or repurposed in the rebrand batch. The real drift is
*decision drift*: name, promise line, broad-segment branching, and English
everywhere are locked but unimplemented, so the shipped product currently
argues with its own positioning.

---

## 4. Benchmark scorecard (built product today)

Benchmark: **DimeADozen** (best evidence-led competitor, doc 16) for the
brief job; IdeaProof for hero/demo; LivePlan for financials. Scores are
judgement from code/copy inspection + docs 15/16, labelled **Inferred** —
no competitor product was re-tested live in this pass. 10 = category best.

| Dimension | Benchmark | Louis Agent today | Score /10 | Gap-closing next step |
|---|---|---|---:|---|
| First value / entry friction | ValidatorAI, IdeaProof (free, no wall) | Signup first | 2 | Hero input → skeleton before account |
| Discovery quality | IdeaBuddy guide (form) | 9 fixed questions, regex filing | 3 | Branching + structured extraction + evals |
| Evidence integrity | DimeADozen citations; IdeaProof formula | Labels present, semantics wrong | 4 | Stated-vs-Verified fix (O6) |
| Brief quality (rubric §1) | DimeADozen report | 36/100 generated | 3 | Synthesis + economics + specific tests |
| Financial modelling | LivePlan | Budget slot only | 1 | Break-even from labelled inputs |
| Cited research | DimeADozen | None (honest Unknown) | 1 | Accept gap in Phase 1; scaffold method |
| Recommendation trust | None gates (our opening) | Gate real, content generic, fake % | 4 | Derived confidence, idea-specific recs |
| Edit/version/export | IdeaBuddy/Upmetrics | Built, restore works | 7 | Diff view, regenerate warning |
| Retention loop | Upmetrics plan-vs-actual | None | 1 | Next-test tracker (O2) |
| Operator cost transparency | None fetched | Logged, caps, flattering math | 5 | Real provider rates, honest denominators |
| Trust/test-mode honesty | DimeADozen facts page | Strong banners, leaky edges | 6 | O9/O10 batch |
| Customer validation | — | None yet (doc 14: 2/10) | 2 | 15 interviews + 5 concierge (O5) |

**Overall: 3.5/10 vs DimeADozen ~8/10 — behind.** Ahead in design intent
only: sufficiency gate, living versioned brief, operator transparency.
Equal: nowhere yet. The gap is closable in the wedge dimensions (evidence
semantics, gate substance, brief synthesis, retention loop) without chasing
incumbent depth — but it is not closed by design polish.

---

## 5. Disposition summary

**Fix now (one batched slice, before launch claims):** Verified semantics +
sufficiency substance (O6); remove invented confidence (O7); sample-brief
parity or honest labelling + absolute-claim softening (O8/O9); admin-purpose
bypass + remove printed demo credentials (O9); test/template labels on
signup/dashboard/brief/export/recommendations (O10); Louis Agent rebrand +
pure English everywhere incl. templates/errors/export (O9/O12); hero
value-before-signup + break-even scaffold (O11); next-test tracker + honest
returning metric (O2); regenerate warning (O13); cost-accounting honesty
(O3); freeze admin, eval gate for prompts (O14); adopt brief rubric as eval
threshold (§1).

**Accept with reason:** broad segment (locked; mitigate by branching, O4);
no citations/financial-forecast/brand assets in Phase 1 (scope, O11);
retention and willingness-to-pay unproven until pilot (O2/O3/O5); admin
surface already built (O14).

**User decision:** pricing model for pilot; AI provider + monthly budget
ceiling; validation-now vs build-more (recommendation: validation now, O5);
confirm fix-batch priority order.

**Kill criteria to write before the pilot (so the pilot can actually fail):**
e.g. fewer than X of 15 interviewees describe the brief job unprompted;
fewer than Y of 5 concierge users return with a test result or pay/accept a
stated price; generated briefs cannot reach rubric 60 with real AI +
prompt iteration. Numbers X/Y are the user's to set — set them before, not
after, seeing results.
