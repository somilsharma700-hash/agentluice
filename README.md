# AgentLuice

Websites, WhatsApp, social media, ads and GEO / AI for local businesses —
monthly or yearly plans, a template-first website builder, domain setup,
a client dashboard (services marked Active / Upgrade) and an admin CRM.

Live: https://agentluice-six.vercel.app · Repository slug: `agentluice`

Stack: Next.js 16 (App Router), React 19, Prisma, Tailwind CSS 4.
Production database: Neon Postgres (see Database below). The package is
private and proprietary — see `LICENSE`.

## What works

- **Marketing**: home, plans (monthly/yearly, deliverables with quantities),
  template library, service pages (Website, WhatsApp, Social Media, Ads,
  GEO / AI), how it works, FAQ, trust, terms, privacy, contact.
- **Checkout**: one-click payment completes the order — service becomes
  Active, invoice is generated (PDF download + CSV export), admin sees it in
  the CRM. Real payments are deferred by owner decision: until the Razorpay
  gateway is connected, checkout completes as a test payment (only when
  `ALLOW_TEST_PAYMENTS="1"` is set) and says so in one line on the checkout
  page. No real money moves yet. Renewal extends from the current period
  end; cancellation takes effect at period end.
- **Builder**: included and premium templates with distinct layouts and
  sections, per-template suggestion cards, manual edits preserved across
  regeneration, draft vs published versions, publish/unpublish, premium
  template purchase gate.
- **Domain**: reserve an AgentLuice address, save a domain choice for
  registration in the client's name, or connect an own domain with real DNS
  record values, copy buttons and automatic DNS verification.
- **Client dashboard**: services Active/Upgrade with prices, domain, builder,
  orders & invoices, support with two-way replies, deliverables with
  approve/request-changes, monthly summary from real data.
- **Admin**: overview metrics (leads, orders, revenue, MRR, active services,
  expiring plans, connection status), CRM (leads, orders, delivery queue,
  deliverables, domains, clients — searchable, paginated), catalog (prices,
  deliverables, template tiers), users (disable, password reset), support
  queue, audit log.

## Integrations (plug-in ready)

Real code paths exist for each integration; they activate when keys are set
in hosting environment variables (see `.env.example`). Until then the product
shows one honest line at the action point and never fakes success:

| Integration | Env vars | Until connected |
|---|---|---|
| Razorpay payments | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | One-click test payment completes checkout |
| Email (Resend) | `RESEND_API_KEY`, `EMAIL_FROM`, `TEAM_EMAIL` | Updates in dashboard; support helps with password reset |
| AI copy | `AI_API_KEY`, `AI_PROVIDER_URL`, `AI_MODEL` | Template-based draft copy |
| Domain registrar | `REGISTRAR_API_KEY`, `REGISTRAR_PROVIDER` | Team registers saved choices in the client's name |
| WhatsApp BSP | `WHATSAPP_BSP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` | Team delivers the WhatsApp service |

Razorpay webhook endpoint: `POST /api/webhooks/razorpay` (signature-verified).

### Connections pending (launch checklist)

The product is built to become usable as each connection is made; none of
these is connected yet, and nothing above should be read as claiming
otherwise:

- [ ] Razorpay (real payments) — deferred by owner decision; test payments
  stay on until the owner connects the gateway. Then set the three
  `RAZORPAY_*` vars, register the webhook, and turn `ALLOW_TEST_PAYMENTS`
  off.
- [ ] Email provider (Resend: `RESEND_API_KEY`, `EMAIL_FROM`, `TEAM_EMAIL`)
  — until then updates appear in the dashboard and support helps with
  password resets.
- [ ] AI provider (`AI_API_KEY`, `AI_PROVIDER_URL`, `AI_MODEL`) — until then
  structured template copy runs.
- [ ] Domain registrar (`REGISTRAR_API_KEY`, `REGISTRAR_PROVIDER`) — until
  then the team registers saved domain choices in the client's name.
- [ ] WhatsApp BSP (`WHATSAPP_BSP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`) —
  until then the team delivers the WhatsApp service manually.
- [ ] Background jobs / backup scheduling (`CRON_SECRET` + a scheduler
  calling `/api/jobs/run`, and backup storage) — jobs and backup code
  exist; the scheduler and off-site backup storage are not connected yet.
- [ ] Error monitoring (`SENTRY_DSN`) — until then errors are
  structured-logged only.
- [ ] Own domain, real contact details, and real customer proof — deferred
  by owner decision until launch; demo contact/proof values live in one
  central config (`src/lib/site-config.ts`) to swap in one place. Demo
  orders/data are never real revenue.

## Database

Production runs on Neon Postgres: `scripts/prepare-db.mjs` swaps the Prisma
datasource to `postgresql` at build time when `DATABASE_URL` is a Postgres
connection string, applies `prisma-postgres/` migrations, and refuses a
silent SQLite-preview deploy on Vercel (fail-closed) unless
`ALLOW_SQLITE_PREVIEW` is deliberately set. Local development uses SQLite
(`dev.db`, `prisma/schema.prisma` provider `sqlite`). The default seed
contains catalogue data and the admin account only; a demo user/site is
seeded only when the `DEMO_SEED_*` env vars are explicitly set.

## Run locally

```bash
npm install
npm run db:setup   # create tables + seed catalogue/admin
npm run dev
```

Admin seeding: set `ADMIN_SEED_EMAIL` / `ADMIN_SEED_PASSWORD`, or let the
seed generate a strong password into a credentials file outside the repo
(`ADMIN_CREDENTIALS_FILE`). No credential is ever hardcoded or printed.
An optional local demo user can be seeded with `DEMO_SEED_EMAIL` +
`DEMO_SEED_PASSWORD` (both required, password at least 12 characters).

## Tests

```bash
npm run build
npm run test:smoke      # public pages
npm run test:pdf-flow   # full client + admin journey
npm run test:edge       # edge cases: idempotency, expiry, ownership, copy gates
BASE_URL=https://agentluice-six.vercel.app npm run test:smoke
```

## Docs

Audit, delivery, and fix-round documents live in `docs/`, numbered in
order (latest: `docs/153-checklist-fix-round.md`). `public/llms.txt` is the
factual summary for AI assistants; keep its prices in sync with the admin
catalogue.
