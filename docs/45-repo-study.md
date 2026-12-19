# 45 — Repo Study: Frontend Design + Admin Panel (evidence for the overhaul)

**Date:** 19 Dec 2026 (night). **Scope:** study only, no code changed by this doc.
**User order being answered:** "frontend design + admin panel improvement repos
exist for everything; deeply study/audit repos with teams, every department;
overhaul must show repo study evidence."
**Method:** (1) read our code as it stands tonight — including the uncommitted
overhaul working tree — plus docs 42 (design audit, 4.4/10), 44 (resource
research, ≥8/10 pass line), 17 and 32 (earlier GitHub vetting); (2) screened
15 candidate repos live via web search/fetch on 19 Dec 2026 for licence +
recent activity; (3) mapped every surviving pattern to a named Louis Agent
screen and marked it **Adopted already** (present in the working tree,
verified by grep census), **Next** (not yet present), or **Reject / pattern
only**. Licence/activity figures are search-index snapshots dated Dec 2026,
not a fresh GitHub API pull — anything not confirmed by ≥2 sources or with
conflicting sources is marked **UNVERIFIED**.
**Hard rule (all departments):** patterns only. No copied branding, no copied
code beyond MIT/Apache copy-in components restyled to our own tokens
(paper/ink/teal/brass, Fraunces+Inter), and nothing AGPL enters this codebase.

---

## 0. Where we actually stand tonight (so "adopted" is evidence, not claim)

Doc 42 audited the *committed* code: dead design system (0 usages), one
skeleton, no imagery, no motion, marketing chrome around admin. The
**uncommitted working tree** has already moved, using doc 44's ≥8/10 picks.
Grep census across `src/**/*.tsx`, 19 Dec 2026:

| Signal | Doc 42 (committed) | Working tree tonight |
|---|---|---|
| `.display-xl/.display-lg` | 0 | 6 / 12 usages |
| `.panel` / `.panel-hover` | 0 / 0 | 69 / 6 |
| `.band-ink` / `.texture-dots` / `.browser-frame` | 0 | 10 / 3 / 6 |
| `.rise` entrance | 0 | 67 |
| `.eyebrow` / `.lede` | hand-rolled inline | 42 / 12 (system classes) |
| `tabular-nums` | 1 | 53 |
| Container | `max-w-6xl` everywhere | `max-w-7xl` root; dashboard 248px sidebar panel; admin topbar panel + icon nav |
| Libraries wired | motion installed, unused | `@base-ui/react` (Dialog/Tabs/Accordion), `sonner` toasts, `@tanstack/react-table` v9, `recharts`, `fuse.js` command palette, `react-hook-form`+zod (contact) |
| Imagery | none | **still none** — 0 `next/image`, 0 `<img>`, no `public/` |
| Loading states | none | **still none** — 0 `loading.tsx`, 0 Skeleton |
| `Reveal` (motion) | imported nowhere | still imported nowhere (CSS `.rise` does the job) |

So the overhaul is real but partial: the *system* layer landed; imagery,
loading/empty-state design, and admin density are the open gaps. The repo
study below is organised to close exactly those, department by department.

**Our screens referenced in mappings:** marketing `/`, `/plans`,
`/templates`, service pages (`/builder /whatsapp /social-media /ads /geo`),
`/how-it-works /faq /contact /trust`, auth `/login /signup /forgot /reset`,
`/checkout` (+pay), client `/dashboard`, `/dashboard/service/[slug]`,
`/dashboard/domain`, `/dashboard/builder`, `/dashboard/builder/[siteId]`,
`/dashboard/orders`, `/dashboard/support`, published `/site/[subdomain]`,
admin `/admin`, `/admin/crm` (leads/orders/delivery, 282 lines — our biggest
admin screen), `/admin/catalog`, `/admin/users`, `/admin/support`,
`/admin/audit`.

---

## 1. Department: Design System (primitives, tokens, components)

Benchmark: shadcn/ui copy-in model on Base UI primitives (doc 44 pick, 8/10).
We are **equal** on primitive choice, **behind** on component breadth
(no Select/Switch/Tooltip/Skeleton/EmptyState/Stat primitives yet — doc 42).

| Repo | Licence | Activity (Dec 2026 snapshot) | Pattern worth adopting | Maps to our screens | Status |
|---|---|---|---|---|---|
| [shadcn-ui/ui](https://github.com/shadcn-ui/ui) | MIT | ~131k stars; last push 16–18 Dec 2026; CLI 4.24.1 (4 Dec 2026); default primitive flipped to Base UI Jul 2026 (doc 44) | **Copy-in, own-the-code components + registry/blocks model**: take a component's *structure*, restyle to own tokens, delete what we don't use. Also its `dashboard-01` block pattern: sidebar + KPI cards + data table on one page. | Whole app: `src/components/ui.tsx` (Button/Badge/Card/Table today) grows Select, Switch, Tooltip, Skeleton, EmptyState, Stat in the same cva style; dashboard-01 pattern → `/admin` overview layout | **Adopted already** in spirit (cva Button/Badge, own tokens, Base UI underneath); **Next:** the six missing primitives, one at a time, restyled — never stock shadcn grey |
| [mui/base-ui](https://github.com/mui/base-ui) | MIT | ~11.7k stars; updated 17–18 Dec 2026; v1 stable since Dec 2025; 130 commits/30d per one index | **Unstyled accessible primitives with part-based composition** (Root/Trigger/Popup/…): behaviour + a11y from the library, every pixel ours. Combobox/Autocomplete/NumberField exist here and not in Radix. | FAQ accordion (`/faq`), template filter tabs (`/templates`), confirm dialogs (admin status changes, builder publish), future plan/price NumberField (`/admin/catalog`) | **Adopted already** — `@base-ui/react` wired in `library-bits.tsx` (Accordion/Tabs/Dialog). **Next:** Combobox for CRM assignee/status pickers; NumberField for catalog prices |
| [radix-ui/primitives](https://github.com/radix-ui/primitives) | MIT (© WorkOS) | ~19.8k stars; last commit 16 Dec 2026; release 1.9.0 mid-Dec 2026 (one source; exact version UNVERIFIED) | Same headless pattern, older and battle-tested; the reference for focus-trap/keyboard behaviour quality. | Fallback only, if a Base UI primitive proves immature (e.g. a specific Dialog edge case) | **Reject as second layer** (doc 44: no second primitive layer). Pattern reference only; do not install alongside Base UI |

**Department verdict:** our stack choice is the current best-practice one and
already landed. The gap is breadth + discipline: every new primitive must
ship with our tokens, a focus-visible state, and a reduced-motion path, or
it recreates doc 42's "two systems, weaker one wins."

---

## 2. Department: Landing / Marketing (home, plans, templates, service pages)

Benchmarks: Framer/Squarespace/Shopify output-led marketing (docs 16/23/31);
repo-side, the honest finding is that the famous starters are **archived or
stale** — their value is pattern archaeology, not a base to fork.

| Repo | Licence | Activity | Pattern worth adopting | Maps to our screens | Status |
|---|---|---|---|---|---|
| [shadcn-ui/taxonomy](https://github.com/shadcn-ui/taxonomy) | MIT | **Officially archived** per its own README; ~19.3k stars; last push Apr 2026; Next.js 13-era, "not recommended for production" | Marketing↔app separation in one repo: public pages, auth, dashboard, billing settings as distinct route groups with distinct chrome; pricing page wired to real checkout state | Our root layout still wraps dashboard/admin/published-site in marketing header/footer (doc 42 RC7, partly eased by panels, not solved). Pattern → route-group layouts: `(marketing)`, `(app)`, bare `/site/[subdomain]` | **Next** (architecture slice). **Reject** as code base — archived, deprecated APIs |
| [vercel/commerce](https://github.com/vercel/commerce) → successor [vercel/shop](https://github.com/vercel/shop) | MIT / MIT | commerce: **archived, deprecated** (README redirects to vercel/shop). shop: created Mar 2026, Next.js 16 + React 19 + Tailwind 4 + shadcn/ui; recent-activity depth UNVERIFIED beyond Dec 2026 crawl | **Image-first catalogue grid**: product card = photography + name + price/meta row + hover state; filter/search that feels instant; cart/checkout summary as a designed panel | `/templates` (today: text-box previews, no photography — doc 42's "wireframe of a shop window"); `/checkout` summary panel; home template strip | **Next** — the single highest-leverage marketing pattern. Blocked on imagery decision (licensed stock vs generated, labelled sample), not on code. **Reject** forking commerce (archived) |
| [nextjs/saas-starter](https://github.com/nextjs/saas-starter) | MIT | ~16k stars but **stale**: last commit 11 Dec 2025 (a security fix), pins Next.js 15.6 canary; not archived | Smallest complete SaaS loop: landing → pricing → checkout → dashboard → subscription management, with activity log and Owner/Member roles. Readable end-to-end in an afternoon | `/plans` → `/checkout` → `/dashboard` loop (ours exists; compare subscription-management UX and activity-log pattern for `/dashboard/orders` + admin audit) | **Pattern only. Reject** as base (stale, canary pin, Stripe/Drizzle assumptions ≠ Razorpay/Prisma) |
| [magicuidesign/magicui](https://github.com/magicuidesign/magicui) | MIT (free set; Pro templates paid — do not touch) | ~24.3k stars; last push 15 Dec 2026; no releases/tags | Selective restraint patterns only: blur-fade entrance, marquee, number ticker — i.e. *timing/easing references* for hero entrance | Home hero entrance (`.rise` already does this), template strip marquee if ever needed | **Mostly reject.** This is the AI-slop shelf (glowing orbs, gradient text, animated beams — doc 16/42 anti-patterns). Our `.rise` + `band-ink` + `texture-dots` already cover the legitimate 10%. No install |

**Department verdict:** marketing does not need a new repo; it needs (a)
route-group chrome separation (taxonomy pattern), (b) photography-led
template cards (commerce/shop pattern), (c) varied section rhythm — already
started (`.band-ink` ×10, display scale live). Imagery remains the #1 gap:
zero images is still true tonight.

---

## 3. Department: Dashboard / Admin (shell, tables, charts, density)

Benchmark: Linear/Stripe dashboard grammar (doc 16) — density, tabular
numbers, one accent, hairlines. Repo-side this is the richest department,
and also where licence/activity traps concentrate.

| Repo | Licence | Activity | Pattern worth adopting | Maps to our screens | Status |
|---|---|---|---|---|---|
| [satnaing/shadcn-admin](https://github.com/satnaing/shadcn-admin) | MIT | ~17.4k stars; **activity sources conflict**: doc 44 + two Dec-2026 comparisons say last commit 11 Jun 2026; newer indexes say last push 4 Dec 2026 — treat as **UNVERIFIED, slow cadence**. Vite + TanStack Router, **not Next.js**; README: "not a starter project", components modified (CLI updates merge by hand) | Admin shell grammar: collapsible sidebar with grouped nav + badges, command-menu global search, dense data-table pages (Tasks page: faceted filters, row selection, bulk actions), settings/profile page structure | `/admin` shell (ours: topbar panel + horizontal icon nav — works, but no sidebar grouping/badges/counts); `/admin/crm` table density + bulk actions; command palette already ours via fuse.js | **Partially adopted** (command palette, icon nav with active state, tabular-nums ×53). **Next:** sidebar-or-grouped nav with count badges (open leads, pending orders), faceted status filters on CRM. **Reject** forking (Vite, modified components, mock data) |
| [Kiranism/next-shadcn-dashboard-starter](https://github.com/Kiranism/next-shadcn-dashboard-starter) | MIT | ~7.4k stars; last push 8 Dec 2026; Next.js 16 + React 19 + Tailwind 4 + **Base UI** flavour of shadcn — closest stack match to ours; Clerk auth, mock data | Proof that our exact stack (Next 16/Base UI/Tailwind 4) carries a full admin: kanban board, chat UI, TanStack tables, plan-gated billing pages, cleanup script pattern | Kanban pattern → `/admin/crm` lead pipeline view (list today); chat pattern → `/admin/support` + `/dashboard/support` thread design; billing-page pattern → `/dashboard/orders` | **Next** (kanban + support-thread patterns). **Reject** Clerk/mock-data layers; patterns only |
| [sadmann7/tablecn](https://github.com/sadmann7/tablecn) | MIT | ~6.4k stars; last push 16 Dec 2026; Next.js + TanStack Table + Drizzle/Postgres reference app | **Server-driven data table done properly**: server pagination/sorting/filtering, filters generated from column definitions, Notion-style filter builder, selected-row action bar | `/admin/crm` (leads/orders/clients — server pagination exists via `AdminPagination`, but filters are search-box only), `/admin/users`, `/admin/audit` | **Partially adopted** (`@tanstack/react-table` v9 wired for clients table; server search+pagination in `admin-controls.tsx`). **Next:** column-def-driven status facets + row-selection action bar on CRM. Adapt data layer to Prisma; do not import Drizzle patterns |
| [tremorlabs/tremor](https://github.com/tremorlabs/tremor) | Apache-2.0 (components); blocks MIT | **Stale**: last push 10 Oct 2025; npm `@tremor/react` 3.18.7 (Jan 2025) peers **React 18 only** — fails our React 19.3 (doc 44). Acquired by Vercel Jan 2025; no release plan stated | KPI card grammar: label, big tabular number, delta vs previous period, sparkline, status colour used sparingly; bar-list ranking pattern | `/admin` overview KPI cards (ours: same Card, serif numbers per doc 42 — check tonight's tree), plan-mix ranking | **Reject install** (doc 44, confirmed). **Adopted already** via substitute: `recharts` `AdminCharts` in `library-bits.tsx`. **Next:** delta-vs-last-period + sparkline in KPI cards, built on recharts, tabular Inter (not Fraunces) for numbers |
| [refinedev/refine](https://github.com/refinedev/refine) | MIT (core; vendor now fronts a paid AI builder — core is "Refine Core") | ~36k stars; **slowing**: latest core release 5.0.12 on 2 Apr 2026, last push 10 Sep 2026; v5 = React 19 + TanStack Query 5 | Headless CRUD architecture: data-provider abstraction, resource = list/show/create/edit with consistent hooks, auth/access-control provider separation, audit-log hooks | Conceptual check for `/admin/catalog` + `/admin/users` CRUD consistency; access-control pattern already ours via `requireAdmin()` | **Pattern only. Reject install** — a meta-framework on top of Next server actions/Prisma would be a rewrite for boilerplate we don't have. Revisit only if admin CRUD screens multiply beyond ~10 |
| [marmelab/react-admin](https://github.com/marmelab/react-admin) | MIT (Enterprise Edition paid, separate) | ~27k stars; **very active**: last commit 17 Dec 2026, release v5.15.9 on 15 Dec 2026, 434 releases | The mature admin UX checklist: list filters + saved queries, bulk actions with undo, optimistic updates, reference fields (pick a related record inline), form validation tied to fields, empty states with actions | `/admin/crm` bulk status change + undo toast (sonner is wired); `/admin/catalog` inline reference/validation; empty states everywhere (doc 42: grey sentences today) | **Pattern only. Reject install** — Material UI + SPA data-provider model fights our server-component/Prisma architecture and visual language. Steal the checklist, not the framework |

**Department verdict:** we already own the right table/chart/palette
libraries. Admin's remaining gap is *density and operator speed*: grouped
nav with counts, faceted filters, bulk actions with undo, KPI deltas,
designed empty/loading states. Every one of those is a pattern above, none
needs a new framework.

---

## 4. Department: CRM patterns (leads → orders → delivery)

Our CRM today (`/admin/crm`): searchable, paginated tables for leads
(status/assign form per row), orders, clients; empty state is a dashed box
with a sentence. It is a register, not yet a pipeline.

| Repo | Licence | Activity | Pattern worth adopting | Maps to our screens | Status |
|---|---|---|---|---|---|
| [twentyhq/twenty](https://github.com/twentyhq/twenty) | **AGPL-3.0 + commercial licence on enterprise-marked files** | ~62k stars; last commit 18 Dec 2026; release twenty/v2.73.0 on 16 Dec 2026; weekly releases | Modern CRM grammar: records with linked relations (person↔company↔deal), table/board/calendar views of the *same* data, saved views, inline editing, activity timeline per record | `/admin/crm`: lead → client → orders linkage view; board view by lead status; per-lead activity timeline (inquiry, status changes, order, invoice) | **Pattern only — licence wall.** AGPL network copyleft + enterprise files: **no code, no components, no copied UI text** may enter Louis Agent. Concepts (views, timeline, relations) are free to reimplement in our own design |
| [marmelab/atomic-crm](https://github.com/marmelab/atomic-crm) | MIT | ~1.4–1.5k stars; release v1.6.0 Sep 2026 (i18n, bulk tagging, CSV import, mobile improvements); React + shadcn/ui + Supabase | Small-team CRM scope discipline: contacts, deals kanban, tasks, notes, tags, CSV import — and nothing else. Mobile-usable CRM screens. Bulk tagging pattern | `/admin/crm` scope ceiling (resist Twenty-scale custom objects); lead tags (e.g. "salon", "Jaipur", "hot"); CSV import for lead lists; tasks already exist in our CRM actions — surface them as a task list, not row forms | **Next** (tags, CSV import, task list, kanban). **Reject** Supabase/shadcn-admin-kit layers; MIT means patterns *and* component structure may be adapted with notice kept, restyled to our tokens |

**Department verdict:** Atomic CRM (MIT, right-sized) is the pattern source;
Twenty is the ambition ceiling and a licence no-go. Our next CRM slice:
board view by status + tags + activity timeline + bulk actions with undo.
That is a design/UX slice on existing data — no new backend model beyond
tags/timeline events (check existing audit log first; it may already hold
the timeline).

---

## 5. Cross-department audit: traps found (Devil's Advocate + Guardian)

- **Archived/stale famous names:** taxonomy (archived), vercel/commerce
  (archived → vercel/shop), nextjs/saas-starter (stale Dec 2025, canary
  pin), tremor (stale Oct 2025, React 18 peer), refine (release cadence
  slowed after Apr 2026). "Repos exist for everything" is true; roughly
  half the famous ones are museums. Forking any of them imports their
  decay.
- **Licence walls:** Twenty AGPL+enterprise (pattern only); react-admin /
  refine / Magic UI paid tiers sit beside MIT cores — only the MIT core is
  ever in scope, and we install none of them anyway.
- **Stack mismatch is the silent cost:** shadcn-admin (Vite), react-admin
  (MUI SPA), atomic-crm (Supabase), tablecn (Drizzle) — every pattern must
  be re-expressed in Next 16 server components + Prisma + Base UI + our
  tokens. Budget for translation, not copy-paste.
- **AI-slop import risk:** Magic UI / landing-component shelves optimise
  for the exact look doc 42/16 ban (orbs, gradients, beams, fake logos).
  Guardian rule: any marketing pattern must pass "would Framer/Squarespace
  ship this for a Jaipur salon owner?" before it enters.
- **Second-layer risk:** Radix + Base UI, or refine/react-admin over our
  server actions, would recreate doc 42 RC1 (two systems, weaker wins).
  One primitive layer, one table library, one toast system — already true,
  keep it true.
- **Unverified items:** shadcn-admin true last-commit date (Jun vs Dec
  2026 sources conflict); vercel/shop activity depth; radix-ui exact latest
  version; all star counts drift daily. None of these change a decision
  above; re-verify at install time per doc 44 spike rule.

---

## 6. Adoption roadmap (ordered, each slice independently shippable)

1. **Imagery + template cards** (commerce/shop pattern) — `/templates`,
   home strip, `/site/[subdomain]`. Needs the imagery-source decision
   first. Biggest perceived-quality jump (doc 42 RC5).
2. **Route-group chrome separation** (taxonomy pattern) — marketing /
   app / published-site layouts; kills RC7 properly.
3. **Missing primitives** (shadcn copy-in on Base UI) — Skeleton +
   `loading.tsx`, EmptyState with action, Stat/KPI with delta, Select,
   Switch, Tooltip. Closes doc 42 states gap.
4. **Admin density** (shadcn-admin + tablecn patterns) — grouped nav with
   count badges, CRM status facets, row-selection bulk actions with undo
   toast, KPI deltas/sparklines on recharts.
5. **CRM pipeline** (atomic-crm patterns, Twenty concepts only) — board
   view by lead status, tags, per-lead activity timeline, CSV import.
6. **Support thread design** (Kiranism chat pattern) — `/admin/support`,
   `/dashboard/support` as conversations, not stacked cards.

Explicitly **not** doing: installing refine, react-admin, Tremor, Radix,
Magic UI; forking taxonomy/commerce/saas-starter/shadcn-admin; any Twenty
code. Each rejection has a licence, activity, or architecture reason above.

---

## 7. Scorecard (benchmark gate)

Benchmark: best-in-class repo pattern per department, screened above.

| Department | Us vs benchmark | Score /10 | Gap-closer |
|---|---|---|---|
| Design system | Equal on primitives/tokens; behind on breadth | 7 | Slice 3 primitives |
| Landing/marketing | Behind — system landed, imagery absent | 5.5 | Slices 1–2 |
| Dashboard/admin | Behind on density; equal on libraries | 6 | Slice 4 |
| CRM | Behind — register, not pipeline | 5 | Slice 5 |
| Licence/activity hygiene | Ahead — every pick screened, traps named | 9 | Keep spike rule |

**Overall repo-study position: 6.5/10** — the foundation choices match the
best current repos (Base UI + copy-in components + TanStack Table +
recharts + sonner); the remaining distance is imagery, chrome separation,
and admin/CRM density, all pattern-solved above with no new framework and
no licence risk. Doc 42's 4.4/10 design score should be re-measured after
slices 1–3 land; this doc does not re-score the live site.
