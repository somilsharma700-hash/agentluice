# 36 — Independent Backend Audit (Louis Agent Phase 1)

Auditor did not build this. Scope: code in `~/workspace/agentluice-phase1`
(delivery doc `docs/29-pdf-phase1-delivery.md`), live
https://agentluice.vercel.app (spot-checked `/plans` 2026-12-18: prices match
seed). Method: read every server action (`src/lib/pdf-actions.ts`,
`src/lib/actions.ts`), auth/AI/DB libs, schema, and every page that derives
state; grepped for adapters/analytics/cron/webhooks. No code changed.

**Headline:** The PDF-scope wiring is real, not a mockup — one SQLite DB
drives public site, client dashboard and admin CRM, and admin price edits do
reflect immediately *within the same running instance*. The dangerous gaps
are: (1) the database itself is ephemeral on Vercel, so all of that state can
silently reset/diverge; (2) expiry, own-domain and password-reset are dead
ends; (3) money-adjacent writes are non-atomic and not idempotent, so
double-clicks/races create duplicate orders and 500s. Test-mode labelling is
honest almost everywhere — the fake parts are labelled; the problem is
disconnected state, not deception.

---

## 1. Connection map (what connects to what)

All pages are `force-dynamic` server components reading Prisma/SQLite
directly; all writes are Next server actions. There is no API layer, no
middleware, no cron, no webhook, no queue.

| Flow | Path | Real or test-mode |
|---|---|---|
| Auth/session | `actions.ts:34-88` signup/login/logout → bcrypt hash, random 32-byte token, SHA-256 hash stored in `Session`, httpOnly cookie (`auth.ts:18-57`). Admin 12h, client 7d. Disabled user blocked at `auth.ts:55`. | **Real** |
| Password reset | Token created + hashed, 1h expiry, all sessions killed on reset (`actions.ts:100-134`). **No email adapter exists**; link only shown on-screen locally, refused on Vercel (`actions.ts:95-98,112-115`). | Real token, **undeliverable in production** |
| Inquiry → CRM | `/contact` → `inquiryAction` (`pdf-actions.ts:19-27`) → `Lead` row → `/admin/crm` list + status/assignee/notes edit (`pdf-actions.ts:228-233`). | **Real** (no notification to team) |
| Plan checkout | `/plans` → `/checkout?plan&billing` (price read from DB) → `checkoutPlanAction` (`pdf-actions.ts:29-48`) writes Order + Invoice + Subscription + ServiceTask + converted Lead + audit. Amount taken server-side from `Plan` row, never from form. | Wiring real, **payment simulated** (`PAID_TEST`, labelled) |
| Active/Upgrade | Derived at read time from `Subscription.status=ACTIVE AND currentPeriodEnd > now`, matched by plan slug against hardcoded `SERVICE_SIDEBAR` (`catalog.ts:33-39`). Sidebar `dashboard/layout.tsx:10-11`, cards `dashboard/page.tsx:18`, service page `dashboard/service/[slug]/page.tsx:16`, publish gate `pdf-actions.ts:196`. | **Real**, but 2 of 5 derivations omit the expiry check (H2) |
| Template buy | `buyTemplateAction` (`pdf-actions.ts:50-65`) → Order+Invoice+`TemplatePurchase` (unique user+template). BASIC tier: no order, just redirect. | Wiring real, payment simulated |
| Builder | `createSiteAction` → deterministic `generateContent` (`pdf-actions.ts:113-157`); suggestion cards map to 6 hardcoded effects (premium/friendly/whatsapp/offers/faq/short); edits via `saveSiteTextAction`. **Not connected to `ai.ts`/PromptConfig at all.** | **Template copy, labelled test-mode**; no AI even if a key is added |
| Publish gate | `publishSiteAction` (`pdf-actions.ts:186-217`): paid-template purchase check + Website-plan-active check, then assigns subdomain, `Site.status=PUBLISHED`, upserts `Domain`. Public page `/site/[subdomain]` (`site/[subdomain]/page.tsx:8-9`). | **Real** within preview path `/site/<name>` |
| Domain: subdomain | `domainAction` SUBDOMAIN (`pdf-actions.ts:70-81`) reserves `Domain` row; publish reuses it. | Real reservation, preview URL only |
| Domain: buy / own | BUY_TEST creates ₹0 order+invoice, `PENDING_DNS` forever (`pdf-actions.ts:82-91`). OWN saves host+provider, `PENDING_DNS` (`92-101`). `checkDomainAction` (`103-111`) only audits + shows "not really checked" notice. No registrar, no DNS lookup, no admin screen lists domains, `Site`↔`Domain` have **no foreign key**, publish ignores own/buy domains entirely. | **Dead end** (labelled, but no exit exists) |
| Admin catalog → public | `adminPlanPriceAction`/`adminTemplateAction` (`pdf-actions.ts:253-267`) update `Plan`/`Template`; home/plans/templates/checkout/builder all read DB per-request, so edits show immediately. No cache to invalidate. | **Real** — with exceptions in M1/M2 |
| Admin CRM → client | Lead status: admin-only. ServiceTask status/note → dashboard card + service page (`dashboard/page.tsx:30,35`, `service/[slug]/page.tsx:22`). Invoice status → orders page text. | Real, except order badge ignores it (M5) |
| Support | Client `supportAction` (`pdf-actions.ts:219-225`) → ticket; admin replies via `replyTicketAction` (`actions.ts:371-384`) → shown on `/dashboard/support`. Client has **no reply form** there (reply UI exists only in legacy workspace page). | Half-connected (M6) |
| Audit log | `audit()` best-effort, errors swallowed (`db.ts:40-44`); `/admin/audit` paginated viewer. Covers orders, domains, publish, admin edits, signup, reset. Missing: login/logout, site text/suggestion edits, support create (PDF path), BASIC template "buy". | Real but incomplete, fail-open |
| Analytics events | **None.** No event table, no GA/Plausible/PostHog, no funnel. Admin overview metrics (`admin-metrics.ts:70-94`) count only legacy consultant entities (workspaces/briefs/AI calls) — zero PDF metrics (leads, orders, subs, sites, MRR). Dashboard "Monthly report" is a placeholder (`dashboard/page.tsx:71-73`). | **Missing** |
| Email / payment / WhatsApp / registrar adapters | **None exist** — not stubbed interfaces, just absent (deps are only Prisma/bcrypt/zod/Next). AI adapter exists (`ai.ts:34-52`, OpenAI-compatible fetch) but only serves the legacy consultant chat; brief/recommendations always run fallback even with a key (`actions.ts:270,336`). | Absent / legacy-only |
| Database | SQLite file; on Vercel `DATABASE_URL=file:/tmp/...`, seeded DB copied to `/tmp` on first use (`db.ts:13-35`, `next.config.ts` tracing include). | **Ephemeral preview** (C1) |

Legacy consultant (workspaces/briefs/recommendations/feedback/AI config) is
still fully wired and reachable by URL (`/dashboard/w/[id]`, admin
Workspaces/AI Config/Feedback), just removed from nav — it shares auth, DB
and support tickets with the PDF product.

## 2. Findings by severity

### Critical

**C1. All state lives in an ephemeral per-instance SQLite file.**
`db.ts:15-27`: on Vercel the DB is `/tmp/agentluice.db`, copied from the
seed when missing. Cold starts/redeploys reset to seed (admin price edits,
orders, signups, published sites gone); concurrent instances each hold a
divergent copy, so a user can buy a plan on instance A and see "Inactive"
from instance B, and admin edits may "not reflect" depending on which
instance serves the next request. This single fact undermines every other
connection above. Delivery doc discloses "data may reset", but there is no
banner distinguishing *this session's* data loss, and demo login keeps
working after reset, masking it.

**C2. Published sites never expire.** Publish requires an active Website
plan (`pdf-actions.ts:196-197`), but the public page checks only
`status=PUBLISHED` and owner-not-disabled (`site/[subdomain]/page.tsx:8-9`).
One month of Website plan = a website live forever; cancelling/expiring
changes nothing publicly. Same for a template the admin later deactivates
or reprices. There is also no unpublish/delete-site action at all.

**C3. Password reset is impossible on the live site, and admin cannot help.**
No email provider; dev link refused on Vercel (`actions.ts:95-115`). A user
who forgets their password is permanently locked out. Admin users page
offers only Disable/Enable (`admin/users/page.tsx:65-66`) — no reset, no
impersonation, no manual password set. Combined with C1 (reset tokens also
vanish on cold start), account recovery = zero.

**C4. Own/buy domain flow is a permanent dead end with no operator exit.**
Status can never leave `PENDING_DNS`: check button is a no-op
(`pdf-actions.ts:103-111`), admin CRM never queries `Domain`
(`admin/crm/page.tsx:11-16`), and publish never uses an own domain
(`pdf-actions.ts:198-214` always assigns a subdomain). A client who follows
the Namecheap/Cloudflare steps correctly still gets nothing, forever, and
the team has no screen to even see their domain. Also no way to delete a
mistyped domain; it squats the host for everyone (unique `host`).

### High

**H1. Money writes are non-atomic and not idempotent — double-submit and
races corrupt state.** No transactions in `pdf-actions.ts` (contrast
`actions.ts` brief/reset which do transact). `makeOrder`
(`pdf-actions.ts:12-17`) creates order, then invoice numbered by
`count()+1` — two concurrent orders collide on unique invoice number →
500 with an orphan order and no subscription. Double-click checkout: the
"already Active" guard (`:36`) is check-then-act, so two parallel submits
create 2 orders/invoices/tasks/leads. Double-click template buy: second
`templatePurchase.create` (`:60`) throws unique-violation *after* its order
+invoice were written → user sees a 500, admin sees a phantom paid order.
Domain BUY_TEST double-submit mints a new ₹0 order+invoice every time
(`:87`). No form anywhere has a pending/disabled state (no
`useFormStatus` in the codebase), so double-clicks are easy. Failure
mid-checkout (after subscription, before task/lead) leaves partial state
that retry cannot repair because the guard now blocks re-checkout.

**H2. Expiry derivation is inconsistent — expired plan still shows Active
in two places.** Builder page `websiteActive` omits `currentPeriodEnd`
(`dashboard/builder/[siteId]/page.tsx:21`): expired user sees "Website
plan: Active" badge, clicks Publish, gets rejected by the correct check in
`pdf-actions.ts:196`. Admin CRM "Active services" filters only
`status=ACTIVE` (`admin/crm/page.tsx:57`): team sees expired clients as
active. Root cause: `Subscription.status` is never transitioned (no cron,
no lazy expiry write); every reader must remember the date check, and two
forgot.

**H3. No renewal, extension, plan-change or cancel path.** While active,
checkout is blocked (`pdf-actions.ts:36`) — monthly→yearly switch and
early renewal are impossible. After expiry, re-checkout resets the period
from *today* (`:38-42`), overwrites `subscription.orderId` (history link
lost), and spawns a duplicate ServiceTask + duplicate CONVERTED lead every
cycle (`:44-45`). UI copy says "renews <date>" (`dashboard/page.tsx:35`)
but nothing auto-renews and no reminder exists — service silently flips to
Inactive/Upgrade one day (except the website, C2, which stays live: the
worst combination).

**H4. Subdomain reservation can be hijacked; reserved names publishable.**
Publish auto-generates a subdomain checking only `Site.subdomain`
uniqueness (`pdf-actions.ts:204-208`), never `Domain.host`. If user A
reserves `salon.louisagent.site` on the Domain page but hasn't published,
user B with a business named "Salon" publishes first and takes `/site/salon`;
the domain upsert (`:210-214`) then updates *A's* Domain row to ACTIVE
(update clause doesn't set/check `userId`). A later publishes onto a
different auto-name with no explanation. Same upsert-ownership pattern in
all three `domainAction` branches (`:78,88,98`): pre-checks exist but the
check→upsert race lets the loser "succeed" on someone else's row. Also
publish never checks `RESERVED` (`:10`): a business named "Admin"/"API"/
"Support" publishes at `/site/admin` etc.

**H5. Admin CRM silently truncates at 50.** Leads, orders, clients, tasks
are `take: 50` with no pagination/search (`admin/crm/page.tsx:12-15`), and
headings print the page length as if it were the total (`:22,33,43,54`).
Lead #51 is invisible and unactionable; the team cannot tell. (Older admin
pages — users/audit/feedback — do paginate properly.)

### Medium

**M1. Deactivating a plan/template only half-disconnects it.** Inactive
plan disappears from home/plans, and checkout action refuses it
(`pdf-actions.ts:32`) — but `/checkout?plan=<inactive>` still renders price
+ confirm button (`checkout/page.tsx:12` ignores `active`), the marketing
service pages still sell it (`service-page.tsx:85`), dashboard service page
still offers Upgrade to it (`service/[slug]/page.tsx:10,28`), and existing
subscribers keep Active (arguably right, but undecided/unlabelled).
Inactive template: hidden from lists and un-buyable, yet an existing draft
on it can still publish (publish gate checks tier/purchase/plan, not
`template.active`, `pdf-actions.ts:191-197`) and published sites keep
rendering it.

**M2. Admin edits that don't reach copy/derivation.** Sidebar services are
hardcoded (`catalog.ts:33-39`), not DB-driven: renaming/reordering plans in
DB (no UI anyway) wouldn't reflect; GEO/AI plan is sellable and in the
sidebar but has no marketing page or nav entry. Plans page hardcodes
"Yearly is ten times the monthly price" and "`<monthly>`/month, billed
yearly" (`plans/page.tsx:15,27`) — false the moment admin edits yearly ≠
10× monthly, which the catalog form freely allows (`pdf-actions.ts:255-257`,
also allows ₹0 and unbounded prices). Template `sections` (Memberships,
Packages, Gallery, Collections…) are displayed on `/templates`
(`templates/page.tsx:68`) but `SitePreview` ignores sections entirely
(`site-preview.tsx:9-13`) — every template renders the identical layout;
only palette/surface differ. Premium price difference buys colour, not
structure.

**M3. Builder edits are lossy and incomplete.** Applying suggestions
regenerates content from scratch, silently wiping manual headline/about/
offers edits (`pdf-actions.ts:159-172` vs `174-184`), with no warning.
Business name, category, city, phone, WhatsApp and services can never be
edited after creation — a typo in the phone number means abandoning the
site and starting over. Edits to a *published* site go live instantly (no
draft/publish distinction, no version history — unlike briefs which have
both). Conflicting suggestions resolve silently (premium beats friendly,
short beats both, `pdf-actions.ts:114-125`). `generationMs` measures a
string concat and is displayed as generation speed
(`builder/[siteId]/page.tsx:29`).

**M4. Lead lifecycle is decorative.** Inquiry leads are never linked to the
user who later signs up with the same email (`pdf-actions.ts:24` sets no
`userId`, signup doesn't backfill). Admin marking a lead CONVERTED creates
nothing. Every plan checkout mints a fresh CONVERTED lead (`:45`), inflating
CRM. No notification (email/WhatsApp) reaches the team on inquiry or order
— the CRM only works if someone remembers to open it.

**M5. Order/invoice state doesn't propagate.** Order status is `PAID_TEST`
at birth and never transitions; admin cannot cancel/refund/void an order.
Admin voiding an invoice (`pdf-actions.ts:248`) still leaves the client
badge reading "Paid · test mode" (`dashboard/orders/page.tsx:14`,
`admin/crm/page.tsx:36`) because the badge keys off `testMode`, not status.
Invoice numbering by row count (`pdf-actions.ts:14-15,245-246`) reuses
numbers if rows are ever deleted and is not GST-shaped (no tax split,
buyer details, or PDF — CSV export only).

**M6. Support is one-way for PDF clients.** `/dashboard/support` lists
replies but has no reply form (`dashboard/support/page.tsx:148`); a client
whose ticket is REPLIED can only open a new ticket. The PDF `supportAction`
also bypasses the hourly limit and audit that the legacy
`createTicketAction` has (`actions.ts:363-367` vs `pdf-actions.ts:219-225`)
— unlimited ticket spam from one account. Similarly `createSiteAction` has
no rate limit (unlike workspaces/tickets/feedback), and inquiry limiting is
per-email only (`pdf-actions.ts:22`), trivially rotated.

**M7. Auth hardening gaps (real auth, soft edges).** Rate limits are
per-email only (`auth.ts:72-78`): 8 bad logins lock the *victim* out for 15
min (DoS), while credential stuffing across many emails is unlimited; no
IP dimension, no captcha, no email verification, unlimited signups with
distinct emails. Login doesn't invalidate other sessions; expired sessions
are never cleaned. `requireUser` redirect drops the destination
(`auth.ts:59-63`), so checkout → signup → dashboard loses the chosen plan
(checkout page even warns "choose this plan again", `checkout/page.tsx:39`)
— a measurable funnel leak. `User.phone` is never written by any flow.

**M8. Admin action input validation.** Lead/task/invoice status and
deliveryMode accept any string via crafted POST (selects are UI-only,
`pdf-actions.ts:230,236,248`); updating a nonexistent id/slug throws an
unhandled Prisma error → 500 page (no try/catch anywhere in
`pdf-actions.ts`; same for corrupt JSON in `site.content`/
`template.suggestions` at `pdf-actions.ts:164,178`). Audit detail for
inquiries records the *unauthenticated, spoofable* email as actor
(`pdf-actions.ts:25`).

### Low

- BASIC template "buy" redirect claims "test-mode checkout — no real
  payment was taken" although nothing was bought (`pdf-actions.ts:56-64`).
- Domain regexes reject legitimate hosts (`yourbusiness.co.in` can't be
  bought, `:84`), accept claiming `louisagent.site` itself as an own
  domain (`:95`), no length/label validation beyond slugify truncation.
- ServiceTask is created even for self-serve Website plan; its status
  gates nothing — team queue noise, and dashboard shows whichever task was
  updated last (`dashboard/page.tsx:30`).
- Admin account can also buy plans/build sites (only `requireUser`), but
  admin dashboard layout hides the sidebar (`dashboard/layout.tsx:12`) —
  inconsistent half-state.
- `activeConfig()` auto-creates PromptConfig on read (`ai.ts:15-23`) —
  write-on-read in admin page render; concurrent first reads can collide
  on unique `version`.
- AI cost estimate formula comment vs code disagree on units
  (`ai.ts:58-61`); figures are labelled estimates, so impact is internal.
- Sitemap hardcodes the Vercel domain (`sitemap.ts:3`); published client
  sites aren't in any sitemap (fine for preview).

### What is genuinely solid (verified, keep)

Server-side price authority (form can't set amount); ownership scoping on
every client read/write (`userId` in where clauses — sites, domains,
orders, tickets, workspaces, CSV export); paid-template + plan publish
gates enforced server-side, not just UI; `back` redirect allowlist
(`pdf-actions.ts:55`); bcrypt + hashed session/reset tokens, dummy-hash
login timing, generic auth errors; admin content-access grant+audit in one
fail-closed transaction (`actions.ts:451-484`); honest test-mode labels on
checkout, domain buy, DNS check, builder generation, invoices; force-dynamic
everywhere means no stale-cache class of bugs; brief versioning/restore.

## 3. Fix list

### (A) Fixable now, no external account/decision needed

1. **One `isActive(sub)` helper** used by layout, dashboard, service page,
   builder page, CRM, publish gate; lazy-expire `status` on read or in the
   helper's callers. Fixes H2. (S)
2. **Public site gate**: `/site/[subdomain]` also requires owner's Website
   subscription active (with a grace/“renew to restore” page instead of
   404); add unpublish action. Fixes C2. (S) — grace-period length is a
   product decision, default 0/7d.
3. **Wrap checkout/buy/domain-buy in `db.$transaction`**; invoice number
   from a sequence/counter row inside the transaction; idempotency key per
   form render (hidden field + unique constraint) for checkout, template
   buy, domain buy, inquiry, support, site create; pending-state submit
   button component. Fixes H1. (M)
4. **Publish/domain ownership**: check `Domain.host` in auto-subdomain
   generation, enforce `RESERVED` there too, make domain upserts
   `updateMany where {host, userId}` + verify row ownership after. Fixes
   H4. (S)
5. **Renew/extend/switch**: allow checkout while active → extend
   `currentPeriodEnd` from current end (not today), don't duplicate
   task/lead, keep order history (drop `orderId` overwrite or add
   subscription-events). Copy "renews" → "active until". Fixes H3 minus
   auto-charge. (M)
6. **CRM pagination + real counts** (reuse `PAGE_SIZE`/`parsePage` pattern
   from users/audit); add Domains section to CRM with manual
   activate/deactivate so own-domain has an operator exit even before real
   DNS checks; allow domain delete/release. Fixes H5, half of C4. (M)
7. **Respect `active` everywhere**: checkout/service/dashboard-service
   pages 404 or "not available" for inactive plans; publish blocked (with
   clear message) on inactive template. Fixes M1. (S)
8. **Copy derives from data**: yearly-saving text computed from actual
   prices; sidebar built from DB plans (slug→label map for the 5 known,
   fallback plan name); add GEO marketing page or remove GEO from sale
   until it has one. Fixes M2 (except template layouts). (S)
9. **Builder**: warn before suggestion-regenerate overwrites edits (or
   merge: keep manually edited fields), editable business basics form,
   draft-vs-published state (edits save to draft, Publish pushes live).
   Fixes M3. (M)
10. **Support reply form on `/dashboard/support`**; route PDF support
    through the limited+audited path; rate-limit site creation. Fixes M6.
    (S)
11. **Lead linking**: on signup, attach leads with matching email; stop
    minting a lead per checkout (or mark source=order and exclude from
    lead counts); CONVERTED stays manual. Fixes M4 (minus notifications).
    (S)
12. **Order/invoice propagation**: badge from actual status; admin order
    cancel/void action that also deactivates subscription/task. Fixes M5
    (minus GST). (S)
13. **Validation**: zod/enum checks on admin status fields, existence
    checks returning friendly redirects instead of 500s, safe JSON parse
    with fallback. Fixes M8. (S)
14. **Auth**: return-URL through login/signup (`?next=` allowlisted),
    IP+email rate-limit dimension, session cleanup on login. Fixes M7
    (minus captcha/verification). (S–M)
15. **Analytics (internal)**: `Event` table + emit on
    signup/inquiry/checkout/publish/domain/support; admin overview PDF
    metrics (leads, orders, active subs by plan, sites published, expiry
    in next 7d). No third party needed. (M)
16. **Audit completion**: login/logout, site edits, support create;
    actor = user id where authenticated. (S)
17. **Template sections actually render** (at minimum: only show
    Memberships/Packages/Gallery blocks when the template lists them, even
    as editable placeholders) so paid ≠ just colour. (M)

### (B) Needs external account or a decision

1. **PostgreSQL (Neon/Supabase) + migration off `/tmp` SQLite** — fixes C1;
   prerequisite for real customers, RLS per schema note. Account + decision
   on provider/region. Everything in (A) still worth doing first/parallel.
2. **Email provider (Resend/SES)** — password reset delivery (C3),
   inquiry/order notifications to team (M4), renewal reminders (H3),
   invoice delivery. Needs domain + DNS records + account.
3. **Payment provider (Razorpay)** — real checkout, webhooks as source of
   truth for order/subscription state, auto-renew mandates, refunds,
   GST invoice format decision. KYC pending per delivery doc.
4. **Domain registrar/reseller + DNS verification + wildcard hosting** —
   real domain purchase/pricing, TXT/CNAME check in `checkDomainAction`,
   host-based routing so own domains serve the site (C4 remainder).
   Decision: which registrar, who owns the domain account, pricing margin.
5. **AI provider key + builder integration** — connect `generateContent`
   to `ai.ts` (prompt config, caps, cost log already exist for consultant)
   or explicitly decide builder stays template-based; either way the
   "AI help" marketing claim needs the key to be true.
6. **WhatsApp BSP / Meta app** — the WhatsApp plan currently delivers only
   a ServiceTask + status note; any real messaging needs WABA, templates,
   per-message pricing decision.
7. **Decisions without accounts**: expiry grace period & site behaviour
   (fix A2), refund policy on template tier/price changes (M1), whether
   inactive-plan subscribers keep service, demo account on production
   (seeded `demo@louisagent.in` with known password in every preview DB —
   remove before real launch), captcha provider if signup abuse appears.

## 4. Test-evidence gaps

`scripts/pdf-flow-test.mjs` (34 checks) covers the happy path + cross-user
isolation + admin catalog reflection. It does not cover: expiry (any of
the 5 derivations), double-submit/parallel checkout, invoice-number
collision, subdomain reservation collision (H4), inactive plan/template
paths, suggestion-regenerate data loss, CRM >50 rows, support reply loop,
or reset delivery. Recommend adding those as flow checks alongside fixes
A1–A7 — several findings above would have been caught by an "expire the
subscription, reload every screen" test.
