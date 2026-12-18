# AgentLuice — Change Control

**Purpose:** requirements will change — that is normal. Uncontrolled change is what kills products: features changing daily, scope creep by chat, silent architecture drift, a prompt tweak that breaks production behaviour. This document is the only door changes walk through.
**Governing sources:** `docs/11-engineering-operating-instructions.md`, `PROJECT_GOVERNANCE.md`, `DECISION_LOG.md`.

---

## 1. What counts as a change

Any of these, however small they sound in conversation:
- Adding, removing or materially altering a Phase 1 feature or module.
- Changing the target customer, core journey, consultation end-result (brief structure), or success metrics.
- Significant architecture change: database/engine switch, auth model, AI provider/model, permission model, hosting, new third-party service.
- Prompt or model configuration change that alters consultant behaviour in production.
- Pricing, usage limits, caps, or anything affecting customer cost or our AI spend.
- Removing/hiding existing surfaces, renaming the product, changing legal/privacy behaviour.

Bug fixes that restore already-approved behaviour are **not** changes — they follow the bug process (§7). If a "fix" changes intended behaviour, it is a change.

## 2. The change request (CR) process

1. **Raise it in writing.** One CR entry (template §8) stating: what, why, which validated user problem or evidence supports it, what it displaces (time/scope), cost impact, risk.
2. **Classify it** (§3). Classification decides who approves.
3. **Impact check** by affected roles: product (does it serve the segment/metrics?), architecture, AI behaviour, security/privacy, cost, tests/docs to update.
4. **Approve or reject** at the required level. Silence is not approval. A chat message like "ok go on" approves only what was explicitly presented.
5. **Record it** in `DECISION_LOG.md` (new entry; supersede old ones, never rewrite history) and bump the PRD version if requirements changed (§6).
6. **Implement on a feature branch**, small focused commits, tests updated, docs updated in the same change — documentation is never "later."
7. **Verify** against acceptance criteria + regression suite; independent reviewer checks evidence.
8. **Merge/deploy only with approval** at the required level, with rollback plan for production.

No step may be skipped because the change is "small" or the day is ending. Small unrecorded changes are exactly how direction drifts.

## 3. Change classes and approval authority

| Class | Examples | Approves | Notes |
|---|---|---|---|
| **C1 — Direction/scope** | New feature, removing a module, new segment, brief structure change, bringing builder/ads/payments into Phase 1 | **Owner** | Requires evidence (validation/pilot) or explicit owner override recorded as such |
| **C2 — Architecture** | DB engine/RLS approach, auth model, AI provider, hosting, permission model | **Owner**, on architect + security recommendation | ADR required (§5); migration + rollback plan mandatory |
| **C3 — AI behaviour** | System-prompt changes, model swap, temperature/limits, memory policy | AI Engineer + Product Manager; owner informed; owner approves if customer-visible behaviour materially changes | Prompt versioning + regression tests (§6) before production |
| **C4 — Cost/pricing** | Usage caps, model tier per task, pricing, free-tier limits | **Owner** | Must show cost-per-consultation impact from logs |
| **C5 — Implementation detail** | Internal refactor with no behaviour/scope/cost change, library patch updates | Lead + Independent Reviewer | Still recorded in commit/PR; tests must pass |
| **C6 — Emergency** | Security hole, data exposure, cost runaway, production down | Lead may act immediately to stop harm; owner informed same day; retrospective CR within 24h | Emergency power stops harm; it does not add features |

## 4. Scope-creep control (Phase 1)

- The Phase 1 scope list in doc 11 / PROJECT_GOVERNANCE §1 is the fence. Anything outside it — website builder, social/ads automation, payments, research automation — enters only via a C1 change with owner approval, and the default answer during Phase 1 is **"later phase, recorded in the roadmap."**
- "Future-ready architecture, not future features": extensibility is allowed; building the future feature is not.
- Every feature request must name the validated user problem it serves. "Competitor has it" and "AI can do it easily" are not validation.
- One module at a time, dependency order (doc 12). Starting a new module while the previous one lacks acceptance evidence requires a C1/C5 decision recorded with reasons.
- Fake buttons/placeholder screens for unbuilt features are prohibited — they are scope creep wearing a UI costume.

## 5. Architecture change approval

- Significant architecture decisions get an **ADR** (Architecture Decision Record): context, options considered, decision, consequences, rollback. Stored with the docs and referenced from DECISION_LOG.
- Database schema changes require: migration file, backfill/rollback note, RLS/ownership impact check, and authorization tests updated. No manual production database edits by an agent without explicit owner approval.
- AI provider must stay behind an adapter interface; hardcoding a provider into business logic is an architecture violation, not a shortcut.
- API contracts are versioned/documented; breaking changes need a C2 decision and a migration path for existing clients/data.

## 6. Versioning: requirements, prompts, models

- **PRD:** versioned (v1.0 at freeze). Every approved C1 change bumps the version and adds a changelog entry: what changed, why, CR reference.
- **Prompts:** every production prompt has a version ID; changes create a new version, never edit in place. Each version records author, date, reason, and evaluation result. Rollback = repoint to previous version (admin-configurable, audit-logged).
- **Prompt regression tests:** a fixed set of consultation scenarios (including trap cases: user asks for invented market numbers, contradictory facts, prompt-injection attempts, off-topic requests) must pass before a new prompt/model version reaches production. Behaviour changes without test evidence do not ship.
- **Models:** model name/version is configuration, logged on every AI call. A model swap is a C3 change with cost + quality evaluation on the same scenario set.
- **Briefs:** user-facing brief versions are product data (editable, restorable) and are never overwritten by system changes; template/section changes apply to new briefs unless a migration is approved.

## 7. Bugs vs changes

- Priority: Critical / High / Medium / Low (PROJECT_GOVERNANCE §9). Critical/High block merge and launch.
- A bug fix restores approved behaviour and needs: reproduction, fix, regression test, reviewer check. It does not need a CR.
- If fixing reveals the approved behaviour itself is wrong, stop: raise a CR. Do not quietly redefine the product inside a bug fix.
- Regression suite runs on every merge; a previously passing acceptance test failing is a release blocker, not a note.

## 8. Change request template

```text
CR ID: CR-YYYY-NNN
Date / Raised by:
Class: C1 / C2 / C3 / C4 / C5 / C6
What is proposed:
Why (validated user problem / evidence):
What it displaces (scope, time, other work):
Impact: product / architecture / AI behaviour / security-privacy / cost / tests-docs
Risks if done / risks if not done:
Acceptance criteria for this change:
Approver + decision + date:
DECISION_LOG entry:
PRD/prompt version bump:
Rollback plan (if production-facing):
```

## 9. What happens when rules are bypassed

Work done outside this process — unapproved feature, silent architecture change, unversioned prompt in production, untested "complete" claim — is treated as **not done**: it is reverted or brought through the process with evidence before merge/launch, and the incident is recorded. This applies to the lead agent and every subagent equally. A coding agent's claim is not evidence; tests and review are.
