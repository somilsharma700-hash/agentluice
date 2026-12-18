# 37 — Independent QA Audit (Louis Agent Phase 1)

Auditor did not build this. Date: 2026-12-18. Code: `~/workspace/agentluice-phase1`
(local prod build on :3100), live: https://agentluice.vercel.app.
Method: existing test scripts + custom HTTP edge scripts (server-action POSTs with
cookie jars, same technique as `scripts/pdf-flow-test.mjs`). No code changed.
No real payments (all checkout is test-mode). Demo login verified local + live.

## Verdict in one line

The PDF Phase-1 journey works end-to-end locally (34/34) and usually live, but
live data is **not durable** (intermittent flow failure reproduced), and several
buttons are labelled simulations or dead-ends that must be made real or removed
before any production claim (user order: production level, no fake buttons).

## Test evidence

| Suite | Where | Result |
|---|---|---|
| `npm run test:smoke` (17 checks) | local | **17 pass, 0 fail** |
| `npm run test:smoke` | live | **17 pass, 0 fail** |
| `npm run test:pdf-flow` (34 checks: inquiry→lead, signup, checkout test-mode, Active, invoice, domain 3 options, builder suggestions/generate, paid-template gate, buy, publish, public site, cross-user block, admin CRM + catalog) | local | **34 pass, 0 fail** |
| `npm run test:pdf-flow` | live run 1 | **30 pass, 3 fail** (publish → `/login`; live link missing; admin CRM missing the just-created lead/order) |
| `npm run test:pdf-flow` | live run 2 | **34 pass, 0 fail** (same code — intermittent) |
| `npm run test:flow` (older AI-platform suite) | local | **6 pass, 14 fail, then crash** (`TypeError` line 147) — stale, see M2 |
| Custom edge suite (46 checks, below) | local | 45 pass, 1 "fail" = unauth checkout returns 200 — inspected: it shows price + "Create account to continue", no purchase possible. Pass by design. |
| Custom edge suite | live | 45 pass, same 1 by-design |
| Custom edge suite 2 (concurrency, expiry, XSS, forgot/reset) | local | 10 pass; 3 initial fails were a script bug (posted to logout action first) — re-run corrected: domain-buy + support checks confirmed (see L2) |
| `npx tsc --noEmit` | local | pass |
| Marketing link crawl (15 pages, 18 internal links) | local + live | all < 400, no broken links |
| Security headers | local + live | CSP, HSTS, X-Frame-Options DENY, nosniff, Referrer/Permissions-Policy present |

Edge cases verified passing (local + live unless noted): empty/invalid inquiry,
invalid/short-password/duplicate signup, wrong-password login, unauth redirect
for dashboard/orders/domain/builder/admin/crm/catalog, client blocked from all
admin pages (307 → /dashboard), wrong-plan checkout rejected, tampered
`billing=FREE_FOREVER` falls back to MONTHLY (not free), double checkout →
"already Active" (no duplicate order), subdomain too-short/reserved (`admin`)/
taken-by-other (`demo-salon`) rejected, invalid own-domain rejected, wrong
template rejected, empty business name rejected, bogus suggestion id does not
crash, double publish idempotent, cross-user site = 404, cross-user suggestion
action = "Website not found", publish without Website plan blocked, 404s for
unknown page/site, demo login + dashboard Active/Upgrade states.
Local only: 8 concurrent checkouts all succeed; expired plan (DB date moved
back) → Inactive, re-publish blocked, yearly re-checkout renews; XSS business
name escaped on public page; forgot-password unknown email → generic `sent=1`
(no enumeration); invalid reset token handled, no 500.

## Findings by severity

### High

**H1. Live data is ephemeral and inconsistent across instances.**
Repro: `BASE_URL=https://agentluice.vercel.app npm run test:pdf-flow` — run 1
failed publish (redirect to `/login`, i.e. the just-created user/site not found)
and admin CRM did not contain the lead/order created minutes earlier in the
same run; run 2 passed 34/34. Root cause in code: preview DB is a SQLite file
copied to `/tmp` per serverless instance (`src/lib/db.ts:10-20`,
`next.config.ts` tracing include), so writes land on whichever instance served
the request and vanish on cold start / differ between instances. Impact: a real
client can sign up, pay (once payments are real), and lose account/site/invoice.
Fix direction: hosted Postgres (or equivalent) before any real user; until then
live must stay labelled preview (it is: "Preview data may be reset").

**H2. "Check connection" (own domain) is a dead-end button.**
`checkDomainAction` (`src/lib/pdf-actions.ts`) explicitly does not check DNS and
never changes status: domain stays `PENDING_DNS` forever, no path to Active.
Repro: dashboard → Domain → connect own domain → Check connection → notice says
test mode, status unchanged, repeat forever. Per user order: implement real DNS
verification or remove the button/flow until it exists.

**H3. Forgot-password is a dead flow on live.**
No email provider: `forgotAction` creates a reset token but sends nothing
(dev link is impossible on Vercel by design). User sees "sent" and can never
reset — permanent lockout for a real client who forgets their password.
Fix: connect transactional email, or remove/hide the flow with an honest
"contact support" path until email exists.

### Medium

**M1. Expired plan UX misleads; published site stays live after expiry.**
After expiry the dashboard card says **Inactive + "Not purchased yet"** (same as
never bought; no "Expired/Renew" state — `src/app/dashboard/page.tsx:33-35`),
while the already-published public site remains publicly reachable (verified
locally). Re-publish is correctly blocked and renewal checkout works. Decide
and state the policy (grace period vs takedown) and label expired plans.

**M2. `test:flow` is stale and red.** It tests the retired AI-consultant
direction (home promise, workspaces, brief v1/v2/v3, recommendations): 14 fails
+ crash locally. Anyone running "the tests" gets a false alarm or learns to
ignore red. Remove it or rewrite it for the PDF Phase-1 product; keep
`test:smoke` + `test:pdf-flow` as the gate.

**M3. WhatsApp / Social / Ads / GEO "Active" services have no client controls.**
Dashboard service page (`src/app/dashboard/service/[slug]/page.tsx`) is a status
card + "Message our team" only; delivery is a manual CRM task. That can be a
legit done-for-you model, but marketing must not imply self-serve automation.
GEO/AI is sellable in Plans/sidebar but has no marketing page (`/geo` = 404).

**M4. Orphaned old-platform surfaces in admin.** Admin nav exposes Workspaces,
AI Config, Feedback (old consultant product); client workspace UI
(`/dashboard/w/[id]`) has no link from the client dashboard, and AI Config only
affects that orphaned flow. Remove from nav (or the routes) so admin matches
the Phase-1 product being sold.

### Low

**L1. Inquiry double-submit creates duplicate leads** (both `sent=1`; only
protection is 5/hour/email). Add idempotency/dedupe window.
**L2. Domain "buy" double-submit creates duplicate ₹0 orders + invoices**
(verified: 2 orders, invoices LA-TEST-0026/0027 for one domain). Plan and
template double-buy are correctly blocked; domain buy is not.
**L3. Bogus suggestion id silently "Suggestions applied"** and is stored in
`appliedSuggestions`; no validation feedback. Harmless, but fake success.
**L4. `/templates?template=nope` returns 200 silently ignoring the parameter**
(checkout with wrong plan correctly redirects with error — inconsistent).
**L5. Invoice numbers are `count+1`** (`makeOrder`): 8-way concurrent checkout
passed locally (SQLite serialises), but on a real multi-instance DB this races
into the unique constraint after the order row is created. Use a sequence.
**L6. Client cannot reply to a support ticket** (admin reply shows, client can
only open a new ticket). Half a conversation loop.
**L7. Admin catalog price edit clamps invalid/negative to ₹0** — an admin typo
can make a plan free. Add validation/confirmation.

## Fake / dead button inventory (user order: real end-to-end or remove)

Checked: every `href` in `src/app` + `src/components`, every `<form>` (40+,
all have real server actions), `href="#"`/empty/`onClick` no-ops (**none
found**), marketing crawl (18 links, none broken), public-site CTAs
(`wa.me`/`tel:` — real), orders CSV export (real, ownership-checked),
admin search/pagination (real; disabled Previous/Next spans are correct
end-of-list states), logout, support send + admin reply/resolve, CRM lead/task/
invoice updates, catalog price/template edits, template preview/buy/publish,
suggestion apply, save-text edits — all perform their stated job.

| Control | Verdict |
|---|---|
| Checkout "pay" (plan) | **Simulated, honestly labelled** test-mode everywhere; not production. Needs real payment provider. |
| Buy paid template | Simulated unlock, labelled. Same as above. |
| Buy a domain | **Fake**: no registrar, ₹0 order/invoice, pending forever. Make real or remove. |
| Check connection (DNS) | **Dead-end**: never verifies, status never changes (H2). |
| Forgot password (live) | **Dead**: no email ever sent (H3). |
| AI generation / fixed suggestions | Deterministic template copy, labelled in builder + generated note; home page still says "with AI help" (with test-mode footnote). Rename to template copy until live AI is connected. |
| WhatsApp/Social/Ads/GEO Active pages | Status-only, manual delivery (M3) — honest only if sold as done-for-you. |
| Admin Workspaces / AI Config / Feedback | Orphaned old product (M4) — remove from nav. |
| Email notifications | Placeholder, admitted on /trust. No button promises it elsewhere. |
| Everything else (nav, plans toggle, templates filter, builder, domain subdomain, publish, public site, orders/invoices, support, CRM, catalog, users disable, audit) | Real end-to-end in test-mode scope. |

## Not tested / limits

No real browser/visual check (HTTP only, per subagent limits); no real payment,
registrar, DNS, email, WhatsApp or AI provider exists to test against; admin
catalog mutation not exercised (avoid changing live prices); load beyond
8-way concurrency not tested. Live test data created by these runs (test-mode
users/leads/orders) sits in the ephemeral preview DB and will reset.
