# 42 — Independent Design Audit: Louis Agent (why it looks generic)

**Auditor stance:** independent; did not build this. **Date:** 19 Dec 2026 (night).
**User verdict being tested:** "frontend very generic / low quality; wants
big-developer/designer, high-class UI/UX + visual language."
**Method:** full read of `src/app/globals.css`, `src/components/ui.tsx`,
`client-bits.tsx`, `site-preview.tsx`, home, plans, templates, service-page
skeleton, login, checkout, dashboard home/layout, builder editor, admin
overview; class-usage census across `src/**/*.tsx`; docs 16, 23, 24, 31, 32,
35, 40 (+41 to avoid re-reporting fixed items); live homepage text fetch of
https://agentluice.vercel.app (crawled 18 Dec 18:56 UTC — matches current
code). **No live browser, no screenshots** — visual claims rest on the code
that produces the pixels; where a benchmark's look is described from docs
16/23/24/31 rather than re-verified tonight, it is marked.
**Scope:** design/visual language only. Copy honesty (doc 40) and product
completeness (doc 35) are already audited; doc 41 fixes (mobile nav,
test-mode wording, yearly maths, template layouts) are credited as done and
not re-litigated. No code changed except this doc.

## Verdict in one paragraph

The user is right, and the reason is measurable, not a matter of taste. The
product has a genuinely good *palette and type pairing on paper* (warm paper,
deep teal, Fraunces + Inter — doc 35 called it "genuinely premium"), but the
premium layer was **written into `globals.css` and then never used**: every
display class, panel, dark band, texture, browser frame and entrance
animation in the stylesheet has **zero usages** in any page, the `motion`
library is installed and its only component (`Reveal`) is imported nowhere,
and there is **not one image in the entire application**. What actually ships
is one repeated skeleton — mono eyebrow → Fraunces H1 → grey paragraph →
flat bordered cards on a beige background inside a 1152px column — for
marketing, dashboard and admin alike. That is exactly what "generic" means:
a well-typeset document, not a designed product. **Design score today:
≈4.4/10 vs the Framer/Squarespace/Shopify/Stripe/Linear benchmark set.**
The fix is not more colours or a new font; it is committing to a visual
language (imagery, bands, scale contrast, motion, states) and applying it
screen by screen.

---

## 1. The seven root causes (evidence first)

### RC1 — The design system exists as dead code; pages bypass it
`globals.css` defines `.display-xl/lg/md` (clamp-scaled Fraunces, 4.3rem max),
`.eyebrow`, `.lede`, `.panel` (16px radius, layered shadow, inset highlight),
`.panel-hover` (lift on hover), `.band-ink` (dark section), `.texture-dots`,
`.browser-frame/.browser-bar/.browser-dot/.browser-url`, `.rise` entrance
animation. Census across all `.tsx`: **0 usages of every one of them.**
Instead every page hand-rolls `font-mono text-[11px] tracking-[0.18em]`
eyebrows and `font-display text-4xl` H1s inline. Two systems were started;
the weaker one won. Any redesign that adds tokens without deleting the
bypass will repeat this.

### RC2 — One skeleton for every screen
Home, plans, templates, all five service pages, how-it-works, FAQ, contact,
trust, checkout, login: `py-12` → mono eyebrow → `text-4xl` Fraunces H1 →
`text-ink-soft` paragraph → `Card` grid. Service pages are literally one
40-line component (`service-page.tsx`) with different data. Benchmarks vary
rhythm per screen purpose: Framer/Squarespace home = full-bleed visual
bands; Stripe = one message per band with product UI; Shopify theme store =
image-first grid. Here the eye learns after two pages that every page is the
same page. Sameness reads as template, template reads as generic.

### RC3 — Compressed type scale; hierarchy by boldness, not size
Census: `text-sm` ×197, `text-xs` ×61, `text-[11px]` ×28 — versus
`text-lg` ×8 and `text-base` ×6 in the whole app. Body copy is mostly 14px
grey; the largest text anywhere is the home H1 at `text-5xl` (48px, once).
Fraunces is used 106 times, including for prices, KPI numbers and card
titles, so the "display" face is spent everywhere and signals nothing.
Stripe/Linear/Mercury grammar (doc 16): large sizes at *light* weights with
tight tracking, one display moment per screen, UI text quiet. Here
everything is small, semibold and similar — no focal point, so nothing feels
designed. Prices in a serif (`font-display text-3xl`) also fight tabular
comparison; `tabular-nums` appears once in the codebase.

### RC4 — Flat everything: one card, one radius, no depth system
`Card` = white, 1px `#e3dccb` border, `rounded-lg`, near-invisible shadow.
It is used for steps, plans, trust, checkout summary, dashboard services,
admin KPIs, builder forms — every container in the product is the same box.
Radius census: `rounded-md` ×34, `rounded-lg` ×8, `rounded-full` ×2.
Shadow census: two arbitrary one-offs + `shadow-sm` ×2; the `--shadow-card`
/ `--shadow-lift` tokens are unused. Buttons are `rounded-md`, flat fill,
`transition-colors` only (5 `transition` usages app-wide; 49 `hover:`,
8 `active:`). No elevation ladder, no hover lift (`.panel-hover` unused),
no pressed state language. Premium products (Linear: surface lifts +
hairlines; Stripe: tinted multi-layer shadows; Mercury: fill-separated
12px cards — doc 16) have a *depth grammar*; this has a border.

### RC5 — Zero imagery, zero brand assets
No `next/image`, no `<img>`, no `public/` assets, no favicon, no OG image,
no logo mark (wordmark is two-tone text). A website-builder product whose
marketing contains no photograph, no product screenshot, no dashboard
visual, no illustration — the only "visual" is the template preview, which
is itself text in boxes. Framer/Squarespace/Shopify sell with imagery of
the output; even Linear/Stripe show real product UI large. Text-only is the
single strongest "unfinished/generic" signal, and it also makes every
share link and browser tab look default (no icon = default globe).

### RC6 — No motion, thin states
`motion@15` installed; `Reveal` never imported; `.rise` never applied.
Page transitions: none. Loading: no `loading.tsx` anywhere — server pages
just appear (or hang) with no skeleton. Feedback: full-page redirect +
`Notice` banner at top of page (easy to miss after scroll); no toast.
Empty states are single grey sentences. Error/404 pages exist (doc 41) but
are the same skeleton. Doc 16's benchmark grammar includes product shown
*alive*; a static page with colour-only hover feels like a PDF of a website.

### RC7 — Marketing, app and admin share one chrome and one column
Root layout wraps *everything* — including dashboard, admin and the
customer's published site — in the marketing header/footer and
`max-w-6xl` (1152px) column. Consequences: dashboard/admin never feel like
an application (no app shell, no topbar identity, sidebar floats in the
marketing column); the published customer site is squeezed inside Louis
Agent chrome (doc 35 M11, still true by layout); no full-bleed band is even
possible, so `.band-ink` could not have been used without restructuring.
Big products separate surfaces: marketing (wide, editorial), app (dense,
shell), published site (full-bleed, customer's brand). One column for all
three is an architecture decision that caps design quality everywhere.

---

## 2. System audit (the eight lenses)

### Type scale
- Fonts are a good pairing (Fraunces display + Inter body + mono labels)
  but loaded without weight/optical-size discipline: Fraunces variable axes
  (opsz, SOFT, WONK) unused; weights jump 500→600; Inter `ss01/cv11` set
  but no `tnum` for prices/tables.
- Scale is Tailwind-default, not a designed scale: 11px mono eyebrow on
  *every* screen (28×) has become wallpaper — an eyebrow that appears
  everywhere labels nothing. H1 is `text-4xl` on ~14 screens, `text-3xl`
  in app; home `sm:text-5xl` is the only display moment and it is still
  smaller than benchmark heroes (Framer/Squarespace/Stripe heroes run
  56–80px+; doc 16 notes light weights at large sizes — *visual sizes not
  re-verified tonight, direction only*).
- Line length: `max-w-2xl` paragraphs at 14–16px are fine; but card body
  text at `text-sm leading-relaxed text-ink-soft` everywhere means long
  grey walls inside boxes. No `text-balance`/`text-pretty` on headlines.

### Spacing & layout
- Section rhythm is `py-12` + `mt-14` repeated; gaps are `gap-4` for
  almost every grid (steps, plans, templates, dashboard). Uniform spacing
  = no rhythm = flat. Benchmarks use deliberate contrast: tight groups,
  huge section breaks (96–160px), asymmetric splits.
- Container: single `max-w-6xl` + `px-4 sm:px-6`. No wide (1280/1440)
  marketing container, no narrow reading measure for legal/FAQ, no
  full-bleed. Header nav: 10 text links at `gap-4` in 14px — crowded,
  undifferentiated, no grouping/dropdown, no active state on desktop
  (mobile nav has it; desktop doesn't).
- Footer: 15 links in one column next to a blurb — a sitemap dump, not a
  designed footer (no columns, no contact, no social, no legal row design).

### Colour
- Palette itself is the strongest asset: paper `#f6f3ec`, ink `#16211c`,
  accent teal `#0c5a4c`, brass `#9a7418` — ownable, non-purple, editorial.
  Contrast (computed): ink/paper 14.9:1, ink-soft/paper 5.9:1,
  accent/paper 7.3:1, white/accent 8.1:1 — all pass AA. Failures:
  `ink-faint` 3.25:1 and brass 3.88:1 on paper (small-text use would fail;
  brass is currently almost unused — 2 hits with ink-faint combined),
  placeholder text ≈3.0:1, input border `line-strong` 1.65:1 (weak
  affordance).
- Problem is *distribution*, not hue: ~95% of every screen is beige +
  white + grey text; teal appears only as small text/icons/buttons; brass
  (the warmth/brand colour) is effectively absent; dark ink band never
  used. Result: tasteful but washed-out — "premium" palettes at Stripe/
  Mercury still commit large areas to colour or darkness per band.
- Token leaks: hard-coded `bg-[#f6ecd4]` ×6, `bg-[#f7e6df]` ×2,
  `text-[#9fb0a4]` — semantic colours (warn/error surfaces) exist as hex
  literals, not tokens. Duplicate tokens (`--color-teal-deep` =
  `--color-accent`) show the system was never cleaned.

### Components
- Real primitives are thin: Button (cva, 4 variants × 3 sizes — decent),
  Badge, Input (class string), Card, Table/Th/Td, Notice, SectionHeading
  (check usage before keeping). No Select, Dialog, Tabs, Switch, Tooltip,
  Avatar, Skeleton, Toast, Pagination UI, EmptyState, Stat, Chip — so
  screens improvise with links-as-tabs, checkboxes-as-cards, details-as-menu.
- Buttons: flat, `rounded-md`, no shadow/ring, hover = darker fill only,
  `lg` size has no min-height, icon+label gap fine. Primary/outline/ghost
  all same silhouette — hierarchy is colour-only. Benchmark buttons
  (Stripe/Linear) carry subtle shadow/ring and precise padding; ours read
  as Bootstrap-era defaults in nicer colours.
- Badges: mono uppercase 11px — consistent, but tones named after the
  retired brief product (`verified/inferred/unknown`) and reused for
  Active/Premium/Pending, so semantics are muddy. Premium badge uses the
  "inferred" amber — premium should look premium (brass/ink), not warning.
- Tables (admin/orders): hairline rows, mono headers — clean but no zebra,
  no sticky header, no row hover, no numeric alignment, no density choice.
- Icons: Lucide only (good discipline), but generic set (Globe,
  MessageCircle, Share2, Megaphone) at uniform size/weight, no icon
  containers, no custom marks. GEO plan icon is `LayoutTemplate` — wrong
  metaphor, visible on home.

### Imagery
- None (RC5). Template previews are the only visuals and they are
  text-boxes with a coloured header bar; sample businesses have no photos,
  so a salon template shows no salon. Shopify/Framer/Squarespace template
  cards are photography-led (docs 23/31). Until templates carry real
  imagery (licensed/stock or generated, labelled sample), the library
  cannot look premium no matter the chrome around it.
- No logo mark, favicon, OG image, avatar/initials, map, or illustration
  system. Brand = wordmark text. This alone caps perceived quality.

### Motion
- Installed and unused (RC6). No entrance, no hover lift, no accordion
  animation (FAQ/details snap), no toggle slide (billing toggle is two
  links, full reload), no preview device-toggle transition, mobile menu
  snaps open. Reduced-motion is respected in CSS (good) — but there is
  almost no motion to reduce. Premium feel is ~50% motion timing; current
  timing language = `transition-colors` default.

### States
- Loading: none (no skeletons; submit buttons have pending labels — good,
  via `SubmitButton`).
- Success/error: redirect + top `Notice`; no inline field errors (forms
  rely on HTML `required` + server banner), no toast, error text not tied
  to fields (`aria-describedby` absent).
- Empty: grey sentence (templates filter, orders, CRM lists) — no icon,
  no action design. Locked/Upgrade states are text + button in same card
  as Active — upgrade doesn't *look* different enough to sell.
- Focus: visible outline + input ring exist (good); hover states exist on
  links/buttons but cards that are links don't lift/highlight as a whole.

### Mobile
- Fixed since doc 35: hamburger menu exists, 44px targets mostly
  (`min-h-11`), dashboard nav collapses into `<details>`, preview has
  Desktop/Mobile toggle. Credit where due.
- Still generic: header keeps Log in + Get started + hamburger crowded;
  plan grid stacks 5 identical cards (long scroll, no swipe/snap);
  template previews render full desktop layout shrunk; dashboard
  `<details>` menu is a grey box, not an app pattern (no bottom bar);
  builder editor is one long column — preview, suggestions, forms stacked
  with no sticky preview or action bar, so editing on phone = scroll
  ping-pong. No `100dvh`/safe-area care visible; type doesn't scale down
  gracefully because it was never large.

---

## 3. Screen by screen (why generic + benchmark lesson + BEFORE score)

Benchmarks per doc 31 map; design-language lessons from doc 16
(Linear/Stripe/Mercury grammar) and docs 23/24 (Shopify/Framer/Squarespace).
Scores are **design only, current live code**, /10 vs benchmark.

### Global chrome — header/footer — 4.5/10
Text wordmark, 10 undifferentiated links, no active state, no grouping,
footer = link dump. *Lesson (Stripe/Framer):* logo mark, 4–6 grouped nav
items max with product dropdown, one filled CTA, structured multi-column
footer with contact/legal. Header is the first "big company?" test and it
currently says "small site".

### Home `/` — 4/10
Text hero (no visual), 5 identical step cards, 5 identical plan cards,
3 template previews of which **two are the same sample business**
("Glow Studio Salon" twice, live-verified) so the strip looks duplicated,
one trust card. No dark band, no imagery, no FAQ, no final CTA band, GEO
icon wrong. *Lesson (Framer/Squarespace, doc 31 §1):* product/output visual
in hero, varied section rhythm, template proof early, one primary CTA.
Home is where "generic" is decided in 5 seconds; today it reads as a
brochure page from a template — ironic for a template product.

### Plans `/plans` — 5/10
Cleanest marketing screen: toggle, deliverables, honest maths (doc 41).
But 5 equal cards, no recommended/highlighted tier, no comparison table,
price in serif, fine print as grey paragraphs. *Lesson (Framer clarity,
doc 31 §2):* highlight one tier, limits in a table, savings stated as a
designed element not a sentence. Functional, not designed.

### Templates `/templates` — 4/10
Filters work and combine; preview toggle exists. But cards are text-box
previews without photography, name/badges/description sit *below* as plain
text, no hover state, no detail page, premium doesn't look premium.
*Lesson (Shopify Theme Store, docs 23/31 §3–4):* image-first cards,
designer/price/meta row, live demo, try-with-your-content. This screen is
the shop window; it currently looks like a wireframe of one.

### Service pages `/builder /whatsapp /social-media /ads /geo` — 3.5/10
One skeleton ×5: eyebrow, tagline H1, two checklists, price card. No
example output, no visual, no timeline design, nothing service-specific
in the layout (WhatsApp page shows no chat; Ads page shows no report).
*Lesson (Boost360 category pages / Durable, doc 31):* each service needs
its own proof visual and rhythm. Identical layout for different services
is the definition of generic.

### How it works / FAQ / Contact / Trust — 4/10
Readable text pages in the same skeleton; FAQ accordions unstyled
(`details` snap, no chevron rotation); contact has no designed contact
options (phone/WhatsApp/hours as visual blocks). *Lesson (Stripe):*
supporting pages still carry brand moments — icons, bands, designed FAQ.
These read as documentation, not marketing.

### Auth `/login /signup /forgot /reset` — 5/10
Clean centred card, labels, pending states, intent preserved. But plain
beige void around it, no brand panel, no show-password, no social login
visual, error = banner only. *Lesson (Linear/Stripe auth):* split-screen
brand moment or centred card on a designed canvas with logo mark. It's
fine; fine is the problem.

### Checkout `/checkout` (+pay) — 5.5/10
Best-structured flow screen: summary, billing toggle, totals, terms line.
Still one flat card, serif price, no trust/payment-method visuals, no
step indicator. *Lesson (Shopify checkout):* order summary as designed
panel, payment marks, progress. Closest to premium today — because
structure, not styling, carries it.

### Dashboard home `/dashboard` — 5/10
Active/Upgrade model is clear, badges + prices present, checklist exists.
But it's marketing cards in a marketing column: no app shell, no KPI/stat
design, service cards identical whether Active or locked, greeting is
plain H1. *Lesson (Linear app / Durable one-home, doc 31 §8):* app shell
with sidebar identity, status at a glance, next-action hero card. Reads
as "webpage about my services", not "my control room".

### Dashboard service detail — 4/10
Status sentence + actions in cards; no timeline/deliverables visual design
even where data exists. *Lesson:* service = progress/timeline UI, not
paragraphs. (Product-depth gaps are doc 35 C9; design-wise there is
nothing to look at.)

### Domain `/dashboard/domain` — 5/10
Three options, real DNS values, copy buttons, MX warning (doc 41) —
functionally strong. Visually: stacked cards, mono values in plain rows,
no step wizard design, status not visualised. *Lesson (Wix/Squarespace
connect flows, doc 31 §7):* stepper with states (pending → verifying →
live) as a designed progress element.

### Builder start `/dashboard/builder` — 4/10
Template picker + basics form in one long page; previews full-size.
*Lesson (Squarespace Blueprint/Durable interview, doc 31 §5):* stepped
flow, compact thumbnail picker, progress. Currently a form with pictures
of templates above it.

### Builder editor `/dashboard/builder/[siteId]` — 4/10
Preview, suggestion checkbox-cards, refine form, basics form — stacked
vertically, full-page reload per action, no sticky preview, no device
toggle here, no publish bar, suggestion cards are checkbox labels not
designed chips. *Lesson (Base44 chat+visual / Squarespace guardrails,
doc 31 §6):* canvas + side panel, sticky actions, instant feedback.
This is the product's core screen and it feels like an admin form.
Highest-leverage redesign target after home/templates.

### Published site `/site/[subdomain]` — 3.5/10
Customer's website inside Louis header/footer + 1152px column, text-only
sections, no photos, generic title. *Lesson (any builder):* full-bleed,
customer brand only, photography. A salon cannot proudly share this;
it also undermines template sales ("my site will look like *that*?").

### Orders & invoices — 4.5/10
Table + CSV + PDF exist. No status design beyond badges, no invoice
preview visual. *Lesson (Stripe billing):* amount/date/status hierarchy,
download affordance. Adequate admin table, not designed billing.

### Support — 4.5/10
Ticket + replies work; thread is stacked cards, no chat-like design,
no status meaning visuals. Adequate, plain.

### Admin overview / CRM / catalog — 5 / 4.5 / 4 /10
Real metrics, search/pagination (doc 41). KPI cards = same Card, serif
numbers, no sparklines/charts, tables plain, catalog form-rows misaligned
(doc 35 M10 — verify in redesign). *Lesson (Linear/Stripe dashboard):*
dense calm tables, tabular numbers, status chips, one accent. Admin
doesn't need beauty, but it needs *density and scannability* — currently
it has marketing spacing, so operators scroll more and scan less.

---

## 4. Benchmark lessons, distilled (what "big designer" actually does)

From docs 16/23/24/31 (competitor structure verified Dec 2026 there;
visual-language points are the doc-16 grammar, not re-measured tonight):

- **Framer (home/pricing):** the product/output is the hero visual; huge
  type, minimal copy, templates as imagery; pricing limits stated plainly
  with one highlighted tier. Lesson: show websites, not paragraphs about
  websites; let scale contrast do the persuading.
- **Squarespace (curation/guardrails):** fewer, better templates;
  typography/spacing guardrails so users can't break design; photography
  carries every page. Lesson: our 8 templates must each look *designed*
  (photo, type pairing, spacing) — curation is a design act, not a count.
- **Shopify Theme Store (library/preview):** image-first cards, filters,
  live demo + mobile toggle, try-before-buy with your own content,
  licence/price on the card. Lesson: template card = product photography
  + meta row; preview = full-screen demo, not a box in a grid.
- **Linear (app/admin):** one accent, hairlines, surface lifts instead of
  shadows, dense keyboard-first layout, type hierarchy over decoration.
  Lesson for dashboard/admin: density + restraint + tabular numbers;
  do not copy dark-only canvas or indigo (doc 16).
- **Stripe (marketing/checkout):** light canvas, navy-ink, light-weight
  large headlines, tinted layered shadows, one message per band, proof at
  hesitation points. Lesson: bands + scale + shadow grammar; do not copy
  gradient hero or violet.
- **Shared grammar (doc 16):** one accent spent deliberately, large light
  type, tight tracking, hairline structure, generous whitespace, real
  product early, plain pricing. We currently have the palette for this
  and almost none of the execution.

**What not to import:** purple/violet gradients, glass, orbs, emoji UI,
fake logos/testimonials/stats, countdown/discount theatre, avatar stacks
(docs 16/31 anti-patterns). Premium here must come from imagery, scale,
rhythm, motion and states — all currently missing — not decoration.

---

## 5. Design-system decisions needed (before any redesign code)

Each needs an owner decision; recommendation given. No decision = the
redesign will re-improvise per screen and stay generic.

1. **Surface architecture.** Split root layout into (a) marketing shell
   (wide container ~1280px, full-bleed bands allowed), (b) app shell for
   dashboard/admin (sidebar + topbar, dense, no marketing footer),
   (c) published-site shell (full-bleed, customer brand only).
   *Recommend: yes — prerequisite for everything else (RC7).*
2. **Visual language commitment.** Keep paper/ink/teal/brass, but commit:
   dark ink bands on home/service pages, brass as the premium/brand accent
   (badges, template premium, highlights), teal reserved for action.
   *Recommend: keep palette, fix distribution; delete duplicate tokens,
   tokenise warn/error surfaces.*
3. **Type scale.** Designed scale, not Tailwind defaults: display
   56–72px light Fraunces (home/service heroes), H2 32–40, body 16px
   (not 14) for marketing, 14 dense for app/admin; prices/KPIs in Inter
   tabular, Fraunces only for display moments; eyebrow rationed (max one
   per screen, or replaced by section numbers). *Recommend: adopt.*
4. **Imagery strategy.** Where do photos come from — licensed stock,
   generated sample imagery (labelled sample), or client-uploaded only?
   Templates need per-category photography; home needs product/dashboard
   visual; brand needs logo mark + favicon + OG image.
   *Recommend: stock/generated sample sets per template category +
   designed dashboard visual; never fake client photos/testimonials.
   Owner must approve source + labelling.*
5. **Depth & radius grammar.** One radius scale (e.g. 8 controls / 12
   cards / 16 panels / full pills for chips), shadow ladder (card/lift/
   overlay) actually used, hover lift on interactive cards, pressed
   states. *Recommend: revive `.panel` tokens as components, delete
   one-off shadows.*
6. **Component inventory.** Build the missing primitives as owned
   components: Select, Tabs, Switch, Dialog, Tooltip, Toast, Skeleton,
   EmptyState, Stat, Stepper, Chip, Avatar/initials, Pagination.
   *Recommend: behaviour from Base UI/Radix spike (§6), surface 100% ours.*
7. **Motion language.** Entrance (staggered rise), hover lift, accordion/
   toggle/menu transitions, preview device morph, toast slide — one
   easing (`cubic-bezier(.22,1,.36,1)` already in CSS), 150–350ms,
   reduced-motion respected. *Recommend: use installed `motion` or CSS;
   decide one, delete the other.*
8. **States language.** Skeletons for dashboard/admin/builder loads,
   inline field errors, toast for save/publish/checkout, designed empty
   and locked/Upgrade states (locked must look sellable, not broken).
   *Recommend: adopt; Notice banner demoted to page-level errors only.*
9. **Mobile app pattern.** Dashboard bottom bar or top app bar vs
   `<details>` box; builder sticky preview/action bar; plan cards
   snap-scroll or accordion on phone. *Recommend: bottom bar for
   dashboard, sticky publish bar in builder.*
10. **Template design bar.** Each template = distinct type pairing,
    spacing system, photo set, section design — acceptance checklist
    (doc 23 §9) applied visually, premium visibly richer than included.
    *Recommend: 8 templates redesigned as design systems, not recolours
    with layout variants; sample businesses unique per card on home.*

---

## 6. Libraries verdict (docs/32 + what's actually installed)

Installed today (`package.json`): `class-variance-authority`, `clsx`,
`tailwind-merge`, `lucide-react`, `motion` (+ Next/React/Tailwind 4).

| Library | Installed | Actually used? | Verdict |
|---|---|---|---|
| clsx + tailwind-merge | yes | yes, via `cn()` | Keep. Correct foundation. |
| class-variance-authority | yes | only Button + Badge | Keep, but under-used: extend to Chip, Input, Card, NavItem variants in redesign — or it's decoration. |
| lucide-react | yes | yes, sole icon set | Keep. Fix icon choices (GEO), sizes/weights, add containers. No second icon set (doc 32). |
| motion | yes | **no — `Reveal` imported nowhere** | Decide: use it for entrance/layout/toast motion in redesign, or remove it. Installed-unused is the RC1 disease in dependency form. |

**Sonner (toasts) — worth adding: YES.** Save/publish/checkout/domain
feedback currently = redirect banner; toast is the premium feedback
pattern and doc 32 vetted it (MIT, ~13.5k stars, narrow/mature, quiet
cadence). Small, replaceable, restyle to tokens (paper surface, ink text,
teal/brass accents — not default white/black). Keep redirect+Notice as
no-JS fallback. Spike: one screen (builder save) end-to-end.

**Radix vs Base UI (primitives) — worth adding: YES, one of them, gated
on redesign needing Dialog/Select/Tabs/Switch/Tooltip.** Hand-rolling
focus traps/keyboard/ARIA is how accessibility bugs ship; doc 32's
default is `@base-ui/react` (shadcn defaults to it since Jul 2026, more
active maintenance) with per-component Radix as spike alternative.
Conditions: (1) install per-component, never Themes/full suite;
(2) copy-in shadcn-style components restyled to our tokens — default
shadcn look is itself a generic tell (doc 32 §2); (3) one primitive
layer only. If the redesign avoids modals/selects entirely, defer —
don't install for fashion.

**Not needed for design quality:** chart lib (recharts only when admin
has real trends, doc 32 #11), table lib (TanStack helps admin density
later, not visuals), form lib (RHF helps inline errors — design-adjacent,
doc 32 #4), any UI kit (MUI/Mantine/Ant — fights the editorial system),
animation extras beyond `motion`, icon packs, CSS frameworks beyond
Tailwind 4. **No library fixes RC1–RC7** — imagery, scale, rhythm and
surface architecture are decisions, not dependencies. Libraries only
make states/behaviour premium once the language exists.

**Spike-test note (per doc 32 §11, before merging any install):**
one branch, one row-group at a time (sonner first, then primitive
layer); `next build` green; peer check vs React 19.3 / Next 16.5 /
Tailwind 4.3 (UNVERIFIED until run); bundle delta per route (admin/app
libs must not enter marketing bundle); licence file read; one real
screen wired + smoke/flow tests green + failure path (toast on error,
dialog keyboard trap, select on mobile); one batched approval per
row-group. Record evidence in the delivery doc; if spike fails, the
fallback is current Notice/details patterns — redesign must not block
on a library.

---

## 7. Scorecard BEFORE (design only, per screen)

| Screen | Benchmark | Score /10 | Evidence in one line |
|---|---|---:|---|
| Global chrome | Stripe/Framer | 4.5 | Text wordmark, 10 flat links, footer link-dump, no favicon |
| Home | Framer/Squarespace | 4 | Text hero, identical cards, duplicate sample business, no imagery/band |
| Plans | Framer | 5 | Clear + honest; no highlighted tier/table, serif prices |
| Templates | Shopify Theme Store | 4 | Text-box previews, no photography, premium ≠ premium-looking |
| Service pages ×5 | Durable/Boost360 | 3.5 | One skeleton, no service-specific visual |
| How/FAQ/Contact/Trust | Stripe | 4 | Documentation look, unstyled accordions |
| Auth | Linear/Stripe | 5 | Clean card in beige void, no brand moment |
| Checkout | Shopify | 5.5 | Best structure; flat card, no trust visuals/steps |
| Dashboard home | Linear/Durable | 5 | Marketing cards, no app shell/stat design |
| Service detail | Durable | 4 | Paragraphs, no timeline design |
| Domain | Wix/Squarespace | 5 | Function strong, no stepper/status design |
| Builder start | Squarespace Blueprint | 4 | Long form page, no stepped flow |
| Builder editor | Base44/Squarespace | 4 | Stacked forms, reloads, no sticky preview/publish bar |
| Published site | Any builder | 3.5 | Inside Louis chrome/column, text-only |
| Orders/invoices | Stripe billing | 4.5 | Plain table, badge-only status |
| Support | — | 4.5 | Stacked cards, no thread design |
| Admin overview/CRM/catalog | Linear/Stripe dash | 5 / 4.5 / 4 | Marketing spacing, serif KPIs, plain tables |

**Weighted overall ≈ 4.4/10 design vs benchmark.** For calibration:
doc 35 scored product/UX 4.6 before doc-41 fixes; design consistency
alone was ~7 there — this audit disagrees on reflection: consistency of
a weak skeleton is not design quality. Palette/type *choices* ≈7/10;
execution (scale, imagery, rhythm, motion, states, surfaces) ≈3.5/10.

**Gap to close, in order:** surface architecture → imagery + brand assets
→ type/spacing/depth system applied → home/templates/builder-editor
redesign → dashboard/admin app shell → motion/states (sonner + primitives
spike) → service pages with own visuals → published-site full-bleed.
Target after redesign: 7.5–8/10 (benchmark parity on language; ahead on
honesty/bundle, behind Framer/Shopify on template depth until photography
and template design systems mature).

## 8. Honesty / limits of this audit

- No live browser/screenshots: layout claims are from code + class census
  + live text fetch. Pixel-level issues (actual rendering, font loading,
  overflow at specific widths) need visual QA in the redesign.
- Benchmark visual descriptions come from docs 16/23/24/31 (Dec 2026
  research), not fresh inspection tonight; structure/pricing facts there
  were sourced, exact current looks UNVERIFIED.
- Scores are judgement against the named benchmarks, with evidence per
  screen — not measurements. Another auditor might move ±0.5; the root
  causes (dead CSS, zero imagery, one skeleton/column) are facts.
- Nothing here proposes fake proof, gradients, or decoration to look
  premium. If imagery is added, sample content stays labelled sample;
  prices/claims stay as honest as doc 40/41 made them. Guardian rule:
  design must not outrun product truth (e.g. don't design a fake
  analytics dashboard to look like Linear).

*Next step (parent decision): approve §5 decisions 1–5, then redesign in
slices — shell+system, home, templates, builder editor, dashboard/admin,
service pages, published site — each with before/after score vs this doc.*
