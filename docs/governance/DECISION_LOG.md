# AgentLuice — Decision Log

**Rule:** every significant decision is recorded here with date, rationale and status. A decision not in this log did not happen. Reversing a decision creates a new entry that supersedes the old one — old entries are never silently edited away.
**Status values:** `Decided` (in force) · `Superseded` (replaced, see newer entry) · `Open` (awaiting owner decision) · `Proposed` (team recommendation, not yet approved).

---

## Decided

### D-001 — Earlier product direction (PDF-based marketing platform)
- **Date:** 18 Dec 2026 (morning) · **Status:** Superseded by D-006
- **Decision:** Phase 1 = marketing site, Website/WhatsApp/Social/Ads plans and bundles, AI website builder, templates, domains, checkout, client/admin dashboards, per the AgentLuice strategy PDF.
- **Rationale:** owner confirmed the PDF as Phase 1 and asked for complete working delivery that day.
- **Outcome:** built and tested in test mode (bundle checkout, builder, dashboards; 29/29 flow tests, 18/18 smoke tests). Preserved in git history and zip; not deleted.

### D-002 — Plan/bundle pricing assumptions for the earlier product
- **Date:** 18 Dec 2026 · **Status:** Superseded by D-006 (pricing for the AI platform is D-OPEN-4)
- **Decision:** Website ₹999/mo, WhatsApp ₹1,499 + message pass-through, Social ₹4,999/8 posts, Ads ₹5,999; bundles ₹1,999 / ₹6,999 / ₹11,999; yearly 10×/11×; GST-inclusive display.
- **Rationale:** PDF had no prices; research (doc 04) and unit-economics audit (doc 05) showed Ads ₹3,999 and Social 12-posts lose money.

### D-003 — Plan first, then code (process correction)
- **Date:** 18 Dec 2026 · **Status:** Decided (still in force)
- **Decision:** no rushed coding; full plan, audit and research first, team assembled, owner approval before building.
- **Rationale:** owner correction after coding was started too early. Produced docs 01–10 and the master plan (doc 09).

### D-004 — GitHub home for the code
- **Date:** 18 Dec 2026 · **Status:** Decided
- **Decision:** repository `agentluice` (private) under GitHub account **somilsharma700-hash** (somilsharma700@gmail.com); Muse connector linked to that account; code pushed to `main` (snapshot commit `6678b10`).
- **Rationale:** owner directed all setup onto the Somil account; a second account (deekshantsharma2004-wq) also exists and is not the project home.
- **Note:** snapshot pushes do not carry local git history; local repo remains the history source until a full git remote push is possible.

### D-005 — Owner delegates day-to-day decisions
- **Date:** 18 Dec 2026 · **Status:** Decided, bounded by D-006
- **Decision:** owner said they cannot judge technical approvals and asked Muse to decide and start, with a full team and proper resources.
- **Boundary:** delegation covers execution choices; it does not waive the approval gates in the engineering instructions (scope, significant architecture, merge, deploy) — those are presented in simple language for a yes/no.

### D-006 — Phase 1 redefined: AI idea & business intelligence platform
- **Date:** 18 Dec 2026 (owner Engineering Operating Instructions, doc 11) · **Status:** Decided — supersedes D-001/D-002
- **Decision:** Phase 1 = public entry site, auth/user management, client dashboard, multiple idea workspaces, AI consultant + conversation engine, context/memory, structured editable versioned business briefs, AI recommendations, admin dashboard, AI usage/cost monitoring, prompt/model configuration, human support escalation, audit logs, security/testing.
- **Explicitly out:** website builder/generation, social/ads/marketing automation, advanced research automation, payment systems.
- **Rationale:** focused product — idea in, consultation, structured brief out. Building the earlier bundle/builder product correctly would still risk solving the wrong problem.
- **Consequence:** earlier surfaces are removed/hidden on a feature branch; reusable foundation (auth, roles, ownership pattern, audit log, design system) carries over. Implementation plan: doc 12. Governance: `PROJECT_GOVERNANCE.md`.

### D-007 — Engineering operating rules
- **Date:** 18 Dec 2026 · **Status:** Decided
- **Decision:** 11 specialist responsibilities; understand before implementing; never invent requirements; strict Phase 1 scope; customer/admin/system permission separation; simple maintainable architecture; never claim untested features work; never present fake data as production; document decisions; maintain migrations/API contracts; test every important change; report failures honestly; feature branches; small modules; approval for significant architecture changes, merging and deploying.
- **Source:** doc 11, restated as non-negotiables in PROJECT_GOVERNANCE §7.

### D-008 — AI honesty rules
- **Date:** 18 Dec 2026 · **Status:** Decided
- **Decision:** the AI must distinguish imagination from reality. No invented market sizes, prices or facts. Brief facts carry **Verified / Inferred / Unknown** labels; recommendations require a confidence/information-sufficiency check; uncertainty and corrections are handled openly; prompts are modular, versioned, and regression-tested before production use.
- **Rationale:** owner Devil's-Advocate review — a confident wrong number (e.g. "₹50 lakh market opportunity" without evidence) destroys trust and can cause real customer loss.

### D-009 — Admin access is purpose-based, not unlimited
- **Date:** 18 Dec 2026 · **Status:** Decided
- **Decision:** admin does not get unlimited silent access to private customer conversations. Access is role-based, purpose-based and audit-logged; conversation monitoring exists with privacy controls.
- **Rationale:** admin panel is the control center, but trust and privacy are product features.

### D-010 — Cost tracking from day one, billing later
- **Date:** 18 Dec 2026 · **Status:** Decided
- **Decision:** Phase 1 has no full payment system, but every AI call is logged (model, tokens, estimated cost, latency, user, workspace) with per-customer and per-consultation totals, caps and failure/retry control in admin. Architecture stays billing-ready.
- **Rationale:** an untracked AI product can become a loss-making machine before anyone notices.

---

## Open — owner decision required

### D-OPEN-1 — Product name: AgentLuice vs Louis Agent
- **Status:** Open · **Needed before:** public entry site, domain purchase, any printed/branded material.
- **Context:** PDF and engineering instructions say **AgentLuice**; owner earlier said the name is **Louis Agent**; repo is `agentluice`; earlier product surfaces say Louis Agent.
- **Recommendation:** lock **AgentLuice** to match the governing instructions and repo, unless owner confirms Louis Agent as the brand — then rename everywhere in one change-controlled sweep, including domain/subdomain pattern.

### D-OPEN-2 — Target customer segment (primary)
- **Status:** Open · **Needed before:** PRD freeze and Gate V0 interviews (PROJECT_GOVERNANCE §4–5).
- **Options:** A) first-time local business starters (Jaipur/Tier-2) · B) aspiring founders/side-hustle starters · C) existing owners planning expansion.
- **Recommendation:** pick one; run 15 interviews + 5 concierge consultations in that segment before platform build locks. Doc 04 research supports local-owner pain generally but does **not** validate this product for any segment yet.

### D-OPEN-3 — AI provider and monthly budget cap
- **Status:** Open · **Needed before:** consultant module can be real (until then, clearly labelled deterministic fallback for local testing only).
- **Decision includes:** provider, model tier per task (cheap model for routine turns, stronger for brief generation), monthly spend cap, per-user caps, fallback behaviour when the API is down.
- **Recommendation:** start with one provider behind an adapter (never hardcoded), hard monthly cap, cost logging from the first call (D-010).

### D-OPEN-4 — Pricing / billing readiness
- **Status:** Open · **Needed before:** pilot ends / any public launch.
- **Context:** payments are out of Phase 1 scope, but pricing hypothesis and billing-ready architecture (usage metering, plan limits, invoice data) must be designed now so Phase 2 does not require a rebuild.
- **Recommendation:** decide after concierge/pilot willingness-to-pay evidence; do not publish prices before that evidence exists.

### D-OPEN-5 — Row Level Security approach
- **Status:** Open (technical, architect + security to propose, owner to approve) · **Needed before:** schema freeze.
- **Context:** owner requires proper RLS on every customer-owned table. Current foundation is Prisma + SQLite locally with a Postgres-ready schema; true Postgres RLS requires Postgres (e.g. Neon) as the system of record.
- **Options:** (a) move to Postgres now and implement database-level RLS policies, application checks as second layer; (b) stay on SQLite for local dev with enforced application-level ownership scoping + authorization tests, and implement RLS at the Postgres switch — with the risk that the switch is deferred and forgotten.
- **Recommendation:** (a) if a Neon/Postgres account can be created now; otherwise (b) only with a dated, tracked migration task and IDOR test suite as a merge gate. Either way, cross-customer access tests are mandatory before launch.

### D-OPEN-6 — Approve implementation plan (doc 12) and removal of out-of-scope surfaces
- **Status:** Open · **Needed before:** coding the new Phase 1.
- **Context:** plan presented 18 Dec 2026; owner then raised the wrong-product risk review, which strengthens the case for Gate V0 validation before full build. Approving the plan and approving immediate full build are two different decisions.
