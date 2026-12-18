# AgentLuice — AI Idea & Business Intelligence Platform (Phase 1)

Apna business idea lao, AI consultant se baat karo, structured editable
Business Brief banao. AI bina saboot ke number nahi deta — har baat
**Verified / Inferred / Unknown** label ke saath.

Phase 1 me NAHI hai: website builder, marketing automation, payments.

## Chalao (local)
```bash
npm install
npm run db:setup     # SQLite dev.db + seed (demo accounts)
npm run build
PORT=3100 npm run start
# http://localhost:3100
```

## Demo login
- User: `demo@louisagent.in` / `Demo@12345` (ek demo workspace ke saath)
- Admin: `admin@louisagent.in` / `Admin@12345`

## Asli AI jodna
`.env` me `AI_API_KEY` dalo (OpenAI-compatible). Bina key ke **labelled
deterministic fallback** chalta hai — screen par saaf dikhta hai, asli AI
bolkar nahi becha jata. Model/prompt/caps admin `/admin/config` se badalte
hain, har version audit hota hai, rollback hai.

## Preview (Vercel) — dhyaan do
- Env: `DATABASE_URL=file:/tmp/agentluice.db`, `ALLOW_DEV_RESET_LINK=1`
- Pehli baar `prisma/preview-seed.db` /tmp me copy ho jata hai, demo login
  fresh deployment par bhi chalta hai.
- **Preview data reset ho sakta hai** (cold start/redeploy). Ye sirf
  dekhne/test ke liye hai.
- **Asli launch ke liye PostgreSQL + Row Level Security zaroori hai.**
  SQLite me RLS nahi hota; asli customer data tab tak No-Go hai
  (docs/14 audit).

## Tests
```bash
BASE_URL=http://localhost:3100 npm run test:smoke   # 6 checks
BASE_URL=http://localhost:3100 npm run test:flow    # 35 checks: auth, IDOR,
# memory, brief version/restore/export, recommendation gate, caps,
# idempotency, injection, admin usage/config/audit, support, rate limit
```

## Governance
`docs/11` operating instructions, `docs/12` plan, `docs/14` Go/No-Go audit,
`docs/governance/` risk register + policies. Evidence: `DELIVERY_NOTES.md`.
