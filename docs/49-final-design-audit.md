# 49 — Final Independent Audit + Devil's Advocate (round 3)

**Checker stance:** independent; did not build round 3. **Date:** 19 Dec 2026 (night).
**Gate (user order):** 8/10 minimum per area; below 8 = not accepted; never inflate.
**Calibration unchanged:** 8 = benchmark parity (Framer / Squarespace / Shopify /
Linear / Stripe language + operator speed), not "good for a small team".
**Method:** docs 42 (4.4), 46 (6.1), 47-design-recheck (7.1), 47-production,
48 (RBAC/client profile); full code read of shell, home + hero-counter, plans
client, service-page, templates + expandable/full preview, builder editor +
tools, published site, dashboard layout/mobile bar, every admin screen
(overview, CRM + bulk, clients list + 483-line profile, delivery, catalog,
users, support, audit, settings), admin-actions/pdf-actions/rbac, globals +
primitives; grep census; live fetch of http://localhost:3100 (all public
routes 200; checkout/dashboard/admin 307 to login); tests actually run by this
checker: `tsc --noEmit` clean, `scripts/rbac-test.ts` **30/30**,
`scripts/smoke.mjs` **38/38**, `scripts/security-regression.mjs` **30/30**,
axe a11y on 6 public pages **0 serious/critical**. **No live browser /
screenshots** — pixel, overflow and authenticated-screen claims rest on code +
served HTML, ±0.5. No code changed except this doc.

## Verdict in one paragraph

Round 3 is the first round that answers the user's original complaint —
"generic" — with an actual identity: a shop-register / counter editorial
language (ledger rules, brass italic numerals, rubber stamps, numbered
sections, asymmetric photo strip, "At the counter" hero, "Build your counter"
plans, "Walk the showroom" templates) that no competitor in the set looks
like, on top of the structural fixes doc 47 demanded (real route-aware shell,
7/7 category photography, sticky builder preview, templates 480KB → 149KB
HTML, home 222KB → 131KB, bulk leads, semantic chart colour, mobile services
sheet, loading states). **Overall ≈7.6/10 (4.4 → 6.1 → 7.1 → 7.6). Two areas
now pass the gate (home, chrome); the rest sit at 7–7.5, capped by named,
mostly small defects — not by genericness any more.** The sharpest remaining
problems are honesty-of-completeness, not looks: uploaded customer photos are
never rendered on the published site (upload is a dead end), the client
profile page bypasses the purpose+audit API doc 48 built for it, test-payment
money still leaks into MRR and profile "Paid total", and SUPPORT can reset a
client's password to a value support knows. **Gate: FAIL overall — do not
accept as 8/10 work yet; §5 is a short, finite list, and most of it is
days, not a redesign.**

---

## 1. Scorecard (42 → 46 → 47 → now, gate 8)

| Area | 42 | 46 | 47 | Now | Gate | One-line evidence |
|---|---:|---:|---:|---:|---|---|
| Marketing home | 4 | 6.5 | 7.5 | **8** | ✓ | Editorial front page + interactive counter + photo strip + FAQ/final CTA; identity is now distinctive |
| Plans | 5 | 6.5 | 7.5 | **7.5** | ✗ | No-reload toggle, counter builder, real matrix; counter totals many, checkout sells one |
| Service pages ×5 | 3.5 | 5.5 | 7 | **7.5** | ✗ | Price before proof on mobile, non-ascending Ads bars; still one skeleton ×5 |
| Templates library | 4 | 6 | 7 | **7.5** | ✗ | Showroom, sticky counted filters, thumb→expand, 149KB; no detail/demo page, filters reload |
| Builder (start+editor) | 4 | 5 | 6.5 | **7.5** | ✗ | Sticky preview (xl), autosave, versions/undo/rollback; media upload goes nowhere |
| Published site | 3.5 | 5 | 6.5 | **7** | ✗ | Truly bare shell now; real site still has no customer photo, one-page ceiling |
| Dashboard | 5 | 6.5 | 7 | **7.5** | ✗ | App shell, mobile services sheet, EmptyState/loading; root segments still bare |
| Admin (design) | 5 | 6 | 7 | **7.5** | ✗ | Control-room queues, kanban, profile, bulk; CRM still one 433-line mega-page |
| Admin (functionality) | — | — | — | **7.5** | ✗ | RBAC + profile + team UI verified, tests 30/30; purpose/audit bypass, test-money leaks, no MFA |
| Auth + checkout | 5 | 6.5 | 7.5 | **7.5** | ✗ | App shell, PasswordField everywhere, honest payment marks; test payment is the ceiling |
| Chrome + mobile | 4.5 | 5.5 | 7 | **8** | ✓ | marketing/app/bare shells, ⌘K from lg, anon palette filtered, OG/metadataBase |
| Design-system consistency | ~4 | 6 | 6.5 | **7** | ✗ | Badge tones/loading/EmptyState now used, motion+fuse gone; eyebrow ×49, hex ×32 |
| AI-slop check | — | 8 | 7.5 | **7.5** | ✗ | Copy/proof honest; luxury sample photos vs photo-less delivery is still visual overpromise |
| Library integration | — | 5 | 7 | **7.5** | ✗ | Dead deps removed, notice toasts; RHF still 1 form, Base UI still 2 primitives |
| Production readiness | — | — | ~6.8 | **~6.8** | ✗ | Unchanged external blockers: Neon, Razorpay+KYC, email, legal, staffing (doc 47) |

Weighted overall **≈7.6/10**. Home and chrome passing matters: the two
surfaces a stranger judges first are no longer the weak point.

## 2. Area audits (evidence)

### Marketing home — 8 ✓
Verified live (200, 131KB, was 222KB). Register meta-rule, 5.9rem Fraunces
headline with brass-underlined italic, priced ledger of services from live
plan data, and the hero is finally a product demo: HeroCounter lets a visitor
pick a trade and see that trade's real sample site, template price and Website
plan price, with aria-pressed chips and aria-live summary — all data passed
from the server, nothing invented. Asymmetric staggered photo strip (4 trades,
"Sample" stamp, per-trade template links), numbered ledger sections 01–05,
plan rows with brass numerals, staggered template strip, ink trust band,
FAQ, final CTA (doc 47's missing rhythm, fixed). Why not higher: counter
previews are thumbnails, not the full site; no motion beyond `rise`; no
social proof (honestly — there is none yet, and inventing it would be slop);
photo strip images are `alt=""` decorative with the label in figcaption.
Benchmark gap vs Framer is now depth of demo, not identity. **Passes.**

### Plans — 7.5
Fixed: billing toggle is client-side with shareable URL (no reload/scroll
jump), GST named in fine print, comparison matrix is now 8 rows derived from
each plan's own deliverables, sticky ink counter bar totals the picked
services with yearly saving. Below gate: (1) **the counter promises a bundle
checkout cannot sell** — total shows Website+WhatsApp+Ads, the button starts
checkout for the first pick only. The copy discloses it ("bought one at a
time"), so it is honest, but the interaction builds an expectation the next
screen breaks; either multi-service checkout or rename the counter to a
calculator. (2) Matrix cells are keyword-matched from free-text deliverables
(`matrixCell`) — an admin editing deliverables in catalog can silently turn a
cell into "—" or the wrong line; truthful today, fragile by construction.
(3) Deliverables truncated to 4 lines per plan with no expand. Closest
non-passing page to 8.

### Service pages ×5 — 7.5
Fixed: proof is after price in DOM (mobile sees price + CTA before the tall
visual; desktop proof under hero copy, sticky price panel), Ads bars are now
non-monotonic [52,38,64,44,58,36,62,48] with an honest caption, numbered
01/02 ledger sections. Below gate: still one 268-line skeleton ×5 — same
hero/price/included/after rhythm, only the proof card differs; Intercom/
HubSpot-class pages vary layout per service. Social calendar 10px cells
remain cramped on small phones (code judgement, no screenshot).

### Templates library — 7.5
Fixed: "Walk the showroom" editorial head, counted stats (templates /
included / premium from live data), 3-step strip, sticky filter bar whose
chip counts respect the other active filter (never promises more than the
click shows), staggered two-column showroom with browser frames, thumbnail
first and full preview (desktop/mobile toggle) loaded as a separate chunk
only on expand — **149KB HTML, was ~480KB**. All 7 categories photographed;
gallery is now one wide photo + caption text, not one photo re-cropped ×4.
Below gate: (1) no detail/demo page per template (Shopify/Framer parity
item); (2) filters are links = full reload; (3) source photos are
487–832KB each, 4.3MB total in repo — next/image optimises delivery, but
compress sources to <250KB; (4) 16 "Sample photo" strings in served HTML —
labelling is honest, still visually repetitive.

### Builder (start + editor) — 7.5
Fixed: editor preview is sticky beside forms on xl (`xl:sticky xl:top-24`,
own scroll), sticky publish bar, autosave (debounced, status line), immutable
version history with restore/undo/publish-rollback, persisted desktop/mobile
preview mode, publish validation. Below gate: (1) **media upload is a dead
end** — `MediaUpload` stores the image "private to your account" and
`site-preview.tsx` contains zero references to uploaded media; the customer
can upload a photo of their salon and it appears nowhere, least of all on
their published site. That is worse than no upload: it looks complete.
(2) Autosave covers headline/about/offers/blocks only — basics/services edits
still need manual save + reload; no dirty indicator per field, no inline
validation. (3) Sticky preview is xl-only; on a 13" laptop the ping-pong
doc 47 flagged remains. (4) Editor is still stacked form panels vs
Framer/Webflow canvas expectations — acceptable for template-first Phase 1,
but it caps the score.

### Published site — 7
Fixed properly: `shellKind()` route-aware shell — `/site/*` renders bare, no
Louis header/footer/palette/toaster in DOM at all (the `:has()` CSS hide is
gone), business's own metadata, entitlement re-checked live (expired plan /
refunded premium template takes the site down with an honest holding page +
call button). Below gate: the preview/delivery gap doc 47 named is narrowed
but not closed — demos show photography, a real published site shows CSS
art and caption tiles, and (above) the customer's own uploaded photo cannot
replace it. One-page ceiling, no customer analytics/SEO controls. The thing
sold and the thing delivered still look different at publish, the worst
moment to discover it.

### Dashboard — 7.5
Fixed: app shell (compact topbar, no marketing footer), mobile bottom bar
with a Services bottom-sheet carrying the same Active/Upgrade+price list as
the sidebar (doc 47's unreachable-mobile-services defect closed), EmptyState
actually used (3 screens), leaf `loading.tsx` with designed skeleton and a
correct comment on why root segments deliberately have none (nested 404
status codes). Below gate: no pending state at dashboard root; sidebar still
`hidden lg:block` (mitigated by the sheet, not equal to it); service screens
remain form-and-status, thin vs the marketing promise of a "dashboard".

### Admin — design 7.5 / functionality 7.5
Design fixed: control-room queue strip (5 real queues, each a door into the
work screen, clear/attention summary), KPI panel with honest period deltas
(null when no baseline — never an invented %), chart colour now semantic
(teal = count, brass = highest, legend says so), delivery kanban columns for
tasks and deliverables with state-machine transitions, CRM facets/search/
pagination + bulk-lead bar (select-all, bulk contacted, permission-gated
action), clients table sortable (TanStack, dynamic), nav count badges,
role-filtered nav doors. Below gate: CRM is still one 433-line page stacking
leads/orders/delivery/domains/clients — operator scroll, not workspace;
bulk exists for leads only; admin nav horizontal-scroll on mobile.

Functionality evidence (this checker): every admin server action found is
`requirePermission`-gated (leads, delivery, orders with refund =
`refunds:approve`, invoices, domains with delete = `domains:delete`, catalog,
support, settings, team); RBAC matrix is deny-by-default, unknown role →
CLIENT, money powers narrow (Manager cannot approve refunds; Support/Sales/
Delivery cannot refund); team UI now exists — create staff (scoped roles
only, never OWNER/ADMIN from UI, ≥10-char temp password,
mustChangePassword), change role (Owner/Admin/self/client protected),
disable staff (sessions deleted); client profile page (483 lines) shows
identity, Active/Upgrade services, sites/domains, orders/invoices, delivery,
support threads with reply, notes timeline, AI usage, account actions — all
wired to real actions via returnTo wrappers that reuse, not duplicate,
business logic; notes are append-only audited rows. Tests: rbac 30/30,
smoke 38/38, security-regression 30/30, tsc clean.
Caps, in severity order:
1. **Profile page bypasses doc 48's purpose+audit API.** The API
   (`/api/admin/clients/[id]?purpose=…`, audit-before-data, fail-closed) is
   used by nothing except the rbac test's file read. The UI page queries the
   DB directly with no purpose and writes no `client-profile-view` audit
   row. The privacy control exists and is routed around by its own product.
2. **Test money leaks into admin numbers.** Revenue correctly excludes
   `testMode` orders, but MRR counts every active subscription (including
   test-payment activations — Subscription has no test flag) and profile
   "Paid total" sums all PAID orders including test ones. In the current
   test-payment phase, MRR and paid-total are fiction wearing a KPI suit.
3. **SUPPORT can reset a client password to a known value**
   (`support:edit` gate, admin types the new password). Stripe/Shopify
   pattern doc 48 cited does not give support credential-setting power;
   send a reset link instead, or Owner/Manager only.
4. No MFA (doc 48's own cap), staff invite is owner-shared temp password,
   not an expiring invite token; no assignee record-scope (Delivery/Support
   see all clients); legacy ADMIN = full Owner remains.
5. Profile fetches orders/tickets/etc. for every role and gates display by
   `PROFILE_GROUPS` — display-gating is correct, but identity (email, phone,
   WhatsApp link) renders unconditionally for any `clients:view` role.

### Auth + checkout — 7.5
Fixed: app shell (no double branding), PasswordField with show/hide on
login, signup, reset **and** change-password (doc 47's left-behind screens
closed), inline errors with aria wiring, checkout steps, payment-method
marks as honest muted chips with "no charge is taken on this page yet" until
Razorpay is configured. Below gate: the ceiling is product truth — test
payment, email-dependent reset not live; RHF+zod still only on contact form;
checkout judged from code (307 unauthenticated).

### Chrome + mobile — 8 ✓
Fixed: three real shells (marketing / app topbar / bare published) decided
server-side from pathname — no CSS hiding, no flash; ⌘K hint from lg,
palette hides dashboard routes until session proves signed-in, grouped nav
with active state, footer grid, favicon/OG with prod `metadataBase`.
Remaining nits (not gate-blocking): Services `<details>` dropdown still puts
`aria-current` on `<summary>` (invalid ARIA) and has no Esc-to-close; mobile
header density unverified without screenshots. **Passes.**

### Design-system consistency — 7
Better: badge tones active/premium/pending/expired now have real callers
(10/6/7 uses), legacy verified/inferred/unknown aliases deleted, 13
`loading.tsx`, EmptyState used, hex leaks 52 → 32, auth-panel palette
tokenised (ink-band/paper-soft/mint), stamp/ledger/numeral signature
classes defined once and used across home/plans/templates. Still below
gate: eyebrow ×49 (rationing failed again — it is wallpaper with a system),
rounded-md ×15 stragglers, Skeleton primitive only reached via LoadingState,
`texture-dots`/`rule-double` defined with near-zero use, 145 uncommitted
files in the working tree (cleanup claimed; the tree does not show it), and
the retired AI-workspace surface (`/dashboard/w/[id]`, 368 lines +
consultant.ts 306 lines) is still routable — scope the user retired in
Phase 1 is still shipped code.

### AI-slop check — 7.5
Still clean: no purple/glass/orbs/emoji UI/fake testimonials/logos/stats,
no unlock/supercharge copy, sample labelling everywhere, honest captions,
non-ascending Ads bars. Residual: generated photography is uniformly luxury
(marble/brass/monstera) for a ₹999/month local-business product whose
delivered site has no photo at all — expectation set by preview, unmet at
publish. The stamp/ledger identity is distinctive; pushed one notch further
it becomes costume. It is not there yet.

### Library integration — 7.5
Fixed: `motion` and `fuse.js` removed from package.json (dead through three
audits), recharts/TanStack/Base-UI-Tabs dynamic-only from admin (0 recharts
in homepage HTML), sonner now fires success toasts from notice params
(dashboard/admin/builder), palette lightweight. Below gate: RHF+zod = 1 form
(contact, still duplicating input classes), Base UI = Accordion + Tabs only
(no Select/Switch/Tooltip/confirm-dialog — admin still uses native selects,
which is fine, but then the library claim should shrink to match).

## 3. Devil's Advocate — objections, answers, residual risk

1. **"7.6 is harsh — home and chrome pass, everything else is 7.5, ship it
   as 8."** Answer: 7.5 repeated is exactly what "below gate" means; each
   has a named defect a customer or operator will hit (bundle checkout,
   dead-end upload, purpose bypass, test-money MRR). Rounding up is the
   inflation the user banned. Residual: screenshot QA could move ±0.5;
   verdict unchanged.
2. **"The counter/showroom identity is a gimmick — a salon owner wants
   simple, not editorial."** Answer: the metaphor is the user's own domain
   (shop counter, register, showroom) and every interactive element does
   real work (pick trade → real sample + real price; add service → real
   total). Gimmick would be decoration; this is the demo. Residual: test
   with 3 real local owners before more identity investment — comprehension,
   not taste, is the risk.
3. **"Why not just ChatGPT / a freelancer / Boost360?"** Answer: still the
   open commercial question (docs 34/43) — no paying client, unproven
   month-2 renewal, delivery economics unmeasured. Design parity does not
   answer it; a staffed pilot does. Residual: highest business risk on the
   page, unchanged by this round.
4. **"Media upload exists, photo-on-site is Phase 2."** Answer: then hide
   the upload until it renders. A control that accepts a customer's photo
   and shows it nowhere reads as broken, not as roadmap. Residual: wiring
   one hero image into SitePreview is small; do that instead.
5. **"Purpose/audit on profile view is bureaucracy for a one-admin
   business."** Answer: today, yes — and the page bypassing it proves the
   team agrees. But doc 48 sold it as the privacy control; either wire the
   page through it (purpose picker + audit row) or delete the API and say
   plainly "profile views are not audited until team >1". Shipping both
   the claim and the bypass is the failure. Residual: first hire makes this
   real; fix before, not after.
6. **"MRR including test activations is fine — it's internal."** Answer:
   internal numbers are what pricing/pilot decisions get made on. Revenue
   already excludes testMode; MRR and paid-total must too, or be labelled
   "includes test activations". Residual: trivial fix, do it before the
   pilot, when the numbers start mattering.
7. **"Admin doesn't need 8 — operator is the owner."** Answer: gate says
   every area, and admin's caps are correctness (test money, password
   reset power, audit bypass), not beauty. Residual: owner may waive
   design; checker may not waive correctness.

## 4. Guardian verdict

- **Scope:** stayed inside PDF Phase 1 for new work; retired AI-workspace
  routes still shipped (cleanup debt, §2 system) — Guardian flags, does not
  block design acceptance on it.
- **Fake success:** none found in copy or flows; test payment labelled at
  every action point; payment marks muted until gateway live. Two
  completeness illusions flagged instead: dead-end media upload, counter
  bundle vs single checkout. Both disclosed in copy, both still friction.
- **Approval budget / spend:** this audit spent 0 approvals, changed no
  code, ran only local read-only tests against localhost.
- **Real-customer gate unchanged:** No-Go until Neon Postgres live,
  Razorpay+KYC connected (test payment OFF), email live, legal sign-off,
  delivery staffed (doc 47). Design passing does not move this gate.
- **Guardian verdict: FAIL vs 8/10 gate (overall ≈7.6), PASS on honesty.**
  Accept home + chrome as gate-passing. Do not accept the product as 8/10
  work until §5 items 1–4 land; items 5–7 for full parity.

## 5. Remaining gaps to 8 (leverage order)

1. **Customer photo end-to-end:** render uploaded media (hero + gallery) in
   SitePreview/published site, or remove the upload control until it does.
   Closes builder + published + slop caps together.
2. **Admin correctness batch:** profile page through purpose+audit (or delete
   API + claim); exclude test activations from MRR and profile paid-total
   (or label); password reset via emailed link or Owner/Manager-only, never
   support-typed known password.
3. **Plans counter honesty:** multi-service checkout, or rename counter to
   estimate/calculator so total ≠ implied single purchase; make matrix data
   structured (admin fields), not keyword-matched prose.
4. **Templates detail/demo page** + client-side filters; compress sample
   sources <250KB.
5. **Builder depth:** autosave all fields + dirty state, sticky preview from
   lg, inline validation, success toasts on publish (exists via notice —
   verify live).
6. **System finish:** eyebrow rationing (≤1/screen), kill rounded-md
   stragglers + unused texture/rule classes, commit the 145-file tree in
   one batch, retire or explicitly keep `/dashboard/w` with a reason.
7. **Admin workspace:** split CRM into leads/orders/domains screens or tabs,
   bulk beyond leads, MFA for Owner/Finance/Manager, expiring invite token,
   assignee scope when team >2.
8. **Screenshot QA pass** (desktop + mobile, authenticated screens) before
   any area is re-scored 8 on visual claims alone.

Estimated landing if 1–4 done with screenshot QA: plans/templates/builder/
dashboard/admin/auth ~8, published/service/system ~7.5–8 (editor depth,
per-service layout variety and customer photography remain the long poles
vs Framer/Shopify).

## 6. Honesty / limits

- No screenshots/live browser: layout/overflow/font-loading pixel issues
  unverified; scores are code + served-HTML + test-run judgement vs named
  benchmarks, ±0.5 auditor variance.
- Authenticated screens (dashboard/admin/editor/checkout-pay) judged from
  code + action/test evidence — 307 to login unauthenticated; no test login
  used, so admin "fully working" is verified at action/RBAC/test level, not
  click level. A logged-in click-through remains owed.
- HTML KB from local dev server — re-measure on prod build before quoting
  externally; inclusion/exclusion facts are build-independent.
- Production readiness score carried from doc 47 (~6.8); this audit did not
  re-audit Neon/Razorpay/email/legal status.
