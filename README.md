# Louis Agent — AI Idea & Business Intelligence Platform (Phase 1)

**Turn a business idea or growth plan into a clear, decision-ready brief.**

Louis Agent is a consultant conversation, kept in memory, for anyone starting
a business or growing an existing one. It asks structured questions one at a
time, records what is known, and produces an editable, versioned Business
Brief. Recorded facts are labelled honestly:

- **Stated by you** — you said it; it has not been externally verified.
- **Inferred** — a reasoned guess, not yet checked.
- **Unknown** — nobody knows yet; shown with a next test, never an invented number.

Recommendations stay gated until enough core information is recorded with
usable detail, and each one carries its reason, evidence label, and a next
test with a pass signal. Accepted recommendations become tracked next tests.

Phase 1 does **not** include a website builder, marketing automation, or
payments. Pricing has not been decided; Phase 1 takes no payment.

> Naming note: the product is **Louis Agent**. The repository and Vercel
> project slug remain `agentluice` for now.

## Stack

- Next.js 16 (App Router, server actions) + React 19 + TypeScript
- Prisma 7 + SQLite (local/preview only — see honest limits below)
- Tailwind CSS 4, lucide-react icons
- Optional OpenAI-compatible AI provider; without a key, a clearly labelled
  deterministic fallback runs (test mode). Briefs and recommendations are
  structured templates built from recorded facts, and the UI discloses that.

## Run locally

```bash
npm install
npm run db:setup     # create SQLite dev.db + seed
npm run build
PORT=3100 npm run start
# http://localhost:3100
```

For local password-reset testing only, start with
`ALLOW_DEV_RESET_LINK=1 PORT=3100 npm run start` — the reset link is then
shown on screen. This is **impossible on a Vercel deployment** (the code
refuses when `VERCEL`/`VERCEL_ENV` are set) and must never be enabled on any
deployed site.

## Accounts and seeding

- **Demo user (labelled demo, demo data only):**
  `demo@louisagent.in` / `Demo@12345`, with one demo workspace.
- **Admin:** there is no default or published admin password. The seed takes
  the admin password from `ADMIN_SEED_PASSWORD` (minimum 12 characters), or
  generates a strong random password and writes it **only** to a credentials
  file outside the repository
  (`../your_files/louis-agent-admin-credentials.txt` by default; override with
  `ADMIN_CREDENTIALS_FILE`). Re-running the seed rotates the admin password.
  The admin email defaults to `admin@louisagent.in`; override with
  `ADMIN_SEED_EMAIL`.

Admin viewing of workspace content requires a short-lived (15-minute),
purpose-bound access grant; the purpose and access are written to the audit
log before any content opens, and the purpose never travels in a URL.

## Environment variables

No secrets belong in this repository. Set values in `.env` locally or in the
hosting provider's environment settings.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | SQLite URL. Local default `file:./dev.db`. Preview: `file:/tmp/agentluice.db` (seeded template copied to `/tmp`). |
| `AI_API_KEY` | Optional. Enables the live AI provider. Without it, labelled test-mode fallback runs. |
| `AI_PROVIDER_URL` | Optional OpenAI-compatible base URL (default `https://api.openai.com/v1`). |
| `AI_MODEL` | Optional model name when the admin config model is the fallback placeholder. |
| `ADMIN_SEED_EMAIL` | Optional admin email for seeding. |
| `ADMIN_SEED_PASSWORD` | Optional admin password for seeding (min. 12 chars). If unset, a random one is generated into the credentials file outside the repo. |
| `ADMIN_CREDENTIALS_FILE` | Optional path for the generated admin credentials file. |
| `ALLOW_DEV_RESET_LINK` | Local testing only (`1` shows the reset link on screen). Refused on Vercel; never set on a deployed site. |

Prompt, model, and daily AI caps are managed in the admin panel
(`/admin/config`), versioned, audited, and reversible via rollback. Daily
caps are enforced on every AI path, including the workspace-creation
greeting, brief generation, and recommendation generation.

## Architecture

- `src/app/` — routes: public home, auth, dashboard, workspace
  (consultant chat, memory, brief, recommendations/next tests, support,
  feedback), brief print view and Markdown export, admin panel.
- `src/lib/actions.ts` — all server actions (auth, workspaces, chat, brief,
  recommendations, support, feedback, admin). Ownership is checked on every
  workspace access.
- `src/lib/consultant.ts` — deterministic consultant: slots, fact extraction,
  meaningful-content sufficiency gate, evidence labels, brief and
  recommendation templates derived from recorded facts and unknowns.
- `src/lib/ai.ts` — provider adapter, labelled fallback, AI call logging,
  daily caps, cost-estimate assumption.
- `src/lib/auth.ts` — server-side sessions (hashed tokens), password
  hashing, rate limits, admin grant constants.
- `src/lib/admin-metrics.ts` — operator activity counts and estimated cost,
  computed from records; cost figures are labelled estimates with the rate
  assumption shown in the admin UI.
- `prisma/schema.prisma` — data model. `prisma/preview-seed.db` is a seeded
  template (demo data only, generated admin password) copied to `/tmp` on
  preview deployments. Regenerate it with `npm run db:preview-seed`, which
  builds a fresh database from the seed only — it never copies your local
  development database.

## Tests

```bash
npx tsc --noEmit
npm run build
PORT=3100 ALLOW_DEV_RESET_LINK=1 npm run start   # in another terminal
BASE_URL=http://localhost:3100 npm run test:smoke
BASE_URL=http://localhost:3100 npm run test:flow
```

The flow suite drives real HTTP and server actions: auth, cross-user
isolation, memory labels, junk-fact gate, brief version/edit/restore/export,
recommendations and next-test status, support, feedback, print view,
password reset, login rate limit, admin metrics, purpose-grant access
(including a direct-URL bypass regression check), prompt config
save/rollback, daily caps, and audit search. It reads the admin password
from `FLOW_ADMIN_PASSWORD` or the seed credentials file outside the repo —
never from code.

## Documentation index

- `docs/11-engineering-operating-instructions.md` — operating instructions
- `docs/12-ai-platform-implementation-plan.md` — Phase 1 plan
- `docs/14-pre-development-risk-direction-audit.md` — Go/No-Go audit
- `docs/15-domain-deconstruction-mapping.md` — domain mapping
- `docs/16-competitor-design-benchmark.md` — competitor benchmark
- `docs/17-github-references.md` — reference implementations
- `docs/18-qa-checker-report.md` — independent QA report
- `docs/19-security-checker-report.md` — independent security report
- `docs/20-devils-advocate.md` — devil's advocate / product checker
- `docs/governance/` — risk register and policies
- `DELIVERY_NOTES.md` — delivery evidence

## Honest limits

- **Preview data may reset** on redeploy or cold start (SQLite in `/tmp`).
  Do not store the only copy of anything important in a preview.
- **No real customer data yet.** SQLite has no Row Level Security; isolation
  is enforced in application code. PostgreSQL + RLS, durable storage, and
  backups are required before onboarding real customers.
- **No email provider yet**, so password reset links cannot be emailed; the
  on-screen link exists for local testing only.
- **No live AI is connected by default.** Test mode is labelled on the home
  page, signup, dashboard, workspace, brief, export, and recommendations.
- **No payments, no pricing decided**, no self-serve account deletion yet
  (request via support), and the Privacy/Terms pages are drafts pending
  legal review.
