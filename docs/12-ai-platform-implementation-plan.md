# AgentLuice AI Platform — Phase 1 Implementation Plan

Status: **Presented for owner approval. No coding on this scope until approved.**
Governing document: docs/11-engineering-operating-instructions.md (18 Dec 2026).

## Honest conflict note
The repository currently contains the earlier PDF-based product (marketing site, bundle/plan checkout, website builder, client/admin dashboards), built and tested before these instructions arrived. The new Phase 1 scope is a different core product: an AI idea/business intelligence platform. Website builder, marketing automation and payments are explicitly OUT of the new Phase 1.

Reusable from existing code: Next.js/TypeScript/Tailwind foundation, custom session auth, role guards (CLIENT/ADMIN), IDOR-safe ownership pattern, audit log, admin shell, design system, test scripts pattern, git history.
Not part of new Phase 1 (to be removed/hidden behind no route, kept in git history on the old branch): bundle/plan checkout, payments, template store, website builder, generated sites, domains, delivery tasks.

## Proposed architecture (simple, maintainable)
- One Next.js App Router + TypeScript app (existing foundation), Tailwind, Zod, Lucide.
- Prisma + PostgreSQL-ready schema (SQLite local dev until Neon account exists; documented switch).
- AI provider adapter: one interface, provider/model/prompt version configurable from admin; every AI call logged (model, tokens, cost estimate, latency, workspace, user). No AI key = clearly labelled deterministic fallback for local testing only, never presented as real AI.
- Permissions: CUSTOMER (own workspaces only), ADMIN (operations, config, usage, support), SYSTEM (background jobs). Every query scoped by owner; admin access audited.
- Feature branches per module, small commits, tests per module, independent review before merge.

## Modules in order
1. **Foundation cleanup**: remove/hide out-of-scope routes, rename product surfaces to AgentLuice AI platform, public entry website (what it is, who for, sign in/up; no fake claims).
2. **Auth & user management**: existing auth hardened; profile, password change, session list/revoke, admin user list/disable.
3. **Idea workspaces**: create/rename/archive multiple workspaces per user; workspace home with status and next step.
4. **AI consultant conversation**: chat per workspace, streaming or request/response, conversation history, context/memory summary per workspace (editable facts the AI must respect), prompt+model config from admin.
5. **Structured business brief**: generate from conversation into fixed sections (idea, customer, problem, offer, market, revenue, risks, next steps); editable; every save = new version; version history + restore; export markdown.
6. **AI recommendations**: generated from brief, each with reason and priority; accept/dismiss; stored with brief version reference.
7. **Admin operating dashboard**: users, workspaces, conversations, briefs, support queue, audit logs.
8. **AI usage & cost monitoring**: per user/workspace/model tokens + estimated cost, daily totals, caps/alerts in admin.
9. **Prompt & model configuration**: admin-editable system prompt versions, model selection, temperature/limits; changes audited; rollback.
10. **Human support escalation**: user requests human help from workspace; admin queue with context snapshot; status + reply.
11. **Security & testing**: authorization tests (IDOR), rate limits, input validation, audit coverage, smoke + flow tests, browser verification, independent code review.

## Acceptance criteria (Phase 1 done means)
- A new user can sign up, create two idea workspaces, and cannot see another user's workspace/conversation/brief by any URL or API.
- In a workspace, user chats with the AI consultant; context/memory facts persist across sessions and are visible/editable.
- User generates a structured brief, edits it, sees version history, restores an older version, exports it.
- Recommendations are generated from the brief with reasons; accept/dismiss persists.
- Admin sees users/workspaces/usage cost, changes prompt/model config (audited), handles a support escalation end to end.
- Every AI call is logged with model/tokens/cost; admin totals match the log.
- Tests: build passes, automated flow test covers signup→workspace→chat→brief→version→recommendation→support→admin; security tests for cross-user access pass; browser check on desktop + mobile widths.
- No fake data presented as real; demo/seed data labelled; AI fallback labelled when no key configured.

## Dependencies & risks
- Real AI needs an AI provider account/key and budget (owner decision: provider + monthly cap). Without it, only labelled fallback.
- Prompt quality decides product quality; needs owner review of consultant behaviour on real ideas.
- Cost control: per-user caps needed before public launch.
- Existing out-of-scope code removal must not break auth/admin foundations; done on feature branch, old product preserved in git history/zip.
- GitHub: account signed in as somilsharma700-hash; Muse connector still needs the connect step before push.

## Decisions requiring owner approval
1. Approve this plan and the removal/hiding of builder/bundle/payment surfaces from Phase 1.
2. AI provider choice and monthly budget cap (or start with labelled fallback).
3. Name on product surfaces: AgentLuice (per these instructions) vs Louis Agent (earlier decision).
