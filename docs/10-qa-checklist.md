# 10 — QA Checklist (Louis Agent, Phase 1)

Manual acceptance checklist for the Build Lead / QA after integration.
Automated part first, then manual flows. Login/signup are Next.js server
actions, so authenticated flows are checked by hand in a real browser —
the smoke script deliberately does not drive them via curl.

## 0. Setup & automated smoke

- [ ] App running (`npm run dev` or `npm run start`), DB migrated + seeded.
- [ ] Run: `node scripts/smoke.mjs` (or `BASE_URL=<url> node scripts/smoke.mjs`).
      Expected: every line `PASS`, exit code 0. It covers all public routes
      (`/`, `/pricing`, `/templates`, `/services/*`, `/how-it-works`,
      `/contact`, `/terms`, `/privacy`, `/refund`, `/login`, `/signup`),
      pricing markers (Shuruaat / Badhat / Poora, ₹1,999 / ₹6,999 / ₹11,999),
      `/site/demo-salon` = 200, `/dashboard` + `/admin` → redirect to
      `/login` when logged out, unknown route = 404, `<form>` on `/contact`.
- [ ] Seeded accounts work:
  - Admin: seeded via `ADMIN_SEED_PASSWORD` or a generated password in the credentials file outside the repo (see README). No published admin password.
  - Client: `demo@louisagent.in` / `[REDACTED-CREDENTIAL]` (role CLIENT, Website active)
- [ ] Test in a private/incognito window for "logged out" and public-site
      checks, so a stale session cannot hide a bug.
- [ ] Any FAIL in smoke, or any **blocker** item below failing = do not ship;
      log it (template at the end) and re-run the whole section after the fix.

Reference prices (source of truth = pricing page + admin price settings;
if they disagree, that itself is a bug):

| Bundle | Services | Monthly | Yearly (= monthly × 11) |
|---|---|---|---|
| Shuruaat | Website + WhatsApp | ₹1,999 | ₹21,989 |
| Badhat | Website + WhatsApp + Social (8 post) | ₹6,999 | ₹76,989 |
| Poora | Website + WhatsApp + Social + Ads | ₹11,999 | ₹1,31,989 |

Setup fee: ₹1,999 one-time on monthly, **waived on yearly**.
Paid templates: ₹1,999 / ₹2,999 / ₹4,999 one-time, per website.
All displayed prices are GST-inclusive (see §4).

## 1. Auth, roles & IDOR — **blocker**

- [ ] Signup with a fresh email → account created, lands on `/dashboard`,
      all services show **Upgrade** (nothing active for free).
- [ ] Signup validation: empty fields, bad email format, short password →
      clear Hinglish error, no account created, no crash.
- [ ] Signup again with the same email → "already exists" style error,
      does not create a duplicate or log into the existing account.
- [ ] Login with wrong password → generic error (does not reveal whether
      the email exists), stays on `/login`.
- [ ] Login as demo client → `/dashboard`; Website = **Active**, other
      services = **Upgrade**.
- [ ] Client visits `/admin` (typed URL) → blocked/redirected, no admin
      data in page source either.
- [ ] Admin login → `/admin`; admin does not accidentally get a client
      dashboard with purchasable plans (or if it opens, it is clearly admin).
- [ ] Logged out: `/dashboard` and `/admin` redirect to `/login`
      (also covered by smoke); after logout, browser Back does not show
      cached dashboard data / actions fail.
- [ ] **IDOR:** create Client B. As Client B, paste Client A's IDs into
      URLs/forms for: order, invoice, website/site settings, template
      purchase, domain, task. Expected: 403/404 every time, no A data
      leaked in the response, and no state changed for A.
- [ ] Same IDOR check logged out entirely (no session cookie).

## 2. Single-plan checkout

- [ ] Buy one single service (e.g. WhatsApp only) as a fresh client →
      checkout summary matches the pricing page price exactly.
- [ ] Pay (test mode) → success screen, only that service becomes
      **Active** on dashboard; the rest stay **Upgrade**.
- [ ] Failed/abandoned payment → service stays **Upgrade**, no invoice
      (see §5), retry from dashboard works.
- [ ] Double-click Pay / refresh during payment → charged/activated once,
      one order, one invoice (idempotent).
- [ ] Buying a service that is already active → treated as renewal
      (extends expiry, §11), not a duplicate subscription.

## 3. Bundle checkout

- [ ] Buy **Shuruaat** (₹1,999/mo) → Website **and** WhatsApp both Active
      from the single order; Social + Ads still Upgrade.
- [ ] Buy **Badhat** (₹6,999/mo) on a fresh client → Website, WhatsApp,
      Social all Active; Ads still Upgrade.
- [ ] Buy **Poora** (₹11,999/mo) on a fresh client → all four Active.
- [ ] One bundle = one order + one invoice listing the included services,
      not separate orders per service.
- [ ] Upgrading Shuruaat → Poora mid-cycle: newly added services activate;
      already-active services are not double-charged/reset (expiry handled
      per §11). If upgrade is not supported in Phase 1, UI must say so
      clearly instead of silently double-charging.
- [ ] WhatsApp message cost / ad spend are shown as **alag** (extra) in
      bundle copy — never promised as included.

## 4. Setup fee & GST-inclusive total — **blocker**

- [ ] Monthly bundle checkout: plan + ₹1,999 setup fee shown as separate
      lines; e.g. Shuruaat first payment total = ₹1,999 + ₹1,999 = **₹3,998**.
- [ ] Yearly bundle checkout: setup fee line shows **₹0 / maaf (waived)**;
      e.g. Shuruaat yearly total = **₹21,989**, nothing extra.
- [ ] Renewal payment (§11) does **not** charge the setup fee again.
- [ ] Pricing page price = checkout price = amount charged = invoice total.
      No GST added on top at checkout ("+ GST" surprise = bug).
- [ ] Invoice shows the breakup (taxable value + GST = total paid) and the
      breakup adds up to the GST-inclusive total exactly (rounding to ₹1).

## 5. Invoice only after payment — **blocker**

- [ ] Before payment (cart/checkout open, payment pending, failed,
      abandoned) → **no invoice** exists anywhere (dashboard, admin, URL guess).
- [ ] After successful payment → invoice appears for the client, with
      order/plan, period, GST breakup, total; downloadable/printable.
- [ ] Invoice of Client A is not visible to Client B (IDOR, §1) or logged out.
- [ ] Admin can see the same invoice; amounts match client's copy.

## 6. Paid-template gate — **blocker**

- [ ] Free template → selectable and publishable without payment.
- [ ] Paid template (₹1,999 / ₹2,999 / ₹4,999) → price shown before
      selection; selecting it leads to payment, not straight to publish.
- [ ] Bypass attempts fail: direct publish URL/action with a paid template
      ID, editing the request, using another client's purchase → blocked,
      site does not go live with the unpaid template.
- [ ] After paying → that template unlocks **for that one website**;
      a second website needs its own purchase.
- [ ] Failed template payment → template stays locked, no invoice.

## 7. Website builder: 6 answers → publish → public site

- [ ] Start builder as a client with Website Active; answer all 6
      questions (business name, type, services, contact/WhatsApp, timings,
      photos/details — whatever the 6 are, each must be answerable on mobile).
- [ ] Empty/invalid answers → inline Hinglish validation, progress not lost.
- [ ] Preview reflects the answers (name, services, phone/WhatsApp button).
- [ ] Publish → site live at its public URL (`/site/<slug>`); open it in
      incognito: loads without login, correct content, call/WhatsApp links work.
- [ ] Draft/unpublished changes are **not** visible on the public URL until
      re-publish; after re-publish, public site shows the new content.
- [ ] Seeded demo site `/site/demo-salon` loads publicly (smoke covers 200;
      eyeball that it looks like a real salon site, not a placeholder).
- [ ] Client without Website Active cannot publish (builder upsells instead);
      another client cannot edit/publish this site (IDOR, §1).

## 8. Domain flows

- [ ] **Subdomain:** client gets/chooses a free subdomain; published site
      reachable there; taken subdomain → clear error, suggests alternatives.
- [ ] **Buy a domain:** search shows availability + price; checkout in
      test mode is labelled as such (§13) and does not claim a real domain
      was registered; after test purchase, domain shows in dashboard with
      honest status.
- [ ] **Connect own domain:** enter domain → exact DNS records to add
      (type/host/value) shown in simple Hinglish; status = pending.
- [ ] **DNS verify — failure case:** verify before adding records (or with
      wrong records) → stays pending, friendly error saying what is missing,
      retry button works, site keeps working on subdomain meanwhile.
      It must **never** show "connected/active" when DNS does not resolve.
- [ ] **DNS verify — success case** (real test domain or seeded/simulated
      record): status flips to connected, site loads on the domain,
      SSL status shown honestly (pending vs active, not faked).
- [ ] Client B cannot connect/claim a domain already connected by Client A,
      and cannot see A's domain settings (IDOR, §1).
- [ ] Invalid domain input (`not a domain`, empty, URL with path) →
      validation error, nothing saved.

## 9. Admin: tasks, inquiries, price edit

- [ ] New order (single or bundle) auto-creates the right task(s) in
      `/admin` with client, service, plan, due/priority info.
- [ ] Admin changes task status (e.g. pending → in progress → done) →
      client dashboard reflects the same status; client cannot change it.
- [ ] Submit `/contact` form as a visitor → inquiry appears in admin with
      name/phone/message; admin can mark it handled/replied.
- [ ] Contact form validation: empty/invalid phone → error, no inquiry created;
      spammy double-submit does not create duplicates (or duplicates are obvious).
- [ ] Admin edits a plan/bundle price → `/pricing` and new checkouts show
      the new price immediately; existing subscriptions, past invoices and
      renewal amounts already promised do **not** change retroactively.
- [ ] Invalid price edit (0, negative, blank, text) → rejected with error,
      old price stays live.
- [ ] Non-admin cannot reach price-edit/task/inquiry screens or actions (§1).

## 10. Renewal stacking

- [ ] Renew **before** expiry → new expiry = old expiry + period
      (e.g. expires 20 Jan, renew 10 Jan monthly → expires 20 Feb, not 10 Feb).
- [ ] Renew during grace (§12) → service continues, no setup fee again.
- [ ] Yearly renewal stacks a full year from old expiry; setup fee waived.
- [ ] Double renewal click / payment retry → period extended once per payment.
- [ ] Dashboard shows correct "valid till" date after each renewal.

## 11. Cancel

- [ ] Cancel an active plan → confirmation explains access continues till
      period end; auto-renew off; service stays Active until expiry date.
- [ ] After cancel, no further charge is attempted at period end.
- [ ] Re-activate/renew before period end → cancellation undone, no gap,
      no setup fee.
- [ ] Cancelling one service does not cancel the others in the bundle
      (or, if bundle cancels as a whole, UI says so before confirming).
- [ ] Cancel does not delete the website/data immediately.

## 12. Grace period — 15 days

(Test by setting a subscription's expiry to a past date in DB/admin —
do not wait real days. Record the dates used.)

- [ ] Day 0–15 after expiry: website stays online, dashboard shows grace
      banner with days left + renew CTA; other paid services behave as
      specified (paused or grace — must match UI copy, not silently differ).
- [ ] Renew inside grace → back to normal Active, expiry stacks from the
      original expiry (or UI clearly states the new date), no setup fee.
- [ ] Day 16+: website goes offline/paused with a friendly page (not a
      raw 404/500), data retained; renewing after grace restores the site
      with content intact.
- [ ] Grace state is visible to admin too (who is in grace / expired).

## 13. Test-mode labels — **blocker**

- [ ] Every simulated surface says so clearly: payment checkout, payment
      success, domain purchase, and any WhatsApp/Ads activation that is not
      really live → visible "Test Mode / Demo" label in Hinglish-friendly copy.
- [ ] No screen claims real money was charged, a real domain registered,
      or WhatsApp/Ads went live when it was only simulated.
- [ ] Test-mode success still activates services/invoice/tasks exactly like
      a real payment would (so the rest of this checklist is meaningful).
- [ ] Seeded demo data (demo client, demo-salon site) is recognisable as
      demo and does not pollute admin numbers presented as real revenue
      (or is clearly marked demo there too).

## 14. Mobile — 360px width

Test at 360 × 640 (DevTools device toolbar or a real Android phone),
portrait, on: `/`, `/pricing`, `/templates`, each `/services/*`,
`/how-it-works`, `/contact`, `/login`, `/signup`, `/dashboard`,
checkout, builder, `/admin`, `/site/demo-salon`.

- [ ] No horizontal scrolling, no cut-off text/buttons, no overlapping elements.
- [ ] Pricing/bundle cards stack cleanly; price + CTA visible without zoom.
- [ ] Forms: inputs ≥ readable size, keyboard does not hide the submit
      button, errors visible; tap targets comfortably tappable (~44px).
- [ ] Dashboard/admin tables become cards or scroll within their own box —
      page itself never scrolls sideways.
- [ ] Builder's 6 questions completable one-handed on mobile; publish works.
- [ ] Public demo site: call/WhatsApp buttons tappable, text readable.
- [ ] Header/menu opens and closes; every nav link reachable on mobile.

## Sign-off

| Area | Tester | Date | Result (Pass/Fail) | Notes |
|---|---|---|---|---|
| Smoke script | | | | |
| Auth/roles/IDOR | | | | |
| Checkout (single + bundle) | | | | |
| Setup fee / GST / invoice | | | | |
| Templates + builder + site | | | | |
| Domains | | | | |
| Admin | | | | |
| Renewal / cancel / grace | | | | |
| Test-mode labels | | | | |
| Mobile 360px | | | | |

Ship only when smoke is green and every **blocker** section passes.
Known non-blocker issues must be listed here with owner + fix date.

## Bug report template

```
Title: [area] short summary
Severity: blocker / major / minor
Account used: admin / demo client / fresh client (email)
Steps: 1... 2... 3...
Expected:
Actual:
Screenshot/video:
URL + device/browser (note if 360px mobile):
```
