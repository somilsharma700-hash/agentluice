# 76 — Launch prep checklist: payment / domain / email / legal readiness

Date: 19 Dec 2026. Prep only — nothing here is connected yet, and nothing in
this doc claims otherwise. No account was created for this doc. Account
creation happens in the parent/browser step; KYC and money steps are
**user-only, always**.

**One email for every account: `somilsharma700@gmail.com`.** No other email
anywhere (owner rule, 19 Dec). Never put a secret value in chat, in this
repo, or in a doc — env var **names only** below; values go straight into
Vercel → Project → Settings → Environment Variables (Production scope).

## Honest status today (verified in code, 19 Dec)

- Live site runs on temporary SQLite preview DB; test payment is ON by
  owner decision (`ALLOW_TEST_PAYMENTS`, auto-expires
  `ALLOW_TEST_PAYMENTS_UNTIL`, default 2027-01-31). Real money = **No-Go**
  until every P0 row below is checked.
- Code adapters already exist and fail closed without keys:
  Razorpay order/signature/webhook/refund (`src/lib/integrations.ts`,
  `src/app/api/webhooks/razorpay/route.ts`), Resend email, Google login,
  WhatsApp BSP template send, AI draft copy. Registrar adapter is a
  **stub**: `registrarRegister()` returns `null` until a provider is
  chosen and implemented — domain choices save as pending, never fake.
- Legal identity settings exist but are empty (`src/lib/settings.ts`:
  `legal.*`, `tax.*`, `contact.*` in Admin → Settings). GST cannot be
  switched on without real legal name + address + GSTIN (validated).
  Terms/Privacy pages are final-ready drafts, **not lawyer-signed**.
- Gap found: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and
  `ALLOW_TEST_PAYMENTS_UNTIL` are read by code but missing from
  `.env.example` — add names there in the next code bundle.

## Accounts needed (exact list)

| # | Account | Why | Who does it | Money/KYC |
|---|---|---|---|---|
| 1 | GitHub `somilsharma700-hash/agentluice` | code | exists | — |
| 2 | Vercel | hosting, env vars, cron, domains | exists (verify login email) | paid plan only if limits hit — unverified |
| 3 | Neon (PostgreSQL) | permanent database, PITR backups | parent browser w/ Google sign-in; user if login stalls | free tier first — unverified limits |
| 4 | Domain registrar + DNS (recommend Cloudflare for DNS; registrar choice §Domain) | own brand domain, email DNS, client domains later | parent browser; **user pays** for domain | user-only payment |
| 5 | Resend | transactional email (reset, invoices, notifications) | parent browser w/ Google sign-in | free tier reported 3,000/mo, 100/day — **unverified, check pricing page** |
| 6 | Razorpay | real payments | **USER ONLY** (KYC in user's name) | KYC + bank; fee reported ~2% + GST on fee — **unverified** |
| 7 | Google Cloud (OAuth client) | "Continue with Google" login | parent browser w/ Google sign-in | free |
| 8 | AI provider (OpenAI-compatible) | builder draft copy + consultant | parent browser; user adds billing | user-only billing; cap via `AI_GLOBAL_DAILY_CAP` |
| 9 | Meta WhatsApp Business / BSP | WhatsApp service automation | later phase; user business verification | user-only verification |
| 10 | Sentry (optional) | error monitoring | parent browser | free tier — unverified |
| 11 | Uptime monitor (optional, e.g. any pinger on `/api/health`) | downtime alert | parent browser | free tier — unverified |

## Order of connection (do in this sequence)

0. **Decisions first (user, 5 min):** final brand domain name; legal
   entity type (individual / proprietorship / company — Razorpay business
   type **cannot be changed after signup**, per Razorpay FAQ reporting —
   unverified, confirm on signup screen); final plan prices; refund rule.
1. **Neon PostgreSQL** → set `DATABASE_URL`, remove `ALLOW_SQLITE_PREVIEW`,
   deploy, confirm `/api/health` says `"db":"postgres"`, enable PITR.
   Everything else is pointless on a resetting DB.
2. **Own domain + DNS** → buy brand domain (user pays), point DNS to
   Vercel, set `APP_URL` to the real domain, verify HTTPS. This unlocks
   email verification, Razorpay website checks and Google OAuth origins.
3. **Resend** → add domain, publish DKIM/SPF/DMARC records (below),
   create **Sending-access** API key restricted to the domain, set
   `RESEND_API_KEY`, `EMAIL_FROM` (on verified domain), `TEAM_EMAIL`.
4. **Legal identity** → fill Admin → Settings `legal.*` + `contact.*`
   with real values; lawyer/CA reviews Terms/Privacy/refund; only then
   enable `tax.enabled` if GST-registered.
5. **Razorpay (user-only KYC)** → complete activation, add webhook
   (`<APP_URL>/api/webhooks/razorpay`), set the three `RAZORPAY_*` vars,
   test with test keys first, then live keys, then **remove
   `ALLOW_TEST_PAYMENTS`** in the same deploy.
6. **Google OAuth** → create OAuth client, authorised redirect URI
   `<APP_URL>/api/auth/google/callback`, set `GOOGLE_CLIENT_ID/SECRET`.
7. **Ops hardening** → `CRON_SECRET` set (Vercel cron already in
   `vercel.json`, daily 03:00 UTC), `MFA_ENCRYPTION_KEY` set + admin MFA
   enrolled (docs/52), optional `SENTRY_DSN`, uptime ping on `/api/health`.
8. **Later / on demand:** AI key (`AI_API_KEY` + billing), WhatsApp BSP
   (`WHATSAPP_BSP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`), registrar API for
   auto-registering client domains (needs provider choice + code).

## Per-integration readiness

### Razorpay (payments) — USER ONLY
- Signup email `somilsharma700@gmail.com`; choose business type carefully
  (individual/unregistered vs proprietorship vs company — decides KYC docs
  and reportedly cannot be changed later; unverified).
- KYC docs (Razorpay docs, checked via search 19 Dec — dashboard wins if
  it asks differently):
  - Individual/unregistered: personal PAN, address proof (Aadhaar/voter
    ID/passport or DigiLocker; CKYC auto-fetch tried first), bank account
    number + IFSC (savings OK; ₹1 verification; cancelled-cheque video
    only if that fails). GST/current account not mandatory.
  - Proprietorship: proprietor PAN + address proof, bank details, **2
    business proofs** from: Udyam/MSME, GST certificate, Shop &
    Establishment, IEC, postpaid mobile bill (at least one should be
    GST or Udyam, per reporting).
  - Company/LLP/partnership: business PAN, incorporation docs, signatory
    PAN/address proof, board resolution/POA, beneficial-owner declaration.
- Website checks before live keys: live site with About, Contact,
  Pricing, Terms, Privacy, Refund pages + sample invoice; test login if
  payment needs sign-in (reporting, unverified — our pages exist; refund
  content lives in Terms, confirm a standalone refund page is/isn't needed).
- Env: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`.
  Webhook events to enable: payment captured/failed + refund processed
  (confirm exact event names in dashboard against
  `src/app/api/webhooks/razorpay/route.ts` before go-live).
- Nobody but the user enters PAN/Aadhaar/bank details. Muse never sees them.

### Resend (email)
- Needs the brand domain first (step 2). Without a verified domain,
  Resend only sends test mail to the account's own address.
- DNS records Resend shows in dashboard (add exactly as shown):
  DKIM TXT at `resend._domainkey`, SPF TXT + MX on `send` subdomain,
  plus our own DMARC TXT at `_dmarc` starting `p=none`, tighten later.
  Verification minutes–72h (reporting, unverified).
- API key: **Sending access**, restricted to the one domain.
- Env: `RESEND_API_KEY`, `EMAIL_FROM`, `TEAM_EMAIL`.
- Watch the daily cap (reported 100/day free): password resets + invoices
  must never silently queue past it; job queue parks mail when provider
  is absent (docs/47), but a quota rejection needs monitoring.

### Domain (own brand + client domains)
- Own brand domain: user chooses name, user pays; DNS on Cloudflare
  (free) recommended for fast records + future registrar API; point
  apex/`www` to Vercel per Vercel's domain screen; set `APP_URL`.
- Client domains today: choice saved as pending registration, team
  registers manually in client's name — honest, keep until volume hurts.
- Auto-registration later needs: provider choice + implementing
  `registrarRegister()` + prepaid balance/spend cap + registrant-contact
  handling (client owns the domain — never register client domains in
  our name). Research snapshot (unverified, Dec 2026 reporting):
  Porkbun API (no minimum, dry-run, spend cap, per-domain API opt-in),
  NameSilo (API key, needs card/funds), Cloudflare Registrar API (beta,
  no renewals via API, Cloudflare DNS required), Namecheap (threshold:
  20 domains / $50 balance / $50 spent / SSL + IP whitelist — poor fit
  for serverless). Env slots: `REGISTRAR_API_KEY`, `REGISTRAR_PROVIDER`.
- Own-domain serving for client sites (host routing) is **not** live yet
  (sites serve at `/site/<name>`; docs/41) — separate code task before
  promising client custom domains as live.

### Legal / tax / trust
- [ ] Legal entity decided + name/address final (Admin → Settings `legal.name`, `legal.address`, `legal.placeOfSupply`)
- [ ] GST: registered or not; if yes real GSTIN + SAC code (`tax.sacCode`), rate/inclusive decided with CA; if no, GST stays OFF and invoices show no tax — CA confirms threshold position
- [ ] Grievance officer name/email/phone (`legal.grievance*`) — required for Indian e-commerce/IT rules; CA/lawyer confirms exact wording
- [ ] Public contact: `contact.phone/whatsapp/email/supportHours` real and staffed
- [ ] Terms, Privacy, refund/cancellation reviewed + signed off by lawyer; remove any draft/test-payment wording at go-live
- [ ] Final prices, deliverable caps, refund rule, renewal/cancel terms owner-approved (currently working assumptions)
- [ ] Invoice sample checked by CA (seller identity, GST breakup, place of supply)
- [ ] Data/privacy: retention already coded (docs/47); DPDP Act notice/consent wording lawyer-checked — unverified requirement, ask lawyer

### Google login / AI / WhatsApp / ops
- Google: OAuth consent screen (app name Agent Louis, support email
  `somilsharma700@gmail.com`), redirect URI exact match with `APP_URL`.
- AI: key + billing by user; `AI_PROVIDER_URL`, `AI_MODEL`,
  `AI_GLOBAL_DAILY_CAP` set before key goes live (cost kill-switch).
- WhatsApp: Meta business verification + template approval is user-only
  and slow — start early only if WhatsApp plan sells; manual delivery
  until then (already honest in product).
- Ops: `CRON_SECRET`, `MFA_ENCRYPTION_KEY` (docs/52 break-glass),
  `ADMIN_SEED_EMAIL/PASSWORD` rotated, `ALLOW_DEV_RESET_LINK` never set
  in production, `DEMO_SEED_*` unset in production.

## Env vars — names only (values only in Vercel, never chat/repo)

P0 launch: `DATABASE_URL`, `APP_URL`, `RESEND_API_KEY`, `EMAIL_FROM`,
`TEAM_EMAIL`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`,
`RAZORPAY_WEBHOOK_SECRET`, `CRON_SECRET`, `MFA_ENCRYPTION_KEY`,
`ADMIN_SEED_EMAIL`, `ADMIN_SEED_PASSWORD`.
Remove at go-live: `ALLOW_TEST_PAYMENTS`, `ALLOW_SQLITE_PREVIEW`,
`ALLOW_DEV_RESET_LINK`, `DEMO_SEED_EMAIL`, `DEMO_SEED_PASSWORD`,
`SEED_ROTATE_ADMIN` (after one rotation).
P1: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SENTRY_DSN`.
Later: `AI_API_KEY`, `AI_PROVIDER_URL`, `AI_MODEL`, `AI_GLOBAL_DAILY_CAP`,
`WHATSAPP_BSP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `REGISTRAR_API_KEY`,
`REGISTRAR_PROVIDER`. (`ADMIN_CREDENTIALS_FILE` is local-only.)

## Verification tests (each must pass with evidence before "live")

1. DB: `/api/health` → `ok:true, db:"postgres"`; signup → redeploy →
   same account still logs in; backup export + restore round-trip on a
   scratch DB; PITR restore point visible in Neon console.
2. Domain/HTTPS: brand domain + `www` load with valid cert; old
   `agentluice.vercel.app` redirects or is retired deliberately.
3. Email: password-reset mail arrives in inbox (not spam) at Gmail +
   one non-Gmail address; SPF/DKIM/DMARC = pass in message headers;
   team notification mail arrives; Resend dashboard shows delivered.
4. Razorpay test keys: full checkout with Razorpay test card/UPI →
   order paid, service Active, invoice PDF correct, webhook received
   (dashboard log 200), duplicate webhook does not double-activate,
   refund from admin revokes + unpublishes.
5. Razorpay live: one real ₹-small purchase by owner → settlement hits
   bank (reported T+2 working days, unverified) → refund it → money back.
   Only after this: `ALLOW_TEST_PAYMENTS` removed, re-verify checkout
   shows real gateway and test orders excluded from revenue.
6. Google login: new user via Google → dashboard; existing email user
   linking does not duplicate account.
7. Legal: invoice PDF shows real legal name/address/GSTIN (or no tax
   block if unregistered); Terms/Privacy/footer show real contact +
   grievance details; no placeholder/draft wording anywhere public.
8. Ops: cron run visible (jobs processed, dead-letter empty), admin MFA
   login works, `/api/health` pinger alerting tested by pausing once.
9. Regression: `test:smoke`, `test:pdf-flow`, `test:edge`,
   `test:security`, `test:acceptance`, `test:rbac`, `test:mfa` green on
   the launch build; live-preview suite against production URL.

**Go/No-Go gate:** real customers + real money only when P0 env set,
tests 1–5 + 7 passed with evidence, legal sign-off done, and delivery
staffed. Anything less stays labelled test payment, honestly.

## Sources (checked 19 Dec 2026; dashboard/official page wins)
- Razorpay KYC: https://razorpay.com/docs/payments/business-types-kyc-documents
- Razorpay documents guide: https://razorpay.com/blog/documents-required-for-payment-gateway
- Resend DNS/free-tier reporting: https://docs.frontmail.dev/services/resend/ (third-party, unverified)
- Registrar API reporting: https://tld.reviews/blog/domain-registrar-api-access-and-mcp-servers (third-party, unverified)
- Internal: docs/41, docs/47, docs/52, `.env.example`, `src/lib/integrations.ts`, `src/lib/settings.ts`

Devil's Advocate: the longest pole is not code — it's user-only KYC +
legal sign-off + domain purchase; starting Razorpay KYC before the
domain/legal pages are final risks rejection loops. Guardian: no fake
connection claimed, no secret values anywhere, one email only, KYC
stays with the user.
