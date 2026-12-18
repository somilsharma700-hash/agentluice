# AgentLuice — Project Governance

**Status:** Governing document. **Date:** 18 Dec 2026.
**Governing source:** `docs/11-engineering-operating-instructions.md` (owner instructions, 18 Dec 2026).
**Companion docs:** `DECISION_LOG.md`, `CHANGE_CONTROL.md` (same folder). Other governance docs (risk register, quality gates, security/privacy/AI policies, incident response, release approval) are owned by their specialist roles and must agree with this document.

---

## 1. The core fear this document exists to prevent

The biggest risk to AgentLuice is not a coding mistake. It is **building the wrong product correctly** — good code, premium UI, working AI, and a customer problem that stays unsolved. Every rule below exists to make that outcome hard.

**Focused Phase 1 (locked):** a person brings a business idea → the AI consultant talks with them and understands the need → the output is a **structured, editable, versioned business brief** (with recommendations). That brief is the defined end-result of every consultation.

**Explicitly not Phase 1:** website builder/generation, social media automation, ads management, marketing automation, advanced research automation, payment systems. These may be future phases; they are not to be built, half-built, or hinted at with fake buttons in Phase 1.

## 2. Three layers of correctness — never mix them

A product can pass one layer and fail the product. All three are reviewed separately at every milestone gate.

| Layer | Question it answers | Who owns the verdict | Evidence required |
|---|---|---|---|
| **1. Product correctness** | Are we solving the right problem? Does the customer get real value? | Product Manager + owner | Customer interviews, pilot behaviour, brief completion/usefulness, repeat usage — not opinions |
| **2. Technical correctness** | Are architecture, AI behaviour, database, security and code right? | Software Architect + QA + Security + Independent Reviewer | Tests, security checks, AI evaluation results, code review — not agent claims |
| **3. Business correctness** | Can this run sustainably? Are AI/infrastructure costs, pricing and expansion viable? | Product Manager + owner | Cost per consultation/customer from real logs, caps enforced, pricing hypothesis vs pilot willingness-to-pay |

**Rule:** a milestone is not "done" because Layer 2 passes. If Layer 1 evidence is missing, the milestone report must say so plainly.

## 3. Roles (11 specialists) and their authority

One lead engineering agent coordinates; each responsibility below must be visibly discharged, whether by a subagent or a named pass by the lead. The reviewer must not be the author of the code under review.

| # | Role | Owns | Can block |
|---|---|---|---|
| 1 | Product Manager | PRD, target segment, validation, roadmap, acceptance criteria, milestone reports | Any feature without a validated user problem |
| 2 | Software Architect | Architecture, module boundaries, API contracts, ADRs | Significant architecture change without approval |
| 3 | UI/UX Designer | Journeys, dashboard/consultation experience, mobile, anti-generic design | Flows a non-technical owner cannot complete |
| 4 | Frontend Engineer | Public site, client dashboard, workspace/brief UI | — |
| 5 | Backend Engineer | APIs, conversation engine plumbing, brief/version logic, support queue | — |
| 6 | AI Engineer | Consultant behaviour, modular prompts, memory/context, evaluation, cost per call | Unverified AI claims, unversioned prompt changes |
| 7 | Database Engineer | Schema, migrations, RLS/ownership model, backup/restore | Schema change without migration + rollback note |
| 8 | QA Engineer | Test strategy, acceptance verification, regression, bug priority | Release with Critical/High defects open |
| 9 | Security Engineer | Auth, authorization, RLS verification, privacy, prompt-injection defence | Any cross-customer data exposure path |
| 10 | DevOps Engineer | Environments, deployment, monitoring, cost dashboards, rollback | Production change without rollback plan |
| 11 | Independent Code Reviewer | Review of every module before merge; evidence check | Merge without tests/evidence |

**Owner (product owner)** approves: PRD freeze, target segment, scope changes, significant architecture changes, AI provider/budget, merge to main, deployment, launch. The owner is not expected to judge code — reports must be in simple language with evidence (see §8).

## 4. Target customer — decision required before build locks

Phase 1 must serve **one** segment first. Serving "everyone with a business idea" is how focus dies. Candidates (owner to choose one primary; see DECISION_LOG D-OPEN-2):

- **A. First-time local business starters** (Jaipur/Tier-2, salon/café/boutique/clinic type ideas) — matches existing market research (doc 04) about local owners, but that research validated a *marketing-services* problem, **not** an idea-consultation problem.
- **B. Aspiring founders / side-hustle starters** with an idea but no structure — closest to "idea in, brief out," willingness-to-pay unknown.
- **C. Existing small owners planning expansion/new offering** — has money and context, harder consultation.

**Honest status:** doc 04 validates that Indian small businesses lack digital presence and help. It does **not** validate that anyone wants, completes, or pays for an AI consultation that produces a business brief. That is currently an **unvalidated hypothesis**, and this document treats it as such.

## 5. Customer validation plan (before and alongside build)

Validation is a gate, not a garnish. Coding the full platform before any of this repeats the exact failure the owner named.

### 5.1 Before build locks (Gate V0 — required)
- **15 problem interviews** with people in the chosen segment who recently started or seriously considered starting a business. Ask about past behaviour (what they did, who they asked, what they paid, where they got stuck), not "would you use an AI consultant?"
- **Concierge test:** run the consultation manually (human + AI behind the curtain) for **5 real ideas**, deliver the structured brief, and observe: Do they finish? Do they correct/edit the brief? Do they act on a recommendation? Would they pay, and how much?
- **Kill/adjust criteria agreed in advance**, e.g.: if fewer than 3 of 5 complete the consultation or none would pay anything, direction is re-examined before platform build — not after.

### 5.2 During build (pilot)
- **5–10 pilot users** on the real product, observed (with consent). Measure the metrics in §5.3 weekly.
- Every pilot complaint is classified: product (wrong problem/output), technical (bug/AI behaviour), business (price/cost). Fixes go to the right layer.

### 5.3 Success metrics (Phase 1)
- **Activation:** % of signups who start a consultation; % who reach a first brief.
- **Completion:** % of consultations reaching brief; median time/messages to brief; abandonment point (which question kills it).
- **Value:** % of briefs edited by the user (editing = caring); % of recommendations accepted; % returning within 14 days with a second idea or revision.
- **Trust:** corrections the user makes to AI facts; complaints about invented claims (target: zero invented market numbers).
- **Business:** AI cost per completed brief and per active customer; support escalations per 10 consultations.
- **Willingness-to-pay:** pilot conversion to any paid amount — the only honest pricing signal.

### 5.4 What validation is not
Friends saying "nice idea," demo applause, signups without completion, or the team's own usage. None of these pass Gate V0.

## 6. PRD freeze and roadmap discipline

- **No PRD, no coding.** The PRD for Phase 1 must state: target segment, the one core journey (idea → consultation → brief → recommendations), module list from doc 11, explicit out-of-scope list, acceptance criteria per module, and the metrics in §5.3.
- **Freeze:** once the owner approves the PRD, it is versioned (PRD v1.0). Changes go through `CHANGE_CONTROL.md` — never by chat drift or agent initiative.
- **Roadmap order is dependency-based, one module at a time** (doc 12 sequence): foundation cleanup → auth → workspaces → consultant conversation + memory → brief + versions → recommendations → admin → usage/cost → prompt/model config → support escalation → security/testing hardening. Parallel work only on non-overlapping files with frozen contracts.
- **Consultation end-result is defined:** every consultation aims at a brief with fixed sections (idea, customer, problem, offer, market, revenue, risks, next steps), each fact labelled **Verified / Inferred / Unknown**. A consultation that cannot reach a brief must still save progress and say what is missing.
- **Save/resume is a requirement, not a feature:** abandoning mid-conversation must lose nothing; returning users resume where they left, and the AI must not re-ask known information.

## 7. Non-negotiable rules

1. **No blind coding** — no development without approved requirements.
2. **No scope creep** — no Phase 1 feature without approval (see CHANGE_CONTROL).
3. **No fake functionality** — demo/fallback behaviour is labelled; a button that does nothing real does not ship.
4. **No unverified AI claims** — the AI does not invent market sizes, prices, or facts; uncertainty is stated, evidence labels are shown.
5. **No insecure shortcuts** — authentication, authorization and row-level ownership (RLS or equivalent enforced in the data layer) are mandatory; frontend-only security is not security.
6. **No untested completion** — a coding agent's claim is not evidence. Completion requires tests run, results shown, failures stated.
7. **No silent changes** — architecture, scope, prompt and model changes are documented and versioned.
8. **No uncontrolled spending** — AI usage and infrastructure cost are logged per customer/consultation, capped, and visible in admin.
9. **No production experiments** — production changes need approval and a rollback plan.
10. **No premature launch** — Critical bugs and security issues block launch, whatever the date pressure.

## 8. Milestone reporting format (every milestone, simple language)

Each report must contain, in this order:
- **Planned** — what this milestone was supposed to do.
- **Implemented** — what actually got built, files/modules changed.
- **Tested** — which tests/checks were run, with evidence.
- **Passed / Failed** — plainly, including failures and known limitations.
- **Layer check** — product / technical / business correctness status (§2), each with its evidence or "no evidence yet."
- **Remains** — what is incomplete or deferred.
- **Decisions needing approval** — with options and a recommendation, in words a non-programmer can judge.

UI screenshots alone never constitute approval evidence; backend, security and AI behaviour results accompany them.

## 9. Bug and risk handling

- Bug priority: **Critical** (data exposure, data loss, money/cost runaway, consultation impossible) → stop and fix; **High** (core journey broken for some users); **Medium** (workaround exists); **Low** (cosmetic). Critical/High block merge and launch.
- Risks live in the risk register (separate governance doc) with probability, impact, prevention, detection, recovery, owner and status. Product-direction risk ("wrong product") stays on the register until Gate V0 + pilot metrics retire it.
- Duplicate profiles, abandoned consultations and changed requirements are treated as designed-for cases (identity handling, save/resume, change control), not surprises.
