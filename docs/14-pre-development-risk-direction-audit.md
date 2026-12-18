# AgentLuice — Pre-Development Risk & Direction Audit

Date: 2026-12-18. Prepared before any AI-platform coding, per owner instruction:
the biggest risk is building the wrong product correctly.

Sources: docs/11 (operating instructions), docs/12 (implementation plan),
docs/governance/* (10 documents), owner's devil's-advocate risk note.

## Verdict: CONDITIONAL GO

- **GO** — foundation that is valuable under any direction: auth hardening,
  idea-workspace model, memory/brief data model, AI adapter with call/cost
  logging, admin shell, AI eval set. Governance controls are acceptance
  criteria, not paperwork.
- **NO-GO** — full consultation build-out and any public launch until:
  1. Beachhead customer segment chosen + initial validation evidence
     (15 problem interviews, 5 concierge consultations, kill criteria set).
  2. AI provider + monthly budget + per-user/per-consultation caps decided.
  3. Prompt/eval regression gate actually running.
  4. Builder/marketing automation/payments confirmed out of Phase 1.
- **NO-GO for real customer data** until PostgreSQL + real RLS (Prisma
  `where: ownerId` is app scoping, not RLS; SQLite has no RLS), admin
  purpose-based access + MFA, versioned migrations + tested restore drill,
  and AI-provider privacy terms (no training on customer content) pass
  their test gates with evidence.

## Scores (10 = ready)

| Area | Score | Why |
|---|---|---|
| Product direction | 4 | Focused Phase 1 defined, but customer problem unvalidated; doc-04 research validates old product, not AI consultation/brief demand |
| Customer validation | 2 | No segment chosen, no interviews, no willingness-to-pay evidence |
| AI design | 7 | Modular prompts, evidence labels, sufficiency gates, eval plan designed; unproven until eval set runs |
| Architecture | 6 | Sound Next.js/auth foundation; schema still models old product; no migrations history |
| Security & privacy | 5 | Policies written; RLS/admin/MFA/reset not implemented; demo accounts exist |
| Cost & business | 3 | Cost tracking designed; no provider, budget, caps or pricing decided |
| Delivery workflow | 8 | Governance, quality gates, evidence template, change control in place; GitHub repo live |
| Launch readiness | 2 | Correctly far: no product yet, legal entity/notice pending |

## Top risks (from RISK_REGISTER.md, 40 risks)

1. PRD-01/02, LATE-01 (Critical, Open) — polished ChatGPT wrapper for an
   unvalidated customer; no beachhead segment.
2. AI-01 (Critical) — AI inventing facts (e.g. ₹50 lakh Jaipur market claim
   without evidence). Mitigated by design, unproven until evals run.
3. AI-05 (Critical) — recommendations without sufficient information.
4. FIN-01 (Critical, Open) — cost per consultation above any viable price.
5. ARC-02 / SEC-01 (Critical) — cross-customer data exposure.

## Non-negotiable rules adopted

No blind coding; no scope creep; no fake functionality; no unverified AI
claims (Verified/Inferred/Unknown); no insecure shortcuts; no untested
completion (agent claim is not evidence); no silent changes; no uncontrolled
spending; no production experiments; no premature launch.

## Next checkpoint

Owner decisions: (a) target segment, (b) AI provider + budget cap or labelled
fallback, (c) name AgentLuice vs Louis Agent, (d) approve conditional-Go
foundation build while validation runs. Then PRD freeze v1.0 before
consultation modules.
