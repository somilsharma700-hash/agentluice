# 47 — Independent Design Re-check + Devil's Advocate (round 2)

**Checker stance:** independent; did not build round 2. **Date:** 19 Dec 2026 (night).
**Gate (user order):** 8/10 minimum per area; below 8 = not accepted; never inflate.
**Method:** re-read doc 46 (6.1); full read of layout/ui/client-bits/ui-primitives/
palette/library-bits/admin-bits/admin-nav, home, plans, service-page (incl. all
5 proof visuals), templates, builder start + editor, dashboard layout/page/
mobile bar, admin layout/overview/CRM structure, login/password-field/signup/
reset/change-password, checkout, published site, globals.css, icon/OG; viewed
all 4 sample photos; grep census across `src/**/*.tsx`; live fetch of
http://localhost:3100 (home/plans/templates/builder/5 services/login/faq =
200; checkout/dashboard/admin = 307 to login; published
`/site/flow-salon-69416` = 200; `/icon` + `/opengraph-image` = 200 PNG;
homepage chunk census for recharts/fuse). **No live browser/screenshots** —
pixel/overflow claims rest on code + served HTML, ±0.5. Bundle/HTML sizes are
the local (likely dev) server: absolute KB indicative, inclusion/exclusion fact.
No code changed except this doc.

## Verdict in one paragraph

Round 2 is a genuine second jump — **≈7.1/10 (was 6.1, before that 4.4)** — and
most of doc 46's named defects are verifiably fixed: real sample photography,
per-service proof visuals, grouped nav with active state + visible ⌘K, footer
grid, favicon/OG, recharts off the homepage, brass premium badge, pill submits,
builder sticky publish bar, admin count badges/deltas/facets/density,
show-password + inline auth errors, checkout steps, bare published shell,
recommended plan + comparison table, dashboard mobile bottom bar, GEO icon,
unique home sample businesses, sans tabular prices/KPIs. **It still fails the
8/10 gate in every area.** The caps are now narrower and mostly structural:
(1) one marketing chrome still wraps dashboard/admin/auth/checkout — only the
published site escapes, and it escapes via a CSS `:has()` hide, not a shell;
(2) photography covers 4 of 7 categories and the *same* photo is re-cropped
across hero + 4 gallery tiles with a "Sample photo" chip on every tile, while
the real published site gets no photo at all (CSS blobs) — preview sells what
delivery doesn't show; (3) templates still ship ~480KB HTML of full site
previews; (4) builder editor is still stacked panels with reload-per-action,
no sticky preview; (5) system debt renamed more than removed (new badge tones
have zero callers, Skeleton/EmptyState zero uses, still 0 `loading.tsx`).
Nothing here needs a redesign; §4 is a short finishing list. **Gate: FAIL —
do not accept as 8/10 work yet.**

---

## 1. Scorecard (doc 42 → doc 46 → now, gate 8)

| Area | 42 | 46 | Now | Gate | One-line evidence |
|---|---:|---:|---:|---|---|
| Marketing home | 4 | 6.5 | **7.5** | ✗ | Photo template strip, unique samples, Sparkles GEO, sans prices; hero visual still a list, no FAQ/final-CTA rhythm |
| Plans | 5 | 6.5 | **7.5** | ✗ | Recommended tier + compare table + savings maths; toggle still full reload, compare table thin (4 rows, "items listed" count) |
| Service pages ×5 | 3.5 | 5.5 | **7** | ✗ | 5 honest proof visuals; still one skeleton ×5, proof sits in hero column, Ads bars imply growth |
| Templates library | 4 | 6 | **7** | ✗ | Photography + hover lift + brass premium; ~480KB HTML, same photo ×5 tiles, 3/7 categories photo-less, no detail/demo |
| Builder (start+editor) | 4 | 5 | **6.5** | ✗ | Start strong (proof+steps+demos); editor sticky publish bar + step rail, but stacked panels, no sticky preview, reload-per-action |
| Published site | 3.5 | 5 | **6.5** | ✗ | Bare full-width shell works; CSS `:has()` hack, header/footer still in DOM, real site has blobs not photos, gallery repeats services |
| Dashboard | 5 | 6.5 | **7** | ✗ | Bottom bar, sans KPIs, duplicate-nav fixed; marketing chrome remains, service nav unreachable on mobile, no skeletons |
| Admin | 5/4.5/4 | 6 | **7** | ✗ | Count badges, deltas, CRM facets/search/pagination, denser; no bulk, one mega-CRM page, chart colours still meaningless |
| Auth + checkout | 5/5.5 | 6.5 | **7.5** | ✗ | Show-password, inline errors, steps, trust line; reset/change-password left behind, no payment marks beyond text |
| Chrome + mobile | 4.5 | 5.5 | **7** | ✗ | Grouped nav + active + ⌘K + favicon/OG + footer fixed; app areas still marketing chrome, mobile header crowded, ⌘K hint xl-only |
| Design-system consistency | ~4 | 6 | **6.5** | ✗ | Radius grammar clearer, premium brass; badge rename unused, eyebrow ×42, hex ×52, Skeleton/EmptyState/loading unused |
| AI-slop check | — | 8 | **7.5** | ✗ | Copy/proof still honest; generated-luxury photos repeated as "gallery" + ascending Ads bars are new borderline slop |
| Library integration | — | 5 | **7** | ✗ | Bundle split verified, palette lightweight; sonner/RHF still narrow, motion+fuse dead deps, Base UI = 2 primitives |

Weighted overall **≈7.1/10**. Calibration unchanged: 8 = benchmark parity
(Framer/Squarespace/Shopify/Linear/Stripe language). Home/plans/auth are one
shell+polish slice from ~8; builder/published/system are the long poles.

## 2. Area audits (evidence)

### Marketing home — 7.5
Fixed since 46: template strip now dedupes by category (served text: Glow
Studio Salon, Annapurna Café, SmileCare Dental — duplicate defect gone);
salon/restaurant/clinic previews carry real labelled photography; GEO icon is
`Sparkles`; plan prices are Inter bold tabular, not Fraunces; template frames
hover-lift. Still below gate: (1) hero visual is still a *list* of plans in a
browser frame — competent, not screenshot-grade product depth, and the one
place photography could sell above the fold has none; (2) each strip card
renders a full site (nav→footer→FAQ) clipped at `max-h-[420px]` — 222KB home
HTML to show 3 crops; (3) no FAQ or final CTA after the trust band — page
ends on terms, not an ask; (4) trust-band CTA is `rounded-md` while every
other CTA is a pill (see system). Benchmark gap: Framer/Squarespace hero =
output imagery; ours = typography + a list, photography only in section 03.

### Plans — 7.5
Fixed: Website row is a highlighted "Recommended start" panel (accent ring,
primary CTA), compare-at-a-glance table with recommended column tinted,
yearly saving maths per row, sans tabular prices. Below gate: billing toggle
is still two links = full reload (state loss, scroll jump); comparison table
is thin — Monthly/Yearly/Saving/"Included items listed" (a count of
deliverable lines is not a comparison a buyer can decide on; no per-service
included/not matrix); no sticky CTA on mobile long-scroll; fine print still
says nothing about GST explicitly. Closest marketing page to 8.

### Service pages ×5 — 7
Fixed: each service now has a distinct, labelled proof visual — WhatsApp chat
bubbles with ticks, Ads report bars, Social month calendar, GEO AI-answer
with source chips, Website browser mock with salon photo + priced rows.
Captions honestly say "sample shape, no promised numbers." Below gate:
(1) still one 262-line skeleton ×5 — same hero/price/included/after rhythm,
only the proof card differs; (2) proof sits inside the left hero column, so
on mobile the price panel (the conversion element) is pushed below a tall
chat/calendar; (3) Ads proof bars ascend 34→88 left-to-right — caption
disclaims numbers, but the *shape* is a growth chart; that is an implied
result (Devil §3.4); (4) Social calendar cells at 10px text will be cramped
on small phones. Real improvement, not yet parity with e.g. Intercom/HubSpot
service pages that vary layout per service.

### Templates — 7
Fixed: 4 categories (Salon, Restaurant, Clinic, Boutique) have genuinely good
Indian-context photography — viewed all four; premium, on-palette, labelled
"Sample photo" + "Sample preview with a sample photo" footer; hover lift;
premium badge now brass with ring, not amber-warning. Below gate:
(1) **same-photo repetition** — one image per category re-cropped via 4
`objectPosition` values across hero + 4 gallery tiles, each tile chipped
"Sample photo" (35 chips in served text). A gallery of one photo is
placeholder behaviour wearing photography; Shopify/Framer galleries vary.
(2) 3 of 7 categories (Coaching, Gym, Home Services) still CSS-art — filter
to Gym and the library visibly drops a tier (86KB, 0 photos). (3) ~480KB
HTML (was 527KB) — all 8 full previews server-rendered; doc 46 target
<150KB untouched. Performance is a design quality, esp. on Indian mobile
data. (4) No detail/demo page; PreviewToggle per card, filters reload.
(5) Source photos 487–832KB each (2.6MB total) — next/image optimises
delivery, but repo/hosting weight is real.

### Builder + published site — 6.5 / 6.5
Builder start is now a proper landing (WebsiteProof hero, 4-step strip, 3
live demos, sticky price aside) — but it repeats the same POINTS as steps
*and* "What happens after", and its 3 demos are first-3 templates (Glow
Studio again). Editor fixed: step rail, sticky status/publish bar with
Preview anchor, device toggle in preview, suggestion cards with
has-checked states, publish checklist. Still below gate: preview is not
sticky beside the forms — edit→scroll-up→check→scroll-down ping-pong
remains on the core screen; every action is a full reload (no autosave,
dirty state, or inline validation); no undo. Published site fixed: bare
full-width shell verified live (200, "Published with Louis Agent" line
only). But: (1) it is `body:has(.published-site)` hiding header/footer with
`display:none !important` — chrome, nav JS and ⌘K palette still ship in the
customer's page DOM (12 "Louis Agent" strings in served HTML); fragile,
wasteful, and any future header change can break customer sites.
(2) **Preview/delivery gap:** demo previews show photography; a real
published salon site shows CSS arches/blobs and a gallery repeating
"Haircut/Facial" tiles (verified in served published HTML, 0 sample
photos — correctly no stock on a real site, but there is also no customer
photo upload to replace it). The thing sold and the thing delivered look
different. That, not chrome, is now the published-site cap.

### Dashboard — 7
Fixed: mobile bottom bar (5 items, safe-area padding, active pill), KPI
numbers sans tabular, duplicate Website/builder nav resolved in code with
comment, GEO Sparkles. Below gate: (1) marketing header + footer still frame
the app — logged-in user sees "Templates/Plans/Services/FAQ" chrome and a
marketing footer below their dashboard; (2) **mobile service nav is
unreachable** — sidebar `<aside className="hidden lg:block">` contains the
Active/Upgrade service list, so on mobile that list exists nowhere except
overview cards (bottom bar has no services); the old `<details>` menu is
still in DashboardNav but now inside a hidden aside — dead code path;
(3) still 0 `loading.tsx`/Skeleton use — navigation has no designed
pending state; (4) EmptyState primitive exists, dashboard hand-rolls dashed
boxes instead.

### Admin — 7
Fixed: nav count badges (new leads/open tickets, 99+ cap, aria-labels),
honest period deltas with up/down chips, KPI sans tabular, denser panels
(px-4/py-3, `[&_td]:py-2`), CRM status facet chips with counts + search +
pagination preserved in URL, TanStack clients table dynamic-imported with
skeleton fallback. Below gate: (1) no bulk actions anywhere; (2) CRM is one
393-line page stacking leads/orders/delivery/domains/clients — operator
scroll, not workspace; (3) chart bars still alternate teal/brass with no
semantic meaning (doc 46 point untouched); (4) marketing chrome around
admin too; (5) admin nav is horizontal-scroll on mobile with no affordance.
Operator-speed gap vs Linear/Stripe-admin patterns is narrowing, not closed.

### Auth + checkout — 7.5
Fixed: PasswordField with show/hide (aria-pressed/labels), inline errors
wired with `aria-describedby`/`aria-invalid` on login+signup (credential
error deliberately generic, attached to password), checkout step indicator
(Plan→Account→Payment, aria-current, mobile-collapsed labels) on both
checkout and pay pages, ShieldCheck trust line naming Razorpay when
configured and honestly saying no card is charged when not. Below gate:
(1) reset-password and change-password were left behind — no show-password,
banner-only errors, change-password still hand-rolls `rounded-md` small
inputs; (2) no payment-method marks (UPI/cards) — text-only trust;
(3) auth still sits inside marketing header/footer (split brand panel +
site chrome = two brandings on one screen).

### Chrome + mobile — 7
Fixed: desktop nav grouped to Templates/Plans/Services▾/How/FAQ/Contact
with active pill state (mobile already had it), Services dropdown closes on
blur/route-change, ⌘K hint button in header, palette lightweight (no
fuse/Base UI, no admin routes), footer grid now renders its 3 columns with
Services/Company heads, favicon (`/icon` 200) + OG image (`/opengraph-image`
200, on-brand) + twitter card. Below gate: (1) ⌘K hint is `xl:inline-flex`
only — invisible on most laptops/tablets, palette still undiscoverable
there, and palette offers dashboard routes to anonymous visitors;
(2) mobile header still crowded (logo + hamburger + Log in + Get started);
(3) Services dropdown is `<details>` — no Esc-to-close, `aria-current` on
`<summary>` is not valid ARIA usage; (4) the shell problem itself:
dashboard/admin/auth/checkout all wear marketing chrome (only published
escapes, via CSS). OG URL served as localhost:3100 locally — prod
metadataBase unverified, check on deploy.

### Design-system consistency — 6.5
Better: radius grammar is now mostly legible (pill = actions/nav/badges,
rounded-xl = inputs/notices, 2xl/16px = panels, 3xl = bands); census
rounded-full ×104, rounded-md down to ×19; Submit/Copy/Mobile/Dashboard/
PreviewToggle all pill; premium = brass. Still below gate: (1) badge
"discipline" is definition-deep — new tones active/premium/pending/expired
have **zero callers**; callers still write `tone="verified"` ×8,
`"inferred"` ×3, `"unknown"` ×3 (+ dynamic) via legacy aliases. Visual
fixed, vocabulary debt kept. (2) Skeleton + EmptyState defined, **zero
uses**; still 0 `loading.tsx` in the app. (3) eyebrow ×42 — rationing
failed again, it is wallpaper with a system. (4) hex leaks ×52 in tsx
(#9fc4b4 ×9, #c3cec5 ×5, #8fa398 ×4 — the auth dark-panel palette is
untokenised); duplicate `--color-teal-deep` gone but warn/marigold/brick
tokens coexist with hand hex in admin. (5) text-sm ×217 dominant body;
font-display ×57. (6) rounded-md stragglers: home trust CTA, builder price
CTA, change-password inputs, error/verify/trust pages.

### AI-slop check — 7.5 (was the only pass; now below gate)
Still clean: no purple/glass/orbs/emoji UI/fake testimonials/logos/stats,
no unlock/supercharge copy, sample labelling everywhere, honest captions.
New borderline, created by round 2 itself: (1) generated photography is
uniformly luxury (marble, brass, monstera) — a ₹999/month local salon
preview that looks like a five-star spa sets an expectation delivery
(blobs, no photos) cannot meet; (2) one photo re-cropped as a 4-tile
"gallery" is abstract-placeholder behaviour in photographic form;
(3) Ads ascending bars imply growth. None is dishonest copy; together they
are visual overpromise. Fix is labelling restraint + variety + delivery
photos, not removal.

### Library integration — 7
Fixed and verified: homepage chunks contain **0 recharts, 0 fuse** (largest
chunk 229KB dev); admin-bits (recharts+TanStack+Base UI Tabs) dynamic-only
from admin with skeleton fallbacks; palette rewritten lightweight;
library-bits reduced to FAQ accordion only. Still below gate: sonner =
copy toast + a loading toast hacked into every SubmitButton after 600ms —
no success toasts on save/publish/checkout/domain (redirect+Notice
remains); RHF+zod still 1 form (contact, which still duplicates inputCls
locally); Base UI = Accordion + Tabs only (no Select/Switch/Tooltip/
confirm-dialog); `motion` still installed with Reveal imported nowhere;
`fuse.js` still in package.json imported nowhere (comment only). Dead deps
carried through three audits now. Picks remain right; footprint remains
narrow.

## 3. Devil's Advocate — objections, answers, residual risk

1. **"7.1 is harsh — photography + proofs + shell fixes look premium."**
   Answer: they do, and scores moved +1.0 overall, +1.5 on service pages.
   8 = parity; every area still has a named structural gap (shell, gallery
   repetition, 480KB templates, stacked editor). Scoring 8 repeats the
   inflation the user banned. Residual: screenshot QA could move ±0.5;
   gate verdict unchanged.
2. **"Published shell is fixed — customers see no Louis chrome."** Answer:
   visually true today, architecturally a `:has()` hide: chrome ships in
   DOM, palette JS loads on a salon's page, and the fix breaks silently if
   header markup changes. Accept as interim, not as shell. Residual: route
   groups touch every layout — do as one slice with smoke tests.
3. **"Sample photos are labelled, so no overpromise."** Answer: label
   covers honesty, not expectation. Preview = luxury photo gallery;
   delivery = CSS arches + repeated service tiles, no upload path. The gap
   will be felt at publish, the worst moment. Residual: customer photo
   upload is product scope — owner decision; until then, soften preview
   (fewer tiles, one chip per preview) so sold ≈ delivered.
4. **"Ads bars are just a shape, caption says so."** Answer: ascending bars
   are read as growth before captions are read. Make bars non-monotonic /
   label axes "Week" only, or show spend-vs-enquiries paired shape.
   Residual: trivial fix, do it.
5. **"Admin/dashboard don't need marketing-grade design."** Answer: gate
   says every area; their gaps are operator speed (bulk, mobile services,
   loading states), not beauty. Residual: owner may waive; checker may not.
6. **"Why not ship and iterate?"** Answer: shipping is owner's call; score
   is checker's. §4 is ordered so iteration is directed. Residual: real
   customers still gated on payment/DB truth (docs 41/43), design aside.

## 4. Remaining fixes to reach 8 (leverage order)

**Slice A — Real shell:** route-group layouts (marketing / app without
marketing header+footer / bare published); delete `:has()` hack; auth/
checkout on app shell; verify prod metadataBase/OG URL. Unblocks
dashboard, admin, auth, chrome, published.
**Slice B — Photography honesty + weight:** photos for Coaching/Gym/Home
Services; 2–3 distinct images per category or single-tile gallery; one
"Sample photo" chip per preview, not per tile; customer photo upload (or
explicit owner decision to soften previews); compress sources (<250KB).
**Slice C — Templates/home performance:** thumbnail/lazy preview rendering
(480KB → <150KB HTML), home strip likewise; detail/demo view per template.
**Slice D — Builder editor:** sticky preview column beside forms (desktop),
autosave/dirty indicator, inline validation, success toasts; dedupe builder
start POINTS repetition.
**Slice E — System finish:** migrate badge callers to active/premium/
pending/expired and delete aliases; use Skeleton/EmptyState or delete;
`loading.tsx` for dashboard/admin/builder; tokenise auth-panel hex;
eyebrow ≤1/screen; kill rounded-md stragglers; remove motion+fuse or use
them; sonner success on save/publish/checkout; RHF on auth/checkout.
**Slice F — Area polish:** plans toggle without reload + real comparison
matrix; service proof below price on mobile + non-ascending Ads bars;
dashboard mobile services access; admin bulk actions + chart colour
semantics; reset/change-password PasswordField; ⌘K hint from lg, palette
hides dashboard routes when anonymous; home FAQ/final CTA.

Estimated landing if A–F done with screenshot QA: home/plans/auth/dashboard
~8, templates/service/admin/chrome ~8, builder/published ~7.5–8 (editor
depth + customer photography are the long poles vs Framer/Shopify).

## 5. Honesty / limits

- No screenshots/live browser: layout/overflow/font-loading pixel issues
  unverified; scores are code + served-HTML + viewed-photo judgement vs
  named benchmarks, ±0.5 auditor variance. Verified facts: recharts/fuse
  absent from homepage chunks, templates ~480KB, 35 sample-photo chips,
  4/7 categories photographed, published chrome in DOM but CSS-hidden,
  zero Skeleton/EmptyState/new-badge-tone callers, 0 loading.tsx, mobile
  sidebar hidden, favicon/OG 200.
- Authenticated screens (dashboard/admin/editor/checkout-pay) judged from
  code only — 307 to login unauthenticated; no test login used.
- Bundle/HTML KB from local dev server — re-measure on prod build before
  quoting externally; inclusion/exclusion facts are build-independent.
- Guardian note: nothing here asks design to outrun product truth — the
  photography ask is variety + delivery parity, never fake proof.

**Checker verdict: FAIL vs 8/10 gate (overall ≈7.1, up from 6.1).**
Round 2 fixed most of doc 46's list honestly; acceptance requires slices
A–E minimum, F for full parity. Re-check with screenshots after.
