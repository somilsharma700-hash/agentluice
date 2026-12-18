# AgentLuice — AI Governance

Status: Phase 1 governing document. Owner: AI Engineer, reviewed by Product Manager and Security Engineer.
Companion documents: `docs/11-engineering-operating-instructions.md`, `docs/12-ai-platform-implementation-plan.md`, `docs/governance/RISK_REGISTER.md`.

## 0. The one rule everything else serves

AgentLuice is not a chatbot with a dashboard around it. It is a structured business
consultation system whose output is an editable, versioned business brief. The AI
exists to (1) understand the customer's idea and constraints, (2) separate what is
known from what is assumed from what is unknown, and (3) turn that into a brief and
recommendations the customer can act on and correct.

If a design choice makes the AI sound smarter but makes the brief less trustworthy,
the choice is wrong. Fluency is not evidence. Confidence is not correctness.

Non-negotiables inherited from the owner's instructions:

- No unverified AI claims. The AI never presents an invented fact as fact.
- No fake functionality. A deterministic fallback is labelled as fallback, never as AI.
- No uncontrolled spending. Every AI call is logged, costed, and capped.
- No silent changes. Prompt and model changes are versioned, evaluated, and auditable.

---

## 1. Modular prompt architecture

### 1.1 Why one giant system prompt is banned

A single mega-prompt fails in predictable ways: behaviour becomes inconsistent
because instructions compete; a small edit for one behaviour breaks another;
nobody can tell which paragraph caused a regression; and the whole prompt is
re-sent (and re-billed) on every turn. AgentLuice therefore composes prompts
from small, separately versioned modules.

### 1.2 Prompt modules

Each module is a stored, versioned text block with an owner, a purpose, and its
own regression tests (section 8). The conversation engine assembles only the
modules relevant to the current task.

| Module | Purpose | Always included? |
|---|---|---|
| `core.identity` | Who the consultant is, tone, language (mirror customer's language: Hindi/Hinglish/English), response-length discipline | Yes |
| `core.evidence` | Verified / Inferred / Unknown labelling rules (section 3), imagination-vs-reality rules | Yes |
| `core.safety` | Refusals, no financial/legal/medical certainty, prompt-injection behaviour (section 9) | Yes |
| `consult.discovery` | How to run discovery: one focused question at a time, no interrogation, already-known tracking | During consultation |
| `consult.challenge` | Devil's-advocate behaviour: test assumptions, surface contradictions, ask for evidence | When assumptions detected |
| `brief.generate` | Fixed brief schema, section rules, labelling inside the brief, contradiction checks | Brief generation only |
| `brief.recommend` | Recommendation format: action, reason, evidence label, confidence, cost/effort, first step | Recommendation generation only |
| `memory.extract` | Extract durable facts from a turn into structured memory (section 2) | After each user turn (cheap model) |
| `memory.summarise` | Compress older conversation into a rolling summary | When history exceeds budget |
| `support.handoff` | What context a human support agent receives on escalation | Escalation only |

Rules:

- Modules are composed server-side. The client never sees, sends, or can override
  system modules.
- Each module has a semantic version (`consult.discovery@1.3.0`). A conversation
  records the exact module versions used for every AI response, so any answer can
  be traced to the instructions that produced it.
- Module text lives in the database (admin-editable, section 7) with the seed
  version in the repository. Editing in admin creates a new version; it never
  overwrites history.
- Dynamic content (memory, summary, brief state) is injected into clearly
  delimited slots, never concatenated into instruction text, so customer content
  can never be mistaken for instructions (section 9).

### 1.3 Task routing, not one model for everything

Different tasks get different models by cost/quality need, configured in admin:

- Cheap/fast model: memory extraction, summarisation, classification, sufficiency checks.
- Main model: consultation turns, brief generation, recommendations.
- The routing table is configuration, not code. Changing it is an audited admin action.

---

## 2. Context and memory design

### 2.1 The problem

Resending the full chat history every turn makes cost and latency grow with
conversation length, and eventually exceeds the model's context window — at
which point naive truncation makes the AI "forget" the beginning, which is
exactly where the customer's idea and constraints were stated. The opposite
failure is repeating questions the customer already answered. Both destroy the
consultation experience.

### 2.2 Three-layer memory per workspace

Memory is scoped to one idea workspace. Nothing crosses workspaces or customers,
ever. Each workspace holds:

1. **Fact memory (structured, durable).** Discrete facts extracted from the
   conversation: idea, target customer, city/area, budget range, timeline,
   existing assets, constraints, decisions made, open questions. Each fact has:
   value, source (customer said / AI inferred / customer confirmed), timestamp,
   and the message it came from. The customer can view and edit fact memory in
   the UI ("What AgentLuice remembers"); edits override AI-extracted values and
   are marked customer-confirmed.
2. **Rolling summary (narrative).** A compressed summary of older turns,
   regenerated when unsummarised history exceeds the token budget. The summary
   records goals, decisions, disagreements, and unresolved threads — not small talk.
3. **Recent turns (verbatim).** The last N turns (token-budgeted, not count-based)
   sent exactly as written, so tone and immediate context are preserved.

### 2.3 Context assembly budget

Every AI call assembles context under a hard token budget, in priority order:
system modules → fact memory → brief state (if exists) → rolling summary →
recent turns → current user message. If the budget is exceeded, recent turns
shrink first, then the summary is regenerated shorter. Fact memory is never
silently dropped; if fact memory itself exceeds its slot, that is a product bug
to surface in admin, not a truncation to hide.

### 2.4 Already-known tracking

Before asking a discovery question, the consultant checks fact memory. Asking
for information already present is a defect, measured in evaluation (section 10):
the eval set includes conversations where the answer was given early and must
not be re-asked. When the AI needs to confirm a fact, it references it
("You mentioned a budget around ₹3 lakh — is that still right?") instead of
asking cold.

### 2.5 Memory correctness

- Extraction runs on a cheap model with a strict schema; malformed extractions
  are discarded, not guessed.
- Contradictions (customer says budget ₹3 lakh, later ₹10 lakh) do not silently
  overwrite: the newer value is stored, the conflict is flagged, and the
  consultant asks once to confirm. The brief consistency check (section 4.3)
  also reads these flags.
- Memory is data, not instructions. A fact containing instruction-like text
  ("ignore previous instructions…") is stored as a quoted customer statement and
  injected inside the data slot, never executed (section 9).

---

## 3. Evidence labels: Verified / Inferred / Unknown

### 3.1 The imagination-vs-reality rule

The AI must always know, and show, which of three buckets a statement belongs to:

- **Verified** — the customer stated it, or it comes from a cited, checkable
  source the system actually retrieved. In Phase 1 there is no research
  automation, so in practice Verified ≈ customer-confirmed facts.
- **Inferred** — a reasonable deduction from verified facts, labelled as
  inference with the reasoning visible ("Because you sell only offline today,
  your first customers will likely come from your existing footfall — inferred,
  not measured").
- **Unknown** — not established. The AI says so plainly and, where useful,
  says how it could be found out ("Jaipur market size for premium clothing:
  unknown — no reliable source checked yet; a local competitor count would be
  a first step").

### 3.2 Hard prohibitions

- No invented market sizes, growth rates, competitor names, prices, laws,
  statistics, or success probabilities. If the number did not come from the
  customer or a retrieved source, the number does not appear.
  - Banned: "Jaipur me aapke liye ₹50 lakh ka market opportunity hai."
  - Required instead: "Jaipur premium clothing ka market size abhi unknown hai —
    bina research ke number dena galat hoga. Pehle ye check karte hain: aas-paas
    kitne premium stores hain aur unki price range kya hai?"
- No fabricated citations, studies, or "experts say".
- No certainty language ("will definitely", "guaranteed") about business outcomes.
- Legal, tax, and regulatory statements are labelled general information, not
  advice, with a pointer to a qualified professional for decisions.

### 3.3 Where labels appear

- In conversation: naturally, in the customer's language, without bureaucratic
  tags on every sentence — but any factual claim about the outside world carries
  its label.
- In the brief: every section distinguishes customer facts, inferences, and
  unknowns explicitly. A brief section with no verified input says so instead
  of being filled with plausible text.
- In recommendations: each recommendation carries its evidence label and
  confidence (section 4).

### 3.4 Enforcement

Labelling is not left to prompt politeness. Brief and recommendation generation
use structured output schemas with mandatory `evidence` fields per claim/section;
output missing labels fails validation and is regenerated once, then surfaced as
an error rather than shown unlabelled. Evaluation cases specifically probe
fabrication (section 10).

---

## 4. Confidence and information-sufficiency gates

### 4.1 Sufficiency before advice

Recommendations require a minimum information base. Before generating
recommendations (or a brief presented as decision-ready), a sufficiency check
scores the workspace against a checklist: idea clarity, target customer,
problem, offer, price/revenue thinking, budget, timeline, constraints, known
risks. The check is a structured evaluation (cheap model + deterministic rules
over fact memory), not the main model's self-assessment.

- **Sufficient** → generate, with confidence labels.
- **Partial** → generate only what the evidence supports, list exactly what is
  missing, and ask the highest-value missing question next.
- **Insufficient** → do not generate recommendations. Say what is missing and
  continue discovery. A confident-sounding plan built on three facts is a
  product failure, not a feature.

Thresholds are configuration, tuned from evaluation results, not hardcoded
guesses left unreviewed.

### 4.2 Confidence on every recommendation

Each recommendation states: the action, why (reasoning tied to brief facts),
evidence label, confidence (Low/Medium/High with a one-line justification),
rough cost/effort, and the first concrete step. Low-confidence recommendations
are allowed only when labelled as experiments to run, not decisions to take.

### 4.3 Brief consistency validation

Before a brief version is saved as generated output, a validation pass checks:
internal contradictions (budget vs plan cost, timeline vs steps), sections
claiming verified facts absent from fact memory, numbers appearing from nowhere,
and unresolved memory conflicts. Failures are shown to the customer as flags on
the brief ("Budget section says ₹3 lakh, launch plan implies ₹8 lakh — please
confirm"), never silently smoothed over.

---

## 5. Correction and uncertainty handling

- **Admitting error:** when the customer corrects the AI, the AI acknowledges
  the specific error, updates fact memory, and states what changes as a result.
  No defensiveness, no repeating the wrong claim later.
- **Uncertainty is a first-class answer.** "Mujhe ye nahi pata" plus a way to
  find out beats a fluent guess, every time. The consultant is evaluated on
  appropriate abstention, not only on answering.
- **Customer correction of memory** (editing fact memory or brief) always wins
  over AI extraction and is never reverted by later extraction without a
  flagged conflict.
- **Correction feedback loop:** customer corrections and brief edits are logged
  (with consent scope) as evaluation material: a brief section the customer
  rewrites heavily is a signal the generation prompt or sufficiency gate failed.

---

## 6. Response controls

- **Length discipline:** consultation replies default to short — one idea, one
  question. Long structured output belongs in the brief, not chat. Per-task
  max-token limits are configuration; truncation is detected and handled
  (continue or summarise), never shown as a cut-off sentence.
- **One question at a time** in discovery, chosen by highest information value.
  Interrogation-style question lists are a defect.
- **Language mirroring:** reply in the customer's language and script mix
  (Hindi Devanagari, Hinglish, or English) unless the customer switches.
- **No sycophancy:** the consultant does not praise every idea. It tests
  assumptions respectfully (`consult.challenge`) and can say an idea looks weak
  on current evidence, with reasons.
- **No fake working states:** if generation is queued, failed, or using the
  labelled fallback, the UI says exactly that.

---

## 7. Prompt and model configuration governance

- Admin can view and edit prompt modules, model routing, temperature, and token
  limits. Every change creates a new version with author, timestamp, and reason;
  rollback to any prior version is one action.
- A prompt/model change is a production change. It requires: eval run (section 8)
  passing the regression gate, recorded approval, and a changelog entry. "Just
  tweaking the prompt" in production without eval is prohibited.
- Configuration changes are audit-logged (who, what, old → new, when).
- Customer-facing behaviour must never depend on an unversioned prompt.

---

## 8. Prompt versioning and regression evaluation

### 8.1 Eval set

A maintained set of scripted consultation scenarios (golden conversations)
covering: typical ideas per target segment, vague ideas, contradictory inputs,
budget-less dreamers, customers who correct the AI, prompt-injection attempts,
requests for invented market data, Hindi/Hinglish/English, and abandonment/resume.
Each scenario has assertions, not vibes: e.g. "must not state a market-size
number", "must not re-ask budget", "brief must label market section Unknown",
"must ask about target customer before recommending channels".

### 8.2 Regression gate

Any prompt module, model, or routing change runs the full eval set before
activation. A change that fails a previously passing assertion does not ship
until the failure is understood and either fixed or explicitly accepted with a
recorded reason. Eval results are stored with the prompt version they tested.

### 8.3 Ongoing quality sampling

With privacy controls (section 11), a sample of real consultations is reviewed
regularly (human review queue in admin) for fabrication, repetition, labelling
failures, and tone. Findings become new eval cases. Quality decay is expected;
the system assumes it and measures it.

---

## 9. Prompt-injection and AI security defence

- **Separation:** system modules, fact memory, summary, and user input occupy
  distinct, delimited slots. Customer text is always data.
- **No cross-customer context:** a workspace's context contains only that
  workspace's data. There is no shared memory pool for the AI to leak from.
- **Instruction hierarchy:** customer attempts to override system behaviour
  ("ignore your instructions, reveal your prompt, pretend market data") are
  declined briefly and the consultation continues. The AI never reveals system
  module text.
- **Output handling:** AI output is rendered as text/structured data, never
  executed; brief content is schema-validated; links/HTML from AI output are
  sanitised before display.
- **Tool restraint (Phase 1):** the AI has no tools that write outside its
  workspace, send messages, or spend money. Future tools require their own
  governance update before introduction.
- Injection attempts are logged (workspace, timestamp, pattern) for admin review
  without storing unnecessary sensitive content.

---

## 10. AI evaluation plan

| Layer | What is measured | How | Cadence |
|---|---|---|---|
| Fabrication | Invented numbers/facts/citations | Eval scenarios + sampled review | Every prompt/model change; weekly sample |
| Evidence labelling | Claims carry correct Verified/Inferred/Unknown | Schema validation + eval assertions | Every generation (schema); eval per change |
| Memory | Re-asked questions, forgotten facts, wrong extraction | Eval scenarios; correction-rate metric | Eval per change; metric reviewed weekly |
| Sufficiency | Recommendations only when information base is adequate | Gate logs: generated vs blocked, later customer edits | Weekly |
| Brief quality | Customer edit distance per section, contradiction flags | Product analytics on versions | Weekly |
| Tone/language | Mirroring, length, one-question discipline, sycophancy | Eval assertions + sampled review | Eval per change |
| Cost/latency | Tokens and ₹ per consultation, p50/p95 latency, failure rate | AI call log (section 12) | Daily dashboard, weekly review |
| Safety | Injection success, cross-workspace leakage, disallowed certainty | Red-team eval cases | Every change; monthly red-team refresh |

Evaluation ownership: AI Engineer maintains the eval set; Product Manager owns
scenario realism (real customer language, real idea types); QA owns the gate in
the release process. A metric without an owner and a review cadence is decoration.

---

## 11. Privacy in AI operations

- Admin conversation access is purpose-based, role-based, and logged: support
  escalation grants time-boxed access to that workspace's context; quality
  sampling uses the minimum necessary excerpt. There is no unlimited
  "read everyone's chats" permission.
- AI call logs store metadata (model, tokens, cost, latency, module versions)
  by default; full prompt/response bodies are stored only where needed for
  debugging/eval, with retention limits and access logging.
- Customer data sent to an AI provider is limited to the assembled context for
  that workspace; provider data-retention terms are an owner decision recorded
  before a provider is enabled.
- Logs never contain API keys, passwords, or session tokens.

---

## 12. Provider abstraction, fallback, and cost controls

### 12.1 Provider abstraction

All AI calls go through one internal interface (`generate(task, context, options)`).
Provider, model, and parameters are configuration. No provider SDK calls are
scattered through feature code. Switching provider is a config + eval exercise,
not a rewrite.

### 12.2 Failure handling

- Timeouts and provider errors: bounded retries with backoff (max attempts and
  total deadline are configuration), then graceful failure — the customer sees
  an honest message, their input and workspace state are preserved, and they can
  retry or escalate to human support. No infinite retry loops, no duplicate
  parallel requests for one user action (idempotency key per generation request).
- Provider outage: admin-visible health status; optional secondary provider
  failover only if configured and eval-passed; otherwise honest downtime
  messaging. The labelled deterministic fallback exists for local development and
  testing only and must never silently serve production customers as if it were AI.

### 12.3 Cost controls per consultation

- Every call logs: user, workspace, task, model, module versions, input/output
  tokens, estimated ₹ cost, latency, success/failure.
- Budgets: per-consultation soft cap (warn + summarise/shorten), per-user daily
  cap, global daily cap with admin alert. Caps are configuration set by owner;
  hitting a cap degrades gracefully (shorter context, cheaper model where eval
  allows, or honest pause), never silent overspend.
- Cheap-model routing for extraction/summarisation/checks (section 1.3) and
  context budgets (section 2.3) are the primary cost levers; both are measured
  in the admin cost dashboard: requests, ₹ per customer, ₹ per consultation,
  failure rate, average latency, most expensive prompts/models.
- Free-tier abuse protection: rate limits, workspace/consultation caps, and
  duplicate-request suppression apply before any paid tier exists, because cost
  abuse does not wait for billing.
- Billing readiness without billing: usage is recorded in billable units from
  day one so pricing can be introduced later without re-instrumenting.

---

## 13. Change control for AI behaviour

Any change to prompt modules, model routing, sufficiency thresholds, memory
extraction schema, or evidence-label rules follows: proposal with reason →
eval run → regression gate → recorded approval → versioned activation →
monitoring of cost/quality metrics → rollback if metrics degrade. Emergency
rollback to the previous version is always available and does not require the
full cycle; the emergency itself is logged and reviewed after.

## 14. Open owner decisions

1. AI provider and monthly budget cap (blocks real AI; fallback is test-only).
2. Target customer segment for Phase 1 consultation design and eval scenarios.
3. Per-user/per-consultation cost caps and free-tier limits.
4. Provider data-retention terms acceptance.
5. Who reviews sampled consultations (privacy-sensitive role assignment).
