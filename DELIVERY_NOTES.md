# Louis Agent Phase 1 — Delivery Notes & Evidence

Product name: **Louis Agent**. `agentluice` is only the repository/Vercel slug.

Date: 2026-12-18. Branch: `phase1-ai-platform-build` (from governance-risk-audit).

## Evidence table
| Item | Status |
|---|---|
| Planned | docs/12 modules 1-11, governance acceptance criteria |
| Built | Public entry, auth hardening, workspaces, AI consultant+memory, brief versioned/export, recommendations gate, admin usage/config/support/audit, purpose-based content access |
| Retired | Builder/checkout/pricing/templates/domains routes deleted (git history me surakshit) |
| tsc | PASS (`npx tsc --noEmit`) |
| Build | PASS (`npm run build`, 17 routes) |
| Smoke | 6/6 PASS |
| Flow+security | **35/35 PASS** (scripts/flow-test.mjs, real HTTP server actions) |
| Preview /tmp DB | PASS (fresh /tmp copy, home 200, smoke 6/6 on :3101) |
| Browser visual | Server verified via HTTP; owner visual check pending preview link |

## Flow test coverage (35)
Home honesty, old routes gone, unauth redirect, signup, workspace create,
consultant next-question, memory labels/persistence, sufficiency, duplicate
idempotency, prompt-injection refusal, brief generate/edit/restore/export,
recommendations+accept, support ticket, cross-user IDOR (workspace+export),
client blocked from admin, recommendation sufficiency gate, password reset,
login rate-limit, admin login/usage, purpose-based content access, prompt
config save, daily cap block, config rollback, admin support reply, audit log.

## Bugs found by tests and fixed
1. Workspace creation par location fact extract nahi hota tha.
2. "25-35 saal" se galat timeline fact banta tha.
3. Prompt-injection text memory fact ban jata tha — ab extract nahi hota.

## Security
Server-side authz har action me, ownership-scoped queries, admin alag,
no self-register admin, rate limits, hashed session/reset tokens, admin
session 12h, security headers, audit sensitive actions, secrets server-only.
**Limitation: SQLite me RLS nahi — asli customer data No-Go jab tak
PostgreSQL + RLS test ke saath na lage (docs/14).**

## Cost
Har AI call AiCallLog me (model, prompt version, tokens, andaaz kharcha,
latency, status). Daily caps per user/workspace admin se set hote hain.
Fallback kharcha ₹0. Asli AI par kharcha andaaz hai, provider bill se
milana launch se pehle zaroori.

## Known limitations / incomplete
- Asli AI key nahi hai — labelled fallback; consultant ki asli quality
  key judne par hi parakhi jayegi.
- Email service nahi — reset link dev/preview me screen par (labelled).
- Customer validation (segment, interviews, concierge) abhi baki — audit
  ke hisaab se launch No-Go, foundation Go.
- Privacy/Terms draft hain, legal review baki.
- Preview data reset ho sakta hai; Postgres launch ke liye chahiye.

## Decisions needed from owner
1. Pehla customer segment. 2. AI provider + monthly budget cap.
3. Naam final: Louis Agent (repository/Vercel slug agentluice hi rahega).
