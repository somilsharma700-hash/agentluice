# 150 — Marketing website redesign (blue/white, 2026-12-21)

User final decision: colours/design = AgentLuice own blue/white
(paper #f8fafc, surface #ffffff, ink #0b1220, accent #2563eb).
Reference image = placements/UI-UX only — NOT green/ivory.
Scope: public pages only. Admin/dashboard/analytics/revenue untouched
(other lane). No push by this lane; parent pushes.

## Design layer (src/app/globals.css, appended, .pub-* scoped)
- .pub-hero soft blue radial wash on white→paper; .pub-chip pill
  (accent-soft bg, accent-deep text); .pub-card radius 18 + soft
  shadow; .pub-card-hover lift + blue border (reduced-motion safe);
  .pub-icon 42px accent-soft chip; .pub-band accent-soft gradient
  radius 24; .pub-faq card; .pub-step-num blue number tile;
  .pub-header white glass + blur; .pub-footer white→paper;
  .pub-auth ink→navy gradient radius 24; .pub-frame radius 20;
  .pub-toggle shadow. Admin-shell styles untouched; no .panel change
  (shared with dashboard/admin).

## Per page (purpose-built, same data/links/forms/SEO)
- Home (page.tsx): editorial hero left copy + right real template
  preview (existing) on .pub-hero, audience chip, dashboard note as
  card; 5-service strip = 5 price cards (1 col phone / 2 sm / 5 lg,
  icon, plain line, first inclusion, monthly+yearly price, arrow);
  NEW builder band (solutions split: copy left, builder/templates
  CTAs right, existing facts only); templates row cards; how-it-works
  4 steps (approve split out, same facts) numbered tiles; trust
  cards; FAQ as cards; final CTA .pub-band; section rhythm py-12/16.
- Plans (plans/page.tsx + plans-client.tsx): monthly/yearly toggle
  shadowed pill (logic untouched), 5 price-summary cards, goal box
  card, each plan = pricing card (recommended = .pub-band, others
  .pub-card), compare table card; bottom info cards.
- Templates: filter bar card, preview frames radius 20, empty-state
  card, spacing.
- Builder intro: 4-step strip card, template frames radius 20,
  included sections cards, spacing.
- Services (service-page.tsx, all 5: WhatsApp/Social/Ads/GEO +
  builder-website): price panel, included panel, comparison table,
  proof figure → .pub-card; each layout keeps its own structure.
- How-it-works: 5 steps as numbered cards (sticky editorial head kept).
- About / Trust: editorial sections → cards.
- FAQ: accordion items → .pub-faq cards (library-bits FaqAccordion,
  only used by /faq), 44px trigger.
- Contact: form card, spacing (form/config untouched).
- Login/Signup shells: brand panel .pub-auth, form .pub-card
  (fields/actions untouched).
- Header (marketing only, client-bits Header): glass white.
  Footer (buyer-trust SiteFooter): .pub-footer, more air;
  BuyerTrust panel → .pub-card (also shows on checkout, same style).

## Preserved exactly
- Prices DB/catalogue-driven, untouched: Website 999/9990,
  WhatsApp 1499/14990, Social 4999/49990, Ads 5999/59990,
  GEO 1499/14990 (monthlyPaise verified in src/lib/catalog.ts:
  99900/149900/499900/599900/149900; yearly = DB yearlyPaise).
- All functionality/forms/links/SEO metadata; no invented
  testimonials/counts/guarantees; demo contact config untouched;
  no fake buttons (builder band CTAs go to /builder, /templates).
- Contrast: existing AA tokens (ink-soft #475569, accent-deep
  #1d4ed8 small text); keyboard focus ring unchanged (global).

## Verification (this lane)
- `npx tsc --noEmit` exit 0.
- Grep green/ivory tokens (#14532d, cream, ivory, #fefce8…) in all
  changed public files: none.
- Grep `.pub-` in src/app/admin + src/app/dashboard: none.

## NOT TESTED
- Visual phone + laptop (all public pages, header/footer, strip
  5-col, builder band, pricing cards, FAQ cards) — parent browser.
- Live build/deploy — parent pushes and verifies.
- Score: builder does not score.
