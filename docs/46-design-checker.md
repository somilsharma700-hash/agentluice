# 46 — Independent Design Checker + Devil's Advocate (frontend overhaul)

**Checker stance:** independent; did not build this. **Date:** 19 Dec 2026 (night).
**Gate (user order):** 8/10 minimum per area; below 8 = not accepted; never inflate.
**Method:** read docs 42 (before ≈4.4/10), 44, 45; full read of globals.css,
ui.tsx, client-bits, library-bits, contact-form, home, plans, templates,
service-page, dashboard home/layout, admin overview/layout/nav, login,
checkout, published site; targeted grep census across `src/**/*.tsx`;
site-preview.tsx structure; live text fetch of http://localhost:3100
(home/plans/templates/builder/whatsapp/login/faq/contact = 200; checkout
307 to login; chunk sizes measured). **No live browser/screenshots** — pixel
claims rest on code + served HTML; bundle sizes are from the local (likely
dev) server, so absolute KB is indicative, module inclusion is fact.
No code changed except this doc.

## Verdict in one paragraph

Real overhaul, honestly improved — and **still below the 8/10 gate in every
area except AI-slop cleanliness.** Doc 42's dead design system is now alive
(`.panel` ×69, `.rise` ×67, `.eyebrow` ×42, `.display-md` ×45, `.band-ink`
×10, tabular-nums ×53), home/plans/templates/dashboard/admin all read as an
editorial product instead of a typeset document, and the palette/type pairing
is now actually spent. But the three structural caps doc 42 named are only
half-fixed: **still zero photography/imagery** (CSS-art blobs instead),
**still one root chrome** wrapping marketing + dashboard + admin + the
customer's published site, and **still no loading/empty-state system**
(0 `loading.tsx`, 0 Skeleton, 0 EmptyState). On top, library integration has
a serious defect: the root layout imports `CommandPalette` from
`library-bits.tsx`, whose top-level imports pull **recharts + TanStack Table
+ fuse + Base UI into every page** — the homepage ships a 521KB chunk
containing recharts (68 `recharts` strings verified in the served chunk).
**Overall ≈6.1/10 (was 4.4). Gate: FAIL — do not accept as 8/10 work.**
What remains is not taste; it is a short, named list (§4).

---

## 1. Scorecard (before doc 42 → now, gate 8)

| Area | Before | Now | Gate | One-line evidence |
|---|---:|---:|---|---|
| Marketing home | 4 | **6.5** | ✗ | Display hero + dashboard visual + editorial rows + dark band; no imagery, duplicate sample business, GEO icon still wrong |
| Plans | 5 | **6.5** | ✗ | Editorial rows, honest maths, pill toggle; no highlighted tier, no comparison table, serif prices |
| Service pages ×5 | 3.5 | **5.5** | ✗ | Better type/price panel, but still one skeleton ×5, zero service-specific visual |
| Templates library | 4 | **6** | ✗ | Browser frames, filters, stats strip, empty state; previews are CSS-art, not photography; 527KB HTML |
| Builder (start+editor) | 4 | **5** | ✗ | Numbered steps, selected-ring picker; editor still stacked panels, no sticky preview/publish bar, reload-per-action |
| Published site | 3.5 | **5** | ✗ | 6 layout variants + CSS art; still inside Louis header/footer/1280px column, no photos |
| Dashboard | 5 | **6.5** | ✗ | Real sidebar panel, stat strip, Active/Upgrade cards; still marketing chrome around it, serif KPI numbers |
| Admin | 5/4.5/4 | **6** | ✗ | Topbar panel, icon nav w/ active state, charts, tabular numbers; no counts/facets/bulk, marketing density |
| Auth + checkout | 5 / 5.5 | **6.5** | ✗ | Split dark brand panel (auth), sticky summary + segmented billing (checkout); no show-password, no inline errors, no steps/trust marks |
| Chrome + mobile | 4.5 | **5.5** | ✗ | Logo mark, dark footer, hamburger w/ active state; 10 flat nav links, footer grid bug, no favicon/OG, dashboard `<details>` menu |
| Design-system consistency | ~4 | **6** | ✗ | System classes finally used; radius split (pill vs rounded-md submits), badge tones still named verified/inferred/unknown, hex leaks remain |
| AI-slop check | — | **8** | ✓ | No purple/glass/orbs/emoji/fake proof; CSS art is the only borderline (abstract-blob placeholder risk) |
| Library integration | — | **5** | ✗ | Right picks, wrong packaging: recharts on homepage, sonner used once, RHF on one form, motion still dead |

Weighted overall **≈6.1/10**. Calibration: 8 = benchmark parity (Framer/
Shopify/Linear/Stripe language). Nothing here is parity yet; home/plans/
dashboard are one imagery+shell slice away from ~7.5.

## 2. Area audits (evidence)

### Marketing home — 6.5
Fixed: `display-xl` hero with italic accent, live-plan dashboard visual in a
browser frame, numbered editorial sections (01/02/03/04), plan rows instead
of identical cards, staggered template frames, dark trust band, brass rules.
Still generic/below gate: (1) hero visual is a *list*, not product depth —
no screenshot-grade dashboard, no photography anywhere; (2) template strip
still duplicates a sample business — served HTML contains only 2 distinct
sample names (Glow Studio Salon, Annapurna Café) across 3 templates, the
exact doc-42 defect; (3) GEO icon is still `LayoutTemplate` (wrong metaphor,
flagged in doc 42, unfixed); (4) prices in Fraunces serif (`font-display
text-3xl`) fight comparison; (5) no FAQ/final-CTA rhythm beyond trust band.
Benchmark gap: Framer/Squarespace sell output imagery; we sell typography
about output.

### Plans — 6.5
Fixed: display headline, pill billing toggle with `aria-current`, editorial
plan rows with deliverables + savings maths, designed fine-print columns.
Below gate: 5 equal rows, no recommended/highlighted tier, no comparison
table (doc 42 lesson unapplied), toggle is still two links = full reload,
price serif, no sticky CTA on mobile long-scroll.

### Service pages — 5.5
Fixed: display-xl tagline, sticky price panel, numbered deliverables.
Below gate: literally one 87-line component ×5 — WhatsApp page shows no
chat, Ads shows no report, GEO shows no AI-answer visual. Identical layout
for different services remains the definition of generic; each needs one
service-specific proof visual (can be honest UI mock from real data shapes,
labelled sample).

### Templates — 6
Fixed: stats strip, 3-step strip, tier+category pill filters with counts,
browser-frame cards, desktop/mobile PreviewToggle, section chips, designed
empty state. Below gate: (1) previews are CSS art (arches/blobs/plate
circles) — clever and honest, but vs Shopify photography-led cards it reads
as placeholder art, especially gallery tiles with captions over abstract
shapes; (2) premium badge still amber "inferred" tone — premium ≠ warning;
(3) no detail/demo page, no hover lift on cards; (4) served HTML 527KB
(all 8 full previews server-rendered) — performance is a design quality;
lazy/thumbnail rendering needed.

### Builder + published site — 5 / 5
Builder start improved (numbered steps, selected ring, live preview).
Editor unchanged in structure: Preview → Suggestion cards → Refine →
Basics → Publish as stacked panels, no sticky preview, no device toggle,
no sticky publish bar, full reload per action — on mobile this is scroll
ping-pong on the product's core screen. Published site: 6 layout variants
(classic/editorial/collection/menu/bold/grid) + per-trade CSS motifs is
real template design work, BUT root layout still wraps it in Louis
header/footer + `max-w-7xl` column + "Published with Louis Agent" — a salon
cannot proudly share a site wearing our chrome. Doc 42 RC7 unsolved.

### Dashboard — 6.5
Fixed: 248px sidebar panel with initials avatar, Active/Renew/Upgrade·₹
badges, stat strip, service cards differentiated (active vs muted),
checklist, dashed empty state for orders. Below gate: marketing header/
footer still frame the "app"; KPI numbers in Fraunces (`font-display
text-[28px]`) not Inter tabular; duplicate nav targets (Website active →
`/dashboard/builder` AND "Website builder" item — both highlight); mobile
nav is still a `<details>` grey box, no bottom bar; no skeletons.

### Admin — 6
Fixed: topbar panel + icon nav with active state, KPI strip, recharts
activity tabs, TanStack sortable clients table, tabular-nums discipline.
Below gate: no count badges on nav (open leads/tickets invisible), no
faceted filters/bulk actions (doc 45 patterns unadopted), KPI serif
numbers, no deltas/sparklines, density still marketing-grade (py-4/px-5
panels), charts alternate teal/brass bars with no semantic meaning.

### Auth + checkout — 6.5
Fixed: split dark brand panel on login/signup/forgot/reset, sticky order
summary, segmented billing control, honest notices. Below gate: no
show-password, errors are banner-only (no inline/`aria-describedby` —
census: 2 aria-describedby in whole app, both elsewhere), checkout has no
step indicator or payment/trust marks, submit buttons are `rounded-md`
flat (see system split below) while link CTAs are pills — the primary
action looks *less* designed than secondary links.

### Chrome + mobile — 5.5
Fixed: "L" logo mark, sticky blurred header, dark multi-section footer,
hamburger with active state, 44px targets. Below gate: (1) desktop nav =
10 undifferentiated links, no grouping/dropdown, **no active state**
(mobile has it, desktop doesn't); (2) footer grid declares
`md:grid-cols-[2fr_1fr_1fr]` but renders 2 children — 15 links in one
column, third column empty (visible bug); (3) **no favicon, no OG image,
no public/ assets** — browser tab/share link still default; (4) header
crowded on mobile (logo + hamburger + Log in + Get started); (5) no
safe-area/bottom-bar app pattern.

### Design-system consistency — 6
System finally applied (census in verdict). Inconsistencies that keep it
from 8: radius census rounded-full ×59 vs rounded-md ×27 vs rounded-xl ×26
— `SubmitButton`, `CopyButton`, `MobileNav`, `DashboardNav`, `PreviewToggle`
all hand-roll rounded-md while `buttonVariants` is pill; badge tones still
named after retired product (`verified/inferred/unknown`) and premium uses
amber; duplicate token `--color-teal-deep` = accent still present; hex
leaks (`bg-[#f6ecd4]`, `text-[#9fb0a4]`, `#9fc4b4`…) not tokenised;
`text-sm` ×206 vs `text-base` ×15 — body still small-grey dominant;
Fraunces ×63 including prices/KPIs; eyebrow ×42 — rationing failed, it is
wallpaper again, just systematised. No Select/Switch/Tooltip/Skeleton/
EmptyState/Stat primitives (doc 45 "Next" list untouched).

### AI-slop check — 8 ✓ (only pass)
Clean: no purple/violet gradients (only texture-dots radial + template
stripe patterns), no glass/orbs/glow, no emoji UI, no fake testimonials/
logos/stats, no unlock/supercharge copy, honest sample labelling in code.
Borderline: CSS-art blobs/arches in template gallery tiles are one step
from abstract-blob placeholder slop — acceptable as labelled sample art,
not acceptable as a permanent substitute for photography. Backdrop-blur
header is standard, not glassmorphism theatre.

### Library integration — 5
Picks match doc 44 (≥8/10). Integration quality does not:
- **@base-ui/react:** Dialog (palette), Accordion (FAQ, animated + icon),
  Tabs (admin charts) — correct, restyled to tokens. But only 3 primitives;
  no Select/Switch/Tooltip/Dialog-confirm anywhere else.
- **sonner:** Toaster mounted + token-styled, but **exactly one toast call
  in the app** (copy-to-clipboard). Save/publish/checkout/domain still
  redirect+Notice. Installed ≠ integrated.
- **@tanstack/react-table v9:** one sortable clients table; CRM (biggest
  admin screen) doesn't use it. Correct API usage, narrow footprint.
- **recharts:** admin charts fine — but shipped to every visitor via
  root-layout import of `library-bits` (521KB chunk on homepage, verified).
  Doc 44 said "lazy-load admin only"; opposite happened.
- **fuse.js:** command palette over 17 static nav items — a filter would do;
  palette itself is undiscoverable (no visible ⌘K hint in header) and lists
  admin routes to anonymous visitors.
- **RHF + zod:** contact form only, with inline errors — good pattern,
  applied to 1 of ~15 forms; auth/checkout/builder have none. Contact form
  also duplicates `inputCls` locally instead of importing it.
- **motion:** still installed, `Reveal` still imported nowhere. Dead
  dependency carried through two audits.

## 3. Devil's Advocate — objections, answers, residual risk

1. **"6.1 is harsh; it looks premium now."** Answer: premium *palette* was
   already 7 in doc 42; execution gaps (imagery, shell, states) are
   measurable absences, not taste. Scoring 8 would repeat the inflation
   the user banned. Residual: screenshot QA could move ±0.5; gate verdict
   unchanged.
2. **"CSS art is our imagery strategy — photography is fake for samples."**
   Answer: honest concern, wrong conclusion. Licensed/generated sample
   photography labelled "sample" is the Shopify/Framer standard and doc 42
   §5.4 recommended it; abstract arches don't sell a salon website.
   Residual: owner must approve source/labelling — decision, not code.
3. **"Libraries are integrated — palette, charts, table, toasts exist."**
   Answer: existence ≠ integration. One toast, one table, RHF on one form,
   and recharts taxing every marketing visitor is integration debt with a
   performance bill. Residual: prod bundle smaller than dev; module-graph
   defect remains regardless.
4. **"Published site in our chrome is branding."** Answer: it's the
   customer's website; Louis header/footer + column cap is doc 42 RC7 and
   undermines template sales ("my site will look like that, inside
   theirs?"). A small "Published with" line suffices. Residual: route-group
   refactor touches layout — do it as one slice with smoke tests.
5. **"Admin doesn't need 8/10 design."** Answer: user gate says every area;
   admin gap is density/operator speed (counts, facets, bulk), not beauty.
   Residual: if owner explicitly exempts admin, score stands but gate
   waived by owner, not by checker.
6. **"Why not just ship and iterate?"** Answer: shipping is owner's call;
   checker's call is the score. Below-8 areas are named with fixes (§4) so
   iteration is directed, not generic. Residual: real customers still gated
   on payment/DB truth (docs 41/43), design aside.

## 4. Concrete fixes to reach 8 (per below-gate area, in leverage order)

**Slice A — Shell + assets (unblocks home/dashboard/admin/published):**
route-group layouts (marketing wide / app shell without marketing footer /
bare published site); favicon + OG image + logo mark file; footer 3-column
fix + contact/legal row; desktop nav grouping (≤6 items + Services
dropdown) with active state; ⌘K hint or remove palette from marketing.

**Slice B — Imagery:** per-category sample photography (licensed/generated,
labelled sample) in template previews + home strip; unique sample business
per home card; dashboard-visual upgrade on home hero; service-page proof
visuals ×5 (chat mock, report mock, AI-answer mock from honest shapes).

**Slice C — System discipline:** one radius grammar (kill rounded-md
hand-rolls; SubmitButton uses buttonVariants); badge tones renamed
(active/premium/pending/expired) with brass premium; delete duplicate
token, tokenise warn/error/hex leaks; prices/KPIs to Inter tabular;
eyebrow rationing (≤1/screen); add Skeleton/EmptyState/Stat/Select/Switch
primitives in cva style; `loading.tsx` for dashboard/admin/builder.

**Slice D — Builder/editor + templates perf:** sticky preview + publish
bar, device toggle in editor, suggestion chips; template cards thumbnail/
lazy render (527KB → target <150KB HTML), hover lift, demo/detail view.

**Slice E — Library packaging:** split `library-bits` per feature;
dynamic-import AdminCharts/ClientsTable admin-only; sonner on
save/publish/checkout/domain (+ undo where destructive); RHF inline errors
on auth/checkout/builder forms; remove `motion` or use Reveal — decide;
palette excludes admin routes for non-admins.

**Slice F — Admin/dashboard density:** nav count badges, CRM facets +
bulk + TanStack table, KPI deltas, Inter tabular KPIs, dashboard mobile
bottom bar, duplicate nav target fix, GEO icon fix (home+dashboard).

Estimated landing if A–F done with screenshot QA: home/templates/dashboard
~8, admin/auth/checkout ~8, service/published ~7.5–8 (photography depth is
the long pole vs Framer/Shopify).

## 5. Honesty / limits

- No screenshots/live browser: layout/overflow/font-loading pixel issues
  unverified; scores are code+served-HTML judgement vs named benchmarks,
  ±0.5 auditor variance. Root-cause facts (zero imagery, one chrome, zero
  loading states, recharts on homepage, footer grid bug, duplicate sample)
  are verified, not judgement.
- Bundle KB from local server (likely dev build) — re-measure on prod
  build before quoting externally; inclusion defect is build-independent.
- Benchmark looks per docs 16/23/24/31/45, not re-inspected tonight.
- Guardian note: nothing here asks design to outrun product truth — sample
  imagery must stay labelled sample; no fake proof to reach 8.

**Checker verdict: FAIL vs 8/10 gate (overall ≈6.1, up from 4.4).**
Direction is right and system layer landed; acceptance requires slices
A–E minimum, F for admin/dashboard. Re-check with screenshots after.
