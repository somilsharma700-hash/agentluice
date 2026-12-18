# 35 — Independent Product/UX Audit: Louis Agent (PDF scope only)

**Auditor stance:** independent; did not build this. **Date:** 18 Dec 2026.
**Method:** live page-text fetch of https://agentluice.vercel.app (home, /plans?billing=YEARLY,
/templates, /whatsapp, /dashboard→login), full code read of every in-scope screen, delivery doc
`docs/29-pdf-phase1-delivery.md`, research docs 29–34 (competitor map, reviews/mistakes,
screen lessons, libraries, missing pieces, devil/guardian). No code changed, nothing deployed.
Logged-in screens audited from code/flow (demo credentials not reproduced anywhere in this report).
**Scope rule applied:** PDF Phase 1 only — marketing 7–12 pages, 4(+GEO) plans monthly/yearly,
template library basic/paid, builder with fixed prompt suggestions, domain 3 options,
client dashboard Active/Upgrade, admin CRM/catalog. No new modules proposed.

**User orders applied in this audit (18 Dec, late):**
1. Remove ID/passwords from product surface; remove testing-phase wording; treat as going live;
   remove useless wording. Genuinely non-real functions (payment/domain/AI/email) get **one clean
   honest line at the action point** — no fake claims, no scattered test banners. → §6 lists every occurrence.
2. Production level, **no fake buttons** → §7 lists every button/link/form that does not do its real job.

## Verdict in one paragraph

The skeleton is honest and consistent, and the PDF journey exists end to end. But as a
production product it is not yet sellable: mobile users have **no navigation menu at all**,
all 8 "templates" are the **same layout in different colours** (paid premium is visually
indistinguishable from included), the yearly-price line is **arithmetically wrong**, login/signup
**throws away** the plan/template the user chose, applying builder suggestions **wipes manual
edits**, the domain screen promises a host that **does not resolve** and gives no DNS records,
and the admin front door still shows the **old idea/brief product** (workspaces, AI cost) instead
of leads/orders. Copy honesty is the strongest part — no fake reviews/stats — but it is achieved
by repeating test-mode disclaimers on almost every screen, which the user has now ordered removed
and replaced with one honest line at each genuinely non-real action. Overall: **4.6/10** vs benchmark.

---

## 1. Per-screen scorecard (benchmark = docs 29/31)

| Screen | Benchmark | Score /10 | One-line reason |
|---|---|---:|---|
| Home `/` | Framer/Squarespace proof; Durable speed | 5 | Clear promise, honest; no product visual above fold, templates identical, no FAQ/trust link, GEO missing from plan row |
| Plans `/plans` | Framer clarity; Hostinger India anchoring (traps avoided) | 4 | Toggle works; yearly maths wrong, zero deliverable quantities, no comparison/GST/renewal/cancel |
| Templates `/templates` | Shopify Theme Store | 3 | Filters exist; no detail/preview page, no mobile toggle, same layout ×8, sections claimed not rendered |
| Builder marketing `/builder` | Durable/Hostinger builder page | 4 | Same 4-bullet skeleton as every service page; no demo, no template strip, no time proof |
| WhatsApp `/whatsapp` | Boost360 service framing; AiSensy/WATI clarity | 3 | Vague ("setup starts"); no deliverables, number/API requirements, timeline, example |
| Social Media `/social-media` | Boost360 | 3 | "Regular posts" — how many? No approval UI exists despite "you approve" |
| Ads `/ads` | Boost360 | 3 | No platforms, budget guidance, reporting sample; "see what it cost" has no screen |
| How it works | Durable 3–5 steps | 5 | Readable; no visuals/links per step, step order contradicts try-before-buy |
| FAQ | Framer/Hostinger FAQ depth | 4 | 6 questions only; no refund/cancel/renewal/domain-transfer; not scannable accordions |
| Contact | — | 5 | Form works into CRM; no phone/WhatsApp/email/hours/response time, no reference number |
| Trust `/trust` | Doc 30 avoid-list | 6 | Best honesty page; buried in footer only, several promises exceed the product (export, refunds) |
| Login/Signup/Forgot | Durable/Wix no-card start | 4 | Clean forms; intent (plan/template) lost, forgot-password cannot deliver email, no show-password |
| Checkout `/checkout` | Shopify/Wix paywall clarity | 3 | One button, no order summary detail/GST/terms; payment is simulated (see §7) |
| Dashboard home | Durable one-home **[unverified]** | 5 | Active/Upgrade + checklist present; mobile sidebar buries content, Upgrade generic, placeholder report card |
| Dashboard service page | Durable/Boost360 status | 3 | Status sentence only; no deliverables, timeline, next action, approvals, reports |
| Domain `/dashboard/domain` | Wix/Squarespace connect wizard | 3 | 3 options present; no DNS record values/copy buttons, fake host, no MX warning, no site linking |
| Builder start `/dashboard/builder` | Squarespace Blueprint / Durable interview | 4 | Template+basics in one page; 8 full previews stacked before the form = very long mobile scroll |
| Builder editor `/dashboard/builder/[siteId]` | Base44 chat+visual; Squarespace guardrails | 4 | Suggestion cards clear; no undo/preview-discard/mobile toggle, edits wiped by regenerate |
| Published site `/site/[subdomain]` | Any builder's live site | 3 | Renders inside Louis header/footer, one section stack, test-mode note printed on customer site |
| Orders & invoices | Shopify/Wix billing | 4 | Table + CSV real; invoice is a number as text — no view/download, no renewal/cancel |
| Support (client) | — | 5 | Ticket+replies real; no status meaning, no email notification, no attachments/FAQ deflection |
| Admin CRM `/admin/crm` | Durable CRM concept **[unverified]** | 5 | Leads/orders/tasks/clients in one place; silent 50-row cap, no search/filter/dates, raw enums |
| Admin catalog `/admin/catalog` | Shopify theme admin concept | 4 | Price/tier/active editable; misaligned table, no template create/edit, no validation feedback |
| Admin overview/nav | — | 2 | Still the retired idea/brief product: workspaces, briefs, AI cost — wrong front door for this business |

**Weighted overall ≈ 4.6/10.** Design consistency alone would score ~7; product completeness pulls it down.

---

## 2. Critical findings (blocks sale / misleads / loses user work)

**C1. No mobile navigation — at all.** Header nav is `hidden lg:flex`
(`src/components/ui.tsx:147`) and there is no hamburger/menu anywhere in the codebase.
Below 1024px the only links are logo, Log in, Get started, and a footer that omits
WhatsApp/Social/Ads/How-it-works/FAQ. For a phone-first Indian local-business audience
(doc 31 cross-screen rule 2) most of the product is unreachable. Benchmark: every competitor
has a mobile menu. **This is the single worst frontend gap.**

**C2. Templates are one layout recoloured; paid premium is indistinguishable.**
One renderer (`src/components/site-preview.tsx`) draws identical hero/services for all 8
templates; only `palette`/`surface` change. Claimed sections (Gallery, Memberships, Packages,
Collections, Menu, Batches, Trainers — `src/lib/catalog.ts` TEMPLATE_SEED) are never rendered.
Live /templates confirms: 8 copies of "Your Business / Service one-two-three". Charging
₹3,999/₹4,999 for Salon Signature/Boutique Rail when the preview is pixel-identical in structure
to the included one will read as a scam at first sight. Shopify benchmark: reviewed, visibly
different themes with live demos.

**C3. Yearly price line is wrong arithmetic.** `/plans` yearly shows "₹9,990 / year" with
sub-line "₹999 / month, billed yearly" (`src/app/plans/page.tsx:27`) — 9,990/12 = ₹832.50, not
₹999. Same error on all 5 plans, live-verified. This is exactly the Hostinger/Wix pricing-trust
trap doc 30 says to avoid, in the opposite direction.

**C4. No deliverable quantities anywhere — plans cannot be compared or bought rationally.**
Social = "regular posts" (how many/month? which platforms? reels?), Ads = "local ads" (which
platform? management only?), WhatsApp = "setup" (API or app? templates? broadcast?), Website =
pages? edits? hosting/SSL included? (`src/lib/catalog.ts:3-9`, `src/app/service-page.tsx`).
Boost360's fault was overpromising; this is the opposite fault — under-specifying until the
price is meaningless. Also missing: GST in/exclusive, renewal price, cancel/refund terms on the
plans page itself, recommended plan, comparison table.

**C5. Intent is thrown away at login/signup.** "Use this template" → `/dashboard/builder?template=…`
→ `requireUser()` redirects to bare `/login` (`src/lib/auth.ts:59-61`); after login the user lands
on `/dashboard`, template forgotten. Checkout for guests says "Log in, then choose this plan
again" (`src/app/checkout/page.tsx:39`) — the product literally instructs re-doing the funnel.
No `next`/return-to anywhere. Durable/Wix benchmark: draft/intent survives signup.

**C6. Builder regenerate destroys manual edits; placeholder text is publishable.**
`applySuggestionsAction` replaces content wholesale with `generateContent(site, effects)`
(`src/lib/pdf-actions.ts:169`) — headline/about/offers the user typed are silently lost, no undo,
no warning. The "offers" suggestion inserts "Add your current offer here — edit this text…"
which can be published as-is. Conflicting suggestions (premium + friendly + short) can all be
ticked; premium silently wins. And `generatedNote` ("Template-based draft copy (test mode…)") is
printed in the footer of the **published customer site** (`site-preview.tsx:55`).

**C7. Domain screen promises a host that does not exist and gives no way to connect.**
Subdomain is sold as `yourbusiness.louisagent.site` (`dashboard/domain/page.tsx:32`,
`pdf-actions.ts:73`) but publishing actually produces `/site/<name>` on the app domain
(`pdf-actions.ts:216`); the `.louisagent.site` host is never served. Own-domain flow shows zero
DNS record values, no copy buttons, "records our team shares" (`domain/page.tsx:67-69`) — a dead
end dressed as a wizard. No MX/email warning, no propagation time, no SSL status, domain not
linked to a chosen site, buy-a-domain has no price/availability/renewal. Wix/Squarespace
benchmark (doc 31 §7) is unmet on every point except "three options exist".

**C8. Admin front door is the wrong product.** `/admin` overview counts workspaces, briefs,
AI calls and estimated AI cost (`src/app/admin/page.tsx:71-115`); nav carries Workspaces,
AI Config, Feedback (`src/components/admin-nav.tsx:8-18`). The team running *this* business
needs leads/orders/delivery first. This also violates the user's "remove useless wording/surface"
order — it is a retired product living in the production admin.

**C9. Active services have no frontend.** WhatsApp/Social/Ads/GEO "Open service" leads to one
status sentence + "Message our team" (`dashboard/service/[slug]/page.tsx:20-24`). Copy promises
things with no screen: "You approve before anything is published" (social), "you see what was
done and what it cost" (ads), monthly report is a labelled placeholder card
(`dashboard/page.tsx:71-73`). Per user order: either the screen exists or the claim goes.

---

## 3. Major findings

- **M1 Dashboard mobile:** sidebar stacks *above* content (`dashboard/layout.tsx:14-37`) — 10 nav
  rows to scroll past on every dashboard page. No active-state on dashboard nav (admin nav has it).
- **M2 Upgrade is generic:** sidebar + cards link to `/plans`, not that service's checkout, and show
  no price (`dashboard/layout.tsx:22`, `dashboard/page.tsx:39`). Doc 31 §8: upgrade prompt where
  the locked feature lives, with price. The service page itself does this right (`service/[slug]:28`) — reuse it.
- **M3 Builder start page length:** 8 full-size previews render before the business-basics form
  (`dashboard/builder/page.tsx:31-58`); choosing a template reloads the page and the form is far
  below the fold. No sticky summary, no "try with your business name" before signup despite
  /templates copy promising preview "with your own business details" (`templates/page.tsx:17`) —
  that only happens after account + site creation.
- **M4 Template filters don't combine** (category click drops tier and vice versa,
  `templates/page.tsx:19-22`); no search/sort; empty state has no reset link; preview is not
  clickable and there is no detail page (licence, sections, what's needed from client).
- **M5 Service pages are one skeleton ×4** (`service-page.tsx`, 3-line page files): same eyebrow,
  tagline, 4 bullets, price card. No example/mock, timeline, inputs needed from client, FAQ, or
  cross-sell. Reads as unfinished next to Boost360 category pages.
- **M6 Home:** no visual proof above the fold (text hero → 5 step cards → price cards → identical
  templates); GEO plan hidden on home but present on /plans, dashboard, FAQ (inconsistent catalogue);
  plan cards jump straight to checkout, skipping the service page that explains the plan;
  no FAQ section, no link to /trust, no final CTA band.
- **M7 Checkout:** no itemised summary (plan, period, start/renewal date, taxes, total), no terms
  acceptance, no GSTIN/company fields, already-active plan still purchasable-looking until submit.
- **M8 Orders/invoices:** invoice = number as plain text; no view/PDF/download, no payment method,
  no renewal/cancel/pause anywhere in dashboard. "Renews <date>" with no way to stop it is a
  doc-30 complaint generator.
- **M9 Admin CRM silent truncation:** all four lists `take: 50` with counts showing the capped
  length as if total (`admin/crm/page.tsx:12-15,22,33,43,54`); no search/filter/pagination
  (AdminSearch/AdminPagination exist but are unused here and in catalog); no dates on
  leads/orders/tasks; assignee/notes are single-line free text; statuses shown as raw enums
  (ISSUED_TEST, WAITING_CLIENT); no click-to-call/WhatsApp/mailto on lead phone/email.
- **M10 Admin catalog:** table headers don't align with the colSpan form rows
  (`admin/catalog/page.tsx:19-25,28-35`); error param never rendered (only `notice`, line 17);
  yearly price editable independently so the "yearly = 10× monthly" claim can silently break;
  cannot edit tagline/description or create/edit a template's sections/suggestions/palette.
- **M11 Published site is not a website:** wrapped in Louis Agent header/footer inside max-w-6xl
  (`site/[subdomain]/page.tsx`, root `layout.tsx:20`), generic page title, no nav, no
  hours/address/map/gallery/contact section, WhatsApp link has no prefilled message, phone
  unvalidated. A salon cannot put this on its Google profile with pride.
- **M12 No loading/error/not-found states:** no `loading.tsx`/`error.tsx`/`not-found.tsx` in
  `src/app`; every form is a full-page server round-trip with no pending/disabled state
  (double-submit possible); `Reveal` motion component exists but is used nowhere — "smooth"
  currently means `transition-colors` only.
- **M13 SEO/share:** one global title/description for every page (`layout.tsx:9-13`), no per-page
  metadata, no OG image. Sitemap/robots exist (good) but every shared link looks identical.
- **M14 Contact/trust gaps:** contact page has no phone, WhatsApp, email, address, hours or
  response-time; success message gives no reference/next step. Trust promises "download your
  orders **and invoices**" and data copy on request — product offers orders CSV only.
  FAQ "Who owns my domain? You do… take it with you" is unqualified while no registration exists.
- **M15 9-minute claim:** "target is about 9 minutes" (`how-it-works/page.tsx:9`, `faq/page.tsx:5`)
  while delivery doc says the claim is *not* made until measured. Builder shows
  "Draft generated in 0.0Xs" (`builder/[siteId]/page.tsx:29`) — a meaningless number presented
  as proof. Remove both until timed with real users.

## 4. Minor findings

- Touch targets: `sm` buttons ≈32px tall (`ui.tsx:24`), sidebar links py-2 — below 44px guidance.
- No skip-to-content link; template previews inject extra `<h2>/<h3>` into page heading order;
  plans toggle and template filters lack `aria-current`/`aria-pressed` (admin nav does it right).
- Dead-looking CTA: preview "Book on WhatsApp/Call to book" is a non-interactive `<span>` styled
  as a button (`site-preview.tsx:28`) — see §7.
- Signup carries hidden `title`/`idea` fields from the retired product (`signup/page.tsx:29-30`);
  no terms/privacy links or acceptance at signup; no show-password; phone fields lack
  `type="tel"`/autocomplete (contact, builder).
- Copy nits: dashboard "Step 1–2: Your domain" vs domain page options numbered 1/2/3 then
  "Step 2: Connect" (numbering collision); "GEO / AI" unexplained jargon for local businesses;
  footer `mt-20` + page `py-12` = oversized empty band; every page same eyebrow+H1+cards rhythm.
- Design: palette/type (Fraunces + Inter, warm paper, deep teal) is genuinely premium and
  slop-free — no gradients/orbs/emoji/fake stats. But zero imagery anywhere, flat cards for
  everything, and no visual difference between marketing, dashboard and admin makes it feel
  like a well-typeset document rather than a product. Consistency 8/10, premium feel 5/10.

## 5. Frontend missing list (PDF scope only)

**Global:** mobile menu; per-page titles/meta/OG image; loading skeletons; error + 404 pages;
pending state on every submit button; skip link.
**Home:** product/dashboard visual; template strip that looks different per template; FAQ block;
trust link; final CTA; GEO consistency decision (show everywhere or nowhere).
**Plans:** deliverable quantities per plan; included/not-included comparison; GST, renewal,
cancel/refund lines; recommended badge; correct yearly equivalent (₹833/mo billed yearly etc.).
**Templates:** detail/preview page; desktop/mobile toggle; combinable filters + search;
"try with your name/city" before signup; licence + what-client-supplies panel.
**Service pages (×4):** deliverables with quantities, timeline, client inputs, example output,
service FAQ, honest limits per service.
**Auth:** return-to (plan/template) through login/signup; show-password; terms acceptance;
working password-reset delivery (email) or honest removal of the promise.
**Checkout:** itemised summary with dates/taxes/total; terms checkbox; already-active state.
**Dashboard:** mobile nav pattern (bottom bar or collapsible); active nav state; Upgrade with
price → specific checkout; renewal/cancel/pause; invoice view/download; getting-started items
as links; real monthly summary or remove the card.
**Service page:** delivery timeline, deliverables list, approval action (social), spend/report
view (ads), setup checklist (WhatsApp/GEO), next-action line.
**Domain:** real DNS record table with copy buttons per provider; MX warning; propagation +
SSL status; link domain ↔ site; buy flow with price/availability/renewal or remove buy option;
subdomain that actually resolves.
**Builder:** compact template picker (thumbnails, not 8 full previews); sticky preview;
mobile/desktop preview toggle; suggestion preview/apply/discard + undo; edit services/phone/
city/name after creation; pre-publish checklist with disabled Publish until gates pass;
unpublish; remove generation-ms display.
**Published site:** full-bleed layout without Louis chrome; business title/meta; hours/address/
map/gallery/contact sections the templates claim; prefilled WhatsApp message; no test-mode footer.
**Admin CRM:** search/filter/pagination + true totals; dates; human status labels; lead
click-to-call/WhatsApp; notes as textarea; client detail view (sites/domain/subscriptions).
**Admin catalog:** aligned table; error rendering; tagline/description editing; template
create/edit (sections, suggestions, palette) or explicit "code-only" internal note;
guard yearly=10× rule or drop the claim.
**Admin shell:** remove/replace Workspaces, AI Config, Feedback, brief/AI-cost overview with
leads/orders/delivery/revenue overview for this business.

---

## 6. Testing-phase wording & ID/password surface — every occurrence (user order 1)

**ID/passwords on product surface:** none found in `src/app`/`src/components` — no demo login is
displayed on any screen (good). Credentials exist only in repo docs (`README.md:52,59`), which
must not ship as product surface. Keep it that way; do not add a "demo login" hint to /login.

**Rule for fixes:** delete scattered banners; keep exactly one clean honest line at each
genuinely non-real action point: checkout confirm (payment), buy-domain (registration),
generate/apply (AI), forgot-password + notifications (email). Suggested form, e.g. checkout:
"Online payment is being connected — confirm now and our team will share payment details."
Everything else below goes.

| File:line | Occurrence | Action |
|---|---|---|
| components/ui.tsx:159-163 | Header "Test mode" badge (every page) | Delete |
| components/ui.tsx:200-205 | Footer "Preview note: Phase 1 test version… data may be reset" | Delete |
| components/ui.tsx:221 | Footer "Louis Agent · Phase 1" | → "Louis Agent" |
| app/page.tsx:24 | Home "Phase 1 preview: checkout, domain purchase and AI generation are in labelled test mode…" | Delete |
| app/page.tsx:42 | Trust bullet "Test-mode steps are labelled until payments and domains go live" | Replace with a real trust point |
| app/plans/page.tsx:15 | "Checkout is in test mode in this Phase 1 preview" | Delete (honest line lives at checkout) |
| app/plans/page.tsx:32 | "Test mode" badge + "starting prices for this preview" | Delete badge; state GST/renewal instead |
| app/service-page.tsx:27 | "Test-mode checkout in this preview" (×4 service pages) | Delete |
| app/faq/page.tsx:8 | "Prices on this preview are starting prices" | Rewrite as final-price answer |
| app/faq/page.tsx:9 | Whole Q "What does test mode mean?" | Replace with refund/cancel Q |
| app/trust/page.tsx:6 | Refunds "In this test preview… will be published" | Publish actual refund rule |
| app/trust/page.tsx:9 | "Email notifications is a placeholder in this preview" | One honest line or connect email |
| app/trust/page.tsx:10 | "Production backups… required before real customer data — preview says so" | Delete/replace with real practice |
| app/privacy/page.tsx:6-8 | "test preview no real domain", "Test mode… data may be reset", "Draft notice… not final" | Publish final policy |
| app/terms/page.tsx:7-8 | "Test mode… simulated", "Draft notice… not final legal terms" | Publish final terms |
| app/login/page.tsx:9 | Eyebrow "Louis Agent · Phase 1" | → "Louis Agent" |
| app/signup/page.tsx:11,15,21-22 | Phase 1 eyebrow; "Checkout is in test mode"; Test-mode warning box | Delete box + eyebrow suffix |
| app/forgot/page.tsx:9,12-13,19-21,26 | Phase 1; "email delivery is not connected in this preview" ×2; "local test link" | One honest line at action point until email is real; remove dev-link UI |
| app/reset/[token]/page.tsx:9 | Phase 1 eyebrow | → "Louis Agent" |
| app/checkout/page.tsx:20,33,42 | Test-mode notice, "Confirm order (test mode)", badge + "Real payments start after…" | Keep ONE honest payment line; button → "Confirm order" |
| app/dashboard/page.tsx:24 | Dashboard test-mode warning banner | Delete |
| app/dashboard/page.tsx:72 | "Placeholder for Phase 1: monthly summary…" | Build it or remove card |
| app/dashboard/page.tsx:77 | Order "Test mode" badge | Delete (show real status) |
| app/dashboard/orders/page.tsx:14 | "Paid · test mode" status | Real status only |
| app/dashboard/domain/page.tsx:32 | "…in this preview" (subdomain) | Delete; make host real |
| app/dashboard/domain/page.tsx:42,47 | "Test mode: no real domain…" + "Buy (test mode)" | ONE honest line at buy action; button → "Buy domain" |
| app/dashboard/domain/page.tsx:71 | "Honest note: test preview, Check connection does not really verify DNS" | Make check real (see §7) |
| app/dashboard/builder/page.tsx:25 | "Test mode: generation uses labelled template-based draft copy until live AI…" | ONE honest line at Generate |
| app/dashboard/builder/page.tsx:47 | "(test-mode checkout)" paid-template note | Delete parenthetical |
| app/dashboard/builder/[siteId]/page.tsx:29 | "Draft generated in Xs in this preview (template-based test mode)" | Delete entirely |
| app/dashboard/builder/[siteId]/page.tsx:68,77 | "(test-mode checkout)", "Buy template · ₹… (test mode)" | Delete parentheticals |
| app/site/[subdomain]/page.tsx:12 | "Published with Louis Agent (Phase 1 preview subdomain)" on customer site | → "Published with Louis Agent" or nothing |
| components/site-preview.tsx:55,63 | "Demo content — your business details will appear here" + demo about text | Replace demo copy with realistic sample business, labelled "Sample" once |
| lib/pdf-actions.ts:45,47,64,87,90,110,136,193,197,216 | User-visible notices: "Order placed (test mode)", "test-mode checkout — no real payment", "Domain … (test mode)", DNS-not-checked, generatedNote on published site, "live at /site/… in this preview" | Rewrite each as production copy; generatedNote must not render on published sites |
| app/admin/page.tsx:55-56,182,203,218-220 | Test-mode badges, "No live AI connected", preview-database warning | Remove with old-product overview (C8) |
| app/admin/crm/page.tsx:36 | "Paid · test mode" badge | Real status |
| app/admin/crm/page.tsx:38 | Invoice statuses ISSUED_TEST / PAID_TEST | Rename to Issued / Paid |
| app/admin/catalog/page.tsx:16,37 | "Prices are editable seed assumptions — PDF gives no prices"; "added in code for now; later phase" | Internal admin: shorten to "Prices update the website immediately." |
| lib/pdf-actions.ts:259 | "Prices are editable assumptions until finalised" notice | → "Plan updated." |

Count: ~45 user-visible occurrences across 22 files (plus notices). None of this requires
dishonesty: the four genuinely non-real functions keep one line each at the button.

---

## 7. Fake / partial buttons, links and forms — every one (user order 2)

**FAKE = does not do the job its label claims. PARTIAL = does a database write but not the real-world job.**

| Control (evidence) | Verdict | What actually happens |
|---|---|---|
| Checkout "Confirm order (test mode)" `checkout/page.tsx:33` | FAKE (payment) | Creates subscription+order+invoice, marks Active; no money moves, no payment method |
| Builder "Buy template · ₹3,999/4,999" `builder/[siteId]:77` | FAKE (payment) | Unlocks template, ₹0 real charge |
| Domain "Buy (test mode)" `domain/page.tsx:47` | FAKE | ₹0 order, domain saved PENDING_DNS; no availability check, price, registration, renewal |
| Domain "Check connection" `domain/page.tsx:24` | FAKE | Writes audit log, shows notice; DNS never queried (`pdf-actions.ts:103-110`) |
| Domain "Connect domain" + provider select `domain/page.tsx:53-60` | PARTIAL | Saves a row + provider string; no records given, nothing verified, no SSL, choice changes nothing |
| Domain "Use subdomain" `domain/page.tsx:37` | PARTIAL | Reserves name, marks ACTIVE; host `*.louisagent.site` does not resolve; site serves at `/site/<name>` |
| Builder "Generate my website draft" `builder/page.tsx:56` | PARTIAL | String-template copy fill, not AI; fine if labelled honestly once |
| Builder "Apply suggestions and regenerate" `builder/[siteId]:50` | PARTIAL + destructive | Regenerates copy, **wipes manual edits**, conflicts silently resolved, offers placeholder insertable |
| Builder "Publish/Republish website" `builder/[siteId]:82` | PARTIAL | Flips status, serves app route inside Louis chrome; no domain/hosting/SSL; republish with no changes is a no-op; no unpublish |
| "Choose <plan>" home/plans/service `page.tsx:34`, `plans:28`, `service-page:25` | PARTIAL for guests | → checkout → signup/login → intent lost, user told to choose again |
| "Use this template" `templates/page.tsx:34` | PARTIAL for guests | → login wall, template forgotten; logged-in: selects only, form far below fold |
| Dashboard/sidebar "Upgrade" `dashboard/page.tsx:39`, `layout.tsx:22` | PARTIAL | Generic `/plans`, no service preselected, no price shown |
| "Open service" WhatsApp/Social/Ads/GEO `dashboard/page.tsx:38` | PARTIAL | Opens status sentence; no service function (approvals, reports, setup) behind it |
| Forgot "Create reset link" `forgot/page.tsx:36` | FAKE (delivery) | Token created, email never sent; user can never reset on deployed site |
| Contact "Send inquiry" `contact/page.tsx:21` | PARTIAL | Lead saved to CRM; no notification to team or user, no reference number |
| Support "Send to our team" `dashboard/support:16` | PARTIAL | Ticket saved; no email/push either direction — replies only if user revisits |
| Orders "Download CSV" `orders/page.tsx:11` | REAL (narrow) | Works; but invoice beside it has no view/download control at all |
| Admin "Raise invoice" / invoice Save `admin/crm:37-39` | PARTIAL | DB status only; no PDF, GST breakup, send-to-client |
| Admin lead/task Save `admin/crm:29,50` | REAL (internal) | Persists status/assignee/notes; client sees only task status/note; no notifications |
| Admin catalog Save `admin/catalog:25,35` | REAL (narrow) | Price/tier/active persist; no validation feedback, no template create/edit |
| Preview "Book on WhatsApp / Call to book" `site-preview.tsx:28` | FAKE visual | Non-interactive span styled as button on every template preview |
| Published WhatsApp/call buttons `site-preview.tsx:26-27` | REAL (basic) | wa.me/tel work; no prefilled message, number unvalidated |
| Getting-started checklist `dashboard/page.tsx:63-68` | Dead UI | Steps look actionable, none are links |
| Monthly report card `dashboard/page.tsx:71-73` | Dead UI | Placeholder text, no action |
| Admin nav Overview/Workspaces/AI Config/Feedback `admin-nav.tsx:9-18` | Wrong product | Real pages for retired idea/brief system; useless for this business |
| Plans toggle, template filters, login/signup/logout, builder "Save edits" | REAL with caveats | Filters don't combine; Save edits cannot clear headline/about and can't edit services/phone/city |

**Production rule from this table:** every FAKE row must either become real or be relabelled to
what it does ("Request this domain", "Ask our team to connect") with the one honest line.
PARTIAL rows need the missing last mile (notification, PDF, records, return-to) or a narrower label.

---

## 8. Top fixes, ranked (impact ÷ effort, PDF scope only)

1. **Mobile menu + dashboard mobile nav** (C1, M1) — unblocks the primary audience. Small.
2. **Strip test/Phase-1 wording per §6; one honest line at payment/domain/AI/email actions.** Small, user-ordered.
3. **Fix yearly maths + add deliverable quantities, GST/renewal/cancel to plans & service pages** (C3, C4). Small copy/data.
4. **Return-to through login/signup** for plan + template intent (C5). Small.
5. **Make templates visibly different** — render claimed sections, distinct layouts per category,
   realistic sample content; until then do not charge premium for identical structure (C2). Medium, highest product value.
6. **Builder safety:** preserve manual edits on regenerate (or warn + undo), block placeholder
   offers from publishing, remove generatedNote from published site, pre-publish checklist (C6). Small–medium.
7. **Domain honesty:** serve the subdomain for real or stop naming it; DNS record table with copy
   buttons + MX warning; real check or relabel "Ask our team to verify" (C7, §7). Medium.
8. **Admin front door:** replace overview/nav with leads/orders/delivery; CRM search/filter/
   pagination/dates/human labels (C8, M9). Medium.
9. **Service pages + Active service screens:** quantities, timeline, approvals/report/status
   detail — or cut the claims (C9, M5). Medium.
10. **Published site as a real site:** full-bleed, own title/meta, hours/address/gallery/contact,
    prefilled WhatsApp (M11). Medium.
11. **Checkout summary + invoice view/download + cancel/renewal controls** (M7, M8). Medium.
12. **Polish batch:** per-page metadata/OG, loading/error/404, pending states, 44px targets,
    aria-current, remove 9-minute + generation-ms claims (M12–M15, §4). Small each.

## 9. What is already good (keep)

- No invented reviews, ratings, stats, logos or results anywhere — rare and valuable (doc 30).
- One price source: plans/templates render from DB, admin-editable; Active/Upgrade model matches PDF exactly.
- Paid-template try-before-buy gate is implemented as Shopify does it (preview free, pay to publish).
- Forms have real labels, focus rings, `text-base` inputs (no iOS zoom), reduced-motion respect.
- Design system is consistent and slop-free; copy is plain English a local owner can read.
- Sitemap/robots present; ownership checks on dashboard records (per code read).

*Benchmark sources: docs/29-competitor-map-worldwide.md, docs/30-reviews-mistakes-avoid.md,
docs/31-screen-by-screen-lessons.md (Shopify, Wix, Base44, Durable, Framer, Squarespace,
Hostinger, Boost360; login-walled competitor screens marked unverified there).*
