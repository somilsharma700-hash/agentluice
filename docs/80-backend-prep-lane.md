# 80 — Backend prep lane (docs only, NOT TESTED)

Date: 19 Dec 2026. Prep plan only — no code/env/DB/deploy changed, nothing
connected, no claim of live. Accounts: `somilsharma700@gmail.com` only.
Env var **names only**; values never in repo/chat. Provider fees/limits not
re-checked in this lane = **UNVERIFIED**. Payment/GST/legal = deferred last
gate (doc 72 §20.2/5), no work here. Order follows doc 72 §20: domain (3) →
email (4) → … → WhatsApp/AI (8); Google OAuth sits with auth (doc 72 §13).

## Research note (gap only, docs 29–34/44/46/65/72/78)

- Benchmark behaviour: Shopify = free subdomain + buy/connect own domain +
  SSL self-serve (doc 78); Durable = custom domain on paid plan, CRM +
  invoicing built in (doc 78); Wix/Squarespace domain-connect = two routes,
  exact records, email warning (doc 31). We are **behind** on all three
  domain routes serving; **behind** Durable on CRM/invoice email automation;
  **ahead** only on done-with-you WhatsApp/Social/Ads + India fit (doc 78) —
  which is exactly why WhatsApp delivery must not be faked by a BSP claim.
- Mistakes to avoid (docs 30/33/34): renewal/auto-charge surprises, domain
  lock-in, invented AI content, silent trust/exit terms. Hence: client owns
  domain, caps before AI key, template approval before WhatsApp selling.
- Library intake already vetted (docs 32/44), not re-litigated here:
  `node:dns/promises` Adopt; `tldts` Adopt-later; Cloudflare SDK + domain-sdk
  Reject; `resend`+React Email Adopt-gated (Brevo fallback); Vercel AI SDK
  Adopt-gated; Better Auth only on trigger; unofficial WhatsApp libs Reject
  (ban risk); Meta Cloud API direct for own notifications, multi-client
  Tech-Provider-vs-BSP model UNVERIFIED (doc 44).
- Doc 46 (agent skills) adds nothing installable for this lane — no skill/
  repo intake, so no hidden-instruction surface; provider APIs only.
- Current reality check vs docs: code chose **raw `fetch`** everywhere
  (no provider SDK installed — proof per area below). That is Adapt, not
  Adopt, of docs 32/44 picks; keep until a feature (HTML email, streaming)
  forces an SDK.

## 1. Custom domain serving (subdomain / own-domain / TLS)

- **Current (grep):** sites serve only at path `/site/[subdomain]`
  (`src/app/site/[subdomain]/page.tsx:10-12`, PUBLISHED-only). Domain choices
  save honestly: SUBDOMAIN→ACTIVE-but-path-only, BUY→PENDING_REGISTRATION,
  OWN→TXT verify via `dns.resolveTxt` (`src/lib/pdf-actions.ts:487-525`,
  token `_louisagent` TXT shown `src/app/dashboard/domain/page.tsx:160-161`;
  UI admits "separate subdomain address is not serving yet" `:76`).
  `registrarRegister()` is a stub returning `null`
  (`src/lib/integrations.ts:203-207`, called `pdf-actions.ts:465`).
  `src/middleware.ts` matcher = dashboard/admin only — **no host routing**.
  Domain model has host/kind/status/verificationToken, no TLS/DNS-state
  fields (`prisma/schema.prisma` model Domain).
- **Gap:** no host→site rewrite, no wildcard subdomain, no Vercel domain
  attach/verify/TLS automation, no registrar purchase, no www/apex redirect
  or canonical handling, regex host parsing (doc 32: `tldts` not installed).
- **Benchmark:** Shopify/Durable **behind** (theirs serve; ours saves intent).
- **Decision:** Adapt Vercel Domains API via server-only `fetch` (doc 32);
  Adopt `node:dns` (already used `pdf-actions.ts:5`); Adapt `tldts` later
  (MIT, maintained per doc 32 — **not installed**, verify at install);
  Reject Cloudflare SDK/domain-sdk/asking clients for DNS tokens.
  Intake: no new lib now; API token = full-project power → server-only,
  least scope available (UNVERIFIED what scopes Vercel offers), cost =
  Vercel plan/domain limits UNVERIFIED.
- **Next steps in order:** 1) brand domain bought by user + DNS to Vercel,
  `APP_URL` set (doc 76 step 2 — unlocks email/OAuth too). 2) Middleware host
  routing: `<name>.<brand>` + verified own-domain → rewrite to
  `/site/<subdomain>`, unknown host → 404, app host untouched; entitlement
  re-check stays in site page. 3) Wildcard domain on Vercel project +
  wildcard DNS record (plan eligibility UNVERIFIED). 4) Own-domain: after TXT
  verify, attach domain via Vercel API, show exact A/CNAME records from API
  response (never hardcode), poll verification + cert state into Domain
  status (needs schema fields — later code lane), ACTIVE only when TLS
  serves. 5) www↔apex redirect + canonical. 6) Registrar auto-buy last,
  client-as-registrant, spend cap (doc 76); manual registration until then.
- **Env names:** existing `APP_URL`, `REGISTRAR_API_KEY`, `REGISTRAR_PROVIDER`;
  new (not in code): `VERCEL_API_TOKEN`, `VERCEL_PROJECT_ID`, `VERCEL_TEAM_ID`.
- **Verification test:** test subdomain + one real own domain load the right
  published site over HTTPS with valid cert; unpublished/expired site 404s
  on its domain; wrong TXT never activates; app/dashboard unaffected.
- **Blocker/owner:** brand-domain purchase = **user pays**; routing/TLS code
  = Muse (later lane); registrar balance/KYC = user-only.

## 2. Transactional email

- **Current:** Resend via raw fetch, fail-closed, plain-text only, no
  HTML/attachment support (`src/lib/integrations.ts:117-133`); team notify
  with dedupe cap (`:135-150`); job queue parks mail when unconfigured
  (`src/lib/jobs.ts:74-86`). Callers: verify + reset only
  (`src/lib/actions.ts:84,189,356,390`) + team alerts. `resend` SDK /
  `@react-email/components` **not installed** (absent from `package.json`).
- **Gap:** no provider account/domain verified (SPF/DKIM/DMARC), no
  order/invoice/welcome/renewal/domain-expiry/support-reply templates
  (doc 33 list), invoice PDF cannot attach, quota/bounce handling unproven.
- **Benchmark:** Shopify email ease **behind** (theirs sends day one);
  Durable CRM/invoice **behind** (no invoice email at all yet).
- **Decision:** Adapt Resend API (already coded) over Adopt SDK — add SDK +
  React Email only when HTML templates are built (doc 44 pick, gated).
  Provider criteria if re-chosen: verified-domain sending, SPF/DKIM/DMARC,
  India-friendly billing/GST invoice (doc 44 flags Resend USD/no-GST gap,
  Brevo fallback), bounce webhooks, daily cap headroom, data region.
  Intake: no lib now; API key must be sending-only, domain-restricted
  (doc 76); free-tier limits UNVERIFIED (doc 76 reporting only).
- **Templates to build (in order):** verify, reset (exist, plain), welcome,
  order saved/confirmed, invoice (PDF attach/link), service Active/renewal
  reminder, domain verify/expiry, support reply, team alerts (exist).
- **Next steps:** 1) brand domain (above). 2) Resend account on
  `somilsharma700@gmail.com`, add domain, publish DKIM/SPF/DMARC exactly as
  dashboard shows. 3) Sending-only key → env. 4) HTML templates + attachment
  support in `sendEmail`. 5) Bounce/complaint webhook + admin visibility.
- **Env names:** `RESEND_API_KEY`, `EMAIL_FROM`, `TEAM_EMAIL` (all in code).
- **Verification test:** reset + invoice mail land in inbox (Gmail + one
  non-Gmail), SPF/DKIM/DMARC pass in headers, parked jobs drain, bounce
  recorded — evidence per doc 76 test 3.
- **Blocker/owner:** domain purchase user-pays; account/DNS/templates Muse;
  paid tier if caps hit = user billing.

## 3. Google OAuth

- **Current:** full hand-rolled flow exists — start with state+nonce+PKCE
  S256, scope `openid email profile`
  (`src/app/api/auth/google/start/route.ts:11-24`), callback verifies ID
  token via Google JWKS + `jose` (installed, `package.json:42`;
  `callback/route.ts:3,8,28-33`), `email_verified` required, account link by
  `googleSub`/email (`:35-38`), unlink route exists. Fail-closed without
  keys (`src/lib/easy-auth.ts:10-12`); redirect URI derived from `APP_URL`.
  No auth library (next-auth/Better Auth **not installed** — doc 44: keep
  custom, migrate only on trigger).
- **Gap:** no Google Cloud project/OAuth client/consent screen; keys absent
  and `GOOGLE_CLIENT_ID/SECRET` missing from `.env.example` (doc 76);
  consent branding needs brand domain + logo/privacy URL; unverified-app
  limits UNVERIFIED.
- **Benchmark:** Shopify/Google sign-in ease **behind** only on keys/consent
  (code path equal in shape, unproven live).
- **Decision:** Adapt hand-rolled OIDC + `jose`; Reject adding auth framework
  for this alone. Intake: `jose` already installed+imported (above); licence/
  maintenance not re-checked this lane — verify before any upgrade; no
  hidden instructions (library, not skill); cost: Google OAuth free
  (UNVERIFIED, confirm in console).
- **Next steps:** 1) brand domain + `APP_URL` final (redirect URI must match
  exactly: `<APP_URL>/api/auth/google/callback`). 2) Google Cloud project on
  `somilsharma700@gmail.com`, consent screen: app name Agent Louis, support
  email same, privacy/terms URLs on brand domain. 3) Web OAuth client with
  that one redirect URI (+ localhost only if dev needed, separate client).
  4) Keys → Vercel env; add names to `.env.example` (code lane). 5) Publish
  consent screen / verification if Google requires it for profile scope.
- **Env names:** `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `APP_URL`.
- **Verification test:** new Google user → dashboard; existing email user
  links without duplicate; wrong-state/unverified-email rejected; unlink
  then password login still works (doc 76 test 6).
- **Blocker/owner:** Muse (browser, Google sign-in); user only if Google
  demands account verification. No money/KYC.

## 4. AI provider (cap / cost guard / fallback)

- **Current:** OpenAI-compatible raw fetch, fail-closed to template copy
  (`src/lib/integrations.ts:152-193`, input delimited as data, output
  length-capped); builder path capped per-user 50/day + global cap + call
  log incl. failures (`src/lib/pdf-actions.ts:589-614`); consultant path
  capped + deterministic fallback + cost-estimate log (`src/lib/ai.ts:72-109`,
  estimate labelled not-a-price `:29-31`). AI SDK **not installed**.
- **Gap:** no provider account/key/billing; **cap bypass:** `AI_DRAFT` job
  calls `aiDraftCopy` directly with no cap/log (`src/lib/jobs.ts:87-95`) —
  fix before key goes live; no provider-side spend limit set; no second
  provider fallback (fallback = template/deterministic, which is honest);
  per-plan AI allowance not tied to entitlement.
- **Benchmark:** Durable AI speed **behind** (no key = no AI draft); cost
  guard shape **equal/ahead** of typical builder (caps+log before launch).
- **Decision:** Adapt OpenAI-compatible fetch (provider swappable via env);
  Adopt-gated Vercel AI SDK only if streaming/structured output needed
  (Apache-2.0, churn risk — doc 32; not installed). Reject Langfuse/DeepEval/
  Ragas now (doc 32). Intake: no lib now; key server-only; model prices
  UNVERIFIED — choose model only after checking provider pricing page;
  provider data-use terms to check before sending client business data.
- **Next steps:** 1) close `AI_DRAFT` cap/log bypass. 2) Provider account on
  `somilsharma700@gmail.com`, user adds billing + provider-side hard spend
  limit. 3) Set caps env **before** key. 4) Key → env, smallest model that
  passes fixed draft eval cases (no invented prices/reviews). 5) Admin cost
  view from `AiCallLog` vs provider invoice reconciliation.
- **Env names:** `AI_API_KEY`, `AI_PROVIDER_URL`, `AI_MODEL`,
  `AI_GLOBAL_DAILY_CAP` (all in code/`.env.example`).
- **Verification test:** draft generates with key; cap hit → template copy,
  no error, no provider call; provider down → fallback; log count = provider
  usage count for the day.
- **Blocker/owner:** billing = **user-only**; cap fix + wiring = Muse.

## 5. WhatsApp BSP / WABA

- **Current:** template-send adapter only, Meta Cloud API shape, no template
  parameters/components, fail-closed (`src/lib/integrations.ts:210-233`);
  **zero callers** — only admin status display
  (`src/app/admin/page.tsx:84`); delivery is team-manual and labelled so.
  No WhatsApp library installed (correct per doc 44 ban-risk reject).
- **Gap:** no WABA/number/BSP, no approved templates, no opt-in record, no
  webhook (delivery/reply), no per-client vs own-number model decided
  (Tech Provider vs BSP UNVERIFIED, doc 44), payer undecided.
- **Benchmark:** India WhatsApp platforms (AiSensy/Interakt/WATI, doc 29)
  **behind** on automation; **ahead** only if done-with-you stays honest.
- **Decision:** Adapt Meta Cloud API direct for own notifications first
  (doc 44); BSP (AiSensy first pilot per doc 44) only when multi-client
  sending is sold — verify number portability + per-message/conversation
  fees before choosing (all UNVERIFIED). Reject unofficial libs.
  Intake: no lib; token server-only, scoped to WABA; template category
  (utility vs marketing) decides cost/approval — confirm in Meta console.
- **Payer rule to decide before selling:** platform conversation fees either
  in plan price (cap included messages) or client-paid via own WABA —
  never unlimited-included. Decision = user.
- **Templates to get approved (utility first):** order confirmed, invoice/
  payment reminder, service Active, renewal reminder, domain expiry,
  support reply; marketing templates only with opt-in.
- **Next steps:** 1) decide payer + own-vs-client number model. 2) Meta
  business verification (user) + WABA + display number. 3) BSP or direct
  Cloud API token → env. 4) Submit templates, wait approval. 5) Wire
  callers + opt-in capture + webhook + per-client message cap/log.
- **Env names:** `WHATSAPP_BSP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` (in code);
  new later: `WHATSAPP_WABA_ID`, `WHATSAPP_WEBHOOK_VERIFY_TOKEN`.
- **Verification test:** approved utility template delivered to a real
  number, webhook status recorded, unapproved/opted-out send refused,
  cap stops sends.
- **Blocker/owner:** business verification/KYC + number + fees =
  **user-only**; wiring/templates drafting = Muse. Slow — start only when
  WhatsApp plan actually sells (doc 76).

## Devil's Advocate (this lane)

Objection: "Five prep areas, zero connected — this doc is machinery;
Shopify/Durable already serve domains and send mail, so prep without a
brand domain + permanent DB is theatre, and the AI cap bypass shows the
guards aren't real yet." Answer: correct on sequence — everything here is
gated behind doc 72 §20.1–2 prerequisites and the brand-domain purchase;
this lane's only job is that when the user pays/verifies, connection is a
checklist not a research project. The `AI_DRAFT` bypass is named as step 1
before any key, precisely so caps are proven before money. Remaining risk:
provider terms/fees marked UNVERIFIED may change choices at connection time.

## Guardian verdict

PASS for docs-only scope: single file, no code/env/DB/deploy touched, no
fake connection claimed, env names only, fees/limits UNVERIFIED where
unchecked, one account email, payment/GST/legal deferred last, benchmark
equal/behind/ahead stated without scores. Status of every area: **NOT
TESTED** until its verification test passes with evidence (doc 78).
