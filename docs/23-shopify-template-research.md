# 23 — Shopify Theme Store Deep Research → Louis Agent Template Library Plan

**Date:** 18 December 2026  
**Scope:** Research only. No code changes.  
**Product context:** Louis Agent / AgentLuice strategy PDF (`~/workspace/your_files/AgentLuice_Strategy_Fixed.pdf`): monthly/yearly Website, WhatsApp, Social Media and Ads plans; Website delivered by AI builder — client picks a template first, builds with fixed prompt suggestions per template, ~9-minute target, connects domain, goes live. Basic templates included with plan; paid templates are premium designs “in the style of Shopify themes”, purchased separately with checkout. The PDF gives **no actual plan or template prices** — therefore every Louis Agent price in this doc is a labelled test hypothesis, not a final price.

**Evidence rule (quality gates):** Facts below are tied to sources [S1]–[S12]. Anything not directly sourced is marked **UNVERIFIED** or **HYPOTHESIS / JUDGEMENT**. Secondary counts/prices are dated and must be re-checked before publishing any claim.

---

## 1. Executive verdict

1. **Copy Shopify’s system, not its catalogue size.** Shopify’s strength is not “1,395 themes”; it is the combination of (a) industry + catalog-size + feature filters, (b) one theme sold as several style **presets**, each with its own demo store, (c) try-before-you-buy in the merchant’s own store, (d) sections/blocks editing without code, and (e) a strict quality/support bar for paid themes. Louis Agent should copy those five mechanics at Indian local-business scale.
2. **Do not launch with dozens of unique templates.** Launch with **8 reusable design systems → 20 template listings: 12 included (basic) + 8 paid**. One included template for each of 12 priority categories, plus one paid premium variant for the 8 categories with the highest willingness-to-pay. This mirrors Shopify’s preset model: listings multiply without multiplying codebases.
3. **Paid must mean visibly and functionally better, not just prettier.** On Shopify, paid themes earn money through merchandising/conversion features, more sections/presets, developer support and updates — not colour swaps. For Louis Agent, paid = richer sections (booking/menu/catalogue/lead modules), stronger art direction, more presets, priority template support and updates while the plan is active.
4. **Pricing honesty is a feature.** Shopify: one-time theme fee, separate from subscription, one store, final sale, but try first. Wix: templates bundled into subscription. Envato: per-item licence + time-limited support. Louis Agent must state, on the template card itself: one-time or recurring, per business/website or not, what happens if the Website plan lapses, GST/tax treatment, refund/switch rule, and whether updates/support are included. Never say “lifetime” unless the site/template genuinely remains usable after cancellation.
5. **Indian local-business translation:** the winning CTA is not “Add to cart” for most categories; it is **Call + WhatsApp + Book/Order/Enquire**, with Google Maps, timings, price/menu/service list, gallery and reviews up front. Templates must be mobile-first and demoed with realistic Indian business content (no lorem ipsum, no fake ratings presented as real).

---

## 2. Benchmark scorecard (Gate B)

Benchmarks: **Shopify Theme Store** (paid-theme marketplace + preset/demo/try-before-buy system) and **Wix** (templates bundled in subscription, India pricing). Louis Agent current template library state was not in scope to audit here, so “current” is marked unknown rather than invented.

| Dimension | Shopify (benchmark) | Wix (benchmark) | Louis Agent target | Gap / next step |
|---|---|---|---|---|
| Catalogue organisation | Industry, catalog size, feature, price filters; sort by relevance/newest/price [S1] | 2,000+ templates by type/industry [S9] | Category + goal (bookings/orders/leads/catalogue) + included/paid filters | Behind — build filter model in §7 |
| Free/included vs paid | 24 free (all Shopify-made); paid $100–$500 one-time [S1] | Templates included; paid plan unlocks domain/branding/payments [S9] | 12 included + 8 paid at launch | Behind — launch set in §6 |
| Preview | Live demo store per preset; desktop/mobile toggle; try in own store with own products before buying [S1][S4] | Editor/template preview (detail UNVERIFIED here) | Live demo + mobile preview + “preview with my business details” before checkout | Behind — UX spec in §8 |
| Editing model | Sections + blocks, no code [S1] | Drag-and-drop editor [S9] | Fixed prompts mapped 1:1 to sections/blocks per template | Equal in concept, unproven in build — prompt map in §6.4 |
| Quality bar | Review of features/performance/accessibility/design/support docs [S1]; Lighthouse ≥60 performance, ≥90 accessibility [S3] | UNVERIFIED in this research | Internal template acceptance checklist (§9) | Behind — adopt checklist before launch |
| Support/updates | Paid: developer support + updates; reply within 2 business days required [S3][S5] | 24/7 customer care on paid plans [S9] | Template support SLA + update policy stated on card | Behind — policy decision needed (§7.3) |
| Local-business fit | Built for e-commerce catalogues; services is only 1 of 20 industries [S2] | Generalist | Salon/clinic/coaching/restaurant-first, WhatsApp/call CTA, Maps, timings | **Ahead by focus if executed** — this is the differentiation |
| Pricing clarity | One-time, one store, separate from subscription, final sale [S1] | Subscription; yearly shown per month, taxes extra [S9] | One-time template fee + plan, both stated plainly | Behind — wording in §7.2 |

**Score (planning maturity vs benchmark, judgement): 4/10 today** — strategy exists (basic vs paid, prompt-per-template), but catalogue taxonomy, preview/try flow, licence wording, quality bar and pricing tests are not yet defined. This doc closes the planning gap; score should be re-measured after a clickable template-library prototype is tested with 5–10 target business owners (test design in §10).

---

## 3. How the Shopify Theme Store actually works

### 3.1 Catalogue size — read the number carefully

- Shopify’s own blog (Nov 2026) says the Theme Store has **1,395 themes**, filterable by free/paid, industry, catalog size and features, sortable by relevance, newest, or price [S1].
- **Important nuance:** each **preset** of a theme gets its own listing page and demo store [S2]. Secondary counts therefore report far fewer unique themes than listings — e.g. ~329–360 unique themes behind ~1,371–1,395 listings, counted late Nov 2026 [S6][S7]. **UNVERIFIED as an official Shopify figure** (Shopify does not publish a unique-theme count in the sources checked), but the preset-listing mechanism itself is official [S2].
- **Lesson for Louis Agent:** never market a listing count inflated by presets as “20 unique designs” if they come from 8 systems. Say “20 templates” only if each is a genuinely distinct, demoed starting point; internally track systems vs presets so quality work is not duplicated.

### 3.2 Categorisation: industry × catalog size × features

**Industries (20, official list):** Art, Auto, Bags, Beauty, Clothing, Electronics, Entertainment, Food and drink, Garden, Hardware, Home, Jewelry and accessories, Kids, Office, Pets, Services, Shoes, Sports, Toys, Wellness [S2]. Each preset picks **one primary industry**; demo-store imagery must represent that industry; industry tags drive filters, search and recommendations [S2].

**Catalog size (4 filters):** 1 product; Few (2–10); Some (11–100+); Lots (500+) [S2]. Each preset declares the catalog size it suits best, even though it can be customised for others [S2].

**Feature filters:** merchants filter by features such as colour swatches or mega menus [S1]. Developers may only tag features the theme supports **without additional code**, and Shopify warns against feature-stuffing: include only features most useful to the target segment, because relevance affects ranking/recommendations and setup ease [S2]. Official feature-tag groups include [S2]:

- **Merchandising:** high-resolution images, image galleries, hotspots, rollover, zoom, lookbooks, slideshow; colour swatches, ingredients/nutritional info, product options/tabs/videos, shipping info, size chart, usage info; animation.
- **Marketing & conversion:** cross-selling, quick view, recently viewed, recommended products, stock counter, store locator; back-in-stock alerts, customisable contact form; blogs, event calendar, in-menu promos, press coverage, product badges, promo banners/popups/tiles.
- **Trust/social proof:** age verifier, FAQ page, product reviews, trust badges.
- **Cart & checkout:** cart notes, gift wrapping, in-store pickup, quick buy, slide-out cart, sticky cart.
- **Product discovery:** back-to-top, breadcrumbs, collection navigation, enhanced/predictive search, infinite scroll, mega menu, product filtering/sorting, sticky header; recently viewed, recommended products.

**Translation:** Louis Agent needs the same three-axis filter logic, but with local-business axes (§7.1): business category × business goal × must-have modules (booking, menu, catalogue, price list, gallery, Maps, WhatsApp ordering…).

### 3.3 Free vs paid split and pricing model

- **Free:** 24 free themes, made by Shopify; theme stays free, but launching/selling requires a paid Shopify plan [S1]. (Starter plan is restricted to one theme; Basic+ unlocks choice [S1].)
- **Paid:** made by independent developers, reviewed by Shopify before listing (features, performance, accessibility, design, documentation, support) [S1]. **Price range $100–$500 USD, paid once, lifetime licence for one store, separate from the Shopify subscription; purchases are final sale / non-refundable** [S1]. Developer pricing guidance confirms themes are priced $100–$500 in $10 increments, factoring in settings, design level, catalog size and development effort — **including the cost of providing high-quality support** [S2].
- Secondary price-distribution counts (late Nov 2026, **UNVERIFIED officially**): most common price ~$320; median ~$300–$320 [S6][S7]. Treat as directional only.
- India context (secondary, dated Dec 2026): Shopify Basic in India reported at ₹1,499/month billed yearly or ₹1,994/month billed monthly, before GST [S10]. So a mid-priced paid theme ($300+) costs roughly **many months of the platform subscription** — paid themes are a serious, considered purchase, which is exactly why try-before-buy exists. **Do not convert $→₹ in marketing without a dated exchange-rate source.**

### 3.4 Licensing

- A Theme Store purchase is **licensed exclusively to the store where the purchase was made**; Theme Store themes cannot legally be bought elsewhere; unlicensed themes get no support/updates and can trigger account restrictions/locks [S5 — licensing page, via search result; re-verify exact wording before quoting in legal copy].
- Additional storefronts need separate licences [S1]. Transfer to another store is narrow: same account owner, closing the original store, which then cannot reopen [S5]. Plus/expansion stores each need their own licence [S5].
- **Translation:** Louis Agent paid template = licence for **one business website**. A second location/brand = second licence (or a clearly priced multi-location add-on). Decide transfer rules before selling (business sold, domain changed, plan reactivated) — see §7.3.

### 3.5 Presets and demo stores

- A **preset** is a pre-configured style variation of one theme (colours, typography, layout/settings, demo homepage) — same underlying theme files/sections, different starting look and demo content. One purchase covers the theme; switching presets does not require paying again (secondary explanation [S11]; mechanism consistent with official listing rules [S2]).
- Each preset listing requires: its own listing page tailored to a specific merchant segment; a **complete, fully functioning demo store** using that preset; one desktop + one mobile homepage screenshot (mobile must not duplicate desktop); alt text; a tagline of ≤70 characters describing purpose/style/benefit — not features, not technical jargon, not “world’s best/stunning/amazing” hype [S2].
- Demo-store quality is a review criterion: realistic business, professional images, original text, **no lorem ipsum/placeholder**, sections that logically fit the business type [S3]. Common rejection reasons include demo stores that don’t clearly demonstrate functionality, use unrealistic cases, or run an outdated theme version [S3, via search result].
- Listing pages also carry: 3 highlights (first may be a ≤2-minute video), feature tags, price, developer support/documentation links, and optionally up to 5 real stores using the theme (with permission) [S2].

### 3.6 Sections / blocks model

- Page layout = **sections** (large areas: slideshow, newsletter, product grid, FAQ…) containing **blocks** (headings, images, buttons, slides, FAQ items…). Merchants add, rearrange and customise without code; availability depends on theme/version [S1]. Only one theme is published at a time; others sit as drafts [S1].
- Theme Store themes must support sections on all JSON templates (except customer accounts, gift card, checkout) and a mandatory feature set (faceted filtering, predictive search, multi-level menus, newsletter, related/complementary products, rich media, country/language selectors where applicable, etc.) [S3].
- **Uniqueness rule:** a theme must be fundamentally different from others — not achievable by colour/typography/spacing swaps or adding a few sections to another theme [S3]. Cosmetic clones are rejected.
- **Translation:** Louis Agent’s fixed prompt suggestions should map to sections/blocks exactly like this: each template declares its section list; each prompt edits one section/block group (“Change hero headline”, “Add 3 services with prices”, “Add WhatsApp booking button”). That keeps the ~9-minute promise credible: the AI fills a known structure instead of inventing a layout per prompt.

### 3.7 What makes premium themes worth paying for

From official feature tags, review criteria and example listings [S1][S2][S3], paid value comes from:

1. **Conversion/merchandising depth** free themes lack or limit: quick view/buy, sticky/slide-out cart, cross-sell/recommendations, stock counters, promo systems, lookbooks/hotspots, advanced filtering/mega menus for large catalogs.
2. **More design range:** more sections, more presets, stronger art direction for a specific segment (e.g. editorial fashion, premium jewellery) — with the uniqueness rule preventing clone listings [S3].
3. **Trust and support:** named developer, documentation, support obligation, updates [S1][S3].
4. **Quality assurance:** performance/accessibility floors and design/UX review before listing [S1][S3].

Secondary comparisons claim free themes ship ~15–20 section types / 2–4 presets vs paid ~35–50+ sections / 5–15+ presets [S12]. **UNVERIFIED** — do not quote these numbers; the directional point (paid = materially more sections/presets/features) is consistent with official feature tagging.

**Anti-lesson:** if Louis Agent’s paid template is only a colour/font variant of a basic one, it fails Shopify’s uniqueness test in spirit and will feel like a paywall trick. Paid templates need extra modules + distinct art direction (§6.3).

### 3.8 Updates and support expectations

- Paid themes: **developer provides support and updates**; contact/docs on the listing [S1]. Developers must reply to merchant support requests **within two business days** and assist with theme-related questions [S3].
- Developers are required to provide **ongoing updates** to remain on the Theme Store; updates carry version numbers + release notes, are reviewed, and are spaced (minimum ~4 weeks between updates; new themes may update every 2 weeks for the first 2 months) to avoid update fatigue [S3, via search result — re-verify before contractual use].
- Free Shopify themes: Shopify Support may help with certain predefined customisations; Basic+ includes up to 60 minutes of free design support in 15-minute increments; Shopify does not write custom code [S5, via search result].
- Updates for licensed Theme Store themes are added without repurchasing; editor settings carry over; unlicensed/outside-store themes are not eligible (secondary summary [S11], consistent with [S5]).
- **Translation:** every Louis Agent template card should show: version, last updated date, “updates included while Website plan is active” (or whatever policy is chosen), support channel + response-time promise, and a changelog. Support cost must be priced into paid templates, as Shopify explicitly tells developers to do [S2].

### 3.9 Preview / try-before-buy UX

- **View demo** on the listing → live demo store; desktop/mobile icons toggle layouts; Shopify advises browsing a collection and product page on both sizes [S1].
- **Try theme** installs the paid theme as a draft/trial in the merchant’s own store: preview with **their own products, brand colours and style**, customise in the editor, changes are saved if they purchase; up to **19 paid themes** can be previewed for comparison; purchase is required before publishing; paid themes are non-refundable, so trying first is the safeguard [S4].
- **Translation:** this is the single most copyable UX idea — “Preview with my business” (name, logo/colours, services, photos) before checkout, then pay only to publish on the domain. It de-risks a final-sale policy and fits Louis Agent’s 9-minute builder: preview generation *is* the trial.

---

## 4. How theme marketplaces present pricing honestly (brief)

| Model | Example | How price is presented | Licence/support shape | Honesty lesson |
|---|---|---|---|---|
| One-time + subscription platform | Shopify Theme Store | Theme $100–$500 once, **separate from** Shopify subscription; final sale; try before buying [S1][S4] | One store, lifetime licence; developer support/updates [S1][S3] | Separate the two charges visually; never imply theme fee includes platform/hosting |
| Subscription bundle | Wix | Templates included (2,000+); paid plans from $17/mo billed yearly (global USD page, Dec 2026) [S9]; India INR plans reported ₹250–₹1,800/mo billed yearly, taxes extra [S8 — secondary, Nov 2026] | Paid plan unlocks own domain, removes branding; payments from Core tier [S9] | “Per month, billed yearly, taxes extra” must be on the card, not only at checkout; free tier limits (branding, subdomain) stated up front |
| Per-item marketplace | Envato ThemeForest | Per-item one-time price; Regular vs Extended licence; future updates + 6 months author support included, extendable to 12 [S12, secondary] | One end product per licence [S12] | State licence scope + support duration/expiry next to price; “updates included” ≠ “support forever” |
| Subscription library | Envato Elements | Monthly/annual subscription, unlimited downloads [S12, secondary] | Per-project licence registration [S12] | State what happens to licences when subscription stops |

**UNVERIFIED items in this table:** Envato figures/terms are from secondary summaries [S12]; Wix India INR pricing is secondary [S8]. Re-check official pages before using any competitor number in public marketing.

**Louis Agent honesty checklist (apply to every template card + checkout):**
- [ ] “Included with Website plan” vs “₹X one-time” — never “free” for included templates if a paid plan is required to publish on own domain.
- [ ] One-time vs recurring, in words, next to the number. GST included or extra, in words.
- [ ] Licence scope: one business website; second location/brand rule.
- [ ] What happens on plan lapse/cancellation/reactivation (site offline? template retained? reactivation fee?).
- [ ] Refund/switch rule before payment (try-first + final sale, or switch credit — §7.3).
- [ ] Updates + support: included until when, response-time promise, what support does *not* cover (custom design/code, content writing, photography).
- [ ] Demo content disclaimer: demo photos/reviews are samples, replaced by client’s own; no demo rating presented as real.
- [ ] Domain/hosting: included or separate, renewal price if separate.

---

## 5. Translation: which Indian local-business categories first?

### 5.1 Prioritisation method (judgement, not statistics)

No reliable category-level demand statistics were verified in this research, so prioritisation below is **reasoned judgement** scored qualitatively on three criteria. It must be validated with Louis Agent’s own lead/client data and owner interviews (§10) before being treated as fact.

- **Demand:** how often such businesses need a website + WhatsApp/social/ads bundle; how search/Maps/Instagram-driven their customers are.
- **Willingness to pay (WTP) for a premium template:** ticket size, visual/brand importance, competition intensity.
- **Template reusability:** how much of the section/module set is shared with other categories (build once, preset many).

Supporting context (directional only): conversational commerce research summarised from Bain & Meta (May 2024) reports ~15 million Indian small businesses using WhatsApp Business and only ~15% of Udyam-registered small businesses selling online [S13 — secondary summary; treat numbers as dated/directional]. Implication: templates whose primary conversion is WhatsApp/call, not checkout, fit the market. Category-specific claims beyond this are **UNVERIFIED**.

### 5.2 Priority tiers

**P0 — launch first (high demand × reusable × clear website job):**
1. **Salon / spa / beauty** — visual, price-list + gallery + booking driven; highly competitive locally; strong Instagram→WhatsApp flow. (Also Louis Agent’s known client context: Black Scissor Spa — internal context, not market proof.)
2. **Restaurant / café / cloud kitchen** — menu, gallery, timings, location, order/reserve CTA; frequent offer/menu updates = retention.
3. **Clinic / dental / physio / diagnostics** — trust, doctor profiles, treatments, appointment CTA; higher ticket → better WTP; compliance-sensitive content (no guaranteed-cure claims).
4. **Coaching / institute / classes** — courses, batches, results, enquiry/lead form; seasonal admissions = ads synergy.
5. **Gym / fitness / yoga studio** — plans/pricing, trainers, trial CTA; visual and offer-driven.
6. **Fashion boutique / e-commerce-lite retail** — catalogue/lookbook, WhatsApp ordering or checkout-ready; closest to Shopify-style merchandising.

**P1 — launch included, paid variant where WTP justifies:**
7. **Jewellery** — very high ticket, trust + catalogue + store-visit CTA; premium design genuinely matters → strong paid candidate, lower volume.
8. **Real estate (broker / small developer)** — listings, lead capture, site-visit CTA; high ticket, lead value high; listings module is specialised.
9. **Hotel / homestay / banquet** — rooms, amenities, gallery, enquiry/booking CTA; seasonal, visual, premium WTP.
10. **Home services (salon-at-home, cleaning, repair, interior)** — service areas, packages, WhatsApp booking; reusable service template.
11. **Professional / portfolio (CA, lawyer, architect, photographer, consultant)** — credibility, services, testimonials, enquiry; lower volume, high trust need.
12. **Kirana / general retail / pharmacy** — catalogue-lite, offers, WhatsApp order, store info; high volume, **low WTP** → included template only at launch; monetise via plan/WhatsApp, not template fee.

**Later (P2, after P0/P1 validation):** wedding/event vendors, car dealers/workshops, schools, hospitals (multi-department), manufacturers/B2B, religious/NGO, single-product landing pages. Reason: specialised modules, compliance, or lower bundle fit. **HYPOTHESIS** — reorder if lead data says otherwise.

---

## 6. Recommended launch template set

### 6.1 Structure: 8 design systems → 20 listings (12 included + 8 paid)

Build **8 section/module systems** (shared code, different art direction + presets), not 20 one-offs:

| System | Serves categories | Core modules |
|---|---|---|
| A. Booking & Beauty | Salon/spa, gym (preset) | Services + price list, gallery, offers, booking CTA |
| B. Food & Menu | Restaurant/café | Menu, gallery, timings, reserve/order CTA |
| C. Trust & Appointment | Clinic/dental, professional (preset) | Profiles, treatments/services, appointment/enquiry |
| D. Courses & Leads | Coaching/institute | Courses, batches, results, lead form |
| E. Catalogue & Lookbook | Boutique, jewellery (premium preset), kirana (lite preset) | Collections, product cards, WhatsApp order |
| F. Listings & Enquiry | Real estate, hotel/stay (preset) | Listing/room cards, filters-lite, enquiry |
| G. Local Services | Home services | Packages, service areas, WhatsApp booking |
| H. Minimal Portfolio | Professional/portfolio | Work gallery, services, testimonials |

### 6.2 Launch table (per category)

| # | Category | Included (basic) | Paid (premium) | Paid differentiator (must be real) |
|---|---|---|---|---|
| 1 | Salon / spa | 1 | 1 | Bridal/occasion lookbook, stylist profiles, offer bundles, before/after gallery*, priority booking module |
| 2 | Restaurant / café | 1 | 1 | Full menu with categories/photos, table reservation, events/private dining, chef/story section |
| 3 | Clinic / dental | 1 | 1 | Doctor profiles, treatment pages, patient stories*, appointment slots module, insurance/EMI info block |
| 4 | Coaching / institute | 1 | 1 | Course pages, batch calendar, results/toppers*, demo-class lead funnel |
| 5 | Gym / fitness | 1 | — (P1.5) | Later: class schedule, trainer profiles, trial-pass funnel |
| 6 | Boutique / fashion retail | 1 | 1 | Lookbook/hotspots, collection pages, size guide, sale/offer system, checkout-ready product pages |
| 7 | Jewellery | 1 | 1 | High-end catalogue, collection stories, store-visit appointment, gold-rate/info block (client-updated, no live-rate claim unless sourced) |
| 8 | Real estate | 1 | 1 | Listing filters, project pages, site-visit funnel, EMI calculator block (illustrative, labelled) |
| 9 | Hotel / homestay / banquet | 1 | 1 | Room pages, amenities, experiences, enquiry/booking module, seasonal offers |
| 10 | Home services | 1 | — | Later: package builder, area checker |
| 11 | Professional / portfolio | 1 | — | Later: case-study pages, booking/consultation module |
| 12 | Kirana / retail | 1 | — | Monetise via WhatsApp/catalogue plan, not template fee |
| | **Total** | **12 included** | **8 paid** | **20 listings from 8 systems** |

\* Before/after, results, patient stories: only with real client consent/content; demo versions must be labelled “Demo” — never present sample results/reviews as real (quality gates: no fake data/claims).

**Why this split:** every launch category can start without paying extra (plan value is real, like Wix bundling), while paid variants sit only where ticket size/visual competition makes premium plausible (Shopify lesson: paid must solve a merchandising/trust problem). Gym/home-services/professional paid variants are fast-follows once basic usage data exists; kirana paid template is deliberately skipped (low WTP hypothesis).

**Preset rule:** each listing ships with 2–3 colour/typography presets included in the same price (Shopify: one purchase, switch presets freely). Presets are *not* sold separately and *not* counted as separate templates in marketing.

### 6.3 Sections every template needs

**Common core (all 20 listings):**
1. Announcement bar (offer/timing — optional, dismissible)
2. Header: logo, nav, Call + WhatsApp buttons (sticky on mobile)
3. Hero: headline, sub-headline, primary CTA (Book/Order/Enquire/Call), hero image, trust strip (rating only if real + sourced, else years/area served)
4. Services / menu / catalogue highlights (cards with prices where category-appropriate)
5. About / why-us (short, photo + 3 proof points)
6. Gallery (real client photos; demo labelled)
7. Pricing / plans / packages (or “starting at” with honest qualifiers)
8. Testimonials/reviews (real only; demo labelled; link to Google reviews)
9. Offers section (optional, expiry-dated)
10. FAQ (5–8 category questions)
11. Location: address, Google Maps embed/link, timings, service areas
12. Contact/lead form + WhatsApp deep link with prefilled message
13. Footer: contact, quick links, socials, policies, “Powered by” only if plan terms say so
14. Floating mobile CTA bar: Call | WhatsApp | Book/Order/Directions

**Category modules (add per §6.2):** price list (salon), menu (restaurant), doctor/treatment (clinic), courses/batches/results (coaching), plans/trainers/schedule (gym), collections/lookbook/size guide (boutique), collection stories/appointment (jewellery), listings/filters/site-visit (real estate), rooms/amenities (hotel), packages/areas (home services), portfolio/case studies (professional), catalogue-lite/offers (kirana).

**Paid-only section depth:** paid listings should have materially more usable sections/modules than basic (target: basic ~10–12 sections, paid ~16–20 including category modules — **internal target, HYPOTHESIS**, not a market claim) plus distinct art direction. If a paid variant cannot meet that bar, do not sell it; ship it as a preset instead.

### 6.4 Fixed prompt suggestions per template (builder tie-in)

Each template declares a fixed prompt set mapped to its sections, e.g. Salon: “Add haircut/colour/bridal services with prices”, “Add stylist profiles”, “Add festive offer banner”, “Change colours to match my logo”, “Add WhatsApp booking button with prefilled message”. Rules:
- Prompts edit existing sections/blocks; they do not invent new layouts (keeps 9-minute target and design quality).
- Every prompt shows a before/after preview; undo always available.
- Prompts never generate fake reviews, ratings, results, or medical/financial claims; testimonial/results prompts ask for real content or leave the section hidden.
- Hindi/Hinglish prompt labels alongside English for owner comprehension (**HYPOTHESIS** — validate in user testing; site copy itself stays clean professional English unless client chooses otherwise).

### 6.5 Naming style

Shopify lesson: short theme name + ≤70-character tagline describing purpose/style, no hype adjectives, no feature list [S2].

- **Format:** `[Style name] — [Category]` + tagline. Examples (**illustrative, check trademark/domain collisions before use**): “Aurelia — Salon & Spa” / “Editorial lookbook design for premium salons”; “Saffron Table — Restaurant & Café” / “Menu-first design for cafés and family restaurants”; “Careline — Clinic & Dental” / “Trust-first design for clinics and dental practices”.
- Style names: short, pronounceable in Hindi + English, no Shopify/Wix theme names, no “Pro/Ultra/Best/#1” in the name (tier shown by Included/Paid badge instead).
- Each listing shows: category, best-for line, included/paid badge, price wording (§7.2), section/module list, presets, version + last updated, support promise.

---

## 7. Filters, pricing presentation and licence policy

### 7.1 Template library filters (Louis Agent axes)

- **Business category** (12 launch categories, §5.2)
- **Goal:** Get bookings / Get orders / Get enquiries-leads / Show catalogue / Build trust
- **Price:** Included with plan / Paid
- **Must-have modules:** Online booking, Menu, Price list, Catalogue, Gallery, Lead form, Maps & timings, WhatsApp ordering
- **Style:** Minimal / Premium / Bold / Traditional (preset-level)
- Sort: Recommended for your category (default, pre-filtered from onboarding business type), Newest, Price low→high.
- Onboarding should pre-select the client’s category so they see 2–3 relevant templates first, not all 20 (Shopify filter lesson: cut the catalogue fast [S1][S2]).

### 7.2 Pricing — test hypotheses only (no final prices)

Anchors (sourced): Shopify paid themes $100–$500 one-time [S1]; Wix India plans reported ₹250–₹1,800/month billed yearly [S8, secondary]; Shopify India Basic reported ₹1,499/month billed yearly [S10, secondary]. Louis Agent plan prices are **not in the strategy PDF**, so absolute template prices below are **HYPOTHESES to test**, expressed also as a multiple of the (future) monthly Website plan price so they survive plan pricing decisions.

| Tier | Test range (one-time, per business website) | Anchor logic | Applies to |
|---|---|---|---|
| Included | ₹0 extra with Website plan | Plan value; Wix-style bundling [S9] | 12 basic listings |
| Paid — Standard | **₹2,999–₹4,999** (≈2–4× monthly Website plan, hypothesis) | Well below Shopify $100–$500 band in absolute terms; comparable to a few months of Wix/Shopify India subscription [S8][S10] | Salon, restaurant, clinic, coaching paid variants |
| Paid — Premium | **₹5,999–₹9,999** (≈4–7× monthly plan, hypothesis) | Higher ticket categories; includes richer modules + support cost [S2] | Boutique, real estate, hotel paid variants |
| Paid — Signature | **₹9,999–₹14,999** (hypothesis, test last) | Jewellery/high-end only; design + trust value highest | Jewellery paid variant |

Rules:
- Test with real owners (price interviews + checkout A/B once live); do not publish ranges as “market prices”.
- State GST treatment explicitly; show total payable before payment.
- Offer paid-template instalment/EMI only if payment partner terms are verified — **UNVERIFIED**, do not promise.
- Consider including one Paid-Standard template in the **yearly** Website plan (hypothesis: lifts yearly conversion, Wix-style bundle) — test against one-time revenue loss.
- Never discount with fake strike-through prices; any launch offer needs a real end date and real prior price.

### 7.3 Licence, refund, updates, support — decisions to lock before selling

Recommended defaults (**policy proposals, need owner/legal confirmation**):
1. **Licence:** one paid template = one business website. Second location/brand = second licence or priced multi-location add-on. Domain change for same business = free transfer. Business sale = transfer with written request.
2. **Plan lapse:** template licence is retained for that business, but the live site/hosting/builder require an active Website plan; on reactivation the purchased template is restored without repurchase. Wording must not say “lifetime website” — only “one-time template fee; no repeat template charge on reactivation” if that is truly honoured.
3. **Try before buy + refund:** full preview with client’s own details before checkout (§8); after purchase, final sale **except** defect/duplicate charge, plus a 7-day one-time switch credit to another paid template (more generous than Shopify’s final-sale [S1], justified because Louis Agent also sells the ongoing plan relationship). **HYPOTHESIS** — measure abuse/support load.
4. **Updates:** template updates (bug fixes, section improvements, compatibility) included while Website plan is active; version + changelog on listing; updates applied to a draft/preview first, never silently breaking the live site (Shopify update lesson [S3][S11]).
5. **Support:** template help (setup, sections, prompts) with a stated response-time promise (Shopify requires developer reply within 2 business days [S3]; Louis Agent should promise only what staffing can meet — e.g. 1 business day as a **target to validate**, not a claim). Custom design/code, content writing and photography are separate paid services, stated up front.
6. **Content/IP:** demo photos/text are samples, not licensed to the client unless explicitly stated; client must own/have rights to uploaded photos, logos, reviews and claims.

---

## 8. Template preview / demo UX lessons

1. **Category-first entry:** onboarding business type pre-filters library; show included + paid side by side with honest badges (no hiding included options to force paid).
2. **Listing card:** desktop + mobile screenshot (genuinely different crops, Shopify rule [S2]), name, tagline, category, goal, key modules (3–5), Included/₹ price wording, “Live preview” + “Use this template”.
3. **Live demo:** full clickable demo site per listing with realistic Indian demo business (name, area, prices, timings), clearly labelled “Demo business — your content will replace this”. Desktop/mobile toggle; mobile is the default view on phones. Demo must include category modules working (menu opens, booking CTA opens WhatsApp deep link, Maps link works).
4. **Preview with my business (try-before-buy):** enter business name, logo/colours, services/prices, photos, WhatsApp number → generate preview on subdomain/draft. This is the Shopify “try in your store” mechanic [S4] adapted to the 9-minute builder. Paid template: preview free, **pay to publish** on own domain.
5. **Compare:** shortlist up to 3 templates, side-by-side mobile previews + module checklist (Shopify allows up to 19 trials [S4]; 3 is enough for local owners — **HYPOTHESIS**, validate).
6. **Use-this-template flow:** Template → fixed prompts / business details → preview (mobile first) → domain choice (subdomain / buy / own, per strategy PDF) → checkout (plan + template fee itemised separately) → publish → dashboard shows Website Active, other services Upgrade (per strategy PDF).
7. **Checkout itemisation:** Website plan (monthly/yearly, renewal price/date) and template fee (one-time) as separate line items with separate explanations — Shopify’s separation lesson [S1]. GST line visible before payment.
8. **No dark patterns:** no countdown timers, no fake “only 2 left” for digital templates, no pre-ticked add-ons, included templates never labelled “free forever” if plan required to publish.

---

## 9. Template quality acceptance checklist (internal gate)

Adapted from Shopify review criteria [S1][S3]; a template (basic or paid) does not list until all pass:

- [ ] Distinct art direction; not a colour/font clone of another listing (uniqueness rule [S3])
- [ ] Mobile-first: hero CTA, Call/WhatsApp bar, price/menu readable without zoom; tested on a low-end Android viewport
- [ ] Performance/accessibility: Lighthouse targets set internally (Shopify floor is 60 performance / 90 accessibility [S3]; Louis Agent should target higher — **internal target to set and measure**, not a public claim until measured)
- [ ] All core sections (§6.3) present, hideable, and prompt-editable; empty sections hide gracefully (no blank gaps)
- [ ] Demo store realistic, original copy, no lorem ipsum, demo reviews/results labelled, demo photos licensed for demo use
- [ ] WhatsApp/call/Maps/lead-form links work; prefilled WhatsApp message correct per category
- [ ] No fake ratings, awards, “#1” claims, medical/financial guarantees in demo or prompt outputs
- [ ] Hindi/Hinglish owner-facing labels checked; customer-facing copy clean English (or client-chosen language)
- [ ] Version, changelog, support doc/prompt guide ready before listing
- [ ] Paid listings additionally: extra modules demonstrably working in demo; support owner named

---

## 10. Risks, Devil’s Advocate, and validation plan

**Objections (fix or accept explicitly):**
1. *“Why pay for a template when Wix includes 2,000+?”* — Answer must be category-fit + done-for-you prompts + WhatsApp/booking modules + local support, not design alone. If paid conversion is near zero in tests, bundle paid templates into yearly plan instead (§7.2).
2. *“20 templates = 20 maintenance burdens.”* — Mitigated by 8 systems + presets; still needs version/update discipline (§7.3). Do not add categories until P0 usage data exists.
3. *“AI generation will break the template.”* — Fixed prompts mapped to sections (§6.4) + preview/undo; free-form prompts constrained to content, not layout.
4. *“Owners don’t have photos/content.”* — Demo-to-real replacement flow, photo guidance, optional paid content/photo service; never leave demo reviews/photos live as if real.
5. *“One-time fee + subscription feels like double charging.”* — Itemised checkout, included option always visible, try-before-buy, switch credit (§7.3, §8).
6. *“Category priorities are guesses.”* — Correct: §5 is judgement. Validate before building P1 paid variants.

**Validation (before finalising prices/catalogue):**
- Interview 10–15 owners across P0 categories: current website/Instagram/WhatsApp flow, template choice test with clickable demos, price sensitivity for Standard/Premium ranges.
- Prototype test: can an owner pick a template and reach a mobile preview with their details in ~9 minutes (strategy target) without help? Measure time + drop-off step.
- Fake-door / waitlist test for paid variants only if clearly labelled as coming soon (no taking payment for unbuilt templates).
- Success metrics to define before launch: template selection rate by category, included-vs-paid mix, preview→publish conversion, time-to-publish, support tickets per template, switch/refund rate. **No target numbers claimed here — set after baseline.**

---

## 11. Sources

- **[S1]** Shopify, “26 Best Shopify Themes for 2027 (Free and Premium)” — 1,395 themes (Nov 2026), filters/sort, 24 free themes, paid $100–$500 one-time lifetime licence for one store separate from subscription, final sale, developer support/updates, sections/blocks, View demo desktop/mobile. https://www.shopify.com/blog/shopify-themes
- **[S2]** Shopify Dev, “Theme Store listing page” — preset listings + demo store per preset, screenshots, ≤70-char tagline, 20 industries, 4 catalog sizes, $100–$500 in $10 increments incl. support cost, feature tags. https://shopify.dev/docs/storefronts/themes/store/review-process/listings
- **[S3]** Shopify Dev, “Theme store requirements” (+ updates/submission pages via search) — exclusivity, uniqueness, UX/design criteria, mandatory features, Lighthouse ≥60 performance / ≥90 accessibility, support reply within 2 business days, ongoing updates. https://shopify.dev/docs/storefronts/themes/store/requirements ; https://shopify.dev/docs/storefronts/themes/store/success/updates
- **[S4]** Shopify Help Center, “Adding a first product, theme, and domain” — try paid theme before buying, preview with own products/colours, customisations saved on purchase, up to 19 previews, non-refundable. https://help.shopify.com/en/manual/intro-to-shopify/initial-setup/setup-getting-started
- **[S5]** Shopify Help Center, licensing + theme support (via search results — re-verify exact wording before legal use) — licence exclusive to purchasing store, transfer conditions, free-theme design support limits. https://help.shopify.com/en/manual/online-store/themes/managing-themes/unlicensed-themes ; https://help.shopify.com/en/manual/online-store/themes/theme-support
- **[S6]** HeyCarson, Shopify theme cost guide (secondary, counted 27–30 Nov 2026) — 24 free, ~329 unique paid themes / 1,371 paid listings, $320 most common. https://heycarson.com/blog/why-a-higher-priced-shopify-theme-can-be-key-to-your-stores-success/
- **[S7]** EcomStart, “How to Choose a Shopify Theme” (secondary, read 26 Nov 2026) — 1,395 listings from 360 themes, industry/catalog/feature filter counts. https://ecomstart.io/how-to-choose-a-shopify-theme/
- **[S8]** Wix India pricing summaries (secondary, Nov 2026) — Light ₹250 / Core ₹500 / Business ₹900 / Business Elite ₹1,800 per month billed yearly, taxes extra. https://appadvisor.in/software/wix/pricing ; https://swapbiswas.com/blog/wix-price-in-india/
- **[S9]** Wix official pages (Dec 2026) — 2,000+ templates included, free plan limits, paid from $17/mo billed yearly (USD), domain/branding/payments by tier, taxes extra, 14-day money-back. https://www.wix.com/blog/is-wix-free ; https://www.wix.com/blog/is-wix-good-for-website-building
- **[S10]** Shopify India pricing summaries (secondary, Dec 2026) — Basic ₹1,499/mo billed yearly / ₹1,994/mo billed monthly before GST. https://ecommerce.socialee.in/shopify-pricing-india/ ; https://www.sudopers.com/blog/shopify-cost-india
- **[S11]** Secondary Shopify theme guides (Dec 2026) — preset switching under one purchase, update eligibility/settings carry-over. https://invisible.is/blog/tools/paid-store-themes-worth-it ; https://www.ariesvisionlab.com/blog/where-to-buy-shopify-theme
- **[S12]** Secondary marketplace comparisons (Nov–Dec 2026) — Envato ThemeForest per-item licence + 6-month support, Elements subscription; free-vs-paid section/preset counts. https://teczpert.com/envato-elements-vs-envato-market-2026/ ; https://debutify.com/blog/where-to-buy-shopify-themes-2026
- **[S13]** Bain & Company + Meta, “Win with Conversations” (May 2024), secondary summary — WhatsApp Business usage, small businesses selling online. https://loom.fast/whitepaper/bain-meta-win-with-conversations

**Unverified / do-not-publish list:** unique Shopify theme count; $320 median/mode as official; free-vs-paid section/preset counts; Envato exact terms/prices; Wix India INR and Shopify India INR prices (secondary, dated — re-check official pages); all Louis Agent template prices (§7.2 hypotheses); category demand/WTP rankings (§5 judgement); 9-minute completion rate (strategy target, unmeasured).
