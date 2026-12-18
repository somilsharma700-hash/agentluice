# AgentLuice Phase 1 — Backend, Data & Security Build Spec

> Source: `workspace/user/files/AgentLuice_Strategy__1_.pdf.pdf` (3 pages, read 2026-12-18).
> Scope is ONLY Phase 1 as confirmed by the owner: monthly/yearly plans
> (Website, WhatsApp, Social Media, Ads), admin orders/inquiries/invoices,
> client dashboard, domain options (subdomain / buy domain / connect own
> domain), Active/Upgrade entitlements, free/paid template library with
> purchase, and an AI website-builder project flow (template + fixed prompts
> → generate → preview → publish). GEO/AI is shown in the PDF dashboard
> mock only as an Inactive/Upgrade tile — it is **not** a Phase 1 service to
> build; keep it as a non-purchasable "coming soon" tile or omit it. Do not
> build voice agents, inventory/e-commerce OS, copilot, or repeat-order
> automation in Phase 1.
>
> Honesty rule for today: anything that needs a real third-party account
> (Razorpay live keys, domain registrar, WhatsApp Business API, AI provider)
> must run in an explicit **test/manual mode** that is labelled as such in
> the UI and in the database. Never fake a real transaction, a real domain
> registration, or a real WhatsApp send.

---

## 1. Exact stack & libraries (feasible to finish today)

One deployable monolith. No microservices, no separate API server — that is
the only way frontend + backend + auth + payments ship in one day.

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js (App Router) + TypeScript**, Node 24 (present on this machine) | Marketing site (7–12 pages), client dashboard, admin dashboard, API route handlers and server actions in one codebase |
| DB (today/local) | **SQLite via Prisma** (`file:./dev.db`) | Zero setup, works offline, demo-able today |
| DB (production) | **PostgreSQL** (Neon/Supabase/Railway) via same Prisma schema | SQLite cannot handle concurrent writes / multiple instances; schema must avoid SQLite-only types so the switch is a `DATABASE_URL` + provider change |
| ORM/migrations | **Prisma** (`prisma migrate dev`, `prisma db seed`) | Typed queries, migrations, seed script |
| Auth | **Custom session auth** (see §5) — do NOT add Auth.js/Clerk today | Fewer moving parts, full control of admin/client role split, no external account needed. Libraries: `bcryptjs` (password hash, pure JS, no native build), `jose` or Node `crypto` for opaque session tokens |
| Validation | **Zod** on every server action / route handler input | One schema shared by form + server; server re-validates always |
| Payments | **Razorpay** Node SDK (`razorpay`) + Razorpay Checkout JS, **test mode** until live keys + KYC exist | India-first: UPI/cards/netbanking, GST invoices, webhooks |
| Email | **Resend** or SMTP via `nodemailer`; fallback = log-to-console + `email_outbox` table | Password reset / invoice mail must not silently vanish |
| File/image | Local `public/uploads` today → **S3-compatible storage** (Cloudflare R2) in prod; `sharp` for resize/validate | See §11 |
| AI generation | Provider-agnostic adapter: OpenAI-compatible HTTP API via `fetch` (no SDK lock-in); deterministic template-content fallback when no key | See §10.4 — site must still generate without a key |
| DNS checks | Node built-in `dns/promises` (`resolveTxt`, `resolveCname`, `resolve4`) | No dependency, real verification for connect-own-domain |
| Rate limiting | In-memory token bucket today (`Map`), Upstash Redis in prod | Login/inquiry/builder endpoints |
| IDs | `cuid()` (Prisma default) for internal PKs; human numbers for orders/invoices (§8) | Never expose sequential user IDs in URLs |
| Money | **Integer paise** everywhere (`Int`), never floats | ₹1 = 100 paise; formatting only at display |
| Dates | UTC in DB, `Asia/Kolkata` only for display/invoice date | Expiry maths must not drift by timezone |
| Tests | **Vitest** for unit/integration on services; Playwright only if time remains | §15 checklist is the minimum |

Explicitly **not** today: Redis queues, websockets, separate CRM purchase
(PDF says "a paid CRM can be used" — Phase 1 admin dashboard *is* the CRM;
buying one today adds cost + integration risk), GraphQL, tRPC (server
actions + route handlers are enough).

### 1.1 Code layout (backend-owned paths)

```
src/
  lib/
    db.ts            # Prisma client singleton
    auth.ts          # session create/read/destroy, requireUser/requireAdmin
    passwords.ts     # bcrypt hash/verify, reset tokens
    entitlements.ts  # hasActiveService(userId, serviceKey) — single source of truth
    money.ts         # paise <-> rupees, GST split
    numbering.ts     # order/invoice number allocation (transactional)
    razorpay.ts      # client + signature verification
    domains.ts       # validation, reserved words, DNS verification
    builder.ts       # project generation, versioning, publish
    ai.ts            # provider adapter + fallback generator
    mail.ts          # outbox + sender
    audit.ts         # audit log writer
    ratelimit.ts
    validation/      # zod schemas per feature
  app/
    api/             # route handlers: webhooks, uploads, public site render
    (marketing)/     # public pages
    (client)/dashboard/...
    (admin)/admin/...
prisma/schema.prisma
prisma/seed.ts
```

Rule: **all business logic lives in `src/lib/*` service functions**, pages
and actions are thin wrappers. This is what makes the §15 tests possible
and stops the same entitlement check being copy-pasted (and diverging).

---

## 2. Roles & tenancy model

- Two roles only in Phase 1: `ADMIN` (AgentLuice team) and `CLIENT`.
  No sub-roles, no team invites for clients — PDF does not ask for them.
- **One client account = one business.** All client-owned rows carry
  `userId`. There is no separate `Organization` table in Phase 1; adding
  one later is a migration, pretending multi-seat exists today is scope creep.
- Admin accounts are **never self-registered**. They are created only by
  the seed script or by an existing admin (admin-only action). Public
  signup always creates `CLIENT`, and the role field must never be accepted
  from client input (mass-assignment loophole, §14.1).
- Every client query is scoped `where: { userId: session.userId }`.
  Fetching by ID alone (`findUnique({ where: { id } })`) on a client-owned
  row is a bug even if the UI never links to it — IDs leak via invoices,
  preview URLs and logs. Use `findFirst({ where: { id, userId } })` and
  return 404 (not 403) on miss, so existence of other clients' data is not
  confirmed.

---

## 3. Database schema

Conventions: `id String @id @default(cuid())`, `createdAt`, `updatedAt` on
every table; money = `Int` paise; enums as Prisma enums (Postgres-safe;
on SQLite Prisma stores them as strings — acceptable). Soft-delete only
where stated; everything financial is **never deleted**, only status-changed.

### 3.1 Identity & sessions

**User**
| field | type | notes |
|---|---|---|
| id | cuid | |
| email | String unique | stored lowercased/trimmed; unique index is the duplicate-account guard |
| passwordHash | String | bcrypt, cost 12 |
| name | String | |
| phone | String? | E.164-ish, validated `^[6-9]\d{9}$` for Indian mobiles if present |
| businessName | String? | shown on invoices/sites |
| role | enum `ADMIN \| CLIENT` | default `CLIENT` |
| status | enum `ACTIVE \| SUSPENDED` | suspended = cannot log in, data retained |
| emailVerifiedAt | DateTime? | null until verified; Phase 1 may allow login unverified but must block password-reset abuse (see §5) |
| gstin | String? | client's GSTIN for B2B invoices, format-validated |
| billingAddress | String? | invoice address block |
| stateCode | String? | 2-digit GST state code, drives CGST/SGST vs IGST |
| lastLoginAt | DateTime? | |
| failedLoginCount / lockedUntil | Int / DateTime? | brute-force lockout (§5) |

**Session**
| field | type | notes |
|---|---|---|
| id | cuid | |
| userId | FK → User, cascade delete | |
| tokenHash | String unique | SHA-256 of the opaque cookie token; raw token never stored |
| expiresAt | DateTime | 30 days, sliding refresh after 24h |
| ip, userAgent | String? | for audit / "sign out everywhere" |
| createdAt | | |

**PasswordResetToken**: `id, userId FK, tokenHash unique, expiresAt (1h), usedAt?`
Single-use, hashed at rest, invalidates all sessions on successful reset.

### 3.2 Catalogue: plans & templates

**Plan** (the 4 services; seeded, admin-editable price)
| field | type | notes |
|---|---|---|
| id, key | `WEBSITE \| WHATSAPP \| SOCIAL \| ADS` unique | key is code-facing, never rename after launch |
| name, description, featuresJson | String / Json | features list for pricing page |
| monthlyPricePaise, yearlyPricePaise | Int | **PDF gives no prices — seed with clearly-marked placeholder prices and an admin screen to change them; do not present placeholders as final to a real customer** |
| gstRatePercent | Int default 18 | |
| isActive | Boolean | hide from sale without deleting history |
| sortOrder | Int | |

Price changes must **never** rewrite existing orders/subscriptions — those
snapshot price at purchase (§3.3). This is a classic loophole: editing a
plan price silently changing what an existing client "paid".

**Template**
| field | type | notes |
|---|---|---|
| id, slug unique, name, category | | e.g. salon, restaurant, clinic, gym, retail |
| tier | enum `FREE \| PAID` | |
| pricePaise | Int | 0 for FREE; one-time purchase |
| previewImageUrl | String | |
| structureJson | Json | sections/pages skeleton the builder fills |
| promptSuggestionsJson | Json | the PDF's "fixed set of prompt suggestions per template" — fixed questions with keys, e.g. businessName, tagline, services[], phone, city |
| isActive, sortOrder | | |

### 3.3 Commerce: orders, payments, subscriptions, invoices

**Order** — one checkout attempt (plan purchase/renewal/upgrade, template
purchase, domain purchase). A cart is **not** needed in Phase 1: one order =
one item type, quantity 1. Multi-item carts are scope creep today.
| field | type | notes |
|---|---|---|
| id | cuid | |
| orderNumber | String unique | human number, §8 |
| userId | FK | |
| kind | enum `PLAN \| TEMPLATE \| DOMAIN` | |
| planId / templateId | FK? | exactly one set, enforced in service layer |
| billingCycle | enum `MONTHLY \| YEARLY`? | for PLAN |
| domainName | String? | for DOMAIN |
| amountPaise, gstPaise, totalPaise | Int | **snapshotted at order creation**, server-computed from Plan/Template rows — never accepted from the browser |
| status | enum `CREATED \| PAID \| FAILED \| CANCELLED \| REFUNDED` | |
| razorpayOrderId | String? unique | null in manual/test fallback |
| idempotencyKey | String unique | client-generated UUID per checkout click; prevents double-charge on double-click/retry (§14.6) |
| expiresAt | DateTime | unpaid orders expire in 30 min, freeing domain/template holds |
| paidAt | DateTime? | |

**Payment** — every attempt, including failures (support/audit trail)
| field | type | notes |
|---|---|---|
| id, orderId FK, userId FK | | |
| provider | enum `RAZORPAY \| MANUAL_TEST` | MANUAL_TEST is the honest fallback, §12 |
| providerPaymentId | String? unique | Razorpay payment id; unique = webhook replay guard |
| amountPaise | Int | must equal order total or payment is rejected/flagged |
| status | enum `SUCCESS \| FAILED \| REFUNDED` | |
| method | String? | upi/card/netbanking |
| rawPayloadJson | Json? | webhook body, for dispute evidence; strip secrets |
| verifiedAt | DateTime? | set only after signature verification |

**Subscription** — the entitlement record. This table, and only this
table, decides Active vs Upgrade.
| field | type | notes |
|---|---|---|
| id, userId FK, planId FK | | `@@unique([userId, planId])` — one row per client per service, renewed in place |
| status | enum `ACTIVE \| EXPIRED \| CANCELLED \| PAST_DUE` | derived/maintained per §7 |
| billingCycle | enum | last purchased cycle |
| currentPeriodStart, currentPeriodEnd | DateTime | entitlement window |
| autoRenew | Boolean default false | Phase 1 = manual renewal; do not promise auto-debit without Razorpay Subscriptions + mandates |
| sourceOrderId | FK | last order that extended it |
| cancelledAt | DateTime? | access continues till period end |

**Invoice**
| field | type | notes |
|---|---|---|
| id, invoiceNumber unique | | §8, sequential per financial year, no gaps for issued invoices |
| orderId FK unique, userId FK | | one invoice per paid order |
| issuedAt | DateTime | |
| sellerName, sellerGstin, sellerAddress, sellerStateCode | String | snapshot from env/config at issue time |
| buyerName, buyerGstin?, buyerAddress?, buyerStateCode? | | snapshot from user profile at issue time |
| lineItemsJson | Json | description, SAC code (9983xx for IT/marketing services — confirm with CA), qty, rate, taxable value |
| taxablePaise, cgstPaise, sgstPaise, igstPaise, totalPaise | Int | §8.2 |
| amountInWords | String | Indian numbering (lakh/crore) |
| status | enum `ISSUED \| CREDIT_NOTE_ISSUED` | invoices are immutable; corrections = credit note, never edit/delete |
| pdfUrl | String? | generated on demand if null |

**TemplatePurchase**: `id, userId FK, templateId FK, orderId FK, purchasedAt`,
`@@unique([userId, templateId])` — buying twice must be impossible, and
checkout must check this before creating an order.

### 3.4 Inquiries (leads)

**Inquiry**
| field | type | notes |
|---|---|---|
| id | cuid | |
| name, phone, email?, businessName? | | public form + logged-in upgrade clicks |
| serviceKey | enum? | which plan they asked about |
| message | String | length-capped |
| source | enum `CONTACT_FORM \| PRICING_PAGE \| DASHBOARD_UPGRADE \| TEMPLATE_PAGE` | |
| status | enum `NEW \| CONTACTED \| CONVERTED \| CLOSED` | admin pipeline |
| assignedToId | FK → User? (admin) | |
| userId | FK? | set if logged in |
| notesJson / internalNotes | | admin-only, never returned to client APIs |

Public inquiry endpoint is the #1 spam/abuse surface: rate limit +
honeypot field + length caps + no HTML rendering of message in admin
(escape on display — stored-XSS via inquiry name/message is a real
loophole, §14.9).

### 3.5 Domains

**Domain**
| field | type | notes |
|---|---|---|
| id, userId FK | | |
| kind | enum `SUBDOMAIN \| PURCHASED \| CONNECTED` | PDF's three options |
| hostname | String unique | full hostname, lowercased, punycode-normalised; unique across ALL clients |
| status | enum, §9.2 | `PENDING \| ACTIVE \| DNS_PENDING \| VERIFIED \| FAILED \| EXPIRED \| RELEASED` |
| registrar | String? | e.g. Namecheap / manual |
| registeredAt, expiresAt | DateTime? | for PURCHASED |
| verificationToken | String? | TXT record value for CONNECTED |
| dnsLastCheckedAt, dnsDetailsJson | | last check result for support |
| isPrimary | Boolean | one primary per client (service-layer enforced) |
| projectId | FK? → BuilderProject | which site it serves |

### 3.6 Builder

**BuilderProject**
| field | type | notes |
|---|---|---|
| id, userId FK, templateId FK | | |
| name | String | business/site name |
| status | enum `DRAFT \| GENERATED \| PUBLISHED \| UNPUBLISHED \| ARCHIVED` | §10.3 |
| promptAnswersJson | Json | answers to the template's fixed prompts |
| currentVersionId | FK? → ProjectVersion | |
| publishedVersionId | FK? → ProjectVersion | what the public sees; may lag current |
| publishedAt | DateTime? | |
| generationCount | Int | cost/abuse control (§10.4) |

**ProjectVersion** (immutable snapshots — never edit in place)
| field | type | notes |
|---|---|---|
| id, projectId FK, versionNumber Int | | `@@unique([projectId, versionNumber])` |
| contentJson | Json | full structured site content (sections, text, image refs, colours) |
| generatedBy | enum `AI \| FALLBACK \| MANUAL_EDIT` | honesty about how content was made |
| promptSnapshotJson | Json | answers used for this version |
| createdAt, createdById | | client or admin-assisted |

Content is **structured JSON rendered by our own components**, never raw
HTML from the AI or the client. Raw-HTML storage = stored XSS on the
client's own published site + on any admin preview (§14.10). This is the
single most important builder decision.

### 3.7 Ops tables

**AuditLog**: `id, actorId FK?, actorRole, action String, entityType,
entityId, beforeJson?, afterJson?, ip?, createdAt`. Append-only; no update/
delete code path exists. §13.

**EmailOutbox**: `id, to, template, payloadJson, status QUEUED|SENT|FAILED,
attempts, lastError, createdAt, sentAt`. Mail is queued in the same DB
transaction as the business event, sent after commit — a mail failure must
never roll back a payment, and a payment must never lose its invoice mail.

**SequenceCounter**: `id (key), value Int` for order/invoice numbering,
incremented inside a transaction (§8). On Postgres this becomes a real
sequence or `SELECT ... FOR UPDATE`; on SQLite, transactions serialise.

**Setting** (key/value): seller GST details, placeholder-price warning flag,
support phone/email — admin-editable without redeploy. Secrets never go here.

---

## 4. API / server-action list with auth rules

Convention: mutations = server actions (CSRF-safe by framework origin
checks + SameSite cookie); route handlers only for webhooks, file upload,
public site rendering, and health. Every entry re-checks auth server-side —
hiding a button in the UI is not authorisation.

Legend: 🌐 public · 👤 client (own data only) · 🛡 admin · 🔑 signed webhook

### 4.1 Auth & account
| Action | Who | Rules |
|---|---|---|
| `signup(name,email,phone,password)` | 🌐 | Zod; email unique; role forced CLIENT; rate limit 5/hr/IP; generic error if email exists ("try logging in") to avoid account enumeration |
| `login(email,password)` | 🌐 | bcrypt verify; lockout §5; rate limit; session cookie set |
| `logout()` | 👤🛡 | deletes session row + cookie |
| `requestPasswordReset(email)` | 🌐 | always returns success message; mail only if account exists; rate limit |
| `resetPassword(token,newPassword)` | 🌐 | token hashed, 1h, single-use; kills all sessions |
| `updateProfile(...)` | 👤 | allow-list fields only (name, phone, businessName, gstin, address, stateCode) — never role/status/email without re-verification |
| `changePassword(current,new)` | 👤🛡 | verify current; kill other sessions |

### 4.2 Public / marketing
| Action | Who | Rules |
|---|---|---|
| `listPlans()`, `listTemplates()` | 🌐 | active only; prices from DB |
| `submitInquiry(...)` | 🌐 | rate limit 5/hr/IP, honeypot, length caps, Zod |
| `checkSubdomain(name)` | 🌐 | format + reserved-word + availability; rate limited (enumeration of client list is minor but throttle anyway) |
| `checkDomainAvailability(name)` | 🌐 | registrar API if configured, else returns `UNKNOWN_MANUAL` — never fake "available" |

### 4.3 Commerce (client)
| Action | Who | Rules |
|---|---|---|
| `createPlanOrder(planKey,cycle,idempotencyKey)` | 👤 | price from DB snapshot; blocks duplicate active same-cycle purchase unless renewal window (§7); returns Razorpay order or manual-test order |
| `createTemplateOrder(templateId,idempotencyKey)` | 👤 | rejects if already owned or template FREE (free = direct grant, no order) |
| `createDomainOrder(hostname,idempotencyKey)` | 👤 | validates hostname; price from registrar quote or admin-set flat price; holds hostname via order expiry |
| `verifyPayment(orderId,razorpayPaymentId,signature)` | 👤 | HMAC-SHA256 signature check server-side; amount match; then fulfil in transaction (§6) |
| `POST /api/webhooks/razorpay` | 🔑 | webhook-secret signature; idempotent by `providerPaymentId`; source of truth if browser closes mid-payment |
| `listMyOrders()`, `getMyInvoice(id)` | 👤 | own only; invoice PDF generated from snapshot fields |
| `cancelSubscription(planKey)` | 👤 | sets cancelledAt/autoRenew=false; access till period end; no instant refund promise |

### 4.4 Entitlements & dashboard
| Action | Who | Rules |
|---|---|---|
| `getMyDashboard()` | 👤 | returns all 4 services with `ACTIVE` (expiry date) or `UPGRADE`, from Subscription rows only |
| `hasActiveService(userId,planKey)` | internal | used by builder, domain, template gates — one implementation |

### 4.5 Domains (client)
| Action | Who | Rules |
|---|---|---|
| `claimSubdomain(name)` | 👤 | requires active WEBSITE plan; reserved list; unique; instant ACTIVE |
| `connectOwnDomain(hostname)` | 👤 | requires active WEBSITE plan; issues TXT verification token; status DNS_PENDING |
| `verifyDomain(domainId)` | 👤 | own only; real DNS TXT/CNAME lookup; rate limit 1/min/domain |
| `setPrimaryDomain(domainId)` | 👤 | own only; domain must be ACTIVE/VERIFIED |
| `releaseDomain(domainId)` | 👤 | subdomain/connected only; purchased domains follow registrar process, admin-assisted |

### 4.6 Builder (client)
| Action | Who | Rules |
|---|---|---|
| `createProject(templateId,name)` | 👤 | requires active WEBSITE plan **and** template entitlement (FREE, or PAID+owned) — checked server-side at creation *and* at publish |
| `savePromptAnswers(projectId,answers)` | 👤 | own only; answers validated against template's fixed prompt schema (unknown keys rejected) |
| `generateProject(projectId)` | 👤 | own only; generation cap (§10.4); creates new immutable version |
| `editContent(projectId,contentJson)` | 👤 | own only; content schema-validated; creates new version (MANUAL_EDIT) |
| `previewProject(projectId,versionId?)` | 👤 | own only; signed preview token if shared |
| `publishProject(projectId)` | 👤 | own only; entitlement re-checked; sets publishedVersionId; requires a domain/subdomain |
| `unpublishProject(projectId)` | 👤 | public site returns 404/"coming soon" |
| `GET /sites/[hostname]` (public render) | 🌐 | serves publishedVersion only; 404 for draft/unpublished/expired-plan sites per §7.3 |
| `POST /api/upload` | 👤🛡 | §11 |

### 4.7 Admin
| Action | Who | Rules |
|---|---|---|
| `adminListClients(search,status)`, `adminGetClient(id)` | 🛡 | includes subscriptions, orders, domains, projects |
| `adminSuspendClient(id)` / reactivate | 🛡 | audit-logged; blocks login, does not delete data |
| `adminListInquiries(status)`, `adminUpdateInquiry(id,status,assignedTo,notes)` | 🛡 | pipeline; notes never exposed to client |
| `adminListOrders(status)`, `adminListInvoices()` | 🛡 | financial visibility |
| `adminMarkOrderPaidManual(orderId,reference)` | 🛡 | for bank-transfer/manual collection; creates Payment `MANUAL_TEST`→ rename provider `MANUAL` with reference note; audit-logged with admin id; **this is the honest fallback, not a fake gateway success** |
| `adminGrantService(userId,planKey,days,reason)` | 🛡 | comp/trial/support goodwill; reason mandatory; audit-logged; creates/extends Subscription without an order |
| `adminRevokeService(...)` | 🛡 | fraud/refund cases; audit-logged |
| `adminUpdatePlanPrice(planKey,monthly,yearly)` | 🛡 | future orders only; audit-logged old→new |
| `adminManageTemplates(...)` | 🛡 | create/edit/deactivate; price changes future-only |
| `adminManageDomains()` | 🛡 | mark purchased domain registered/failed, fix DNS states manually with audit |
| `adminViewProject(projectId)` | 🛡 | support access; read-only by default; any admin edit creates version with createdById=admin |
| `adminAuditLog(entityType?,entityId?)` | 🛡 | read-only |
| `adminCreateAdmin(email,...)` | 🛡 | only path to new admins besides seed |

Every admin mutation writes an AuditLog row in the same transaction.

---

## 5. Password & session security

- Passwords: bcrypt cost 12, min 8 chars (encourage longer; no composition
  theatre), check against a small common-password denylist. Never log,
  never email, never return passwordHash in any query select.
- Login errors generic ("email or password is incorrect") — no account
  enumeration. Same for signup/reset responses.
- Lockout: 5 failed logins → 15-min lock (`lockedUntil`), counter resets on
  success. Rate limit login 10/15min/IP + per-account lockout together
  (IP-only limits fail against distributed guessing; account-only enables
  DoS-locking a victim — the combination with short lock is the balance).
- Session token: 32 random bytes (`crypto.randomBytes`), cookie
  `HttpOnly; SameSite=Lax; Path=/; Secure` (Secure off only on localhost
  dev), 30-day expiry, sliding renewal. DB stores SHA-256 hash only — a DB
  leak must not hand out live sessions.
- Session fixation: new token issued at every login and password change;
  old sessions invalidated on password reset/change.
- CSRF: SameSite=Lax + Next.js server-action origin checking; any custom
  route-handler mutation additionally checks `Origin`/`Referer` host.
- Admin sessions: shorter expiry (12h) — admin compromise is total
  compromise. Recommend (Phase 1.5) TOTP 2FA for admins; note it, don't
  block today on it.
- Secrets only in env vars, never in DB `Setting`, never in client bundles
  (`NEXT_PUBLIC_` only for Razorpay key *id*, which is public by design).

---

## 6. Order → payment → fulfilment flow (the money path)

1. Client clicks buy → `create*Order` with idempotency key.
2. Server loads Plan/Template/domain price **from DB**, snapshots amounts,
   computes GST, creates Order `CREATED`, creates Razorpay order (amount in
   paise) or, if Razorpay unconfigured, a `MANUAL` order with clear UI copy:
   "Online payment is not live yet — our team will contact you / pay via
   bank transfer with this reference." **Never** show a fake success screen.
3. Razorpay Checkout in browser → success callback → `verifyPayment`
   verifies HMAC signature (`razorpay_order_id|razorpay_payment_id` with
   key secret) server-side. Browser-reported success alone fulfils nothing.
4. Webhook (`payment.captured`/`order.paid`) independently verifies with
   webhook secret and fulfils if the browser never returned. Both paths
   call one idempotent `fulfilOrder(orderId, payment)`:
   - transaction: Order→PAID (only if still CREATED), Payment row
     (unique providerPaymentId makes replay a no-op), Subscription
     created/extended **or** TemplatePurchase **or** Domain→registration
     queue, Invoice issued with next number, EmailOutbox rows, AuditLog.
   - amount mismatch (paid ≠ order total) → do not fulfil; flag order for
     admin; this catches price-tampering and partial payments.
5. Failure/cancel → Order FAILED/CANCELLED, no entitlement, client can retry
   (new order, new idempotency key).
6. Refund (admin-initiated via Razorpay dashboard/API): Payment→REFUNDED,
   entitlement revoked/period shortened by admin decision, credit note
   issued. Phase 1 does not auto-refund; policy text must match reality.

Double-charge guards: idempotency key unique, Razorpay order reuse for the
same CREATED order, fulfilment transaction checks current status, unique
providerPaymentId. Double-click, refresh, back-button and webhook+callback
race must all converge to exactly one fulfilment.

---

## 7. Subscription expiry & renewal logic

### 7.1 Period maths
- MONTHLY = +1 calendar month, YEARLY = +12 calendar months from period
  start (use date-fns `addMonths`, UTC). Not "+30 days" — clients notice
  Feb/Mar drift and it creates support disputes.
- Renewal while ACTIVE: new period **stacks** — `currentPeriodEnd =
  addMonths(max(now, currentPeriodEnd), cycle)`. Paying early never loses days.
- Renewal after EXPIRED: starts from payment time. No back-dating.
- Upgrade monthly→yearly mid-period: Phase 1 = yearly stacks after current
  end (simple, no pro-rata credit maths today). State this in UI copy so it
  is a policy, not a surprise. Pro-rata is a Phase 2 decision.
- Buying a different service never touches other subscriptions.

### 7.2 Status derivation
`hasActiveService` = subscription exists AND `currentPeriodEnd > now` AND
status not CANCELLED-with-end-passed. Do not rely on a cron flipping
statuses for correctness — compute from dates at read time; a nightly job
(or on-login check) updates stored status + sends reminder emails at
7 days / 1 day / expired. If the job dies, entitlements still behave.
Grace period: **3 days** read-only grace after expiry for WEBSITE (site
stays up, builder locked, dashboard shows "Renew to continue"), then site
unpublishes. Decide and document; silent instant takedown of a client's
live business site on expiry day is a churn-and-anger machine. WhatsApp/
Social/Ads are team-delivered services — expiry stops delivery, admin sees
expired list daily.

### 7.3 Expiry consequences per service
| Service | On expiry |
|---|---|
| WEBSITE | builder locked (view-only), published site up during grace, then "site paused" page; project data retained 90 days minimum, never auto-deleted |
| WHATSAPP / SOCIAL / ADS | tile → Upgrade/Renew; admin delivery queue excludes expired; no data loss |
| Template purchase | **one-time, never expires** — owned templates stay usable whenever WEBSITE is active again |
| Purchased domain | registrar expiry independent of plan; warn at 30/7 days; losing a client's domain to missed renewal is the worst failure mode in this product — admin dashboard must surface expiring domains |
| Subdomain | released only after WEBSITE expiry + 90 days, with warnings; immediate release invites impersonation/re-registration abuse |

---

## 8. Order/invoice numbering & GST-ready fields

### 8.1 Numbering
- Order: `AL-ORD-2026-000123` (year + zero-padded sequence).
- Invoice: `AL/2026-27/000123` — Indian financial year (Apr–Mar), sequential,
  **no gaps, no reuse**, allocated inside the fulfilment transaction via
  SequenceCounter. GST law requires consecutive serial numbers per FY;
  gaps from failed checkouts must not burn invoice numbers — therefore
  invoice numbers are allocated **only at paid fulfilment**, never at
  order creation.
- Numbers are display identifiers; internal joins always use cuid.

### 8.2 GST computation
- Prices: decide **GST-inclusive** (simpler for small businesses, matches
  Indian SMB expectations) and say so on pricing page. Server splits:
  `taxable = total / 1.18`, `gst = total - taxable` (integer paise,
  rounding remainder to taxable so lines always sum to total).
- Place of supply: seller state (env/setting) vs buyer `stateCode`.
  Same state → CGST 9% + SGST 9%; different → IGST 18%. Buyer state
  unknown → collect at checkout/profile before invoicing B2B; default to
  seller state only for B2C with a note. Wrong split = filing pain later.
- Invoice snapshot fields per §3.3: seller/buyer name, GSTIN, address,
  state code, SAC, taxable, CGST/SGST/IGST, total, amount in words,
  invoice date, order reference. Immutable after issue.
- Placeholder-price warning: until real prices + seller GSTIN are set in
  admin settings, invoices are marked `PROFORMA / TEST` — issuing a real
  tax invoice with fake seller details is a legal loophole, not a feature.

---

## 9. Domains: validation, states, DNS

### 9.1 Validation (all three kinds)
- Normalise: trim, lowercase, strip `http(s)://`, `www.` handling explicit,
  IDNA/punycode via `new URL()` / `domainToASCII`.
- Regex/label rules: labels 1–63 chars, `[a-z0-9-]`, no leading/trailing
  hyphen, total ≤253, TLD required for purchased/connected.
- Subdomain reserved list: `www, admin, api, app, dashboard, mail, support,
  billing, login, agentluice, test, staging, …` + profanity/impersonation
  basics. A client claiming `support.agentluice.com` is a phishing kit.
- Uniqueness enforced by DB unique index on hostname — check-then-insert
  without the index races under double-submit.
- One client cannot connect a domain another client already verified;
  dispute path = admin, with TXT proof.

### 9.2 Status states
```
SUBDOMAIN:  (claim) → ACTIVE → RELEASED (after expiry+90d / manual)
PURCHASED:  PENDING (paid, awaiting registrar) → ACTIVE → EXPIRED
                 ↘ FAILED (registrar rejected → admin refunds/replaces)
CONNECTED:  DNS_PENDING → VERIFIED (=ACTIVE) → FAILED (check timeout)
                 ↑ re-verify allowed; periodic re-check in prod
```
- CONNECTED verification: TXT record `agentluice-verify=<token>` **or**
  CNAME to `sites.agentluice.com` (PDF mentions manual DNS / Namecheap /
  Cloudflare — those are *where the client edits DNS*, we just show exact
  records to add, with per-provider instructions). Real lookup via
  `dns.resolveTxt/resolveCname`; status only flips on actual match.
  Never mark VERIFIED from a button click alone.
- PURCHASED: with no registrar API configured, paid order → PENDING +
  admin task "register manually within 24h" + honest client copy
  ("registration in progress"). Fake-instant-registration is fraud-adjacent;
  the manual queue is the correct Phase 1 behaviour. Registrar choice
  (Namecheap/Cloudflare/ResellerClub) is an owner decision — adapter
  interface `registerDomain()` so it can be wired without schema change.
- SSL: subdomain = wildcard cert on our domain (hosting-level); connected/
  purchased = platform-issued certs (Vercel/Cloudflare for SaaS) in prod.
  Today/local: preview via path/hostname simulation, labelled as such.
- Domain purchase price: registrar quote + margin, or admin flat price per
  TLD in settings; renewal price shown before purchase (bait first-year
  pricing without renewal disclosure is a Boost360-style trust fault —
  avoid repeating it).

---

## 10. Builder: entitlement, versioning, publish, AI honesty

### 10.1 Entitlement gates (server-side, every time)
- Create/generate/publish require active WEBSITE subscription.
- Template use requires FREE tier or a TemplatePurchase row. Checking only
  in the template-gallery UI is the classic loophole — a crafted request
  with a paid templateId must fail in `createProject` and again in
  `publishProject` (entitlement could be refunded between).
- Project count cap per client in Phase 1 (e.g. 3) to bound abuse/storage.

### 10.2 Prompt answers
- Fixed prompts come from `Template.promptSuggestionsJson` (key, label,
  type, required, maxLength). Server validates answers against that schema;
  unknown keys rejected; text length-capped; phone/email format-checked.
  Free-form "write anything, AI builds anything" is out of PDF scope and is
  where cost, abuse and garbage output explode.

### 10.3 Versioning & publish states
```
DRAFT ──generate──▶ GENERATED ──publish──▶ PUBLISHED
  ▲                    │  ▲                     │
  └──── edit ──────────┘  └── regenerate        ├── unpublish → UNPUBLISHED
                                                └── archive → ARCHIVED
```
- Every generate/edit = new immutable ProjectVersion; `currentVersionId`
  moves, old versions retained (rollback = point current/published at an
  older version; admin support can restore).
- Publish sets `publishedVersionId = currentVersionId`; further edits do
  not change the live site until re-publish. Public render reads
  publishedVersion only.
- Preview of unpublished work: authenticated owner view or signed,
  expiring preview token — never a guessable public URL for drafts.

### 10.4 AI generation & fallback
- Adapter: if `AI_API_KEY` set → call provider with template structure +
  prompt answers, demand **structured JSON** matching content schema,
  validate with Zod, retry once on invalid JSON, then fall back.
- If no key / provider error → deterministic fallback generator fills the
  template structure from prompt answers (business name, services, phone,
  city…) with well-written default copy. Site still generates in seconds;
  `generatedBy=FALLBACK` recorded; UI does not claim "AI" when fallback ran.
- Cost/abuse caps: max generations per project per day (e.g. 10) and per
  client per day (e.g. 30); prompt-answer length caps; timeout 60s;
  generation is synchronous today (PDF target ~9 min end-to-end including
  client answering prompts — actual generation should be <60s; do not
  build a job queue today, but keep the service function queue-ready).
- Content safety: strip HTML from all AI/client text at save; render via
  React (auto-escaped). No `dangerouslySetInnerHTML` anywhere in site render.

---

## 11. File / image handling

- Uploads: client logo/photos for builder; admin template previews.
- Validate by **content**, not extension: check magic bytes + `sharp`
  decode; allow JPEG/PNG/WebP only; reject SVG from clients (scriptable —
  stored XSS), allow admin SVG only if sanitised. Max 5 MB, max dimensions
  enforced, re-encode via sharp (strips EXIF/GPS metadata — client photo
  location leak is a real privacy loophole), generate thumbnail sizes.
- Storage: today `public/uploads/<userId>/<cuid>.<ext>`; prod = R2/S3 with
  signed or public-read URLs. Filenames are generated cuids — original
  filename never used in path (path traversal / overwrite).
- Ownership: upload rows/files tied to userId; delete checks ownership;
  orphan cleanup job later. Serving via static path is fine for public
  site images; private docs (none in Phase 1) would need signed URLs.
- No executable uploads ever; upload dir outside code paths in prod;
  `Content-Type` set from validated type, `X-Content-Disposition` for downloads.

---

## 12. Env variables & honest test-mode fallbacks

```bash
# Core
DATABASE_URL=file:./dev.db            # prod: postgresql://…
SESSION_SECRET=…                       # 32+ random bytes
APP_URL=http://localhost:3000          # prod https://agentluice.com
SELLER_NAME=AgentLuice
SELLER_GSTIN=                          # empty ⇒ invoices marked PROFORMA/TEST
SELLER_ADDRESS=
SELLER_STATE_CODE=08                   # Rajasthan example — owner to confirm

# Razorpay (test keys from dashboard; live only after KYC)
RAZORPAY_KEY_ID=rzp_test_…
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_… # public by design

# Domain registrar (optional Phase 1)
REGISTRAR_PROVIDER=manual              # manual | namecheap | cloudflare | resellerclub
REGISTRAR_API_KEY=
REGISTRAR_API_SECRET=
DOMAIN_MARKUP_PERCENT=20

# AI provider (optional; fallback generator if unset)
AI_PROVIDER=openai-compatible
AI_API_BASE_URL=
AI_API_KEY=
AI_MODEL=

# Email (optional; outbox + console log if unset)
RESEND_API_KEY=                        # or SMTP_HOST/PORT/USER/PASS
MAIL_FROM=AgentLuice <hello@agentluice.com>

# WhatsApp (Phase 1 = team-delivered service; API optional)
WHATSAPP_PROVIDER=manual               # manual = admin queue, no API sends claimed
WHATSAPP_API_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
```

Fallback behaviour matrix — the UI must always tell the truth:

| Missing config | Behaviour | UI copy |
|---|---|---|
| Razorpay keys | Orders created as MANUAL; admin marks paid after bank transfer/UPI-to-company with reference | "Online payment launching soon — pay via bank transfer, reference AL-ORD-…" |
| Razorpay test keys | Full checkout in test mode; test payments labelled | "Test mode" badge (admin + checkout) while `rzp_test_` |
| Registrar | Domain order → PENDING + admin manual-registration task | "Registration in progress, up to 24h" |
| AI key | Fallback generator | No "AI-generated" claim; just "your website is ready" |
| Email | Outbox rows queued, console-logged; admin can resend | No silent loss; admin outbox view shows FAILED/QUEUED |
| WhatsApp API | Service delivered manually by team; dashboard shows status set by admin | Never "message sent" without provider message id |

`.env` never committed; `.env.example` committed with dummy values;
production secrets only in host secret manager.

---

## 13. Audit log

Log (actor, action, entity, before/after, IP, time): admin login, price
changes, manual payment marking, service grant/revoke, client
suspend/reactivate, invoice/credit-note issue, domain state manual
changes, template price/tier changes, admin viewing/editing client
projects, refund recording, setting changes. Client-side: login, password
change/reset, purchase, publish/unpublish, domain claim/connect/release.
Audit rows are append-only, admin-readable, retained ≥ 2 years (financial
disputes). No passwords/tokens/card data ever in audit payloads.

---

## 14. Security & business loopholes → fixes (checklist for reviewers)

1. **Role mass-assignment** — signup/profile accepting `role: ADMIN`.
   Fix: allow-list fields; role set only by seed/admin action. Test it.
2. **IDOR** — client reads/edits another client's project/order/invoice/
   domain by changing ID. Fix: every query scoped by session userId;
   404 on miss. Test cross-client access on every entity.
3. **Price tampering** — browser sends amount. Fix: server snapshots price
   from DB; payment amount must equal order total; signature verified.
4. **Fake payment success** — calling fulfilment directly / replaying
   callback. Fix: HMAC verification, unique providerPaymentId, status-
   checked transaction, webhook as independent path.
5. **Double charge** — double-click/refresh/retry. Fix: idempotency keys,
   order reuse, fulfilment idempotence (§6).
6. **Entitlement by UI only** — hidden Upgrade button = "security".
   Fix: `hasActiveService` server gate on builder/domain/template actions,
   re-checked at publish.
7. **Paid template theft** — crafted createProject with paid templateId.
   Fix: TemplatePurchase check server-side; unique purchase row.
8. **Expiry bypass** — stored status never flipped by cron. Fix: dates
   computed at read time; cron only for reminders.
9. **Stored XSS** — inquiry message, business name, prompt answers, AI
   output rendered as HTML in admin/client/public site. Fix: structured
   JSON content, React escaping, no `dangerouslySetInnerHTML`, strip HTML
   at save.
10. **Upload attacks** — SVG script, double extension, path traversal,
    EXIF GPS leak, huge files. Fix: §11.
11. **Subdomain impersonation** — `support.`, `billing.`, brand names.
    Fix: reserved list + release delay (§7.3/§9.1).
12. **Domain hijack claim** — connecting someone else's domain. Fix: TXT
    proof before VERIFIED/ACTIVE; unique hostname; admin dispute path.
13. **Account enumeration & credential stuffing** — Fix: generic errors,
    lockout + rate limits (§5).
14. **Session theft via DB leak / XSS** — Fix: hashed tokens, HttpOnly,
    SameSite, Secure, short admin sessions.
15. **CSRF** — Fix: SameSite=Lax + origin checks on mutations.
16. **Invoice fraud/gaps** — editing issued invoices, burning numbers on
    failed checkouts, fake GSTIN. Fix: immutable invoices, numbers at
    fulfilment only, PROFORMA marking until real seller details (§8).
17. **GST split errors** — wrong CGST/SGST/IGST, float rounding.
    Fix: integer paise, state-code logic, remainder rule (§8.2).
18. **Price-change rewriting history** — Fix: order/invoice/subscription
    snapshots; plan edits future-only, audit-logged.
19. **Renewal day-loss / stacking disputes** — Fix: stack-from-end rule
    documented in UI (§7.1).
20. **Domain expiry loss** — purchased domain lapses unnoticed.
    Fix: expiry fields, 30/7-day warnings, admin expiring-domains list.
21. **AI cost abuse** — generation spam. Fix: per-project/per-client caps,
    input length caps, fallback generator (§10.4).
22. **Spam inquiries** — Fix: rate limit, honeypot, caps; captcha only if
    abuse actually appears (friction vs benefit today).
23. **Admin overreach without trace** — manual paid/grant/revoke.
    Fix: mandatory reason/reference + audit log (§13).
24. **Placeholder prices sold as real** — PDF has no prices. Fix: seed
    prices flagged placeholder in admin; owner sets real prices + GST
    details before first real customer. Do not invent "final" pricing in code.
25. **WhatsApp/Ads/Social over-promising** — these are team-delivered in
    Phase 1, not automated. Fix: dashboard shows admin-updated status;
    sales copy must say service is team-managed; no fake automation claims,
    no ranking/result guarantees.
26. **Data loss** — SQLite file on one laptop, no backups. Fix: §16.
27. **PII in logs** — passwords, tokens, full webhook payloads with
    secrets. Fix: log redaction list; rawPayload stored in DB only, secrets stripped.
28. **Suspended/expired client data deletion** — Fix: retain, never
    auto-delete financial/project records; deletion only on verified
    request with admin action + audit (DPDP Act readiness).

---

## 15. Seed / demo accounts plan

`prisma/seed.ts` (idempotent upserts, safe to re-run):
- 4 Plans (WEBSITE/WHATSAPP/SOCIAL/ADS) with **placeholder** monthly/yearly
  prices clearly commented `// PLACEHOLDER — owner to set real prices`.
- 6–8 Templates across categories (salon, restaurant, clinic, gym, retail,
  coaching): mix FREE and PAID, each with structureJson + fixed prompt
  suggestions.
- Admin: `admin@agentluice.test` / password from `SEED_ADMIN_PASSWORD` env
  (default only in local dev, printed once in seed output, must-change flag
  noted). **Never seed a known admin password into production.**
- Demo client: `demo@agentluice.test` with WEBSITE active (yearly), one
  generated+published project on a subdomain, one paid template owned,
  WHATSAPP/SOCIAL/ADS inactive (shows Upgrade), one paid order + invoice,
  one NEW inquiry — so the full Active/Upgrade story demos in 2 minutes.
- Second demo client with expired WEBSITE (grace state) to demo renewal.
- Seed refuses to run with `NODE_ENV=production` unless `ALLOW_SEED=true`.

---

## 16. Backup, migration & deployment notes

- Migrations: Prisma migrate; every schema change = migration file in git;
  never `db push` against production.
- SQLite→Postgres: schema avoids SQLite-only features; switch provider +
  `DATABASE_URL`, run migrations, re-seed catalogue (not demo users).
  JSON columns and enums are Postgres-native; verify `mode: insensitive`
  searches etc. at switch time.
- Backups: prod Postgres automated daily backups + point-in-time if host
  offers; test restore once before first paying client. Local dev.db is
  disposable. Uploads backed up with DB (object storage versioning in prod).
- Deploy: single Next.js app (Vercel/Railway/VPS). Wildcard subdomain
  routing (`*.agentluice.com` → site render) needs host config — flag as
  deployment task, simulate locally via `?host=`/path preview, labelled.
- Health endpoint `/api/health` (DB ping) for uptime checks.
- Error tracking: console + host logs today; Sentry when live customers exist.

---

## 17. Backend test checklist (minimum before calling it "working")

Auth & roles
- [ ] Signup creates CLIENT even if role=ADMIN injected in payload
- [ ] Login lockout after 5 failures; generic errors; session cookie flags
- [ ] Password reset: single-use, expires, kills sessions
- [ ] Client cannot call any admin action (403); admin cannot be self-registered

Isolation (IDOR) — for project, order, invoice, domain, template purchase
- [ ] Client B gets 404 on client A's IDs for read, edit, publish, verify, download

Commerce
- [ ] Order amount equals DB price even if browser sends different amount
- [ ] Double-click / same idempotency key → one order, one charge path
- [ ] Bad Razorpay signature → no fulfilment; replayed webhook → no double fulfilment
- [ ] Amount mismatch → flagged, not fulfilled
- [ ] Manual order → no entitlement until admin marks paid (with audit row)
- [ ] Template: buy once, second purchase blocked; free template grants without order
- [ ] Invoice numbers sequential, no gap after failed checkout; GST split
      correct for same-state and other-state buyers; totals sum exactly

Subscriptions
- [ ] Monthly/yearly period maths across month-end/Feb
- [ ] Early renewal stacks (no lost days); expired renewal starts at payment
- [ ] Expired WEBSITE: builder locked, grace site up, then paused page
- [ ] Dashboard Active/Upgrade matches subscription dates in all states

Domains
- [ ] Reserved subdomain rejected; duplicate hostname rejected (race-safe)
- [ ] Connected domain only VERIFIED after real TXT/CNAME match; wrong token fails
- [ ] Purchased domain stays PENDING (honest copy) without registrar config

Builder
- [ ] Paid template without purchase → createProject and publish both rejected
- [ ] No active WEBSITE plan → create/generate/publish rejected
- [ ] Generate creates new version; publish pins version; later edits don't change live site; rollback works
- [ ] HTML/script in prompt answers and AI output renders escaped on public site
- [ ] Generation caps enforced; fallback generator works with no AI key

Abuse & ops
- [ ] Inquiry rate limit + honeypot; stored-XSS payload in inquiry displays escaped in admin
- [ ] Upload: non-image, SVG, oversized, traversal filename all rejected; EXIF stripped
- [ ] Audit rows exist for price change, manual payment, grant/revoke, suspend
- [ ] Seed idempotent; demo accounts show full Active/Upgrade story
- [ ] `npm run build` passes; health endpoint OK; fresh-clone setup from README works

---

## 18. Open decisions for the owner (do not guess these in code)

1. Real monthly/yearly prices for the 4 plans + paid template prices (PDF has none).
2. Seller legal name, GSTIN, address, state code — required before real tax invoices.
3. Razorpay account/KYC for live payments (test mode until then).
4. Domain registrar choice + margin; domain renewal pricing policy.
5. AI provider + budget cap, or launch on fallback generator.
6. Grace-period length confirmation (spec proposes 3 days) and refund policy text.
7. Whether GEO/AI tile appears as "coming soon" or is omitted in Phase 1.
