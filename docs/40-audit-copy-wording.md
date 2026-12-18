# 40 — Professional Copy / UX Wording Audit (Louis Agent, live)

Auditor: independent copy/UX checker (did not build this). Scope: every screen in
`src/app/**`, `src/components/**`, user-facing strings in `src/lib/**`, `README.md`,
`prisma/seed.ts` visible data. Method: grep for
test/demo/preview/placeholder/coming-soon/TODO/password/credential/fallback/beta/phase-1
+ read of home, header/footer, how-it-works, trust, forgot. No code changed.
No credential values are printed in this document.

## Verdict

**FAIL for go-live copy today; fixable in one copy pass.** The product reads as a
labelled test preview on almost every screen: a global "Test mode" badge in the
header, a preview note in the footer, "Phase 1" eyebrows on auth screens, and
test-mode banners repeated on home, plans, signup, dashboard, builder, domain,
checkout, FAQ, terms, privacy and trust. Separately, a **demo account credential is
published in `README.md:52` and hardcoded in `prisma/seed.ts:70-71`** — that is a
security item, not just copy: remove it, rotate/disable the demo account on the live
deployment, and seed any demo user only from an environment variable (same pattern
already used for admin). Admin credentials are correctly not published; keep it that way.

Rule applied throughout (Guardian): strip all test/preview/placeholder noise from
marketing and dashboard; where a function is genuinely not real yet (payment,
domain registration, DNS verification, AI generation, email), keep **one** clean
honest line at the exact action point — never scattered banners, never a fake claim.

### The only honest lines that survive (exact copy, use verbatim)

| Action point | Exact line | Button / status |
|---|---|---|
| Checkout (plan + template) | "Online payment is not available yet. Confirm your order and our team will contact you to complete payment." | Button: "Confirm order". Order status: "Pending payment" (never "Paid") |
| Domain purchase | "Domain registration is not available online yet. Save your choice and our team will register it in your name." | Button: "Save domain choice" |
| DNS check | "Automatic verification is not available yet. Our team will verify your DNS records and activate the domain." | Button: "Request verification" |
| Website draft generation (until live AI is connected) | "Your draft is created from the template and the details you entered. Review every line before publishing." | Remove all "AI help / AI generation" claims until AI is actually connected; then this line can go |
| Consultant chat (until live AI is connected) | One line under the chat heading: "Answer one question at a time. Your answers are saved to your brief." | No per-message fallback badge |
| Forgot password (until email is connected) | "Password reset by email is not available yet. Contact support and we will help you regain access." | Button: "Contact support" (do not promise a reset link) |
| Email notifications (trust page only) | "Order and service updates appear in your dashboard. Email notifications will be added soon." — or delete the row entirely (preferred) | — |

Everything else labelled test/preview/placeholder/Phase 1 is removed or rewritten below.

## Classification key

- **REMOVE** — delete the wording (and its badge/banner) entirely.
- **REWRITE** — replace with the exact copy given.
- **HONEST-1** — replace with the single honest line from the table above, at that action point only.
- **KEEP** — legitimate wording (template *preview* as a verb, HTML input `placeholder`
  attributes, admin-internal operational truth). Input placeholders are UX, not
  placeholder content — all `placeholder="…"` attributes are KEEP and not listed again.

## 1. Global chrome (appears on every screen — fix first)

| File:line | Current wording (abridged) | Class | Exact replacement |
|---|---|---|---|
| `src/components/ui.tsx:161` | Header badge "Test mode" (when AI not configured) | REMOVE | — (no badge in header, ever) |
| `src/components/ui.tsx:202-203` | Footer "Preview note: Phase 1 test version… preview data may be reset" | REMOVE | — |
| `src/components/ui.tsx:221` | Footer "Louis Agent · Phase 1" | REWRITE | "© Louis Agent" (add year if desired) |
| `src/app/login/page.tsx:9`, `signup/page.tsx:11`, `forgot/page.tsx:9`, `reset/[token]/page.tsx:9` | Eyebrow "Louis Agent · Phase 1" | REWRITE | "Louis Agent" |

## 2. Marketing screens

| File:line | Current | Class | Exact replacement |
|---|---|---|---|
| `src/app/page.tsx:24` | "Phase 1 preview: checkout… labelled test mode. No real payment is taken." | REMOVE | — (honest line lives at checkout only) |
| `src/app/page.tsx:42` | Trust bullet "Test-mode steps are labelled until payments and domains go live." | REWRITE | "You confirm every order before any payment is due." |
| `src/app/page.tsx:40` (heading) | "Built for real use, honest about limits" | REWRITE | "Clear pricing. Your domain stays yours." (filler/self-congratulation) |
| `src/app/page.tsx:19` | "Build your website from a template with AI help" | REWRITE* | "Build your website from a template, connect your domain…" (*restore "with AI help" only when live AI is connected) |
| `src/app/page.tsx:36,38` | "Basic templates… Premium templates can be previewed…" | KEEP preview verb; fix term (see §7) | "Included templates… Premium templates…" |
| `src/app/plans/page.tsx:15` | "Checkout is in test mode in this Phase 1 preview — no real payment is taken." | REMOVE | End sentence at "…ten times the monthly price." |
| `src/app/plans/page.tsx:32` | "Test mode" badge + "Prices are starting prices for this preview…" | REWRITE | "Taxes, ad spend and message charges, where they apply, are shown separately before payment." (drop badge + "starting prices for this preview"; if prices truly are starting prices, say "Starting prices." plainly) |
| `src/app/service-page.tsx:27` (website/whatsapp/social/ads pages) | "Test-mode checkout in this preview. No real payment is taken." | REMOVE | — |
| `src/app/faq/page.tsx:9` | Q "What does test mode mean?" + simulated/preview answer | REMOVE | Delete the whole Q&A |
| `src/app/faq/page.tsx:8` | "Prices on this preview are starting prices… before any real payment." | REWRITE | "Anything extra — taxes, ad spend, message charges — is shown separately before payment." |
| `src/app/how-it-works/page.tsx` step 4 | "Our target is a working website in about 9 minutes" | REWRITE | "Review and refine the draft, then publish." (9-minute claim is unverified; do not publish until measured) |
| `src/app/how-it-works/page.tsx` step 2 | "reach the Louis Agent admin dashboard… raises the invoice from there" | REWRITE | "Our team confirms your order and sets up your service." (internal machinery is not customer copy) |
| `src/app/templates/page.tsx:17`, `builder/page.tsx:3`, `faq/page.tsx:6` | "preview with your own details before buying" | KEEP | Legitimate product behaviour |
| `src/app/site/[subdomain]/page.tsx:12` | "Published with Louis Agent (Phase 1 preview subdomain)." | REWRITE | "Published with Louis Agent." |

## 3. Legal / trust screens — rewrite, do not fake

These must not claim payments, refunds or domains that do not exist yet, but they also
must not read as drafts. Copy fix alone is not enough: **owner/legal sign-off on final
terms + refund rule is a go-live blocker**; until then the honest payment line stays.

| File:line | Current | Class | Exact replacement |
|---|---|---|---|
| `terms/page.tsx:7` | "Test mode — In this Phase 1 preview, checkout… simulated" | REWRITE | Heading "Payments"; body: "Online payment is not available yet. When you confirm an order, our team will contact you to complete payment before your service is activated." |
| `terms/page.tsx:8` | "Draft notice… not final legal terms" | REMOVE after legal sign-off; until then REWRITE | "We will notify you before any change to these terms takes effect." (Do not publish "final" terms that nobody approved — Guardian blocker, see checklist) |
| `privacy/page.tsx:6` | "In this test preview no real domain is registered." | REWRITE | "Domains are registered in your name." (only once registration actually happens; before that: "Domains we register for you are set up in your name.") |
| `privacy/page.tsx:7` | "Test mode… Preview data may be reset…" | REMOVE | — (data-reset warning must instead be fixed operationally: production database; if data can still reset, the product is not live — do not paper over it in copy) |
| `privacy/page.tsx:8` | "Draft notice… not a final legal policy" | As terms:8 | Same treatment |
| `trust/page.tsx:6` | "Refunds, plainly — In this test preview no real payment is taken. Before real payments begin, the refund rule will be published…" | REWRITE + blocker | Publish the actual refund rule before taking money. Interim: "Refunds — If we cannot deliver a service you paid for, we refund it in full. Contact support to ask." (only if owner commits to this) |
| `trust/page.tsx:9` | "Email notifications… is a placeholder in this preview…" | REMOVE row (preferred) or HONEST-1 | See honest-lines table |
| `trust/page.tsx:10` | "Production backups and a stronger database are required before real customer data — the preview says so openly." | REWRITE + blocker | "Accounts are password-protected, admin access is logged, and your data is checked by ownership on every request." (Backups/DB must actually be production-grade before real customer data — operational blocker, not copy) |
| `trust/page.tsx` support row | "We state response expectations honestly instead of promising 24×7…" | REWRITE | State the real expectation, e.g. "We reply within one business day." (pick a number the team can meet; meta-honesty filler otherwise) |

## 4. Auth screens

| File:line | Current | Class | Exact replacement |
|---|---|---|---|
| `signup/page.tsx:15` | "Checkout is in test mode in this preview." | REMOVE | — |
| `signup/page.tsx:21-22` | "Test mode. Payments, domain purchase and AI generation are simulated and labelled. No real payment is taken. Preview data may be reset." | REMOVE | — |
| `forgot/page.tsx:13` | "Email delivery is not connected in this preview yet." | HONEST-1 | Forgot-password line from table; remove "create a reset link" promise in the line above it |
| `forgot/page.tsx:20` | "a local test link may be shown below in local testing only — it is never shown on a deployed site" | REMOVE from UI | Keep the dev-link code path local-only if needed, but no customer-facing explanation of it |
| `forgot/page.tsx:24` | "Local test reset link (local testing only):" | REMOVE from production UI | If kept for local dev, label simply "Reset link" and gate by environment (already gated — verify) |
| Login/signup/reset forms | No demo credentials shown in UI | KEEP | Correct — verify again after any change; never add "try the demo account" copy |

## 5. Client dashboard

| File:line | Current | Class | Exact replacement |
|---|---|---|---|
| `dashboard/page.tsx:24` | Banner "Phase 1 test mode: payments… simulated and labelled. Preview data may be reset." | REMOVE | — |
| `dashboard/page.tsx:72` | "Placeholder for Phase 1: once your services are live, a simple monthly summary will appear here… No invented numbers." | REMOVE card, or REWRITE with real data | Show actual orders/services summary from existing data; an empty placeholder card must not ship |
| `dashboard/page.tsx:77` | Order badge "Test mode" | REWRITE | Status from order state: "Pending payment" / "Active" |
| `dashboard/orders/page.tsx:14` | "Paid · test mode" | REWRITE | "Pending payment" (it was not paid — "Paid" is a false claim) |
| `dashboard/domain/page.tsx:32` | "…in this preview." | REWRITE | "Start instantly with an address like yourbusiness.louisagent.site." |
| `dashboard/domain/page.tsx:42,47` | "Test mode: no real domain is registered…" + button "Buy (test mode)" | HONEST-1 | Domain line from table; button "Save domain choice" |
| `dashboard/domain/page.tsx:71` | "Honest note: in this test preview, Check connection does not really verify DNS…" | HONEST-1 | DNS line from table; button "Request verification" |
| `dashboard/builder/page.tsx:25` | Banner "Test mode: generation uses labelled template-based draft copy until live AI is connected…" | HONEST-1 | Draft line from table, placed at the generate button, not as a top banner |
| `dashboard/builder/page.tsx:47` | "Buying is needed only to publish (test-mode checkout)." | REWRITE | "Preview and build freely. Purchase is needed only to publish." |
| `dashboard/builder/[siteId]/page.tsx:29` | "Draft generated in Xs in this preview (template-based test mode)." | REWRITE | "Draft created from your template and details. Every line is editable." (drop the stopwatch) |
| `dashboard/builder/[siteId]/page.tsx:68` | "not Active yet — choose the Website plan (test-mode checkout)" | REWRITE | "Website plan: not active — Choose the Website plan" |
| `dashboard/builder/[siteId]/page.tsx:77` | Button "Buy template · ₹… (test mode)" | REWRITE | "Buy template · ₹…" (honest line appears at checkout) |
| `dashboard/builder/[siteId]/page.tsx:34,69` | "Preview" heading; "Preview is free; buy it to publish" | KEEP | Legitimate |
| `checkout/page.tsx:20` | Banner "Test mode: this checkout is simulated. No real payment will be taken and no card is asked for." | HONEST-1 | Checkout line from table (this is the one place it belongs) |
| `checkout/page.tsx:33` | Button "Confirm order (test mode)" | REWRITE | "Confirm order" |
| `checkout/page.tsx:42` | "Test mode" badge + "Real payments start after payment-provider verification…" | REMOVE | Covered by the one honest line; delete badge + roadmap talk |

## 6. Consultant / brief workspace

| File:line | Current | Class | Exact replacement |
|---|---|---|---|
| `dashboard/w/[id]/page.tsx:49` | "Test mode (labelled fallback) — no live AI connected yet" | REMOVE | — |
| `dashboard/w/[id]/page.tsx:92-93` | "the live consultant replies in your language; the test-mode fallback replies in English" | REWRITE | Delete, or if language support is real: "You can answer in English or Hinglish." (only claim what works today) |
| `dashboard/w/[id]/page.tsx:99` | "Test mode: replies come from a labelled fallback, not a live AI…" | HONEST-1 (soft) | "Answer one question at a time. Your answers are saved to your brief." |
| `dashboard/w/[id]/page.tsx:113` | Per-message "Test-mode fallback reply" badge | REMOVE | — |
| `dashboard/w/[id]/page.tsx:196` | "Test mode: the brief is generated by a structured template…" | REWRITE | "Your brief is built from the facts recorded in this workspace. You can edit every line." |
| `dashboard/w/[id]/page.tsx:264` | "Test mode: these are structured templates… not live-AI advice." | REWRITE | "Recommendations are built from your recorded facts. Check each next test before acting on it." |
| `dashboard/w/[id]/print/page.tsx:82,116` | "Test mode" badge + "Produced in Phase 1 test mode…" | REMOVE badge; REWRITE footer | "Prepared with Louis Agent from the information you provided." |
| `dashboard/w/[id]/export/route.ts:19` | "> Test mode: generated by Louis Agent in Phase 1 test mode…" | REWRITE | "> Prepared with Louis Agent from the information you provided." |
| `src/lib/actions.ts:273` | Brief note "Generated in test mode from recorded facts (structured template, no live AI)" | REWRITE | "Built from your recorded facts." |
| `src/lib/ai.ts:108` | Fallback reply prefix "(The AI service is unavailable right now — this is a labelled fallback reply, not live AI.)" | REWRITE | If AI is connected and fails: "I could not reach the AI service just now, so here is a structured reply instead." If AI is not connected at all, no prefix (see chat line above) |

Evidence labels ("Stated by you / Inferred / Unknown") are good professional copy — KEEP.

## 7. Server-action notices & seeded visible data

| File:line | Current | Class | Exact replacement |
|---|---|---|---|
| `src/lib/pdf-actions.ts:45` | Lead message "Order placed (test mode): …" (admin-visible) | REWRITE | "Order placed: …" |
| `pdf-actions.ts:47` | "…is now Active. This was a test-mode checkout — no real payment was taken." | REWRITE | "Order confirmed. Our team will contact you to complete payment and activate your service." (Do not say "Active" before payment/delivery — false claim) |
| `pdf-actions.ts:64` | "…is unlocked. Test-mode checkout — no real payment was taken." | REWRITE | "Order confirmed for [template]. Our team will contact you to complete payment." (unlock only after payment, or state clearly it is unlocked pending payment — owner decision) |
| `pdf-actions.ts:87,90` | Item "Domain … (test mode)"; notice "Test mode: no real domain was registered… saved as pending so you can see the flow" | HONEST-1 / REWRITE | Item "Domain [host]"; notice "Domain choice saved. Our team will register it in your name and confirm by dashboard update." |
| `pdf-actions.ts:110` | "Test mode: DNS … was not really checked. In production this verifies…" | HONEST-1 | "Verification requested. Our team will check your DNS records and activate the domain." |
| `pdf-actions.ts:136` | `generatedNote` "Template-based draft copy (test mode — no live AI connected). Every line is editable." | REWRITE | "Draft created from your template and details. Every line is editable." |
| `pdf-actions.ts:193,197` | "Buy … (test-mode checkout) to publish"; "test-mode checkout, no real payment" | REWRITE | "This is a premium template. Purchase it to publish — your preview and edits stay saved." / "Publishing needs an active Website plan. Choose it on the Plans page." |
| `pdf-actions.ts:216` | "Published. Your website is live at /site/… in this preview." | REWRITE | "Published. Your website is live at [address]." |
| `prisma/seed.ts:122,125,127,128` | Invoice number/status containing TEST; "Demo: website service is live in this preview"; site "Demo Salon (sample)" / "Sample demo website…"; lead "Demo inquiry… (demo data)" | REMOVE from live DB | Do not seed demo client state on production. If a showcase site is wanted, create a real, named example business with real copy — no "demo/sample/test" strings anywhere a client or admin-as-operator would read them as data |
| `prisma/seed.ts:68-71,86-99` | Demo user + "Demo: Jaipur clothing brand" workspace, hardcoded credential | REMOVE / SECURE | No hardcoded credential in code; no demo account on live deployment (disable + rotate). Local-only seeding via env var if still needed |

## 8. Admin (internal — keep truth, professional wording)

Admin is not public, so operational honesty stays; only the "test mode" framing goes.

| File:line | Current | Class | Exact replacement |
|---|---|---|---|
| `admin/page.tsx:55-56,203` | "Test mode — No live AI is connected — the labelled fallback is running, so estimated AI cost is ₹0" | REWRITE | "AI provider: not connected. Structured consultant is running; AI cost ₹0." |
| `admin/page.tsx:218-220` | "Preview data warning: this deployment runs on a copied preview database…" | KEEP + REWRITE | "Warning: this deployment uses a temporary database. Data may be reset. Move to the production database before onboarding customers." (Real risk — must stay until fixed) |
| `admin/config/page.tsx:22-23` | "Test mode — AI_API_KEY is not set, so the labelled fallback is running…" | REWRITE | "AI provider: not connected. Set the API key in hosting settings to enable live AI." |
| `admin/crm/page.tsx:36` | "Paid · test mode" | REWRITE | Real status: "Pending payment" |
| `src/lib/ai.ts:32` | Cost note "…Test-mode fallback calls cost ₹0." | REWRITE | "…Structured (non-AI) replies cost ₹0." |
| `src/lib/catalog.ts:1`, `consultant.ts`, `db.ts`, `actions.ts` comments | Internal comments mentioning fallback/preview | KEEP | Code comments are not product surface; tidy opportunistically, not a go-live gate |

## 9. README / repo-visible

| File:line | Issue | Class |
|---|---|---|
| `README.md:52` | **Demo account email + password published** (value not reproduced here) | REMOVE line entirely; rotate/disable that account on live; treat the credential as compromised |
| `README.md:24-25,34-35` | "Phase 1 does not include… Pricing has not been decided" / "labelled deterministic fallback runs (test mode)" | REWRITE to match the shipped product (plans/templates/builder exist now — README describes an older scope; a stale README is itself unprofessional) |
| `README.md:53-59,78-79,106,126-127` | Admin seeding described without publishing a password | KEEP — correct pattern; apply same to any demo user |
| `README.md` env table | "labelled test-mode fallback", "Local testing only" | REWRITE minor: "structured consultant runs" / "local development only" |
| `.env.example:5,14` | Same test-mode phrasing | REWRITE minor, same as above |
| `DELIVERY_NOTES.md` | Internal delivery notes in repo root | KEEP if repo stays private; move under `docs/` for tidiness |

## 10. Filler, AI-slop and inconsistency (beyond test wording)

Good news: no purple-gradient/"unlock/supercharge/seamless/revolutionary" slop found in
user-facing copy. Remaining issues are meta-honesty filler and term drift:

- **Meta-honesty filler** — "honest note", "labelled", "we say so plainly", "No invented
  numbers", "honest about limits" repeated across home/dashboard/domain/trust/how-it-works.
  Say the true thing once, plainly; announcing honesty everywhere reads as a test product.
  Keep one trust line: "No invented reviews, prices or results on your website." (home) — KEEP that one.
- **Template tiers**: "Basic / Paid / Premium / Included" used interchangeably
  (`page.tsx:36-38`, `templates:17`, `builder/[siteId]:69`). Pick two terms everywhere:
  **Included** and **Premium**. Badge "Paid · ₹…" → "Premium · ₹…".
- **Plan status**: "Active" capitalised mid-sentence as a badge-name (`page.tsx:19`,
  builder:68). Use sentence case "active" in prose; "Active" only as a status badge.
- **"Client dashboard" vs "dashboard"** (how-it-works step 3): use "your dashboard".
- **"Log in" vs "Login"**: header/footer use "Log in" — keep that form everywhere.
- **Unverified claims to remove or prove**: "about 9 minutes" (how-it-works),
  "with AI help" (home, until AI connected), any "live" wording for services not yet
  delivered (`pdf-actions:47` "now Active" before payment).
- **"Geo" plan** is filtered out on home (`page.tsx` plans filter) — if it exists in
  admin/catalogue but not in public copy, confirm it is intentionally unlisted; stray
  half-visible features read as unfinished.

## 11. Sign-off checklist per screen

Copy sign-off = every box true on the live site, checked logged-out and logged-in.
Blockers (B) must clear before real customers/payments, not just before copy sign-off.

- [ ] **Global header/footer** — no Test mode badge, no preview note, no "Phase 1".
- [ ] **Home `/`** — no preview/test line; no AI claim unless AI live; one trust line only.
- [ ] **Plans `/plans`** — no test-mode badge/line; prices stated plainly.
- [ ] **Service pages** (builder/whatsapp/social-media/ads) — no test-mode checkout line.
- [ ] **Templates `/templates`** — Included/Premium terms consistent; preview wording kept.
- [ ] **How it works** — no 9-minute claim, no internal-dashboard talk.
- [ ] **FAQ** — test-mode Q&A deleted.
- [ ] **Contact** — clean (no changes needed beyond global chrome).
- [ ] **Trust `/trust`** — refund rule real (B: owner commits), email row removed/honest-1, backup claim true (B: production DB + backups).
- [ ] **Terms / Privacy** — no "draft/test mode" wording (B: owner/legal approval of final text).
- [ ] **Login / Signup / Reset** — eyebrow "Louis Agent"; no test banner; no demo credentials anywhere.
- [ ] **Forgot** — honest-1 line only; no reset-link promise; no local-test explanation.
- [ ] **Checkout** — exactly one honest payment line; button "Confirm order"; no badge.
- [ ] **Dashboard home** — no banner; placeholder card removed/replaced with real summary; order status "Pending payment".
- [ ] **Orders** — never "Paid" for unpaid orders.
- [ ] **Domain** — honest-1 lines at buy + verify only; buttons renamed.
- [ ] **Builder list + site editor** — no banner; draft line at generate point; "Buy template" clean; Preview heading kept.
- [ ] **Consultant workspace** — no fallback badges; one calm instruction line; evidence labels kept.
- [ ] **Brief print + export** — no test badge; footer "Prepared with Louis Agent…".
- [ ] **Published site `/site/…`** — footer "Published with Louis Agent."
- [ ] **Admin** (all pages) — "AI provider: not connected" wording; temporary-DB warning stays until production DB (B); CRM status real.
- [ ] **README / repo** — demo credential line removed; README matches shipped product.
- [ ] **Live data** — demo account disabled/rotated (B); no demo/sample/TEST records visible to clients or in CRM/invoices.
- [ ] **Final grep gate** — `grep -rniE "test mode|test-mode|phase 1|preview data|placeholder for|simulated|labelled fallback" src/app src/components README.md` returns zero user-facing hits (template-preview verb and input placeholders excluded).

## Benchmark note

Benchmark: a funded SaaS marketing+dashboard surface (e.g. Shopify/ Zoho Sites-class
copy discipline) — no internal phase/test language reaches customers; limitations are
stated once, at the action, in customer words. Current: **3/10** (honest but reads as
an internal preview on every screen, plus a published demo credential). After this
copy pass + credential removal: **8/10**; remaining gap is operational truth behind
the words (payment gateway, domain registration, email, production database, legal
terms) — copy must not run ahead of those.
