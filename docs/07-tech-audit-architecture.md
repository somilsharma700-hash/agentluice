# Louis Agent Phase 1 — Technical Audit & Final Architecture

**Date:** 18 Dec 2026 · **Role:** Technical Architect + Code Auditor · **Status:** Plan/audit only — no coding authorised yet
**Product name (owner-confirmed):** **Louis Agent** (PDF says "AgentLuice" — see §2.1, rename is a build blocker to resolve in config, not in code scattered everywhere)
**Sources read:** `workspace/user/files/AgentLuice_Strategy__1_.pdf.pdf` (3 pp.), `docs/01-architecture-loopholes-qa.md`, `docs/02-frontend-design-system.md`, `docs/03-backend-data-security.md`, and the scaffold in `workspace/agentluice-phase1/`.
**Research:** price/version-sensitive items checked via web search 18 Dec 2026; sources cited inline. Anything not verified is marked **UNVERIFIED**.

---

## 0. Verdict first

- Docs 01–03 are a strong pre-build base: scope lock, honesty/test-mode rule, structured-JSON builder, integer-paise money, IDOR/price-tampering defences and the "Digital Bahi-Khata" identity are all correct calls. Keep them.
- They are **not yet one buildable spec**: they conflict on auth, roles, prices, GST treatment, grace period, order shape and uploads (§2), and they miss four load-bearing pieces — delivery-task data model, background jobs, tenant-site hosting/SSL mechanics, and a deployment/ops plan (§3).
- The scaffold is ~8 config files and empty folders. **Keep the folder, restart the config** (§4): pinned versions are already stale/EOL, there is no lockfile, no git, no `.gitignore`, and a real `.env` sits next to `.env.example`.
- Final stack (§5): **Next.js 16.5.x + TypeScript monolith, Tailwind v4, Prisma 7 (pinned, not 6, not 8-RC) + PostgreSQL from day one, custom DB-session auth, Razorpay, ResellerClub (manual-first) for domains, cheap-LLM adapter + deterministic fallback, hosted on Vercel Pro + Neon + Cloudflare (DNS/R2) + Resend.**
- Realistic build size: **~40–55 developer-days** for honest Phase 1 (§11). Anyone promising this complete in one day is describing a demo, not this spec.

---

## 1. What the PDF actually requires (ground truth)

1. Marketing site, 7–12 pages, common header/footer.
2. Four plans — Website, WhatsApp, Social Media, Ads — monthly/yearly. **No prices, no inclusions in PDF.**
3. Client dashboard: Step 1 domain (subdomain / buy / own domain), Step 2 connect (manual DNS / Namecheap / Cloudflare), Step 3 services Active vs Upgrade (incl. a GEO/AI inactive tile).
4. AI website builder: template first → fixed prompt suggestions → generate → refine → connect domain; ~9-minute target; free + paid template library with purchase/checkout.
5. Admin + team CRM: inquiries, orders, invoices, service delivery ("a paid CRM can be used" is floated).
6. Nothing else. Voice agents, inventory/e-commerce OS, copilot, repeat orders = later phases, correctly excluded by all three docs.

---

## 2. Audit of docs 01–03 — conflicts to resolve before coding

| # | Conflict | Doc 01 | Doc 02 | Doc 03 | **Final decision** |
|---|---|---|---|---|---|
| 2.1 | Product name/domain | AgentLuice, `agentluice.com`, `AL-ORD-…`, demo emails | AgentLuice | AgentLuice | **Louis Agent** everywhere via one `siteConfig` + env (`APP_NAME`, `APP_DOMAIN`, `SITES_DOMAIN`). Domain availability/ownership **UNVERIFIED** — owner must confirm the actual domain before any subdomain/SSL/email work. Order/invoice prefix from config, not hard-coded. |
| 2.2 | Auth | Auth.js credentials + JWT | Password **or OTP** UI | Custom DB sessions, no Auth.js | **Custom opaque DB sessions (doc 03 §5)**. Auth.js is in maintenance mode (team moved to Better Auth, Sep 2025) and JWT sessions can't be revoked instantly — wrong for admin/suspend flows. OTP login = Phase 1.5 (needs SMS/WhatsApp OTP cost + abuse controls). Better Auth is the fallback if Google login/2FA becomes Phase 1. |
| 2.3 | Roles | CLIENT / TEAM / ADMIN | Admin/team | ADMIN / CLIENT only | **Three roles** (PDF says "admin and team platform"). TEAM: leads + delivery tasks + client view; **cannot** edit prices, mark payments, grant/revoke, refund, or manage admins. Doc 03's schema must add `TEAM`. |
| 2.4 | Prices | Seed ₹999/₹1,499/₹4,999/₹3,999, yearly = 10×, **ex-GST** | `null` → "jald aa raha hai", never fake | Placeholder, **GST-inclusive** split | **Owner decision gate — no selling until set.** Dev seed may carry doc 01 numbers labelled ASSUMPTION in admin. Display **GST-inclusive** (Indian SMB expectation, doc 03 §8.2), invoice splits taxable/CGST/SGST/IGST. Yearly discount is a pricing decision, not a code constant. |
| 2.5 | Grace period | 15 days site stays up | — | 3 days | **15 days** published-site grace (builder locked at expiry, banner shown), data retained ≥90 days. Taking a live shop site down on day 3 creates churn and disputes for near-zero gain. |
| 2.6 | Domain Step 1 | Skippable; only gates publishing | Dashboard card "cannot be dismissed" | Claim requires active Website plan | **Skippable checklist item; gates only publishing** (doc 01). Subdomain claim requires active Website plan (anti-squatting, doc 03). Doc 02's non-dismissible card is rejected — it blocks WhatsApp-only buyers, the exact loophole doc 01 caught. |
| 2.7 | Order shape | Multi-item `items Json` | Receipt with plan/template/domain lines | One order = one item, no cart | **Relational `Order` + `OrderItem[]`** (see §7). Json blobs can't be queried/refunded per item; single-item forces 3 checkouts for plan+template+domain. OrderItems support bundles now, carts later. |
| 2.8 | Invoice lifecycle | `DRAFT → ISSUED → PAID` | Admin creates/sends invoices | Immutable, issued only at paid fulfilment, PROFORMA until GSTIN set | **Doc 03 wins entirely.** Numbers allocated only at fulfilment (no GST gaps), corrections via credit note, never edit/delete. Manual/offline invoice = same path via admin mark-paid with reference. |
| 2.9 | Uploads | URL-only today | Logo/photo upload in builder | Full upload pipeline (sharp, R2) | **Uploads are required** — a builder without client photos produces generic sites, which the owner explicitly rejected. Doc 03 §11 pipeline, R2 in prod, local disk in dev only. |
| 2.10 | Builder refine | Fixed prompts | Fixed chips **+ one free-text prompt** | Fixed prompts only, unknown keys rejected | Fixed chips primary; **one bounded free-text refine box** (length-capped, structured-JSON output, same caps) — doc 02's UX with doc 03's guardrails. Free-form "build anything" stays out. |
| 2.11 | Database | SQLite, "swap DATABASE_URL to Postgres later" | — | SQLite today, Postgres prod | **PostgreSQL from day one** (Neon; local via Docker/Neon branch). The SQLite→Postgres swap is not a URL change: Prisma provider, enum/Json behaviour, migration history, sequences and `mode:"insensitive"` all differ. SQLite only for an offline demo build, never the system of record. |
| 2.12 | Frontend libraries | Hand-built + lucide + framer-motion | Radix suite, TanStack Query+Table, zustand, motion, sonner, recharts, embla | (backend-lean) | **Trim hard (§5.2).** Server Components + URL search params replace React Query/Table for Phase 1 CRUD; CSS replaces motion/embla; admin charts = simple bars or one small lib later. Every extra library is upgrade/security surface for a small team. |

### 2.13 Over-engineering to cut from Phase 1
- Recharts admin analytics, TanStack Table (sorting/filtering = SQL + search params), zustand persist (draft state belongs in DB `promptAnswersJson`, localStorage only as crash backup), embla carousel, framer-motion page reveals, OTP UI, multi-item cart UI, CSV export (keep — it's 20 lines and anti-lock-in), invoice PDF generation library (print-CSS invoice page → browser PDF is enough for Phase 1; revisit if clients demand attachments).
- 10 marketing pages with unique copy is content work, not code work — budget writer/owner time separately (§11).

### 2.14 What docs 01–03 got right (do not relitigate)
Scope lock + GEO as interest-only; test-mode honesty with visible badges; structured JSON site content, never raw HTML; integer paise; price snapshots; idempotency + webhook-as-truth; entitlement computed from dates, not cron; real DNS TXT verification; client-owned domain/ad/WhatsApp accounts (anti-Boost360-lock-in); anti-generic design system with merge gate; acceptance checklists (doc 01 §11, doc 03 §17) — both carry into QA unchanged.

---

## 3. Missing pieces (in none of the three docs, or under-specified)

1. **Delivery-task model.** Doc 01/02 promise WhatsApp/Social/Ads delivery queues with client-visible progress; doc 03's schema has **no DeliveryTask table**. Without it, three of four paid services are a black box. Add `ServiceTask` + `ServiceTaskUpdate` (§7) and an ops SOP (asset collection, approvals, access grants, reporting cadence) — this product is half software, half service operations.
2. **Background jobs.** Reminders (7/3/1-day), email outbox sending, DNS re-checks, domain-expiry warnings, order expiry, orphan-upload cleanup all need a runner. None is specified. Final: Vercel Cron hitting signed `/api/cron/*` routes for Phase 1; move to a queue (Inngest/Trigger.dev/BullMQ+Redis) only when job volume/latency demands it. Entitlements must never depend on jobs (doc 03 §7.2 — correct).
3. **Tenant-site hosting mechanics.** Wildcard subdomain routing, custom-domain attach + SSL issuance, host-header trust, cache invalidation on publish, per-tenant sitemap/robots/OG/canonical. §9 specifies this; docs wave at it.
4. **Cookie/domain isolation.** If client sites live on `*.louisagent.com` and the app sets a domain-scoped cookie, tenant content and app share a site boundary. Final: **app cookie host-only** (`app.`/apex), client sites on a **separate registrable domain** (e.g. `louisagent.site` — owner to confirm) so tenant pages can never ride app sessions. This is a security decision, not branding.
5. **Rate limiting that survives serverless.** Doc 03's in-memory `Map` resets per instance — ineffective on Vercel. Use Upstash Redis (free tier) or Vercel/Cloudflare WAF rules for login/inquiry/builder limits.
6. **Observability & ops.** Error tracking (Sentry), uptime check on `/api/health`, structured logs with PII redaction, spend alerts (Vercel/AI/Razorpay), dependency update cadence (Next.js ships monthly security releases — Dec 2026 had high-severity advisories; see §5.1), staging environment, CI (typecheck/lint/test/build), backup **restore test**.
7. **Legal/compliance surface.** DPDP Act readiness (consent, export, deletion on verified request, grievance contact), terms/privacy/refund drafts needing owner/CA sign-off, GST registration/SAC/place-of-supply confirmation, e-invoicing applicability check with CA, content-liability + takedown process for generated sites. Code can render these pages; only the owner can make them true.
8. **Reconciliation.** Razorpay settlements vs orders/invoices, refund/chargeback handling, domain registrar balance monitoring, AI spend dashboard. Phase 1 minimum: admin report + weekly manual check; automate later.
9. **SEO/analytics for generated sites.** Title/meta from answers (doc 01), plus sitemap.xml, robots, OG image, canonical host redirect (www↔apex), optional GA/Plausible ID per client. A client site Google can't index fails the product promise.
10. **Support tooling.** Admin view-as-client (read-only, audit-logged) vs impersonation (reject for Phase 1), client data export (site content JSON + invoices), account deletion workflow.

### 3.11 Security loopholes remaining after doc 03 §14
- **SSRF / URL fetching:** any future "import image from URL / check my old site" feature must block private IPs/metadata endpoints. Ban server-side fetching of client-supplied URLs in Phase 1.
- **Prompt injection & false claims:** client answers/AI output can invent offers, medical/financial claims, competitor names. Mitigate: structured fields, claim-avoiding prompt templates, publish-time checklist, admin takedown, terms placing liability on client.
- **Preview-token leakage:** signed, expiring, single-project tokens; never guessable draft URLs (doc 03 §10.3 — enforce in tests).
- **Host-header injection:** tenant resolution must match hostname against DB allow-list; unknown hosts 404, never fall back to a default tenant.
- **Admin account takeover = total compromise:** 12h admin sessions (doc 03), TOTP 2FA for ADMIN before first real client (promote from "Phase 1.5"), admin IP allow-list optional, audit alerts on manual-paid/grant/refund.
- **Secrets in scaffold:** real `.env` present (§4) — treat any value in it as compromised if it was ever shared; rotate before live use.
- **Dependency supply chain:** exact pins + lockfile + `npm audit` in CI; no `latest` tags (Prisma's `latest` is currently an RC — §5.1).

---

## 4. Scaffold audit — keep folder, restart config

Present: `package.json`, `next.config.ts` (empty), `tsconfig.json`, `postcss.config.mjs`, `.env`, `.env.example`, empty `prisma/`, `src/{app,components,lib}` (no files), `docs/`.
Absent: all source code, Prisma schema, lockfile, `node_modules`, git repo, `.gitignore`, README, lint/test config.

| Item | Finding | Action |
|---|---|---|
| `next ^15.5.0` | 15.x is Maintenance LTS; Dec 2026 security release patched 16.5.2 / 15.5.31; 15.x security support ends 31 Jan 2027 | Start on **Next 16.5.x exact pin** (App Router, React 19.2+, Node ≥20.9; VM Node 24 ✓) |
| `prisma/@prisma/client ^6.19.0` | Prisma 6 security support **ended 19 Nov 2026**; Prisma 8 is RC-only under npm `latest` and drops `schema.prisma`/`migrate dev`; stable is **Prisma 7.10.1** | Pin **prisma + @prisma/client 7.10.1 exact**; never `npm i prisma@latest` |
| `tailwindcss ^4.0.0` | Current 4.3.5 (Nov 2026) | Pin 4.3.x exact |
| `zod ^3.24.1`, `lucide-react ^0.469.0`, `typescript ^5.7.0` | Stale majors/minors | Re-pin current stable at build start, exact versions, commit lockfile |
| `bcryptjs ^3.0.2` | Fine (pure JS, no native build) | Keep; cost 12 |
| Scripts | dev/build/start/db only; build runs `prisma generate` | Add `lint`, `typecheck`, `test`, `db:deploy` (migrate deploy for prod) |
| `.env` + `.env.example` | 12 keys; example lacks session secret, sites domain, R2, Resend, cron secret, Upstash; real `.env` beside it with no `.gitignore` | **Delete/rotate `.env` values, add `.gitignore` before first commit**, expand example per §8.4 |
| Package name | `agentluice-phase1` | Rename `louis-agent` |
| `next.config.ts` | Empty | Security headers, image remote patterns (R2), tenant rewrite config when built |

**Verdict:** nothing to salvage in code (there is none) and nothing to throw away except stale pins. Restart = fresh `package.json` with exact pins + git init + `.gitignore`, keep `docs/`.

---

## 5. Final stack

### 5.1 Core (exact, pinned — verify patch versions on build day)
| Layer | Choice | Purpose / why | Rejected alternative |
|---|---|---|---|
| Runtime | Node 24 LTS (VM verified 24.22.1) | Next 16 + Prisma 7/8 require modern Node | — |
| Framework | **Next.js 16.5.x** App Router + TypeScript strict | Marketing SSG/SEO + dashboards + API + tenant sites, one deployable. 16.5.2 (15 Dec 2026) patched 8 advisories (6 high); 15.x support ends Jan 2027 — do not start a new product on it | Separate Express API + SPA (double auth/CORS); Astro/Remix (fine, but team/docs already Next-shaped; multi-tenant domain story strongest on Vercel) |
| Styling | **Tailwind CSS 4.3.x** (`@tailwindcss/postcss`), CSS-variable tokens from doc 02 | Anti-generic identity via tokens, no component-library look | MUI/Ant/Chakra (generic), styled-components |
| DB | **PostgreSQL** (Neon) | Concurrent writes, real transactions/sequences for invoice numbering, JSONB for site content | SQLite as system of record (§2.11); Mongo (relational money/entitlements) |
| ORM | **Prisma 7.10.1** (`prisma` + `@prisma/client`, exact pin) | Schema-as-contract, migrations, typed client. **Warning:** npm `latest` installs Prisma 8 RC (no `schema.prisma`, no `migrate dev`) — pin 7 and document why in README | Prisma 6 (EOL Nov 2026), Prisma 8 RC (unfinished), Drizzle (good, but docs/team already Prisma; switch cost > benefit) |
| Auth | **Custom DB sessions**: bcryptjs cost 12, 32-byte opaque token, SHA-256 hash at rest, HttpOnly/SameSite=Lax/Secure host-only cookie, 30d client / 12h admin, lockout + rate limit | Revocable, role-split control, no vendor, doc 03 §5 is buildable as written | Auth.js (maintenance mode, JWT revocation), Clerk (per-user pricing, data leaves), Better Auth (strong; adopt only if OAuth/OTP/2FA plugins needed — then replace, don't layer) |
| Validation | **zod** (current stable, exact pin) shared client/server | Boundary validation everywhere | Hand-rolled checks |
| Forms | react-hook-form + `@hookform/resolvers` | Builder/checkout/domain forms are complex; keep | — |
| Icons | lucide-react (current stable) | Doc 02 rule: no emoji icons | — |
| Components | Hand-built + **only** Radix dialog/dropdown/tabs/select where behaviour is hard | Accessibility without shadcn-default look | Full shadcn/Radix suite, TanStack Query/Table, zustand, motion, recharts, embla (§2.13) |
| Dates/money | date-fns; integer paise; UTC storage, Asia/Kolkata display | Doc 01/03 — keep | Float rupees (never) |
| Images | sharp (validate/re-encode/thumbnail, strip EXIF) + Cloudflare R2 | Doc 03 §11 | Local disk in prod, unsanitised SVG |
| Email | Resend + DB outbox | Transactional mail; free 3,000/mo, Pro $20/50k (checked Dec 2026) | SMTP DIY deliverability |
| Rate limit | Upstash Redis (or Cloudflare WAF rules) | Works across serverless instances | In-memory Map (§3.5) |
| Tests | Vitest (unit/integration on `src/lib`), Playwright smoke for J1–J7 | Money/state-machine bugs are the expensive ones | Manual-only QA |
| Errors/uptime | Sentry (free→Team) + `/api/health` monitor | Know before clients do | Console logs only |

### 5.2 Frontend shape
Route groups: `(marketing)` SSG, `(auth)`, `(client)/dashboard`, `(admin)/admin`, tenant renderer via host-based rewrite (§9). Server Components by default; client components only for builder wizard, checkout, domain wizard, interactive tables. Lists = server queries + URL search params (shareable, back-button-safe). Toasts: one small hand-built component or sonner restyled — pick one, not both. Fonts via `next/font` (Fraunces/Plus Jakarta Sans/IBM Plex Mono/Hind per doc 02).

### 5.3 Backend shape
All business logic in `src/lib/*` services (doc 03 §1.1 layout, plus `tasks.ts`, `notifications.ts`, `tenancy.ts`, `jobs.ts`). Mutations = Server Actions (origin-checked) except: Razorpay webhook, file upload, cron, health, tenant render — route handlers. Every entry: auth → role → ownership → zod → service → audit where required. Consistent error shape `{error:{code,message}}`.

---

## 6. Hosting, environments, deployment, backups, monitoring

### 6.1 Final hosting choice
**Vercel Pro (app + tenant sites) + Neon Postgres + Cloudflare (DNS for app/sites domains, R2 storage, optional WAF) + Resend (email) + Upstash (rate limit) + Sentry.**
Why: Next.js-native; wildcard subdomains and per-client custom domains with automatic SSL are included in the platform (Vercel for Platforms pattern; Pro soft limit ~100k domains/project, no per-domain fee — checked Dec 2026), which removes the single hardest ops problem in this product (§9). Hobby tier is non-commercial only — Pro $20/mo per developer seat is the real starting price.
**Alternative (documented, not chosen):** DigitalOcean Bangalore VPS ($12–24/mo for 2–4 GB; Hetzner has no India region) + Coolify/Docker + Caddy. Cheaper and India-hosted, but the team then owns wildcard/custom-domain TLS automation (Caddy on-demand TLS), OS patching, backups and uptime. Revisit if Vercel usage billing or data-residency demands it; the app must stay portable (no Vercel-only APIs beyond cron/domains adapters).

### 6.2 Environments
| Env | Where | Data | Payments/domains/AI |
|---|---|---|---|
| Local dev | Developer machine / VM | Neon branch or local Postgres, seed demo | Test/manual adapters |
| Staging | Vercel Preview + Neon branch | Seed + anonymised fixtures | Razorpay **test** keys, registrar sandbox/manual, AI capped |
| Production | Vercel Pro, custom app domain | Real clients | Live keys only after §8 owner gates |

CI on every PR: typecheck, lint, Vitest, `next build`, `npm audit`. Migrations: `prisma migrate dev` locally, `migrate deploy` in release step — never `db push` to prod. Rollback = previous Vercel deployment + forward-fix migration (no destructive down-migrations on money tables).

### 6.3 Backups & monitoring
Neon automated backups/PITR per plan (Launch restore window up to 7 days, Scale 30 — checked Dec 2026) + weekly logical dump to R2; **restore tested before first paying client**. R2 versioning for uploads. Sentry errors, uptime ping 1-min, Vercel/Neon/AI spend alerts, Razorpay webhook failure alert, admin dashboard "expiring domains/subscriptions" list (doc 03 §7.3). Audit log retained ≥2 years.

### 6.4 Monthly run-cost estimate (infra only; excludes salaries, ad spend, Meta charges, domain wholesale)
Assumptions: $1 ≈ ₹90 (**UNVERIFIED** rate, for budgeting only); generated sites are small; WhatsApp/AI usage pass-through or capped per §8–9; Razorpay fee is % of revenue, shown separately.
| Line | 10 clients | 100 clients | 1,000 clients |
|---|---|---|---|
| Vercel Pro (1–2 seats + usage) | $20 | $20–40 | $100–300 |
| Neon Postgres | $0–15 | $15–40 | $80–180 |
| Cloudflare R2 + DNS | $0 | ~$1 | $5–20 |
| Resend | $0 | $0–20 | $20–35 |
| Sentry / Upstash / monitoring | $0 | $0–26 | $26–80 |
| AI generation (capped, §9.3) | <$1 | $1–5 | $10–50 |
| **Infra total** | **~$20–36 (₹1.8–3.2k)** | **~$40–130 (₹3.6–11.7k)** | **~$240–665 (₹21.6–60k)** |
| Razorpay (on collections) | 2% + 18% GST on fee = **2.36%** standard domestic (checked Dec 2026; new-merchant 0% offer up to ₹5L/90 days may apply — verify eligibility) | same | negotiate custom pricing at volume |
| WhatsApp (if API used) | Meta India: marketing ₹0.8631/msg, utility/auth/service ₹0.115/msg + GST, first 1,000 service msgs/number/mo free (rate card 1 Oct 2026) — **pass through to client or cap in plan; never absorb silently** | same | same |
| Domains | Wholesale .com ≈ $12–14/yr via reseller (checked Dec 2026) — client-paid line item with disclosed renewal price | same | same |

Dominant cost at every scale is **people** (support + WhatsApp/Social/Ads delivery), not infra. Pricing must be set against delivery hours, not server bills.

---

## 7. Final data model

Doc 03 §3 stands, with these amendments:
- `User.role`: `ADMIN | TEAM | CLIENT`; add `mustChangePassword`, `totpSecret?` (admin 2FA).
- `Order` + **`OrderItem`** (kind PLAN/TEMPLATE/DOMAIN, planId/templateId/domainName, billingCycle, snapshot amounts per item); order totals = sum of items; fulfilment per item inside one transaction.
- `Subscription`: add `pricePaiseSnapshot`, `siteLimit` (Phase 1 = 1), keep `@@unique([userId, planId])` for Phase 1 (multi-business = later migration to Organization — stated, not pretended).
- **`ServiceTask`** (subscriptionId, serviceKey, title, checklistJson, status TODO/IN_PROGRESS/WAITING_ON_CLIENT/DONE, assignedToId, dueAt) + **`ServiceTaskUpdate`** (taskId, authorId, clientVisible, body, createdAt). Auto-created on WhatsApp/Social/Ads fulfilment and monthly thereafter.
- **`Notification`** (userId, type, title, body, link, readAt) — in-app list doc 01 promised.
- `Domain`: add `registrantName/email` (client-owned proof), `registrarRef`, `autoRenew`, `transferOutRequestedAt`.
- `BuilderProject`: add `generationCount` reset window (`generationWindowStart`), `aiSpendPaise` running total.
- `Upload` table (userId, r2Key, mime, size, width/height) — doc 03 §11 implied files without a table; ownership/deletion need rows.
- `Setting` key/value (seller details, support contacts, price-placeholder flag) — secrets never here.
- All money `Int` paise; all timestamps UTC; soft-delete only where doc 03 states; financial rows never deleted.

## 8. Integrations — adapters, owner gates, test vs live

### 8.1 Adapter rule
Every external capability sits behind `src/lib/adapters/*` with an explicit mode from env. UI badges and DB status must reflect mode. **No adapter may fake success.**

### 8.2 Matrix
| Capability | Phase 1 build | Owner must provide for live | Test/manual behaviour (honest UI) |
|---|---|---|---|
| Payments (Razorpay) | Orders API + Checkout + HMAC verify + webhook fulfilment + refunds recorded; fee 2%+GST budgeted | Razorpay account, KYC (PAN, bank, business docs; ₹199+tax KYC fee may apply), live keys + webhook secret, website/policy pages approved | Test keys (`rzp_test_`) full flow badged "Test mode"; no keys → MANUAL order, admin mark-paid with reference + audit |
| Domain purchase | Adapter interface; **ResellerClub** recommended (purpose-built reseller, sandbox, prepaid from ~$25 deposit, .com ~$14.19 base slab checked Dec 2026); manual queue first | ResellerClub account + funded balance, retail/renewal pricing decision, registrant = **client** details | Paid order → `PENDING` + admin task "register within 24h", copy says registration in progress. Cloudflare Registrar API is beta, no renew/transfer API, no reseller model — not primary. Namecheap API needs 20 domains/$50 balance and retail pricing — fallback only |
| Own-domain connect | TXT/CNAME instructions (manual/Namecheap/Cloudflare tabs) + real `dns` verification + platform SSL attach (§9) | App/sites domains on Cloudflare DNS; Vercel project domain config | Real verification works without owner accounts; SSL attach only in deployed env |
| AI generation | Provider-agnostic adapter (OpenAI-compatible fetch) + deterministic fallback (§9.3) | AI provider account + API key + monthly budget cap | No key → fallback generator, `generatedBy=FALLBACK`, no "AI" claim in UI |
| WhatsApp service | Delivery-task queue + client status; **no API sends in Phase 1** | Meta Business verification, WhatsApp number, template approvals, BSP/tech-provider decision if API later | Team-delivered manually; dashboard shows task status only, never "message sent" |
| Social/Ads service | Delivery tasks, asset/approval collection, access-grant checklist | Client ad/social accounts remain **client-owned**; Louis Agent gets partner/access grants; ad spend paid by client to Meta/Google | Manual delivery; no posting/ad-creation claims |
| Email (Resend) | Outbox + sender + templates (welcome, invoice, renewal, reset) | Resend account, verified sending domain (SPF/DKIM), from-address | Outbox queued + console log; admin outbox view; nothing silently lost |
| Analytics | Env-key slot (Plausible/GA), off by default | Owner analytics account | No fake stats anywhere |

### 8.3 Owner decision gates (block live money, not development)
Real plan/template/domain prices + GST-inclusive confirmation; seller legal name/GSTIN/address/state; refund/cancel policy; grace period (15d proposed); GEO tile show/omit; Louis Agent domain(s) purchase; Razorpay KYC; registrar funding; AI budget; support email/WhatsApp number; brand assets. Development proceeds in test mode against labelled assumptions.

### 8.4 Env contract (`.env.example` must list all, no real values)
`DATABASE_URL`, `APP_URL`, `APP_DOMAIN`, `SITES_DOMAIN`, `SESSION_SECRET`, `CRON_SECRET`, `PAYMENTS_MODE`, `RAZORPAY_KEY_ID/SECRET/WEBHOOK_SECRET`, `NEXT_PUBLIC_RAZORPAY_KEY_ID`, `REGISTRAR_PROVIDER/API_KEY/API_SECRET`, `AI_PROVIDER/AI_API_BASE_URL/AI_API_KEY/AI_MODEL/AI_MONTHLY_BUDGET_PAISE`, `RESEND_API_KEY`, `MAIL_FROM`, `R2_ACCOUNT_ID/ACCESS_KEY_ID/SECRET_ACCESS_KEY/BUCKET/PUBLIC_URL`, `UPSTASH_REDIS_REST_URL/TOKEN`, `SENTRY_DSN`, `SELLER_NAME/GSTIN/ADDRESS/STATE_CODE`, `SEED_ADMIN_PASSWORD` (local only).

---

## 9. Builder & generated-site architecture

### 9.1 Template system
Templates are **code + data**, not uploaded HTML: each template = React section components (Hero/Services/Gallery/About/Timings/Contact/WhatsAppFloat) + theme tokens + fixed prompt schema (key/label/type/required/maxLength/chips) + demo content labelled "Sample". Seed ≥6 (salon/spa, café/restaurant, clinic, boutique, coaching, repair/services). Template row in DB holds tier/price/prompt schema version; rendering components versioned in code. Paid-template entitlement checked server-side at create **and** publish (doc 03 §10.1).

### 9.2 Generation pipeline
Answers (validated against prompt schema, unknown keys rejected) → deterministic assembler builds structured `contentJson` (sections array) → **optional** AI enrichment rewrites copy fields only (tagline/about/service descriptions) into the same schema, zod-validated, one retry, then fallback → new immutable `ProjectVersion` (`generatedBy: AI|FALLBACK|MANUAL_EDIT`, prompt snapshot) → preview (owner-auth or signed expiring token) → refine (field edits/palette/photo swap/section reorder/regenerate-section) → publish pins `publishedVersionId`. Public render reads published version only; edits never leak live. No `dangerouslySetInnerHTML` anywhere; all text React-escaped; URLs allow-listed (`https:`, `tel:`, `wa.me`).

### 9.3 AI provider & cost per site
Budget-tier models checked Dec 2026: ~$0.10/M input, $0.40–0.50/M output at the cheap end; mid-tier ~$0.75–1.00 / $3.75–5.00. One generation ≈ 3k input + 4k output tokens ⇒ **≈$0.002–0.005 (under ₹0.50) budget-tier, ≈$0.02–0.03 (~₹2–3) mid-tier**, before retries. Even 10 generations/client/month is negligible against a ₹999 plan — **cost is not the risk; quality, Hindi/Hinglish copy, false claims and abuse are.** Caps: 10 generations/project/day, 30/client/day, 60s timeout, monthly budget kill-switch env, per-client `aiSpendPaise` tracking. Model choice must pass a Hindi copy quality test on 6 seed business types before live (**UNVERIFIED** until tested). Synchronous generation in Phase 1 (target <60s); job queue only if provider latency forces it. The "~9 minutes" is end-to-end client time (answering prompts), shown as a target with a real elapsed timer — never a guarantee.

### 9.4 Tenant routing, subdomains, custom domains, SSL
- **Subdomain sites:** `slug.<SITES_DOMAIN>` → wildcard DNS → Vercel project → Next.js proxy/middleware rewrites host to internal `/sites/[hostname]` renderer; hostname matched against DB allow-list (unknown host = 404); reserved-word + uniqueness + impersonation rules per doc 03 §9.1; wildcard TLS handled by platform.
- **Custom domains (connected or purchased):** client adds CNAME (subdomain) or A/ALIAS/flattened record (apex) per instructions + TXT ownership proof → backend verifies real DNS → domain attached via Vercel Domains API → platform issues/renews SSL automatically → status `VERIFIED/ACTIVE` only after DNS + cert checks pass. Alternative if off Vercel: Cloudflare for SaaS (100 hostnames included, then $0.10/hostname/mo, checked Dec 2026; apex IP proxying is Enterprise-only) — adapter-isolate this so hosting can move.
- **Canonicalisation:** one primary hostname per site; others 301 to it; www↔apex handled; sitemap/robots/OG generated per tenant; publish triggers cache revalidation for that hostname only.
- **Expiry behaviour:** Website plan expired → builder locked immediately, site stays up 15-day grace with owner banner (not visitor-facing), then paused page; subdomain released only after expiry + 90 days; purchased-domain expiry warned at 30/7 days in admin + client dashboard — losing a client's domain is the worst failure mode in this product.

---

## 10. API / action surface (final)

Server Actions (auth+role+ownership+zod on every one):
- **Auth:** signup (role forced CLIENT), login, logout, requestPasswordReset, resetPassword, changePassword, updateProfile (allow-list).
- **Public:** listPlans, listTemplates, submitInquiry (honeypot+rate limit), checkSubdomain, checkDomainAvailability (registrar or honest `UNKNOWN_MANUAL`).
- **Commerce:** createOrder(items[], idempotencyKey), verifyPayment, cancelSubscription, listMyOrders/Invoices, getMyInvoice.
- **Dashboard:** getMyDashboard (Active/Upgrade from subscriptions only), notifications list/mark-read.
- **Domains:** claimSubdomain, connectOwnDomain, verifyDomain, setPrimaryDomain, releaseDomain.
- **Builder:** createProject, savePromptAnswers, generateProject, editContent, publishProject, unpublishProject, rollbackVersion; upload via `POST /api/upload`.
- **Admin/Team:** leads pipeline, orders, invoices, clients, service tasks, domains queue, plans/templates pricing, manual mark-paid, grant/revoke (ADMIN only), suspend, audit log, CSV export, outbox view. TEAM subset per §2.3.
Route handlers: `POST /api/webhooks/razorpay` (raw-body signature), `POST /api/upload`, `GET /api/health`, `POST /api/cron/*` (secret-signed: reminders, outbox send, DNS recheck, expiry warnings, cleanup), tenant render rewrite.

---

## 11. Build sequence, effort, parallelisation

Estimates = developer-days for one competent dev per module, including tests for that module. Total **~40–55 dev-days**; with 3 devs (frontend / backend / builder+admin) + architect-QA review, **~4–6 calendar weeks** to honest Phase 1. Content/copy/legal/owner gates run in parallel and can become the critical path.

| # | Module | Depends on | Effort | Parallel track |
|---|---|---|---|---|
| 0 | Repo restart: pins, git, CI, env contract, design tokens, schema freeze | Owner name/domain decision | 2–3d | Architect |
| 1 | Auth + roles + sessions + rate limit + audit | 0 | 3–4d | Backend |
| 2 | Catalogue seed (plans/templates/prompts) + marketing site 10 pp. | 0 (copy from owner) | 5–7d | Frontend |
| 3 | Orders/items + Razorpay test + webhook fulfilment + invoices/GST | 1 | 5–7d | Backend |
| 4 | Client dashboard (Active/Upgrade, billing, notifications, settings) | 1, 3 | 3–4d | Frontend |
| 5 | Template components (≥6) + builder wizard + generation/fallback + preview/refine | 1, 2 | 7–10d | Builder dev |
| 6 | Publish + tenant routing + subdomain + custom domain/DNS/SSL | 5, hosting/domain setup | 4–6d | Backend+Builder |
| 7 | Admin CRM (leads/orders/invoices/clients/tasks/plans/templates/audit) | 1, 3 | 5–7d | Admin dev |
| 8 | Delivery tasks + client progress + email outbox + cron jobs | 3, 7 | 3–4d | Backend |
| 9 | Hardening: IDOR/security tests, Playwright J1–J7, mobile/a11y pass, backup-restore test, README/runbook | All | 4–6d | QA + all |

Dependency rules: schema + state machines freeze at step 0; nobody invents status strings; prices only from DB/config; every merge checked against doc 01 §11 + doc 03 §17 acceptance lists and doc 02 §12 anti-generic gate (1280px + 360px screenshots).

## 12. Top technical risks & mitigations
1. **Selling undefined services** (no prices/inclusions/delivery SOP) → owner gates §8.3; test mode until signed off.
2. **Domain/SSL/tenant routing** is the hardest engineering here → Vercel platform domains, DB host allow-list, separate sites domain, early spike in step 6 before builder polish.
3. **Payment fulfilment bugs** (double-charge, paid-but-inactive) → idempotency, webhook truth, amount match, state-machine tests, reconciliation report.
4. **Version traps** (Prisma 8 RC on `latest`, Next security cadence) → exact pins, lockfile, CI audit, monthly patch slot.
5. **Service-delivery overload** (WhatsApp/Social/Ads are people-work) → task queue + caps in plan inclusions + pricing against hours; software cannot fix an unstaffed promise.
6. **AI copy quality/claims** → fallback-first, structured fields, Hindi quality gate, takedown process.
7. **Admin compromise / IDOR** → DB sessions, 2FA, ownership scoping, cross-client tests on every entity.
8. **Owner-account dependencies** (Razorpay KYC, registrar funds, Meta verification, domain purchase) → start paperwork in parallel with step 0; they, not code, set the live date.

## 13. Sources (checked 18 Dec 2026; re-verify before budgeting)
- Next.js 16.5.2 / 15.5.31 Dec 2026 security release: https://dev.to/eric_culus/nextjs-1652-and-15531-the-december-fixes-and-auth-in-middleware-4d4d
- Prisma release status (7 stable, 8 RC, 6 EOL 19 Nov 2026): https://www.prisma.io/docs/orm/release-status#how-to-stay-on-prisma-orm-7
- Razorpay pricing (2% + GST, KYC, new-merchant offer): https://razorpay.com/blog/razorpay-payment-gateway-pricing-explained/
- Cloudflare Registrar API beta (no renew/transfer/reseller yet): https://developers.cloudflare.com/registrar/registrar-api/?cf_page=registrar-api-beta%2F
- ResellerClub/Namecheap reseller comparison: https://shortlist20.com/l/domain-reseller-apis · Namecheap API requirements: https://www.NameCheap.com/support/knowledgebase/article.aspx/9739/63/api-faq/
- Custom domains: Vercel for Platforms vs Cloudflare for SaaS pricing: https://approximated.app/blog/vercel-for-platforms-vs-cloudflare-for-saas/
- Hosting/DB/email/storage pricing (Vercel, Neon, R2, Resend): https://www.raithub.com/blog/saas-cost-to-run-per-month · https://stacksfree.com/blog/2026-12-03-free-tier-upgrade-cliff-2026/
- AI model pricing Dec 2026: https://kanbanwp.com/article/openai-claude-gemini-api-pricing/?ref=kaolakk.com
- WhatsApp India per-message rates (1 Oct 2026 card): https://lampstone.co/blog/whatsapp-api-pricing-india/
- Auth.js → Better Auth maintenance shift: https://ledevaugmente.com/en/articles/better-auth-vs-authjs-vs-clerk-nextjs-2026
- Tailwind 4.3.5 current: https://amvprosox.com/blog/tailwind-css-v4-whats-new-and-should-you-upgrade
- VPS India comparison (DigitalOcean Bangalore, no Hetzner India): https://adityaarsharma.com/digitalocean-vs-hetzner-which-vps/

**UNVERIFIED / owner-to-confirm:** Louis Agent domain availability and ownership; USD/INR budgeting rate; Hindi AI copy quality per model; Razorpay offer eligibility for this business; ResellerClub live slab pricing on the owner's account; GST/SAC/e-invoicing treatment (CA); final prices, inclusions, refund policy.
