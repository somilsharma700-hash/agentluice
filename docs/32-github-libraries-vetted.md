# 32 — GitHub Skills / Libraries: Vetted Install List (Workstream 4)

**Product:** Louis Agent Phase 1 (PDF scope: marketing site, plans/checkout,
template builder + preview, domain setup, client dashboard, admin/team CRM
with leads/orders/invoices, support)
**Date checked:** 18 December 2026
**Scope:** Research only. **Nothing was installed.** Every adoption below
still needs the spike in §11 and one batched approval.

## 0. Ground truth — current stack (read from `package.json`, 18 Dec 2026)

- Next.js 16.5.3, React 19.3.1, TypeScript ^5.7, Tailwind CSS ^4.3.5
  (`@tailwindcss/postcss`), Prisma 7.10.1 + better-sqlite3 (SQLite preview),
  Vercel hosting.
- Already installed and to keep: `clsx` ^2.1.1, `tailwind-merge` ^3.7.3,
  `class-variance-authority` ^0.7.1, `motion` ^15.0.3, `lucide-react`
  ^1.94.0, `zod` ^4.6.7, `bcryptjs` 3.0.3.
- Not installed: any primitive/UI kit, table, form, chart, editor, upload,
  PDF, DNS, payment or AI SDK library. Forms today are native
  `<form action={serverAction}>` + FormData; tables are hand-rolled markup
  (`src/components/ui.tsx`); checkout/domain/AI are labelled simulations
  (doc 29). This doc extends doc 17 (which covered the earlier
  consultant/brief direction) to the PDF-scope screens.
- Screens referenced below: `/plans`, `/checkout`, `/templates`,
  `/dashboard`, `/dashboard/builder`, `/dashboard/builder/[siteId]`,
  `/dashboard/domain`, `/dashboard/orders`, `/dashboard/support`,
  `/admin/crm`, `/admin/catalog`, `/admin/*` (users, audit, config, support),
  `/site/[subdomain]`, auth (`/login`, `/signup`, `/forgot`, `/reset`).

**Honesty rules:** stars/release figures are quoted only where a dated
source gave them (mostly Dec 2026 crawls) and rounded; stars measure
attention, not fit. Licence is as reported by GitHub/npm in those sources —
read the actual `LICENSE` file at adoption, especially split licences.
**UNVERIFIED** = not established by sources read. React 19.3 / Next 16.5 /
Tailwind 4.3 compatibility is UNVERIFIED for every candidate unless a
source explicitly states a React peer range; the spike (§11) settles it.

## 1. Final recommended install list (priority order)

Install in this order, one batch per row-group, spike each (§11). Stop at
the row where the need stops — rows 7+ are gated on a product event
(real payments, live AI key, real uploads), not on enthusiasm.

| # | Package(s) | Why first / gate |
|---|---|---|
| 1 | `@base-ui/react` **or** per-component `@radix-ui/react-*` (pick ONE in spike; default Base UI, §2) + copy-in shadcn-style components restyled to our tokens | Dialog/Select/Popover/Tabs behaviour for checkout, builder, admin — accessibility we must not hand-roll |
| 2 | `sonner` | Toasts for save/publish/checkout feedback (replaces notice-only redirects where JS is present; keep redirects as no-JS fallback) |
| 3 | `@tanstack/react-table` (v9 — new API, §3) | Admin CRM/catalog/audit/orders tables: sort/filter/paginate with our markup |
| 4 | `react-hook-form` + `@hookform/resolvers` (zod already installed) — **or** Conform, not both (§4) | Builder edit form, checkout, admin catalog editing; server-side Zod re-validation stays mandatory |
| 5 | `tldts` (+ Node built-in `node:dns/promises`, no install) | Real domain parsing + DNS check on `/dashboard/domain` |
| 6 | `@react-pdf/renderer` | Server-generated invoice PDF from `/dashboard/orders` + admin CRM (keep print-CSS fallback) |
| 7 | `react-dropzone`; `sharp` as a *direct* dep only if we process uploads server-side | Logo/gallery upload in builder — gated on upload storage decision (Vercel Blob/S3 UNVERIFIED, not in scope here) |
| 8 | `razorpay` (server-only) | Real checkout — gated on Razorpay KYC; until then simulated checkout stays labelled |
| 9 | `ai` (Vercel AI SDK) + one provider package | Live AI draft generation — gated on a real API key + cost caps; template-copy simulation stays labelled until then |
| 10 | `promptfoo` (**devDependency / CI only**, never in prod bundle) | Eval gate for builder prompt suggestions before prompt/model changes ship |
| 11 | `recharts` — only when admin shows real trend data | Admin revenue/orders/AI-cost trends; exact-number tables first |
| 12 | `@puckeditor/core` — only if builder scope grows to drag-and-drop section editing | Spike-only candidate (§6); current suggestion-card builder does not need it |

Explicitly **not** on the list: Tremor, AG Grid, Formik, GrapesJS, Craft.js,
Sandpack, Uppy (yet), browser-image-compression, pdf-lib, jsPDF (fallback
only), Cloudflare SDK, domain-sdk, DeepEval, Ragas, Langfuse, cmdk (yet),
any second icon set, any dashboard starter/template fork. Reasons in §2–§9.

## 2. UI components (Radix / shadcn pattern)

| Candidate (GitHub repo) | Licence | Maintenance (dated source) | Phase 1 screen / use | Risk → verdict |
|---|---|---|---|---|
| [shadcn-ui/ui](https://github.com/shadcn-ui/ui) — copy-in components, not a package | MIT | ~131k stars; CLI release `shadcn@4.24.1` 4 Dec 2026; last push ~16–17 Dec 2026 (GitHub fetch + Dec 2026 sources) | Component *source* for Dialog, Select, Tabs, Sidebar, Table shell, Form wiring across dashboard/admin/checkout; restyle to paper/ink tokens before merge | Default shadcn look = recognisable AI-slop tell. Copy selectively, delete unused variants, check each component's primitive import (Base UI vs Radix vs React Aria) so we don't inherit two layers. **Adopt pattern** |
| mui/base-ui (`@base-ui/react`) | MIT | ~11.6–11.7k stars; v1.9.0 9 Oct 2026; 459 commits/90 days to 7 Dec 2026 vs Radix 77 (uibrik, checked 7 Dec 2026: https://uibrik.com/blog/base-ui-vs-radix-shadcn-2026); shadcn `init` defaults to Base UI since Jul 2026 (same source) | Primitive layer under copied components: Dialog (checkout confirm), Select (plan/provider), Popover, Tabs (builder/domain steps), Switch (admin catalog active flags) | Younger than Radix (stable since Dec 2025 per Nov 2026 comparison); smaller ecosystem. **Default choice, spike vs Radix** |
| [radix-ui/primitives](https://github.com/radix-ui/primitives) (`@radix-ui/react-*` per component) | MIT (WorkOS) | ~19.8k stars; push 17 Dec 2026; unified `radix-ui` 1.8.x Oct–Dec 2026 (sources conflict on exact patch — UNVERIFIED); one Nov 2026 source notes a stable-release gap Aug 2025–Jun 2026 and single-maintainer concentration | Same screens as Base UI; historically what copied shadcn code targeted | Maintenance concentration + release-gap history; still the most deployed option. **Spike alternative — install per-component only, never the whole suite, never Radix Themes** |
| emilkowalski/sonner (`sonner`) | MIT | ~13.5k stars; release 9 Aug 2026; only 4 commits/52 weeks to 9 Dec 2026 (howably leaderboard, 9 Dec 2026) — quiet but mature/narrow | Toasts: builder saved/published, domain check result, admin catalog save, checkout outcome | Low commit cadence = judge by narrow scope, not frequency; single-author. **Adopt (small, replaceable)** |
| pacocoursey/cmdk | MIT | ~13.3k stars (doc 17); canonical owner/cadence UNVERIFIED (redirect reports) | ⌘K jump-to in admin only | Power-user furniture; not needed Phase 1. **Defer** |

Rule: **one primitive layer, one icon set (Lucide, already in), copy-in for
anything visible, install for invisible behaviour** (focus trap, keyboard
nav, ARIA). No MUI/Mantine/Ant Design — their visual language fights the
editorial design system and would need un-styling everywhere.

## 3. Tables

| Candidate | Licence | Maintenance | Use | Risk → verdict |
|---|---|---|---|---|
| [TanStack/table](https://github.com/TanStack/table) (`@tanstack/react-table`) | MIT | ~28.7k stars (GitHub, Dec 2026 crawl); v9.3.1 reported Oct 2026; React peer `>=18` reported Sep 2026 | `/admin/crm` leads/orders/invoices, `/admin/catalog`, `/admin/audit`, `/dashboard/orders`: sorting, filtering, pagination, row selection with our own markup + server-side pagination for audit/logs | **v9 changed the API** (`useTable` + opt-in `tableFeatures`, replacing v8 `useReactTable`) — do not code from v8 memory; confirm API at spike. Headless = we write all markup (good for design, more code). **Adopt** |
| ag-grid/ag-grid (Community) | MIT core; **Enterprise commercial** (from $999/dev reported Dec 2026) | ~15.7k stars; v37.0.0 9 Dec 2026; React 17–19 (aggrid.org, checked 17 Dec 2026) | Would suit a spreadsheet-like CRM grid | ~330–495 KB class bundle, generic grid look, and the features we'd eventually want (grouping, Excel export, server-side row model) are the paid tier — watermark/upsell trap. Admin is read-mostly lists, not a datagrid product. **Reject for Phase 1** |

## 4. Forms / validation

Zod 4 is already installed and is the single schema source — client
validation is UX, **server re-validation in the action is the security
boundary** (ownership + schema), whichever form lib is chosen.

| Candidate | Licence | Maintenance | Use | Risk → verdict |
|---|---|---|---|---|
| react-hook-form/react-hook-form + react-hook-form/resolvers (`@hookform/resolvers`) | MIT / MIT | RHF ~44.9k stars, v7.93.0 5 Dec 2026; resolvers ~2.3k stars, v7.0.13 9 Dec 2026 (Dec 2026 sources) | Builder edit form (many fields, inline errors), checkout, admin catalog plan/template editing; `zodResolver` reuses existing schemas | Client-state model: forms need JS; keep server-action fallback. v8 beta exists — pin v7 line. **Adopt (default)** |
| [edmundhung/conform](https://github.com/edmundhung/conform) (`@conform-to/react`, `@conform-to/zod`) | MIT | ~2.6k stars; v1.21.5 Dec 2026; active releases, single-maintainer concentration reported | Alternative if progressive enhancement (forms work without JS, FormData-first, same schema server-side) is prioritised for signup/checkout/contact | Bus-factor 1; v2 breaking changes in preparation (future-API renames in 1.20/1.21). **Credible alternative — pick RHF *or* Conform in spike, never both** |
| next-safe-action/next-safe-action | MIT | ~3.1k stars; v8.7.4 24 Nov 2026 | Typed/validated server actions with auth middleware — could replace hand-rolled action wrappers in `src/lib/*-actions.ts` | Adds an abstraction over actions that already work; value appears only when action count/middleware duplication grows. **Defer; revisit if actions multiply** |
| jaredpalmer/formik | Apache-2.0 | ~34.3k stars but last release 2.4.9 on 10 Nov 2025, no 2026 releases, ~700+ open issues (Sep–Dec 2026 sources) | — | **Flagged: effectively unmaintained ("zombie") despite stars. Reject** |

## 5. Charts

| Candidate | Licence | Maintenance | Use | Risk → verdict |
|---|---|---|---|---|
| recharts/recharts | MIT | ~27.7–27.9k stars; v3.11.x Nov 2026; React 16.8–19 peers reported 22 Nov 2026 (https://www.mebius.design/guides/free-react-chart-libraries); engine under shadcn charts | Admin only, when real data exists: orders/revenue per week, AI cost per day. One accent + ink/grey series, no gradients, tabular numbers | ~177 KB gzip class — lazy-load on admin route only; never on marketing pages, never fake hero analytics. **Adopt conditionally (priority 11)** |
| airbnb/visx | MIT | ~21.1k stars; v4.0.0 Jun 2026; React 18/19 reported | Custom sparkline/KPI marks if Recharts look can't be tamed | Low-level = we build axes/tooltips ourselves; more code for same chart. **Pattern reference only** |
| tremorlabs/tremor | Apache-2.0 (components; blocks reported separately — check per repo) | ~3.7k stars; **last push 10 Oct 2025** — quiet >1 year at check; npm line reported React 18 peer | KPI-card/bar-list *information design* reference for admin | **Flagged: stale.** Do not install `@tremor/react`; redraw KPI cards in our tokens. **Reject install** |

## 6. Editor / preview (builder)

Current builder = template choice + fixed suggestion cards + field edits +
live preview (`site-preview.tsx`, same renderer for preview and published
site). That architecture is sound; an editor library is justified only by a
scope change, not by availability.

| Candidate | Licence | Maintenance | Use | Risk → verdict |
|---|---|---|---|---|
| [puckeditor/puck](https://github.com/puckeditor/puck) (`@puckeditor/core`, renamed from `@measured/puck`) | MIT | ~13.9k stars; v0.24.3 14 Dec 2026; push 16 Dec 2026 | **Only if** builder grows drag-and-drop section reorder/edit with our own React components as blocks; page data as JSON fits Prisma | Pre-1.0 (0.24.x) — pin exact version, expect breaking changes; ~90 KB gzip class; adopting it redefines the builder data model. **Spike-only, gated on scope decision (priority 12)** |
| GrapesJS/grapesjs | BSD-3-Clause core (some sources show "Other" — read LICENSE) | ~26–27k stars; v0.23.9, push Dec 2026 | Full HTML page-builder framework | ~295 KB gzip class, non-React canvas, output is portable HTML not our components — fights template/preview architecture and design tokens. **Reject** |
| prevwong/craft.js | MIT | ~8.8k stars; **last commit 14 Feb 2025** (comparison source, Dec 2026) | React page-builder framework | **Flagged: stale ~22 months.** Reject |
| [ueberdosis/tiptap](https://github.com/ueberdosis/tiptap) | MIT core; platform/pro extensions commercial | ~39.3k stars; v3.35.2 7 Dec 2026 | Only for a true rich-text field (e.g. long "about" copy editing in builder) with a tiny extension set | ~123 KB gzip with StarterKit (Sep 2026 measure); toolbar UI is ours to build; structured fields should stay structured. **Defer until a rich-text field is specified** |
| [remarkjs/react-markdown](https://github.com/remarkjs/react-markdown) | MIT | ~16.0k stars; latest release 10.1.0 **7 Mar 2025**, push 3 Oct 2026 — slow cadence, mature/narrow | Safe rendering of AI-generated draft copy / support replies as React elements (no raw HTML) | No release in ~21 months — monitor, but narrow scope + no advisories reported; never enable `rehype-raw` on user/model content without sanitisation decision. **Adopt when AI copy renders as markdown** |
| codesandbox/sandpack | Apache-2.0 | ~6.3k stars; v2.20.0 Feb 2026 (year UNVERIFIED in source extract) | In-browser code playground | Solves code-editing, which our clients never do; external bundler dependency. **Reject** |

## 7. Image handling

| Candidate | Licence | Maintenance | Use | Risk → verdict |
|---|---|---|---|---|
| Next.js `next/image` (built in) + lovell/sharp | MIT (Next) / Apache-2.0 (sharp) | sharp ~32.9k stars; v0.35.6 28 Nov 2026; Node >=20.9 | Template thumbnails, published-site images (responsive/WebP/AVIF). Sharp is already in `node_modules` transitively via Next — add as **direct** dep only if our server code imports it (upload resize/crop) | Native binary: verify Vercel build/runtime in spike; never import sharp in client code. **Adopt built-in now; direct sharp gated on uploads** |
| react-dropzone/react-dropzone | MIT | ~11.0k stars; v20.2.3 14 Dec 2026; rapid major churn through 2026 (v15→v20 reported) | Logo/gallery upload dropzone in builder with our UI; hands us `File[]`, upload transport stays ours | Major-version churn — pin and read changelog on upgrade; it does not upload, compress, or store. **Adopt gated on upload-storage decision** |
| transloadit/uppy | MIT | ~31.1k stars; v6.4.0 15 Dec 2026 reported | Resumable/direct-to-S3 uploads, progress, image editor plugins | Large plugin surface for a logo upload; Companion server needed for remote sources. **Defer until upload size/resume is a real problem** |
| Donaldcwl/browser-image-compression | MIT | ~1.7k stars; **latest release 2.0.2 on 6 Mar 2023; last push 8 Mar 2024** | Client-side shrink before upload | **Flagged: dormant ~3 years.** Prefer server-side sharp (one pipeline, testable) or canvas resize we own. **Reject** |

Upload security note (any library): validate type/size server-side,
re-encode with sharp, strip EXIF, serve from storage domain — a dropzone
is not a security control. Storage provider choice is UNVERIFIED/out of
scope for this doc.

## 8. PDF / invoice generation

| Candidate | Licence | Maintenance | Use | Risk → verdict |
|---|---|---|---|---|
| diegomura/react-pdf (`@react-pdf/renderer` — not `react-pdf`, the viewer) | MIT | ~16.9k stars; v4.9.2 26 Nov 2026 reported; React 16.8–19 reported; ESM-only, 13 direct deps | Invoice PDF as JSX on the server: `/dashboard/orders` download + admin CRM re-issue; GST fields (GSTIN, HSN/SAC, CGST/SGST/IGST split) as data, layout in our tokens | ~458 KB gzip class — server-only import, never client bundle; font embedding for ₹/Devanagari must be tested in spike (UNVERIFIED). **Adopt (priority 6)** |
| parallax/jsPDF | MIT | ~31.3k stars; v4.2.1 17 Mar 2026; multiple advisories fixed in later versions reported (OSV via Dec 2026 source) | Fallback only: simple client-side PDF | Imperative drawing API, weaker layout than JSX; security history means pin latest + audit. **Fallback, not primary** |
| Hopding/pdf-lib | MIT | ~8.7k stars; **no release since 1.17.1, Nov 2021**; maintained fork `@cantoo/pdf-lib` reported | Merging/stamping existing PDFs (not our need) | **Flagged: abandoned upstream ~5 years.** Reject; if PDF-editing is ever needed, evaluate the fork fresh |
| Headless Chrome (Puppeteer/Playwright) HTML→PDF | Apache-2.0 (both, general knowledge — UNVERIFIED in this check) | UNVERIFIED here | Pixel-identical invoice from HTML print CSS | Heavy on Vercel serverless (binary size, cold start, timeouts); keep print-CSS view as the no-library fallback instead. **Reject for Phase 1** |

Invoice correctness (numbering sequence, GST treatment, test-mode
labelling `LA-TEST-…` until real payments) is product logic — no library
provides it; the PDF lib only renders.

## 9. DNS / domain helpers, payments, AI SDK / eval

### 9.1 DNS / domain

| Candidate | Licence | Maintenance | Use | Risk → verdict |
|---|---|---|---|---|
| Node built-in `node:dns/promises` (no install) | Node licence | Ships with runtime | Real "Check connection" on `/dashboard/domain`: resolve A/CNAME/TXT, compare with expected records | Resolver caching/propagation false-negatives: show "not seen yet, retry" states, never mark Active on one resolver's word alone; provider (Vercel) verification is authoritative for TLS. **Adopt first** |
| [remusao/tldts](https://github.com/remusao/tldts) | MIT | ~0.79k stars (low stars, huge downloads); v7.6.9 15 Dec 2026; public-suffix list updated per release | Parse user-entered domain into registrable domain vs subdomain (fixes regex-only validation in `pdf-actions.ts`, e.g. `shop.example.co.in`) | Public-suffix data ages — keep updated; small, single-purpose. **Adopt (priority 5)** |
| cloudflare/cloudflare-typescript (`cloudflare`) | Apache-2.0 | ~0.83k stars; v7.5.0 2 Dec 2026; generated from OpenAPI, ~2,500 endpoints | Only if we ever write DNS records into zones *we* control | Asking clients for Cloudflare API tokens = credential liability; guidance + client-side record creation is the Phase 1 model. Huge surface for 2 calls. **Reject for Phase 1; direct `fetch` to Vercel Domains API if/when custom domains go real (token server-only)** |
| opencoredev/domain-sdk | MIT | ~0.37k stars; created Jul 2026; sources conflict — one reports repo **archived**, another reports Sep 2026 push, no GitHub releases | Normalised add/verify/remove customer domains across Vercel/Cloudflare/etc. | **Flagged: young (0.x), tiny adoption, archived-status conflict UNVERIFIED.** Interesting pattern (separate DNS/ownership/cert states — steal the state model), do not depend on it. **Reject install** |

Domain purchase/registrar integration (Namecheap/Cloudflare Registrar/
Vercel domains) has no vetted library recommendation here — it is a
commercial + KYC decision; simulated purchase stays labelled until then.

### 9.2 Payments (Razorpay)

| Candidate | Licence | Maintenance | Use | Risk → verdict |
|---|---|---|---|---|
| razorpay/razorpay-node (`razorpay`, official) | MIT | ~243 stars (low — SDKs aren't starred); v2.9.8 Jul 2026; slow cadence reported (12 commits, 2 releases in a year; large open-issue backlog); Node >=22.2 per Razorpay docs (updated 9 Dec 2026: https://razorpay.com/docs/payments/server-integration/nodejs); single runtime dep (axios) | Server-side order/subscription creation for `/checkout`; Checkout.js on client via Razorpay script (not an npm UI lib) | Slow maintenance + axios supply-chain surface — pin exact version, audit, wrap behind our own `payments.ts` interface so it can be swapped for direct REST calls. **Webhook signature verification with our own HMAC + timing-safe compare, idempotency keys, and amount re-check from DB are mandatory and not provided by the SDK.** Gated on KYC. **Adopt gated (priority 8)** |

No Stripe recommendation: Phase 1 is India-first (₹ plans, UPI); adding a
second PSP before the first is live is scope creep. (Muse has a Stripe
connector for ops, §10 — that is not a reason to put Stripe in the product.)

### 9.3 AI SDK / eval

| Candidate | Licence | Maintenance | Use | Risk → verdict |
|---|---|---|---|---|
| vercel/ai (`ai` + provider pkg) | Apache-2.0 | ~28.6k stars; releases through 16–17 Dec 2026 (`ai` 7.1.x reported); frequent majors (5→6→7 in ~14 months reported) | Live builder draft generation: structured output (headline/services/tone) validated by Zod, streaming preview, token/usage logging for admin cost view | Major-version churn — pin, budget migration time; plain string model IDs may route via Vercel gateway (cost/lock-in) — use explicit provider package + our key; cost caps + rate limits are ours to build. Gated on API key. **Adopt gated (priority 9)** |
| promptfoo/promptfoo | MIT (now part of OpenAI; README states it remains MIT — Dec 2026 sources) | ~28.5k stars; v0.128.0 13 Dec 2026 | **Dev/CI only:** fixed builder scenarios (business type + city in → draft out), deterministic assertions first (no invented prices/reviews, services present, tone applied), then optional LLM-judge | Ownership change — keep configs plain YAML, portable; eval runs cost model calls — cap cases (~20) and cache. **Adopt as devDependency (priority 10)** |
| confident-ai/deepeval | Apache-2.0 | ~20.3k stars; active Dec 2026; Python-first (TS SDK reported, maturity UNVERIFIED) | Metric vocabulary reference (faithfulness, relevancy) | Adds Python toolchain to a TS product for evals alone. **Reject install; borrow checklist** |
| vibrantlabsai/ragas | Apache-2.0 | ~16.6k stars; v0.4.4 14 Nov 2026 (earlier "quiet" reports superseded) | RAG evaluation | Phase 1 has no RAG pipeline — wrong tool shape. **Reject; revisit only if retrieval ships** |
| langfuse/langfuse | **Split:** MIT core, separate `ee/` licence | ~38.7k stars; v4.98.0 11 Dec 2026 | LLM tracing/prompt management platform | Another platform to host/pay for before AI is even live; split licence needs care. Our `AiCallLog` table covers Phase 1. **Defer** |

## 10. Relevant Muse skills / connectors (for the team, not the app bundle)

These are agent-side playbooks — they do not add app dependencies:

- **`documents`** skill (`/opt/muse/skills/documents/SKILL.md`) — invoice/
  PDF document work with editable source kept; use when building/testing
  the invoice template.
- **`form_design`** skill (`/opt/muse/skills/form-design/SKILL.md`) —
  checkout/builder/signup form respondent-path testing.
- **`competitor_company_teardown`** (custom skill,
  `~/workspace/custom-skills/competitor_company_teardown/SKILL.md`) — vet
  any future paid library/PSP/registrar claims before adoption, same
  standard as this doc.
- **GitHub connector** (`/opt/hatch/connectors/github/CONNECTOR.md`,
  connected) — verify repo licence/releases/issues directly at spike time
  instead of trusting aggregator sites.
- **Vercel connector** (`/opt/hatch/connectors/vercel/CONNECTOR.md`,
  connected) — deployments, env vars, domains/DNS operations; the ops path
  for custom domains before any in-app domain automation.
- **DNS Doctor connector** (`/opt/hatch/connectors/dns_doctor/CONNECTOR.md`)
  — external DNS/SPF/DKIM/DMARC checks while building the domain-check
  feature (test oracle, not a runtime dependency).
- No Muse skill was found for Next.js/shadcn, Razorpay, or promptfoo
  (skill search, 18 Dec 2026) — those rely on vendor docs + spikes.
  `business_finance`/`business_brief` skills are for the user's own
  business operations, not Louis Agent product code.

## 11. Spike protocol (before any install merges)

One candidate at a time, in a branch, evidence recorded:

1. Install/copy exactly one row-group from §1; `next build` green;
   peer-dep check against React 19.3.1 / Next 16.5.3 / Tailwind 4.3.5 /
   Node version on Vercel (UNVERIFIED until this runs).
2. Bundle note: route-level size before/after (admin-only libs must not
   enter marketing/client bundles; PDF/AI/payment libs server-only —
   verify with build output, not intention).
3. Licence file read in the installed package; notices kept; split-licence
   packages (AG Grid, Langfuse, Tiptap pro) stay out unless separately
   approved.
4. One real screen wired end-to-end + existing smoke/flow tests green;
   failure path tested (invalid form, DNS not propagated, payment webhook
   bad signature, AI timeout) — test-mode labels remain until the real
   integration passes.
5. Approval budget: one batched approval per row-group, never per package
   or per file.

## 12. Benchmark scorecard (quality gates)

Benchmarks: shadcn/ui copy-in ownership model; TanStack headless
behaviour/surface split; Puck's component-as-block builder (scope-change
benchmark); promptfoo declarative evals. Scores rate this install plan's
fitness for Phase 1, not the projects.

| Dimension | Benchmark | This plan | Score /10 | Next step to close gap |
|---|---|---|---|---|
| UI ownership / no AI-slop | shadcn copy-in + own tokens | Copy-in, restyle, one primitive layer | 8 | Base UI vs Radix spike (Dialog/Select/Popover) |
| Admin tables/forms | TanStack + RHF headless | Headless + server Zod boundary | 8 | Confirm TanStack v9 API in spike |
| Builder editor | Puck component blocks | Suggestion-card builder kept; Puck gated | 7 | Product decision: drag-and-drop in scope or not |
| Domain/DNS correctness | Provider-authoritative verification | node:dns + tldts + Vercel as authority | 7 | Propagation-state UX + real-domain test |
| Payments readiness | Razorpay official SDK + webhooks | SDK wrapped, KYC-gated, sim labelled | 6 | KYC, webhook/idempotency design doc |
| AI + eval readiness | Vercel AI SDK + promptfoo gate | Both gated, 20 fixed cases planned | 6 | API key + cost caps; write eval cases |
| Licence/maintenance risk | MIT/Apache, active, no split traps | Flagged list §2–§9 enforced | 9 | Re-verify at each spike via GitHub connector |

**Overall: 7.3/10** — strong on ownership and restraint; behind until the
primitive-layer spike, builder-scope decision, and payment/AI gates clear.

## 13. Flagged abandoned / risky (summary)

- **Abandoned/dormant:** pdf-lib (no release since Nov 2021),
  browser-image-compression (release Mar 2023, push Mar 2024), Formik
  (Nov 2025, no 2026 activity), Craft.js (commit Feb 2025), Tremor
  (push Oct 2025).
- **Split/commercial licence traps:** AG Grid Enterprise, Langfuse `ee/`,
  Tiptap platform/pro, BlockNote/Plate (doc 17).
- **Young/conflicting signals:** opencoredev/domain-sdk (0.x, archived
  conflict), cmdk (owner/cadence UNVERIFIED), Base UI (young but active).
- **Slow but official:** razorpay-node (pin + wrap + audit).
- **Churn risk:** TanStack Table v9 API change, react-dropzone majors,
  Vercel AI SDK majors, Conform v2 preparation — pin exact versions,
  upgrade deliberately with changelog read.

## 14. Unverified / open items

- React 19.3/Next 16.5/Tailwind 4.3 compatibility for every candidate
  (peer ranges quoted only where sources stated them).
- Exact latest patch versions where sources conflict (Radix unified
  package, Recharts 3.11.x, react-pdf renderer 4.9.2) — confirm on npm/
  GitHub at spike time; figures here are Dec 2026 source snapshots.
- `@react-pdf/renderer` ₹ glyph + Devanagari font embedding; sharp on
  Vercel runtime; Razorpay Node >=22.2 vs Vercel Node version in use.
- Upload storage provider, domain registrar, and AI provider/model choice
  — product/commercial decisions that gate priorities 7, 9 and §9.1.
- Whether builder scope includes drag-and-drop editing (gates Puck) and
  whether any field is truly rich text (gates Tiptap).
