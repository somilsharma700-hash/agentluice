# 17 — GitHub / Open-Source References for Premium Redesign

**Product:** Agent Louis — AI consultant conversation → structured, editable, versioned Business Brief
**Date checked:** 18 December 2026
**Scope:** Research only. No code edits, no installs.
**Current stack (from `package.json`, read 18 Dec 2026):** Next.js 16.5.3, React 19.3.1, Tailwind CSS 4.3.5 (`@tailwindcss/postcss`), `lucide-react` ^1.94.0, Prisma 7.10.1, Zod 4. No shadcn/ui, Radix, table, chart, chat, or editor library is installed yet.
**Design constraint:** English, premium, no AI slop (no purple gradients, glassmorphism, glowing orbs, emoji-as-UI, fake proof). See `16-competitor-design-benchmark.md` for the "consultant's desk" direction this doc serves.

## Method and honesty rules

- Every repo below was verified to exist via web search on 18 Dec 2026; `shadcn-ui/ui`, `vercel/chatbot`, and `TypeCellOS/BlockNote` were additionally fetched directly from their GitHub pages that day.
- Stars / last-push / release figures are quoted only where a dated source gave them, rounded, and labelled with that source's date. Stars measure attention, not quality or fit.
- Licence is as reported by GitHub / the repo README in search results. **Split licences and `NOASSERTION` are flagged, not smoothed over.** This is not legal advice; read the actual `LICENSE` file before copying code from any repo marked split/`NOASSERTION`.
- **UNVERIFIED** = not established by the sources read. In particular, React 19 / Tailwind 4 / Next.js 16 compatibility is **UNVERIFIED for every candidate below unless explicitly stated** — each install candidate needs a small spike (install in a branch, build, check peer deps) before adoption. Do not treat a star count as a compatibility check.
- "Borrow" = pattern to adopt in our own code. "Install" = plausible dependency, still subject to spike + approval. "Do not copy/install" is a deliberate rejection with a reason, not a quality judgement on the project.

## Decision summary

| Decision | Repos |
|---|---|
| **Install candidates** (spike first, one at a time) | Radix Primitives *or* Base UI (pick one primitive layer — see §1), TanStack Table (admin tables), Recharts *only if* admin charts are actually needed, react-markdown (render consultant/brief markdown safely) |
| **Copy-in as owned source, then restyle to our tokens** | shadcn/ui components (selectively — button, input, dialog, table shell, sidebar, etc.), cmdk via shadcn `Command` if a command palette is wanted |
| **Pattern only — do not install** | Tremor, satnaing/shadcn-admin, Kiranism dashboard starter, react-admin, assistant-ui, CopilotKit, vercel/chatbot, Tiptap, Lexical, Plate, BlockNote, Novel (until/unless the brief becomes a true rich-text editor — see §4) |
| **Later, dev-only tooling** | promptfoo first; DeepEval only if a Python eval harness is wanted; Ragas only if/when there is a RAG pipeline to evaluate |
| **Already have** | Lucide (`lucide-react` installed) — keep, use sparingly |

The through-line: **own the visible surface, rent the invisible behaviour.** Premium feel comes from our tokens, typography, and restraint — not from a template. Headless/accessible behaviour (focus traps, keyboard nav, table state) is where libraries earn their place.

---

## 1. Component / design-system patterns

### 1.1 shadcn-ui/ui
- **URL:** https://github.com/shadcn-ui/ui
- **Licence:** MIT (GitHub page fetched 18 Dec 2026).
- **Maintenance signal:** ~131k stars, 146 releases, not archived (GitHub fetch, 18 Dec 2026); search results reported a last push 17 Dec 2026 and CLI release `shadcn@4.24.1` on 4 Dec 2026.
- **Borrow:** The copy-in model itself — components land as source we own and restyle, which is exactly right for a premium redesign that must not look like default shadcn. Borrow: token structure (CSS variables for background/foreground/border/ring), variant discipline (`cva`-style variant props), composition patterns (Dialog, DropdownMenu, Tabs, Sidebar, Table, Form field wiring), and the registry/CLI workflow for adding one component at a time.
- **Do NOT copy/install:** Do not run a bulk `init` + add-everything and ship the default theme — default shadcn zinc + Inter is now the most recognisable "AI-generated SaaS" look on the internet, the opposite of premium differentiation. Do not copy its marketing blocks/hero templates. Restyle every copied component to the paper/ink/serif-brief tokens from doc 16 before it ships, and delete variants we do not use. Note its topics now list base-ui, radix-ui, and react-aria — which primitive base a given copied component uses is **UNVERIFIED** per component; check imports at copy time so we do not end up with two primitive layers by accident.

### 1.2 radix-ui/primitives
- **URL:** https://github.com/radix-ui/primitives
- **Licence:** MIT, copyright WorkOS (search result, Dec 2026).
- **Maintenance signal:** ~19.8k stars; most recent commit reported 16 Dec 2026 (appsgit data as of 17 Dec 2026). Maintained by WorkOS per repo description.
- **Borrow / install candidate:** The behaviour layer under copied shadcn components: Dialog, Popover, DropdownMenu, Tabs, Tooltip, Select, Switch — focus management, Escape handling, ARIA wiring we should not hand-roll. Install per-component packages (`@radix-ui/react-dialog`, etc.) only for components we actually ship.
- **Do NOT copy/install:** Do not install the whole suite "for later"; do not use Radix Themes (the styled layer) — it would fight our own tokens. Do not mix Radix and Base UI for the same component type; pick one layer (see 1.3) to keep focus/portal behaviour consistent.

### 1.3 mui/base-ui
- **URL:** https://github.com/mui/base-ui
- **Licence:** MIT (multiple Dec 2026 sources).
- **Maintenance signal:** ~11.7k stars, last push reported 17–18 Dec 2026; `@base-ui/react` 1.9.0 published 9 Oct 2026 per a 13 Dec 2026 review that installed it with React 19.3.1 + Tailwind 4.3.5 — the closest thing to a compatibility signal in this doc, still third-party.
- **Borrow:** A credible alternative primitive layer (from creators of Radix/Floating UI/Material UI per repo description), and notably the base used by the Kiranism starter (§2.3) and referenced in shadcn/ui topics. Worth a head-to-head spike against Radix on Dialog + Select + Popover only.
- **Do NOT copy/install:** Do not adopt both Base UI and Radix. Do not adopt Material UI itself — its visual language is the opposite of the editorial direction. Decision needed before component work starts; default to Radix if the spike is inconclusive, because copied shadcn code historically targets it (**UNVERIFIED** for current components — check at copy time).

### 1.4 tremorlabs/tremor
- **URL:** https://github.com/tremorlabs/tremor (copy-paste components); older npm line at https://github.com/tremorlabs/tremor-npm
- **Licence:** Apache-2.0 for components (GitHub, Dec 2026 search); blocks/templates reported MIT under a separate repo — keep the distinction if any code is ever copied.
- **Maintenance signal:** ~3.8k stars (copy-paste repo), last updated 10 Oct 2025 per GitHub org listing — **quiet for over a year** as of this check. A Nov 2026 source reported the npm package peers React 18. Treat as stale until proven otherwise.
- **Borrow (pattern only):** KPI card anatomy (label, value, delta, sparkline), bar-list ranking rows, and restrained chart colour usage — useful reference for the admin usage/cost views. Borrow the *information design*, redrawn in our tokens.
- **Do NOT copy/install:** Do not install `@tremor/react` — stale signal, reported React 18 peer, and its default look is generic dashboard. Do not copy-paste its components wholesale either; Apache-2.0 notice obligations plus restyling cost exceed writing our own KPI card.

### 1.5 lucide-icons/lucide — already installed
- **URL:** https://github.com/lucide-icons/lucide
- **Licence:** ISC, with Feather-derived icons under MIT in the same licence file (GitHub shows `NOASSERTION` because the file holds both; README states ISC).
- **Maintenance signal:** ~26.6k stars (Dec 2026 sources); `lucide-react` ^1.94.0 already in our `package.json`.
- **Borrow:** Keep as the single icon set; consistent 1.5–2px stroke, sized 16/20px, always paired with a text label for primary actions.
- **Do NOT copy/install:** No second icon set (no emoji-as-UI, no brand logos — sources report v1 removed brand icons). Icons are punctuation, not decoration: if a screen needs an icon to be understood, the label is wrong.

### 1.6 pacocoursey/cmdk (command palette)
- **URL:** https://github.com/pacocoursey/cmdk — sources report this now redirects to `dip/cmdk`; canonical owner **UNVERIFIED** beyond those reports.
- **Licence:** MIT (multiple sources).
- **Maintenance signal:** ~13.3k stars (Dec 2026); version 1.1.1 reported Mar 2026 in one source, and one wiki source reported cadence slowed after late Oct 2025 — **conflicting/stale signals, mark UNVERIFIED**. It is the engine under shadcn/ui's `Command` component per that source.
- **Borrow:** ⌘K palette pattern for admin + workspace switching (jump to idea workspace, brief section, admin page) — a premium, keyboard-first signal borrowed from Linear-style products without copying their look.
- **Do NOT copy/install:** Do not add a command palette to the public marketing site or the consultant flow — it is power-user furniture. Only via shadcn `Command` copy-in if/when admin needs it; do not build custom fuzzy search.

---

## 2. Admin dashboard / table patterns

Admin needs (from Phase 1 scope): users/workspaces, AI usage & cost monitoring, prompt/model config, support escalation, audit logs. That is lists, filters, detail drawers, and a few numbers — not a BI suite.

### 2.1 TanStack/table
- **URL:** https://github.com/TanStack/table
- **Licence:** MIT (GitHub, Dec 2026 search).
- **Maintenance signal:** ~28.6k stars (Dec 2026 sources); a Nov 2026 source reported v9 changed the API (`useTable` + opt-in `tableFeatures` replacing v8 `useReactTable`) — **version/API to confirm at spike time**, do not code from v8 memory.
- **Borrow / install candidate:** Headless table state — sorting, filtering, pagination, row selection, column visibility — with our own markup and styling. This is the right split: behaviour rented, surface owned. Pair with server-side pagination/filtering for audit logs and usage tables from day one (client-only tables will not survive real log volume).
- **Do NOT copy/install:** Do not build a spreadsheet/datagrid (inline editing, grouping, virtualisation) — admin is read-mostly with a few actions. Do not copy example styling from its docs.

### 2.2 satnaing/shadcn-admin
- **URL:** https://github.com/satnaing/shadcn-admin
- **Licence:** MIT.
- **Maintenance signal:** ~17.4k stars; updated 17 Dec 2026 per GitHub starred-listing extracts. Built with shadcn + **Vite** (not Next.js) per repo description.
- **Borrow (pattern only):** Sidebar + topbar shell proportions, table toolbar layout (search, faceted filters, view options), settings-page form layout, empty-state and error-page treatments. Study how it composes shadcn parts; then compose our own in Next.js App Router.
- **Do NOT copy/install:** Do not fork it — wrong framework (Vite SPA vs our Next.js 16), and forking a template imports its routing/auth/mock-data decisions and its generic look. Do not copy its demo pages (tasks, chats, apps galleries) — scope creep with a licence notice attached.

### 2.3 Kiranism/next-shadcn-dashboard-starter
- **URL:** https://github.com/Kiranism/next-shadcn-dashboard-starter
- **Licence:** MIT (multiple Dec 2026 sources).
- **Maintenance signal:** ~7.4k stars, last push 8 Dec 2026; described as Next.js 16 + shadcn/ui on Base UI + Tailwind v4 — the closest stack match in this section. Note: several glowing sources are the author's own blog; discount accordingly.
- **Borrow (pattern only):** Proof that Next 16 + Tailwind 4 + shadcn-on-Base-UI composes; table/form/billing page structures; the idea of a removal script for unused starter parts (apply the principle: every copied component must earn its place).
- **Do NOT copy/install:** Do not fork as our base — it brings Clerk auth/orgs/billing decisions we have not made, mock data throughout, and a generic dashboard identity. Our auth, data model, and admin scope already exist; a starter would be a rewrite wearing a shortcut's clothes.

### 2.4 recharts/recharts
- **URL:** https://github.com/recharts/recharts
- **Licence:** MIT.
- **Maintenance signal:** ~27.9k stars, last push reported 16–17 Dec 2026, v3.11.3 late Nov 2026; a Nov 2026 source reported React 16.8–19 peers and that shadcn/ui's chart component targets Recharts v3.
- **Borrow / install candidate (conditional):** Only if admin usage/cost views genuinely need charts (e.g. AI cost per day, conversations per week). If so, use it through a thin wrapper with our palette (one accent + ink/grey series), no gradients, no chartjunk, tabular numbers in tooltips.
- **Do NOT copy/install:** Do not install pre-emptively for the marketing site — no fake analytics charts in the hero. Do not use its default colours/legends. A table of exact numbers beats a pretty chart for cost monitoring; charts are for trends only.

### 2.5 marmelab/react-admin — deliberate non-adoption
- **URL:** https://github.com/marmelab/react-admin
- **Licence:** MIT core, paid Enterprise Edition modules (Dec 2026 sources).
- **Maintenance signal:** ~27k stars, last commit 17 Dec 2026, v5.15.9 mid-Dec 2026 — genuinely well maintained.
- **Borrow (pattern only):** Its list → detail → edit information architecture and filter-chip behaviour are a good checklist for admin completeness (bulk actions, export, saved filters) — as a checklist, not code.
- **Do NOT copy/install:** Do not adopt the framework — Material Design surface, SPA data-provider architecture, and enterprise upsell path all fight our Next.js + editorial design system. Admin is a small part of Agent Louis; a framework for it would wag the product.

---

## 3. Chat / consultant UI patterns

Consultant UX is not generic chat: it is a guided interview that visibly builds the brief. Patterns to borrow: streaming with a stop control, suggested replies / quick answers, "what changed in the brief" notices inline, resumable sessions, and a composer that never loses a draft. Patterns to reject: avatar-and-bubble ChatGPT cloning, typing-dot theatre, model-picker UI for end users.

### 3.1 assistant-ui/assistant-ui
- **URL:** https://github.com/assistant-ui/assistant-ui
- **Licence:** MIT; optional hosted Assistant Cloud sits outside the MIT code (README via search results).
- **Maintenance signal:** ~13.7k stars, most recent commit reported 18 Dec 2026 — very active.
- **Borrow (pattern only):** Thread/composer component decomposition, message action bar (copy, retry, edit), suggestion chips, and how it separates runtime state from rendering. Its shadcn-based styling approach is a useful reference for composing our own.
- **Do NOT copy/install:** Do not install as the consultant engine — our conversation is stateful against workspaces/brief versions, not a generic thread; adopting its runtime would mean modelling our product around its abstractions, plus an upsell path to a hosted cloud we do not need. Revisit only if hand-rolled streaming/composer work proves unexpectedly hard, and then spike against our brief-sync requirements first.

### 3.2 vercel/ai (AI SDK)
- **URL:** https://github.com/vercel/ai
- **Licence:** Apache-2.0 (licence file per Dec 2026 sources; GitHub licence detection reported as `NOASSERTION` by one source — read the file at adoption).
- **Maintenance signal:** ~28.6k stars, last commit/push reported 17–18 Dec 2026, frequent releases — very active.
- **Borrow:** Streaming + structured-output patterns for consultant turns (streamed prose, structured brief-field updates), provider abstraction so model choice stays a config decision, and usage/token reporting hooks for cost monitoring.
- **Do NOT copy/install:** Not a UI decision — do not let SDK adoption smuggle in UI templates or a provider lock-in (gateway defaults, model lists). **UNVERIFIED** against our current AI integration: whether we already call a provider directly must be checked in code before proposing this; if the current integration works, the SDK is optional, not mandatory. Any adoption is a backend decision with its own approval, not part of the visual redesign.

### 3.3 vercel/chatbot (template)
- **URL:** https://github.com/vercel/chatbot
- **Licence:** **UNVERIFIED / conflicting** — GitHub page fetched 18 Dec 2026 shows `Other (NOASSERTION)`; third-party sources claim Apache-2.0. Read its `LICENSE` file directly before copying any code.
- **Maintenance signal:** ~21.1k stars (GitHub fetch, 18 Dec 2026), public template, not archived; last push reported 3 Nov 2026 in search results — slower cadence than the SDK.
- **Borrow (pattern only):** The artifact-panel idea — conversation on one side, a versioned document on the other with edit/diff and version navigation — is the closest public analogue to consultant + living brief. Borrow: split-pane proportions, version-history navigation, suggestion records (`originalText` → `suggestedText` concept), resumable-stream thinking.
- **Do NOT copy/install:** Do not fork the template — it hardwires Neon Postgres, Vercel Blob, Auth.js, and AI Gateway choices that are not ours, and its visual identity is generic chatbot. Do not copy code until the licence conflict above is resolved by reading the file.

### 3.4 CopilotKit/CopilotKit — deliberate non-adoption
- **URL:** https://github.com/CopilotKit/CopilotKit
- **Licence:** MIT framework; hosted platform separate (Dec 2026 sources).
- **Maintenance signal:** ~39.3k stars, last push reported 16–17 Dec 2026 — very active.
- **Borrow (pattern only):** Human-in-the-loop and generative-UI vocabulary: consultant proposes a brief change, user approves/edits inline. That interaction — propose → approve → version — is worth designing deliberately.
- **Do NOT copy/install:** Do not adopt the runtime/protocol stack (AG-UI, agent frameworks, hosted interactions) for a single-purpose consultant. It solves multi-agent in-app copilot problems we do not have, at the cost of owning a large dependency surface.

---

## 4. Document / editor (brief) UI patterns

Key product question first: **is the brief a structured form-like document (sections/fields, edited field-by-field) or free-form rich text?** Phase 1 scope says "structured, editable, versioned business briefs" — that points to structured sections with inline editing, assumption/evidence labels, and version diffs. A full rich-text editor is probably overkill and actively harmful (it dissolves structure into prose). Recommendation: **build structured section editing ourselves; treat every editor below as pattern reference unless the product decision changes.**

### 4.1 ueberdosis/tiptap
- **URL:** https://github.com/ueberdosis/tiptap
- **Licence:** MIT for the open-source editor; platform/cloud features are commercial (search results, Dec 2026). A separate UI-components repo (https://github.com/ueberdosis/tiptap-ui-components) is also reported MIT but may lag the latest version.
- **Maintenance signal:** ~39.3k stars (search extract, Dec 2026 crawl).
- **Borrow (pattern only, for now):** Headless-editor discipline — schema-defined document, extensions for exactly the marks/nodes allowed, bubble menu on selection, placeholder-per-section. If a free-text "notes" field per brief section is ever needed, Tiptap with a *tiny* extension set is the first candidate to spike.
- **Do NOT copy/install:** Do not install a rich-text editor to edit structured fields — it invites formatting chaos, complicates version diffs and AI field updates, and bloats the bundle. Do not adopt its cloud/collaboration platform. Do not copy its demo editor UI (toolbar-heavy = word-processor feel, not consultant document).

### 4.2 facebook/lexical
- **URL:** https://github.com/facebook/lexical
- **Licence:** MIT, Meta Platforms (search results).
- **Maintenance signal:** ~24k stars (Nov–Dec 2026 sources), updated 14 Nov 2026 per Meta org listing extract.
- **Borrow (pattern only):** Nothing immediate. Noted as the other credible headless editor engine if Tiptap's model ever proves wrong for us; its accessibility/performance emphasis is the reference standard.
- **Do NOT copy/install:** Do not adopt two editor engines, and do not adopt one at all for structured brief editing (same reasoning as 4.1). Lower-level than Tiptap = more of our time building editor furniture.

### 4.3 udecode/plate
- **URL:** https://github.com/udecode/plate
- **Licence:** **Split** — open-source packages/copied UI kits MIT; commercial templates and `@plate-pro/*` / `@plate-business/*` modules under a commercial licence (README via search results). GitHub shows `NOASSERTION`.
- **Maintenance signal:** ~16.7k stars, activity reported 17 Dec 2026; one Dec 2026 source flagged single-maintainer concentration (bus-factor risk).
- **Borrow (pattern only):** The best reference for "editor UI composed from shadcn-style copy-in components" — slash menu, block handles, AI menu treatments — if we ever build block editing. Study the component decomposition, not the code.
- **Do NOT copy/install:** Do not install — Slate-based plugin surface is large, the split licence needs care per package, and block-editor UX would turn the brief into a Notion clone, against the structured-document direction.

### 4.4 TypeCellOS/BlockNote
- **URL:** https://github.com/TypeCellOS/BlockNote
- **Licence:** **Split** — majority MPL-2.0 (file-level copyleft; commercial/closed-source use allowed, changes to BlockNote source files must be published); `packages/xl-*` / `@blocknote/xl-*` are GPL-3.0 or commercial licence (README fetched from GitHub, 18 Dec 2026). GitHub shows `NOASSERTION`.
- **Maintenance signal:** ~10.4k stars, 134 releases (GitHub fetch, 18 Dec 2026); a Nov 2026 source noted 0.x versioning with frequent breaking changes.
- **Borrow (pattern only):** Block affordances worth stealing as *ideas* for brief sections: drag handle to reorder sections, slash menu to add a section, per-block placeholder guidance. Our sections can borrow the affordances while staying structured fields.
- **Do NOT copy/install:** Do not install — MPL-2.0 obligations plus a GPL/commercial trap in the XL packages (export/AI features are exactly the ones we would want), 0.x breaking-change cadence, Mantine-flavoured default UI, and Notion-clone identity. The licence split alone disqualifies it for a closed-source SaaS without a deliberate legal/commercial decision.

### 4.5 steven-tey/novel — cautionary example
- **URL:** https://github.com/steven-tey/novel
- **Licence:** Apache-2.0 (GitHub/search, Dec 2026).
- **Maintenance signal:** ~16.5k stars but **last pushed 18 Jan 2025** per multiple sources — effectively unmaintained for ~2 years despite popularity. Not archived, which makes the staleness easy to miss.
- **Borrow (pattern only):** Historically a clean Tiptap + AI-autocomplete composition; the `++`-to-continue and bubble-menu interactions are still readable as UX reference.
- **Do NOT copy/install:** Do not install or fork — stale dependencies against Next 16/React 19/Tailwind 4 are a security and compatibility liability. This repo is the standing reminder that **stars ≠ maintenance**; check last-push on everything, every time.

### 4.6 remarkjs/react-markdown
- **URL:** https://github.com/remarkjs/react-markdown
- **Licence:** MIT.
- **Maintenance signal:** ~16k stars; last push reported 3 Oct 2026, latest release 10.1.0 dated 7 Mar 2025 in sources — slow cadence, but this is a mature, narrow library; judge by security posture, not release frequency. React 19 compatibility **UNVERIFIED** — spike required.
- **Borrow / install candidate:** Safe rendering of consultant messages and any markdown brief content to React elements (no raw HTML injection), with our own component mapping (headings, lists, tables styled to the document system). This is the one document-adjacent install that fits the structured-brief direction today.
- **Do NOT copy/install:** Do not enable raw-HTML plugins (`rehype-raw`) on model/user content without a sanitisation decision — that reopens XSS the library exists to prevent. Do not use it as an editor; it renders, it does not edit.

---

## 5. AI-eval tooling (later, briefly)

Purpose for Agent Louis: fixed consultant test cases (idea in → questions asked → brief fields produced), scored for invented facts, assumption labelling, and brief completeness — the Benchmark Gate applied to the AI itself. None of this belongs in the redesign; it is dev/CI tooling for when prompt/model changes need regression protection.

### 5.1 promptfoo/promptfoo — first choice later
- **URL:** https://github.com/promptfoo/promptfoo
- **Licence:** MIT; README states it is now part of OpenAI and remains open source/MIT (search results, Dec 2026).
- **Maintenance signal:** ~28.6k stars, updated 10 Dec 2026 per org listing — active.
- **Borrow:** Declarative YAML test cases + assertions, model/prompt comparison, CI gating. Fits a TypeScript codebase; test cases can live beside the prompts they protect. Start with ~20 fixed idea scenarios and deterministic assertions (field present, assumption flagged, no invented numbers) before any LLM-as-judge scoring.
- **Do NOT copy/install:** Do not install during the redesign, and do not put eval tooling in the production bundle or admin UI. Note the OpenAI ownership when choosing — fine under MIT, but keep test configs portable (plain YAML) so switching tools stays cheap.

### 5.2 confident-ai/deepeval — only if Python harness wanted
- **URL:** https://github.com/confident-ai/deepeval
- **Licence:** Apache-2.0.
- **Maintenance signal:** ~20.3k stars, last push reported 15 Dec 2026 — active. Python framework (pytest-style).
- **Borrow:** Metric vocabulary (faithfulness, answer relevancy, task completion) as a checklist for designing our own assertions, whichever tool runs them.
- **Do NOT copy/install:** Do not add a Python toolchain to a TypeScript product for evals alone unless promptfoo proves insufficient. LLM-as-judge metrics cost model calls and can drift — pin judge model/version and treat scores as regression signals, not truth.

### 5.3 vibrantlabsai/ragas — not yet relevant
- **URL:** https://github.com/vibrantlabsai/ragas (moved from `explodinggradients/ragas`, which redirects)
- **Licence:** Apache-2.0.
- **Maintenance signal:** **Conflicting** — ~16.3k stars; several sources report last push 24 Feb 2026 (quiet), while others report a v0.4.4 release in Nov 2026. Mark **UNVERIFIED** until checked directly.
- **Borrow:** Nothing now. Ragas evaluates retrieval-augmented generation; Agent Louis Phase 1 has no RAG pipeline in scope.
- **Do NOT copy/install:** Do not adopt for consultant/brief evals — wrong tool shape, plus the maintenance conflict above. Revisit only if a retrieval feature ships.

---

## Cross-cutting rules for adoption

1. **One primitive layer** (Radix or Base UI), **one icon set** (Lucide), **one table engine** (TanStack), **zero editor engines** until the brief-format decision says otherwise.
2. **Copy-in beats install for anything visible; install beats hand-rolling for anything behavioural** (focus traps, table state, markdown sanitisation).
3. **Every adoption gets a spike**: branch, install/copy one thing, `next build` green, peer-dep check against React 19.3.1 / Next 16.5.3 / Tailwind 4.3.5, bundle-size note. No spike, no adoption — compatibility above is largely UNVERIFIED.
4. **Licence check at copy time**, especially split/`NOASSERTION` repos (BlockNote, Plate, vercel/chatbot, Lucide's dual file). Keep notices for copied MIT/Apache/ISC code.
5. **Restyle before merge.** Any component that still looks like default shadcn/Tremor/template in a screenshot is not done — that look is the AI-slop tell this redesign exists to remove.
6. **Check last-push, not stars** (Novel rule). Re-verify maintenance at adoption time; this doc's signals are dated 18 Dec 2026 and decay.

## Benchmark scorecard (per quality gates)

Benchmarks: shadcn/ui copy-in model (ownership), TanStack headless pattern (behaviour/surface split), vercel/chatbot artifact panel (consultant + versioned document analogue). Scores rate this reference set's fitness for the redesign, not the projects themselves.

| Dimension | Benchmark | This plan | Score /10 | Next step to close gap |
|---|---|---|---|---|
| Component ownership | shadcn/ui copy-in | Copy-in + restyle to own tokens | 9 | Lock tokens (doc 02/16) before copying anything |
| Accessibility behaviour | Radix/Base UI primitives | One layer, spike to choose | 8 | Dialog/Select/Popover spike, both layers |
| Admin tables | TanStack headless | Headless + server pagination | 8 | Confirm v9 API at spike; design filter UX |
| Consultant UI | assistant-ui / vercel/chatbot patterns | Pattern-only, own implementation | 7 | Prototype streaming + brief-sync pane; measure effort before reconsidering a library |
| Brief editing | Tiptap/BlockNote block UX | Structured sections, borrowed affordances | 7 | Confirm brief-format decision (structured vs rich text) with product owner |
| Eval readiness | promptfoo declarative cases | Deferred, cases-first plan | 6 | Write 20 fixed consultant scenarios when prompts stabilise |

**Overall: 7.5/10** — strong on ownership and restraint, behind until the primitive-layer spike, brief-format decision, and token lock are done.

## Unverified / open items

- React 19 / Next 16 / Tailwind 4 compatibility for: Radix packages, TanStack Table v9, Recharts v3 (third-party peer claim only), react-markdown, cmdk — all need spikes.
- Which primitive base current shadcn/ui copied components use (Radix vs Base UI vs React Aria) — check imports per component.
- `vercel/chatbot` licence (GitHub `NOASSERTION` vs third-party Apache-2.0 claims) — read `LICENSE` before any code reuse.
- `cmdk` canonical repo/owner and current cadence; `ragas` maintenance (quiet-repo vs Nov 2026 release conflict); Tremor's current React peer and whether the copy-paste repo is still maintained.
- Whether our current AI integration already covers what `vercel/ai` would add — check code before proposing adoption.
- All star/push figures are as reported by sources dated Nov–18 Dec 2026 and will drift; re-check at adoption.
