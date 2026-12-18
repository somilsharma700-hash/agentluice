# AgentLuice Phase 1 — Frontend Build Spec & Design System

**Owner:** Frontend Lead + Product Designer  
**Source:** `workspace/user/files/AgentLuice_Strategy__1_.pdf.pdf`  
**Scope lock:** ONLY Phase 1 from the PDF — marketing site (7–12 pages), monthly/yearly Website / WhatsApp / Social Media / Ads plans, AI website builder (template first → fixed prompt suggestions → generate → refine → ~9 min target), free/paid template library, admin/team CRM (inquiries, orders, invoices), client dashboard (subdomain / buy domain / connect own domain via DNS / Namecheap / Cloudflare, Active vs Upgrade).  
**Out of scope (do not build UI for):** AI voice calling, inventory/e-commerce OS, lead-talking agents, copilot, repeat-order automation, GEO as a sold product (PDF shows GEO/AI only as an inactive sidebar row — render it as "Coming later / Upgrade" placeholder only if backend seeds it; do not market it).

> **Prime directive from the user:** NOT generic AI-generated looking UI. Every screen must pass the Anti-Generic Checklist in §12 before merge. If a screen could belong to any SaaS template with the logo swapped, it fails.

---

## 1. Visual identity — "The Digital Bahi-Khata"

### 1.1 Concept (the one idea everything hangs on)
AgentLuice is for Indian local businesses — salons, cafés, clinics, boutiques, coaching centres, kirana and repair shops. These owners run their shop on a **bahi-khata (ledger book)**: ruled pages, stamped entries, numbered rows, everything accounted for. AgentLuice is that ledger, digitised: *"Aapki dukaan ka saara hisaab, ek jagah."*

So the UI borrows from ledgers, receipts, tickets and shop boards — NOT from Silicon Valley SaaS:
- **Ruled lines** (hairline dividers, like ledger paper) instead of floating shadow cards everywhere.
- **Numbered entries** (`01`, `02`, `03`…) for services, steps, plans — like ledger line items.
- **Stamp marks** for status: `ACTIVE` looks like a rubber stamp (rotated −2°, double border, mono uppercase), `UPGRADE` is an unstamped empty box waiting to be filled.
- **Ticket/receipt edges** (perforation dots) on pricing and invoice surfaces only.
- **Shop-board typography**: big confident serif headlines like painted signboards, paired with mono for prices/domains/status like a printed bill.
- **Real product UI in the hero** (a live, coded mini-dashboard/builder preview), never stock photos of smiling teams, never abstract 3D blobs.

This gives instant recognition: warm paper + ink + marigold + stamp = AgentLuice. No purple/blue gradient anywhere. Ever.

### 1.2 Colour tokens (CSS variables, Tailwind theme)
| Token | Hex | Use |
|---|---|---|
| `--paper` | `#FAF6EE` | Page background (warm ivory, ledger paper) |
| `--paper-2` | `#F3ECDC` | Alt section band, table header, sidebar |
| `--card` | `#FFFDF8` | Card / panel surface (near-white, warm) |
| `--ink` | `#1A1710` | Primary text, headlines (warm black, not pure #000) |
| `--ink-2` | `#57503F` | Secondary text |
| `--ink-3` | `#8A8271` | Muted / placeholder / captions |
| `--line` | `#E3D9C4` | Hairline rules, borders (ledger ruling) |
| `--line-strong` | `#C9BB9C` | Input borders, table dividers |
| `--marigold` | `#E8A020` | Primary brand accent, CTA background, highlights |
| `--marigold-deep` | `#B97A0E` | CTA hover, links on paper (contrast-safe) |
| `--brick` | `#B3402A` | Secondary accent: stamps, errors, "paid template" tag, small markers |
| `--teal` | `#0E6B5C` | Success / Active stamp / WhatsApp service colour |
| `--teal-soft` | `#E0EFEA` | Active row background wash |
| `--amber-soft` | `#FBF0D7` | Warning / pending wash |
| `--brick-soft` | `#F8E6E0` | Error wash |
| `--night` | `#171410` | Footer + admin sidebar background (warm charcoal) |
| `--night-2` | `#241F18` | Admin sidebar hover / active |

Service colour-coding (used consistently on plan cards, dashboard rows, admin filters — small square chip, never full-card colour):
- Website → marigold `#E8A020`
- WhatsApp → teal `#0E6B5C`
- Social Media → brick `#B3402A`
- Ads → ink-blue substitute: deep indigo-ink `#2E3A5C` (used sparingly, flat, no gradient)

Rules:
- Flat colour only. **No gradients** except a barely-visible paper texture (CSS repeating-linear-gradient ruling at 32px on hero background, opacity ≤ 0.5) — that is texture, not a colour gradient.
- Dark mode: **not in Phase 1** for marketing/client. Admin sidebar is dark-on-light by design. Do not half-build a dark theme.
- Contrast: body text `--ink` on `--paper` ≈ 15:1 ✓. `--marigold-deep` for text links (never raw marigold for small text). White text only on `--ink`, `--teal`, `--brick`, `--night`.

### 1.3 Typography
| Role | Font | Notes |
|---|---|---|
| Display / headlines | **Fraunces** (variable, opsz + SOFT axes), weights 560–700 | Signboard serif with character. Tight tracking (−0.02em), line-height 1.02–1.1. Italic accents for one word per headline (e.g. *"9 minute mein* **website**, bina jhanjhat."*) |
| UI / body | **Plus Jakarta Sans** 400/500/600/700 | Friendly, legible at small sizes, not Inter-default. Line-height 1.55 body. |
| Mono (prices, domains, invoice no., status, table numerals) | **IBM Plex Mono** 400/500/600 | The "printed bill" voice. `font-variant-numeric: tabular-nums` everywhere numbers align. |
| Devanagari fallback | **Hind** (400/600) in font stack after Jakarta | So Hindi words (दुकान, सेवा) render in a matching voice, never tofu/system fallback. |

Type scale (rem, desktop → mobile clamp):
- Display XL (hero): `clamp(2.6rem, 6vw, 4.75rem)` Fraunces 620
- H1 page: `clamp(2.1rem, 4.5vw, 3.4rem)`
- H2 section: `clamp(1.7rem, 3vw, 2.4rem)`
- H3 card: `1.25rem` Jakarta 700 (serif only for marketing H3 feature titles: Fraunces 600 `1.35rem`)
- Body: `1rem` / small `0.875rem` / caption `0.75rem` uppercase tracking `0.08em` mono for eyebrows
- Eyebrow labels: mono uppercase, e.g. `01 — WEBSITE PLAN`, with a 24px marigold rule before it.

Load via `next/font/google` (Fraunces, Plus Jakarta Sans, IBM Plex Mono, Hind) with `display: swap`, subsets latin + devanagari (Hind only).

### 1.4 Spacing, grid, shape
- 4px base. Spacing scale: 4/8/12/16/24/32/48/64/96/128.
- Marketing container: max 1200px, padding 24px (mobile 20px). **Editorial 12-col grid**; sections deliberately asymmetric (e.g. headline cols 1–7, proof panel cols 9–12) — never everything centred in a column.
- Section rhythm: 96px desktop / 64px mobile vertical padding; sections separated by a full-width hairline rule + section number, like ledger chapters.
- Radius: **small and deliberate** — cards 10px, inputs/buttons 8px, chips 999px, stamp 4px. No 24px bubbly SaaS radius. Pricing ticket: 12px with perforation.
- Borders do the work: 1px `--line` everywhere; shadows almost never (only: dropdown/popover `0 8px 24px rgba(26,23,16,.10)`, modal, sticky mobile CTA bar). Cards are flat paper with a rule, not floating.
- Buttons: primary = ink background, paper text, marigold 3px bottom edge (like a stamp pad) → hover lifts edge to 1px + translateY(1px) (press effect). Secondary = transparent, 1px ink border. Accent CTA (hero/pricing) = marigold bg, ink text. Height 48px marketing / 40px app; min touch target 44px mobile.
- Focus ring: 2px `--marigold-deep` offset 2px on `--paper` — visible, branded, never removed.

### 1.5 Iconography & imagery
- **Lucide** icons only, stroke 1.75, size 18–20 in UI, 24 in feature rows. Icons sit in a small ruled square (36px, 1px border, paper-2 bg) — like a ledger column mark — not in a coloured gradient blob.
- No emoji as UI icons. No stock photography. Imagery = (a) coded product previews, (b) template preview renders (§7), (c) simple line illustrations drawn as inline SVG in ink+marigold (shopfront, phone, bill) if needed — max 3, reused.
- Avatar: initials in ink square with paper text (no random gradient avatars).

### 1.6 Motion
- Subtle, physical: 160–240ms ease-out fades/slides (8px), stamp "thunk" on Active (scale 1.15→1, rotate −2°, 180ms) once when a service activates, perforation tear on invoice paid. Builder generation uses a progress ledger (steps tick off), not a spinner blob.
- `prefers-reduced-motion`: disable all non-essential animation.
- Library: `motion` (Framer Motion successor) only for page/section reveals + stamp; CSS transitions elsewhere. No parallax, no marquee logos, no floating orbs.

---

## 2. Tech stack — exact frontend libraries

**Framework decision: Next.js (App Router) + TypeScript.** Reason: marketing pages need SEO/SSG, app needs auth-gated CSR — one codebase, server components for marketing, route groups for app. (Vite SPA rejected: marketing SEO + OG previews matter for selling to local businesses via WhatsApp forwards.)

| Package | Purpose (exactly where) |
|---|---|
| `next`, `react`, `react-dom`, `typescript` | App framework, RSC for marketing, client components for app |
| `tailwindcss` (v4, CSS-first `@theme`) + `@tailwindcss/postcss` | Design tokens above as theme vars; utility styling |
| `class-variance-authority`, `clsx`, `tailwind-merge` | Component variants (button/card/stamp), class composition |
| Radix primitives: `@radix-ui/react-dialog`, `-dropdown-menu`, `-tabs`, `-accordion`, `-select`, `-switch`, `-tooltip`, `-popover`, `-progress`, `-separator`, `-avatar`, `-slot` | Accessible behaviour layer (via shadcn/ui pattern — components copied into `components/ui/`, then restyled to this system; **never ship default shadcn look**) |
| `lucide-react` | All icons |
| `react-hook-form` + `zod` + `@hookform/resolvers` | Every form: inquiry, signup, checkout, domain, builder answers, admin invoice. Zod schemas shared with API payload types |
| `@tanstack/react-query` | Server state: plans, templates, orders, invoices, dashboard services; caching, refetch, optimistic status changes |
| `@tanstack/react-table` | Admin CRM tables (inquiries/orders/invoices) — sorting, filtering, pagination |
| `zustand` | Builder wizard state only (template, answers, draft site, step) with `persist` to localStorage for draft recovery |
| `motion` | Section reveals, stamp animation, builder step transitions |
| `sonner` | Toasts (restyled: paper bg, ink border, mono title) |
| `date-fns` | Dates, billing cycle labels, invoice due dates (en-IN formatting helpers) |
| `recharts` | Admin overview only: orders/revenue by month, plan mix. Restyle: ink/teal/marigold flat bars, no gradients, mono axis labels |
| `next/font` (built-in) | Fraunces / Jakarta / Plex Mono / Hind |
| `embla-carousel-react` | Template preview gallery on template detail (only if >1 preview image) |

Explicitly **not** used: MUI/Ant/Chakra (generic look), styled-components, Redux, GSAP, Lottie stock animations, any AI-image/stock-photo service.

### 2.1 Project structure
```
app/
  (marketing)/            # SSG, common header/footer
    page.tsx              # /
    services/[slug]/      # website | whatsapp | social-media | ads
    templates/  templates/[slug]/
    pricing/  how-it-works/  contact/
    privacy/  terms/  refund/
  (auth)/ login/ signup/ forgot-password/
  checkout/               # plan or template checkout (auth-required)
  (client)/ dashboard/ dashboard/builder/... dashboard/domain/ dashboard/billing/ dashboard/settings/
  (admin)/ admin/ admin/inquiries/ admin/orders/ admin/invoices/ admin/clients/ admin/templates/ admin/plans/
  s/[subdomain]/          # public render of a generated client site (preview/live)
components/
  ui/        # restyled Radix/shadcn primitives
  marketing/ # Hero, LedgerSection, PlanTicket, TemplateCard, StepLedger, FaqLedger…
  builder/   # TemplatePicker, PromptChips, AnswerForm, GenerateLedger, SitePreview, RefinePanel
  dashboard/ # ServiceRow, StampBadge, DomainWizard, UpgradeCard
  admin/     # CrmTable, StatusPill, InvoiceForm, StatLedger
  shared/    # Logo, Money, DomainText, EmptyState, ErrorState, SkeletonLedger
lib/ api.ts (typed fetch + error shape), schemas.ts (zod), format.ts (₹, dates), seed-content.ts (§10)
```

---

## 3. Marketing site — pages & sections (10 core pages, within PDF's 7–12)

Common header: paper bg, bottom hairline. Left: wordmark `AgentLuice` in Fraunces 700 with marigold full-stop + tiny mono tag `DUKAAN KA DIGITAL KHATA` (hidden mobile). Centre nav: Services (dropdown: 4 services with colour chips), Templates, Pricing, How it works. Right: `Login` text link + primary button `Website banao →`. Mobile: hamburger → full-screen paper menu, big Fraunces links numbered 01–05.
Common footer: `--night` bg, 4 columns (Services / Company / Support / Legal), wordmark big in Fraunces paper, mono line: address placeholder from config, email, WhatsApp number from config (never invent — render from `siteConfig`, hide if unset). Bottom rule + © + "Made in India" line.

Copy language: **Hinglish-first headlines, simple English body** (owner-friendly), e.g. headline *"Dukaan online. Bina jhanjhat."* Body explains in plain words. Every technical term gets a familiar analogy on first use (domain = "dukaan ke board par likha naam / address", dashboard = "control room"). No jargon: never "leverage", "synergy", "cutting-edge", "revolutionise".

### 3.1 `/` Home
1. **Hero (asymmetric):** left cols 1–7: eyebrow `01 — LOCAL BUSINESS KE LIYE`, H1 *"9 minute mein aapki dukaan ki website."* (Fraunces, "website" italic marigold-deep), sub: what AgentLuice does in 2 lines, CTAs `Template chuno, shuru karo` (marigold) + `Plans dekho` (outline), micro-trust row (mono, factual only): `Monthly ya yearly plan · Apna domain chalega · Hindi support` — only claims the team can honour; config-gated.
   Right cols 8–12: **live coded mini-builder card** (template thumbnail, prompt chips, progress ledger ticking, stamp `ACTIVE`) — interactive on hover/tap (cycles 3 template styles). Ledger-ruled paper texture behind.
2. **The 4 services as ledger rows** (not 4 identical cards): full-width ruled rows `01 Website / 02 WhatsApp / 03 Social Media / 04 Ads`, each with colour chip, one-line outcome, "monthly/yearly" mono tag, arrow link to service page. Hover: row bg paper-2, arrow slides.
3. **How it works — 4 steps** (mirrors PDF journey): Plan chuno → Template + jawab do → Website taiyaar, domain jodo → Dashboard se sab sambhalo. Numbered, connected by a vertical rule, small coded UI snippet per step.
4. **Template strip:** horizontal scroll of 6 TemplateCards (§7) + `Saare templates dekho →`. Free/Paid tags visible.
5. **Pricing preview:** monthly/yearly toggle + 4 PlanTickets (§6.2) summarised, link to `/pricing`. Prices from API/config — if unset, show `Jald aa raha hai` state, never fake numbers.
6. **"Kiske liye hai"** — business-type chips (Salon, Café, Clinic, Boutique, Coaching, Kirana, Repair, Restaurant…) linking to filtered templates. No fake testimonials/logos/stats anywhere.
7. **FAQ ledger** (accordion, ruled rows): domain mera hoga ya aapka? / plan band karun toh website? / Hindi mein chalega? / payment kaise? / template badal sakta hoon? Answers honest, no guarantees (no "Google par #1 rank" promises).
8. **Final CTA band:** ink bg, Fraunces paper headline *"Aaj hi dukaan online karo."* + CTA + WhatsApp contact link (config).
9. **Inquiry strip** (also on service pages): name, mobile (WhatsApp), business type, service interest → creates admin inquiry. Inline success state with reference number.

### 3.2 `/services/[slug]` ×4 (website, whatsapp, social-media, ads)
Shared template, distinct content per service (no copy-paste filler):
- Eyebrow `SERVICE 0X`, H1 outcome-led (Website: *"Template chuno, jawab do, website taiyaar."*; WhatsApp: *"Customer se WhatsApp par seedhi baat."*; Social: *"Instagram/Facebook par roz dikho."*; Ads: *"Sahi customer tak, sahi kharch mein."*)
- "Ismein kya milta hai" — ledger checklist (included) and "kya nahi milta" (honest exclusions) two-column ruled list.
- How it works (3 steps specific to service), relevant templates (website page) or sample deliverables list (others — describe, don't fake screenshots).
- Plan ticket for that service (monthly/yearly toggle) + inquiry form pre-filled with service.
- FAQ (3–4 service-specific).

### 3.3 `/templates` and `/templates/[slug]` — §7.
### 3.4 `/pricing`
- Monthly/Yearly toggle (yearly shows per-month equivalent + "2 mahine free" ONLY if pricing config actually says so).
- 4 PlanTickets side by side (scroll-snap on mobile), feature ledger per plan, `Plan chuno` → checkout (login gate).
- Comparison table (ruled, mono ticks `✓`/`—`) across 4 services.
- Paid templates note + domain note (subdomain free with plan if config says so; own domain extra) — all numbers from config/API.
- Billing FAQ: GST invoice, cancel, refund (link policy), payment methods actually supported.

### 3.5 `/how-it-works`
Full journey page: 4 stages with coded UI snippets (plan → builder → domain → dashboard Active/Upgrade), time expectations honest ("website banana ~9 minute ka target hai; domain judne mein kuch ghante lag sakte hain" — DNS propagation explained simply). CTA at each stage end.

### 3.6 `/contact`
Inquiry form (name, WhatsApp number, business name/type, city, service, message), contact channels from config, response-time expectation only if team commits to it. Success = reference number + "team WhatsApp karegi" (only if true).

### 3.7 Legal: `/privacy`, `/terms`, `/refund`
Plain-language, readable (max 720px, ruled headings). Content supplied/approved by owner — frontend renders MDX/markdown from repo, with `Last updated` date. No lorem ipsum shipped.

### 3.8 Auth: `/login`, `/signup`, `/forgot-password`
Split layout: left paper form, right ink panel with ledger motif + 3 factual bullets. Signup fields: name, mobile (WhatsApp), email, password, business name. OTP vs password per backend decision — UI supports both flows (OTP 6-box mono inputs). Errors inline, Hindi-simple messages.

---

## 4. Client dashboard — `/dashboard`

Layout: left sidebar 248px paper-2 (mobile: bottom tab bar — Home, Website, Billing, Settings + "More" sheet), top bar with business name, domain (mono), plan status stamp, avatar menu. Content max 1080px, paper bg.

- **`/dashboard` (Home):** 
  - If domain not set: **Domain setup card first** (PDF Step 1) — 3 option tiles (§4.1), cannot be dismissed until done or explicitly skipped.
  - **Services ledger** (the heart, per PDF Step 3): ruled rows — Website Builder / WhatsApp / Social Media / Ads (+ GEO/AI row only if seeded, labelled `Jald aa raha hai`). Each row: colour chip, name, status stamp (`ACTIVE` teal stamp / `UPGRADE` empty box button), renewal date mono if active, primary action (`Kholo →` if active, `Upgrade karo` if not). Inactive rows visible but muted (PDF: "stay visible but are not highlighted") — ink-3 text, no colour chip fill.
  - Website status card: live URL (mono, copy button), last edited, `Website edit karo` → builder refine, preview thumbnail.
  - Billing snapshot: next renewal, last invoice, link to billing.
  - Setup checklist (domain ✓, website published, WhatsApp number added…) as ledger ticks with progress rule.
- **`/dashboard/domain`** — §4.1 wizard + current domain status (Connected / Pending DNS / Not set) with re-check button.
- **`/dashboard/billing`** — plan(s) active, cycle, renewal, invoice list (download PDF), upgrade/change plan → checkout.
- **`/dashboard/settings`** — business profile (name, type, city, WhatsApp, email), password, notification prefs.
- Service pages: `/dashboard/services/whatsapp|social-media|ads` — if active: status, what team is doing (deliverables list from admin), assets/requests form; if inactive: upgrade pitch + price + checkout CTA. (Phase 1 = service-request/status surface; deep automation is out of scope.)

### 4.1 Domain wizard (PDF Steps 1–2, exact)
Step 1 — choose one (3 large radio tiles, plain language):
1. **Free address lo** — `aapkidukaan.agentluice.com` — live availability check as they type (debounced, mono input with suffix fixed), ✓/✗ inline.
2. **Naya domain kharido** — search box → results list (`.com`, `.in`, `.co.in`…) with price/year mono + `Buy` → checkout line item. Availability/price from backend registrar API; if API not live, tile shows `Team ke through milega — inquiry bhejo` fallback (never fake availability).
3. **Apna domain hai** — enter existing domain → Step 2.
Step 2 — connect (only for own domain): 3 tabs — **Manual DNS** (table of records to add: Type/Host/Value mono with copy buttons, explained as "ye 2 line apne domain wale account mein daalni hain"), **Namecheap**, **Cloudflare** (step lists specific to each, with "ye kaam team bhi kar degi — WhatsApp karo" escape hatch). `Check karo` button → polling status: Pending (amber, "kuch ghante lag sakte hain") → Connected (teal stamp thunk).
Step 3 — done: stamp animation, live URL, CTA `Website banao` / `Dashboard par jao`.

---

## 5. AI Website Builder — `/dashboard/builder`

Full-screen app shell (no sidebar): top bar (logo, draft name, autosave status mono `Saved 14:02`, Exit), step ledger on left (desktop) / progress rule + step label (mobile), canvas right. Zustand store + localStorage draft; every step resumable. Honest timer: shows elapsed `03:24` with copy *"Target ~9 minute"* — a guide, not a guarantee countdown that shames.

**Step 1 — Template chuno** (`/builder/templates`): grid of TemplateCards (§7) filtered by business type (pre-filtered from signup business type), Free included vs Paid (price + lock; buying inline via checkout sheet, returns to builder). `Preview` opens full preview (§7). Selecting → Step 2. Selected card gets ink border + stamp `CHUNA GAYA`.
**Step 2 — Apni dukaan ke baare mein batao** (`/builder/details`): guided form, one topic per screen-section with fixed prompt suggestions (PDF requirement) as tappable chips above each field:
  - Business name, type, city/area, tagline (chips: e.g. salon → "Style jo sabko pasand aaye" — editable, never forced)
  - Services/products list (repeatable rows: name + price optional; chips suggest common items per business type)
  - About (2–3 lines; chip starters), timings, phone/WhatsApp, address, Instagram link (optional)
  - Photos: upload logo + up to N photos (drag-drop, preview, remove); "photo nahi hai? Template ki photo chalegi, baad mein badal lena."
  - Style choices: colour palette swatches derived from template (3–4 curated, not a colour picker free-for-all), font pairing fixed per template.
  Validation gentle: required = business name, type, WhatsApp. Everything else skippable with "baad mein" — progress never blocked by optional fields.
**Step 3 — Website bann rahi hai** (`/builder/generate`): generation ledger — steps tick off in mono (`Design taiyaar ✓ · Aapki jaankari lag gayi ✓ · Pages ban gaye ✓ · Mobile ke liye theek kiya ✓`) driven by real API progress events (SSE/polling); if backend is instant, minimum 2.5s staged reveal so it feels crafted, not fake-long. Error → retry + "aapka data safe hai" + support link.
**Step 4 — Dekho aur theek karo (Refine)** (`/builder/refine`): live preview iframe/pane with Desktop/Mobile toggle, page tabs (Home/Services/About/Contact as template defines). Left panel: edit text fields inline (click-to-edit in preview where feasible, else field list), swap photos, change palette, reorder sections (up/down buttons — accessible, no drag-only), regenerate a section with fixed prompt chips (e.g. "Headline aur zor-daar karo", "Offer wala banner jodo") + one free-text prompt box. Every change autosaves draft; `Publish karo` primary CTA.
**Step 5 — Publish** (`/builder/publish`): if domain set → publish to it, success stamp + live URL + WhatsApp share button (wa.me share text prefilled) + QR code of site URL (nice for shop counter). If domain not set → route into domain wizard (§4.1) then publish. Unpublish/edit-later clearly available from dashboard.

Generated site render: `/s/[subdomain]` (and custom domain via backend routing) — template components rendered from structured site JSON (sections array), SEO meta from business data, WhatsApp float button, call button, timings, map link. Must be fast, mobile-first, accessible — this is the client's shopfront.

---

## 6. Checkout, plans, invoices (client-facing)

### 6.1 `/checkout`
Order summary as a **receipt**: ruled lines (plan/template/domain), cycle, subtotal, GST (rate from config), total mono big; perforated edge; payment method per backend (Razorpay/etc. — frontend integrates provider checkout, never collects card details itself). States: processing (disable + ledger spinner), success (stamp `PAID`, invoice link, next-step CTA), failure (plain reason + retry, order preserved). Promo/coupon field only if backend supports it.

### 6.2 PlanTicket component
Ticket-shaped card: top zone (service chip + name Fraunces + one-line outcome), perforation rule with side notches, price zone (₹ mono large, `/mahina` or `/saal`, yearly shows monthly-equivalent small), feature ledger (✓ lines), CTA. Monthly/yearly toggle animates price with a flip, not a fade-to-generic.

---

## 7. Template library & TemplateCard

- `/templates`: filter bar (business type chips, Free/Paid toggle, search), grid 3-col desktop / 2 tablet / 1 mobile (cards are tall — preview matters). Sort: Recommended / Free first / Price.
- **TemplateCard:** preview area = **real scaled render** of template homepage (iframe thumbnail or generated screenshot from seed data — never stock image), browser-chrome top bar with mono fake URL (`salon-template.agentluice.com`), name Fraunces, business-type tag, palette dots (3), Free (`Plan mein shamil` teal tag) or Paid (₹ price mono + brick `PREMIUM` tag), buttons `Preview` + `Ye template lo`. Hover: preview slowly scrolls (desktop only, reduced-motion off).
- `/templates/[slug]`: full preview (desktop/mobile toggle, live iframe of seeded demo site), "ismein kya-kya hai" section list, palette/font info, price/free status, CTA (buy/use → signup/checkout/builder), related templates.
- Demo content inside templates: clearly sample businesses (e.g. "Sharma Hair Studio — Sample") — never presented as real clients.

---

## 8. Admin / team CRM — `/admin`

Layout: dark `--night` sidebar (logo, nav: Overview, Inquiries, Orders, Invoices, Clients, Templates, Plans, Settings), light paper content, dense but ruled. Role-gated (admin/team) by backend; UI hides what role can't do.

- **`/admin` Overview:** stat ledger row (Inquiries today, Open orders, Revenue this month, Active clients — mono numerals, delta vs last month), Recharts bar (orders/revenue 6 months, flat ink/marigold), plan-mix list, latest inquiries mini-table, pending tasks (domains pending, websites unpublished).
- **`/admin/inquiries`:** TanStack table — date, name, WhatsApp (click-to-wa.me), business, service interest chip, source page, status pill (New/Contacted/Converted/Closed — inline change, optimistic), row expand → notes + convert-to-client/order action. Filters: status, service, search, date. Bulk status change.
- **`/admin/orders`:** table — order no. mono, client, item (plan/template/domain), cycle, amount, payment status, fulfilment status (Pending/In progress/Delivered), actions (mark delivered → activates client service, view invoice).
- **`/admin/invoices`:** table + create invoice form (client, line items repeatable, GST, due date), statuses Draft/Sent/Paid/Overdue (brick), send (email/WhatsApp link), download PDF, mark paid (stamp animation).
- **`/admin/clients`:** list + client detail (business, domain status, services Active/Inactive toggles with confirm, orders/invoices history, notes). Service activation here is what flips the client dashboard stamp.
- **`/admin/templates` & `/admin/plans`:** CRUD-lite — name, type, free/paid, price, active toggle, prompt-suggestion sets per template (the fixed chips builder uses). Price edits confirm + audit note.
- Admin empty states guide action ("Abhi koi inquiry nahi — website live hote hi yahan dikhengi").

---

## 9. States — every screen, no exceptions

| State | Pattern |
|---|---|
| Loading | `SkeletonLedger`: ruled grey-paper rows/shapes matching final layout (no spinner-only screens, no shimmer gradients — flat pulse) |
| Empty | Ink line-icon in ruled square + one-line Hindi-simple explanation + one CTA. Never blank, never "No data found" |
| Error | Brick-soft panel, plain reason ("Internet slow lag raha hai / Server se jawab nahi aaya"), Retry button, support WhatsApp link. Form errors inline under field, aria-describedby |
| Success | Teal stamp / tick ledger + what happens next + reference number where relevant (inquiry/order/invoice) |
| Offline/slow | Toast on reconnect; builder draft safe in localStorage with "draft save hai" reassurance |
| Permission | Client hitting inactive service → upgrade pitch (not 403 wall). Admin role lacking access → hidden nav + plain message |

Toasts (Sonner, restyled): paper bg, 1px ink border, mono uppercase title, auto-dismiss 4s, action button where useful (Undo for status changes).

---

## 10. Seed content structure (no invented claims)

All seed/config in `lib/seed-content.ts` + API-backed once backend ready. **Prices are config values set by owner — frontend ships with `null` → "Jald aa raha hai" UI, never placeholder ₹999-style fake pricing.** No testimonials, client logos, user counts, ratings, or "trusted by" until real and approved.

```ts
type PlanSeed = {
  slug: 'website'|'whatsapp'|'social-media'|'ads';
  name: string;               // "Website"
  tagline: string;            // Hinglish outcome line
  colour: string;             // service chip token
  monthlyPrice: number|null;  // INR, owner-set
  yearlyPrice: number|null;
  features: string[];         // included ledger lines (truthful, deliverable)
  exclusions: string[];       // honest "ismein nahi hai"
  faqs: {q:string;a:string}[];
};
type TemplateSeed = {
  slug: string; name: string;
  businessTypes: string[];    // ['salon','spa']
  tier: 'free'|'paid'; price: number|null; // one-time, owner-set
  palette: {name:string; colours:string[]}[]; // 3-4 curated options
  sections: string[];         // ['hero','services','gallery','about','timings','contact']
  promptSuggestions: {        // FIXED chips per PDF, per field
    tagline: string[]; services: string[]; about: string[]; refine: string[];
  };
  demo: { businessName: string; /* sample data, labelled Sample */ };
  previewUrl: string;         // /s/demo-[slug]
};
```
Seed at least 6 templates across types (salon, café/restaurant, clinic, boutique, coaching, services/repair) so library/builder feel real on day one; each with full prompt-suggestion sets in Hinglish.

Copy tone rules: owner ki bhasha — short sentences, Hinglish headlines, simple English/Hindi body, analogy for every technical term, prices and time always explicit, no hype words, no false urgency ("sirf aaj!" banned unless true), no ranking/income guarantees.

---

## 11. Mobile & accessibility

**Mobile (majority of owners will use phones):**
- Marketing: sticky bottom CTA bar on service/pricing pages (`Plan chuno` + WhatsApp icon button), thumb-reachable; tables → stacked ledger rows; template grid 1-col with large previews.
- Client dashboard: bottom tab bar; service rows full-width tap targets ≥56px.
- Builder mobile: one question per screen feel, sticky Next/Back bar, preview toggle prominent; prompt chips wrap, horizontally scrollable if long.
- Admin mobile: usable read + status-change; dense tables become card-rows; full CRUD optimised for desktop (state this in UI politely, don't break).
- Test widths: 360, 390, 768, 1024, 1280. No horizontal scroll anywhere; tap targets ≥44px; inputs 16px font (no iOS zoom).

**Accessibility (WCAG 2.2 AA target):**
- Semantic landmarks, one H1/page, skip-to-content link, visible focus (§1.4), keyboard-complete builder/admin (Radix handles menus/dialogs; custom steppers get arrow-key + aria-current).
- Colour never sole signal: Active = stamp text + colour; status pills have text; form errors have icon + text.
- Contrast per §1.2; alt text for template previews ("Salon template homepage preview"); aria-live for generation progress, availability check, toasts; labels on every input (no placeholder-as-label).
- Language: `lang="en-IN"`, Hindi phrases wrapped `lang="hi"` where Devanagari used.

**Performance:** marketing SSG + image optimisation (`next/image`), font subsetting, route-level code splitting (admin/recharts never in marketing bundle), template preview iframes lazy-loaded. Budget: marketing LCP < 2.5s on mid Android/4G.

---

## 12. Anti-generic rules — merge gate checklist

**Banned (instant fail):**
- Purple/blue (or any) gradients, glassmorphism, glowing orbs/blobs, mesh backgrounds
- Default shadcn/Tailwind look: zinc greys, `rounded-2xl shadow-lg` cards, Inter everywhere
- Three identical feature cards with icon-in-coloured-circle + "Lorem"-style filler ("Boost your productivity", "Seamless experience", "Cutting-edge AI")
- Stock photos, AI-generated people, fake testimonials/logos/stats/ratings, fake prices
- Emoji as icons, rocket/sparkle clichés, "✨ AI-Powered ✨" badges
- Centred-everything layouts, hero = headline + sub + 2 buttons + dashboard screenshot in browser frame with gradient glow (our hero preview is a working mini-builder on ledger paper — keep it that way)
- Dark-mode SaaS dashboard with neon accents

**Required (must be present):**
- [ ] Ledger identity visible: ruled lines, numbered entries, mono numerals, stamp statuses
- [ ] Fraunces display + Jakarta body + Plex Mono data — no fallback-font screens
- [ ] Asymmetric/editorial layout on marketing; density + rules in app
- [ ] Hinglish, owner-simple copy; every technical term explained with analogy
- [ ] Real coded product previews instead of decorative imagery
- [ ] All states built: loading skeleton, empty, error, success (§9)
- [ ] Mobile checked at 360px; keyboard + focus checked; reduced-motion respected
- [ ] Prices/claims only from config/API; `null` price → honest "jald aa raha hai"

---

## 13. Component inventory (build order)

1. **Foundations:** tokens/theme, fonts, `Button`, `Input`, `Textarea`, `Select`, `Checkbox`, `Switch`, `RadioTiles`, `StampBadge`, `StatusPill`, `Money`, `Eyebrow`, `LedgerSection`, `EmptyState`, `ErrorState`, `SkeletonLedger`, toast setup.
2. **Marketing:** `Header`, `Footer`, `HeroBuilderPreview`, `ServiceLedgerRows`, `StepLedger`, `PlanTicket`, `BillingToggle`, `TemplateCard`, `FaqLedger`, `InquiryForm`, `CtaBand`.
3. **Auth/checkout:** `AuthShell`, `OtpInput`, `ReceiptSummary`, `CheckoutForm`.
4. **Client:** `DashboardShell` (+mobile tab bar), `ServiceLedgerRow`, `DomainWizard` (3 tiles, availability input, DNS record table, connect tabs, status poller), `BillingList`, `UpgradePitch`.
5. **Builder:** `BuilderShell` + step ledger, `TemplatePicker`, `PromptChips`, `AnswerForm` sections, `PhotoUploader`, `PalettePicker`, `GenerateLedger`, `SitePreview` (device toggle), `RefinePanel`, `PublishSuccess` (+QR, WhatsApp share).
6. **Generated site:** section renderers (Hero/Services/Gallery/About/Timings/Contact/WhatsAppFloat) driven by site JSON + template theme.
7. **Admin:** `AdminShell`, `StatLedger`, `CrmTable` (TanStack wrapper), `InquiryDrawer`, `OrderActions`, `InvoiceForm`, `ClientDetail`, `TemplateAdminForm`, `PlanAdminForm`, charts.

**Definition of done per screen:** matches this spec's layout/copy tone, all §9 states, mobile + keyboard pass, anti-generic checklist (§12) signed off in PR description with screenshot at 1280 + 360.
