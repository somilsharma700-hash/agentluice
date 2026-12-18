# Louis Agent Phase 1 — Product & Market Research

**Date:** 18 Dec 2026 · **Role:** Product Manager + Market Researcher · **No coding in this document.**
**Product name:** **Louis Agent** (owner-confirmed; the PDF spells it "AgentLuice" — brand/domain spelling still to lock, see §10).
**Sources read:** `workspace/user/files/AgentLuice_Strategy__1_.pdf.pdf` (3 pages), `docs/01-architecture-loopholes-qa.md`, `docs/02-frontend-design-system.md`, `docs/03-backend-data-security.md`, plus live web research on 18 Dec 2026 (India focus). Every price below carries its source and the date that source says it was checked. Anything not verified is marked **UNVERIFIED** — nothing is invented.

---

## 0. Verdict first (simple words)

- **The problem is real.** Most Indian small businesses still have no website and don't do digital marketing (evidence §3), but the ones who do report cheaper customers. A done-with-you, Hindi-first, monthly service for local shops is a genuine gap between free DIY tools (Wix/Hostinger, cheap but the owner must do everything) and agencies/Boost360 (expensive, annual lock-in, opaque pricing).
- **Phase 1 as scoped in the PDF is sellable only as a service-plus-software bundle, not as pure software.** A website builder alone cannot beat Wix at ₹250–₹900/mo or Hostinger at ₹139–₹249/mo. Louis Agent wins on: team does it with you, Hindi support, WhatsApp-first, one dashboard/bill, client owns domain/accounts, monthly cancellable.
- **The seed prices in doc 01 are roughly right for Website/WhatsApp/Social, but Ads at ₹3,999/mo is far below market** (agencies charge ₹15,000+/mo or 10–20% of spend). At ₹3,999 it only works as a tightly-capped, productised micro-service — or it will lose money on every client (§7).
- **Biggest risks are not technical:** undefined service deliverables, delivery capacity of the team, trust (fake claims kill this category), and taking money before Razorpay KYC/GST/legal basics exist (§9).

---

## 1. What Phase 1 is (from the PDF, locked)

- Marketing site (7–12 pages) → client picks a **monthly/yearly plan** → inquiry/order reaches **admin dashboard** → team delivers + invoices → client manages services from **client dashboard**.
- **4 plans:** Website, WhatsApp, Social Media, Ads (monthly/yearly). PDF gives **no prices, no inclusions**.
- **AI website builder:** pick template → fixed prompt suggestions per template → generate → refine → connect domain; target ~9 minutes. Free basic templates included; paid premium templates sold separately (Shopify-theme style).
- **Two platforms:** (A) admin/team CRM — leads, orders, invoices; (B) client dashboard.
- **Domain step:** free subdomain (`name.agentluice.com`), buy a domain, or connect own domain (manual DNS / Namecheap / Cloudflare). Purchased service shows **Active**, others show **Upgrade**. GEO/AI appears only as an inactive example tile — not a Phase 1 product (docs 01/03 already lock this correctly).
- **Out of scope (owner-confirmed):** AI voice agents, inventory/e-commerce OS, copilot, repeat orders. Those are later phases.

Audit note on docs 01–03: they are strong on loopholes, security and anti-generic design. What they do **not** yet decide — and this document adds — is *who exactly buys this, why they would pay us instead of Wix/an agency, what each plan concretely delivers per month, and at what price the delivery maths works.*

---

## 2. Target customers & personas

Phase 1 should **not** target "all small businesses." It should target one beachhead where the owner already feels the pain and can pay monthly.

### Beachhead (start here)
Single-location, owner-run, service businesses in Jaipur / Tier-2 cities that live on calls, WhatsApp and walk-ins: **salon/spa, clinic/dental, café/restaurant, boutique, coaching institute, gym, repair/services.** These match the template categories already planned in docs 01/02 and Boost360's own target list (retail, clinics, restaurants, coaching, spas, salons — Google Play listing, see §5).

### Personas
1. **"Dukaan wala owner" (primary).** Age ~28–50, phone-first, Hinglish/Hindi comfortable, English forms are friction. Has Instagram + WhatsApp Business + maybe a Google listing; no website or a dead one. Pain: "customer Google/Instagram par dekhta hai, phir call/WhatsApp karta hai — mera page/website hi nahi hai, ya purana hai." Will pay ₹1,000–₹5,000/mo if someone *does it for him* and shows progress; will not learn a drag-and-drop editor. Trust trigger: a known person/local presence, transparent monthly price, his own domain/number in his name. Churn trigger: silence after payment, surprise charges, lock-in.
2. **"New business starter."** Just opened (salon/café/boutique), needs everything at once: website, Instagram posts, WhatsApp catalogue, first ads. Buys the bundle story; price-sensitive; needs the 9-minute website + team setup most. High support need in month 1.
3. **"Agency-burnt owner."** Paid an agency/Boost360-type annual plan before, got reports he didn't understand, domain/account not in his control. Pain is trust, not features. Wins over with: monthly cancel, own accounts, visible delivery tasks, GST invoice, no ranking guarantees. This persona is exactly who Boost360's faults create (§5).
4. **Explicitly NOT Phase 1:** e-commerce/D2C brands (Shopify's game), multi-location chains, businesses needing online payments/booking depth on day one, anyone wanting guaranteed leads/ranking. Selling to them in Phase 1 creates refunds and bad word-of-mouth.

### Jobs-to-be-done (what they actually hire Louis Agent for)
- "Meri dukaan Google/Instagram/WhatsApp par sahi dikhe, aur customer ek tap mein call/WhatsApp kar sake."
- "Website banana mere bas ka nahi — koi bana de, main sirf jawab dun."
- "Har mahine posts/ads chalte rahen, mujhe yaad na dilana pade, aur mujhe dikhe ki kaam hua."
- "Paisa kitna, kab, kis cheez ka — sab ek jagah saaf dikhe."

---

## 3. Problem validation — evidence

**Demand-side evidence (verified from sources, with limits):**
- Only **13% of Indian MSMEs use digital marketing**, and 36.8% report difficulty implementing the right digital tools / 35.6% struggle to identify suitable technology — Google + India SME Forum report, survey of 3,249 MSMEs (June 2026), reported by Fortune India and YourStory. Adopters report benefits: 78% lowered customer-acquisition cost, 66% expanded market access, ~60% double-digit revenue growth. *(Survey-based; treat percentages as directional, not census.)*
- A survey of 2,882 MSMEs across 14 states (RIS/Kantar, non-probability sample, newest data cited 2023-24) found **19% have a website/web page, 29% use social media for marketing, 13% use a CRM, 7% use AI tools**, while 87% accept digital payments. Website adoption rises with firm size (7.44% smallest → 39.93% largest band).
- A 2025 local-market report (VDOlocal; 4,200+ owners, 18 states, FY2024 figures) claims **29% of local businesses have any digital presence** and 78% accept UPI. *(Vendor report — use as supporting signal only.)*

**What this validates:** the gap is not payments (UPI solved) — it is presence + marketing + someone to run it. That is precisely the PDF's 4 plans. It also validates *done-with-you over DIY*: if tools alone solved it, Wix at ₹250/mo would have closed the gap already.

**What is NOT yet validated (must test before scaling, cheaply):**
- Will Jaipur salon/café/clinic owners pay **monthly** (vs annual-discount habit) at our price points? **UNVERIFIED** — needs 10–15 owner interviews + 3–5 paid pilots.
- Is "website in ~9 minutes" a buying reason, or is "team bana degi" the real reason? **UNVERIFIED.**
- Which single plan is the entry wedge — Website, or Social/WhatsApp? **UNVERIFIED.** Hypothesis: Website is the trust anchor, Social is the monthly-retention engine.
- Price sensitivity between ₹999 and ₹2,999 for the bundle. **UNVERIFIED.**

**Validation plan before/parallel to build (product recommendation):** interview 15 owners in target categories; sell 5 pilot clients manually (even before full automation) at seed prices; measure: time-to-live-website, support minutes per client per month, renewal intent at day 25. If support time per client > ~2 hrs/month at ₹999–₹4,999 price points, the model needs higher prices or tighter caps.

---

## 4. Competitor map — who we are really up against

Louis Agent Phase 1 sits between four groups. It does not need to beat any of them feature-for-feature; it needs to be the obvious choice for persona 1–3.

| Group | Players | What they sell | Their strength | Fault / gap Louis Agent exploits |
|---|---|---|---|---|
| All-in-one SMB platform (India) | **Boost360 / NowFloats** (Reliance) | Website + booking + catalogue + payments + social sync, annual plans, field sales | Brand, distribution, category templates, done-for-you setup tiers | Opaque/conflicting pricing, annual lock-in, taxes extra, domain/account ownership complaints pattern, support black box (§5) |
| DIY website builders | **Wix, Hostinger AI Builder** | Cheap builder + hosting + domain offers | Price (₹139–₹900/mo), mature editors, AI generation | Owner must do everything; English-first; renewal price jumps; no WhatsApp/social/ads delivery; no local human |
| E-commerce platform | **Shopify** (+ theme store) | Online store, paid themes $100–$500 one-time | Best-in-class store + theme ecosystem | Built for selling products, not local services; ₹1,994/mo + 2% fee (Basic, India) + gateway fees; overkill/confusing for a salon |
| Agency OS / local marketing platforms (global) | **GoHighLevel, Thryv** | CRM + funnels + reviews + listings + social, $97–$497/mo | Deep automation, white-label/resell model | USD pricing (~₹8,500+/mo entry, before usage), English/US-centric, not WhatsApp-UPI-Hindi native, complexity |
| WhatsApp BSPs | **AiSensy, Interakt, Wati** | WhatsApp API, broadcasts, inbox, chatbots | Real WhatsApp infrastructure, per-message pricing | Only WhatsApp; owner still needs website/social/ads elsewhere; message markups over Meta rate |
| Local agencies / freelancers | Jaipur agencies, freelancers | Social posts, ads management, websites | Human, local, custom | ₹5,000–₹35,000/mo social, ₹15,000+/mo ads retainers, inconsistent quality/reporting, no dashboard, trust varies |

---

## 5. Competitor detail (verified prices, faults to avoid)

### 5.1 Boost360 / NowFloats — the closest model, and the cautionary tale
- **What:** website maker + e-commerce + bookings + catalogue + social updates for Indian SMBs (salons, clinics, restaurants, coaching, retail, spas). 15-day premium trial, no free plan, taxes extra, free address on a nowfloats.com subdomain, custom domain is a premium feature.
- **Price — CONFLICTING / OPAQUE (verified conflict):** Google Play listing says plans **start at ₹5,770/year** (listing updated Jan/Mar 2026 in search results). Third-party reads of the salon pricing page (Oct 2026) found a **₹0/year starting display** with "applicable taxes extra" and no readable plan table. An older services brochure (undated PDF on their CDN) lists **₹29,999 / ₹44,999 / ₹54,999 / ₹69,999 per year**. One India alternatives guide estimates **₹10,000–₹25,000/year** (indicative, Aug 2026). **Conclusion: exact current salon plan prices are UNVERIFIED from public pages — and that opacity itself is the finding.**
- **Strengths to respect:** category-specific pitch, trial, setup assistance tiers, Reliance distribution, app presence.
- **Faults to avoid copying:** (1) price you cannot read before a sales call; (2) annual-first lock-in; (3) "taxes extra" surprises; (4) free subdomain that advertises *their* brand; (5) delivery/support black box after payment. Louis Agent's counter-position writes itself: published monthly price, GST shown upfront, client-owned domain/accounts, visible delivery progress, cancel monthly.

### 5.2 Wix — the price floor for websites
- **India pricing (yearly billing, ex-tax): Light ₹250/mo, Core ₹500/mo, Business ₹900/mo, Business Elite ₹1,800/mo** — read from Wix's India plans page by multiple sources Nov–Dec 2026 (ProductGrowth 20 Nov 2026; FindThatSoftware verified 12 Nov 2026; Photon Stores 9 Dec 2026). Light cannot take payments; free domain 1 year on paid plans; first-term discounts (~50%) mean renewal can be ~2×; monthly-billing India prices **UNVERIFIED** (shown at checkout).
- **Strength:** brand, editor maturity, templates, AI builder, INR billing.
- **Gap:** pure DIY. No one sets up your WhatsApp, posts your reels, or runs your ads. English-first support. Renewal jumps.
- **Implication:** Louis Agent Website at ₹999/mo is **above** Wix Core/Business. It is defensible only bundled with human setup + Hindi support + dashboard with other services. Sold as "builder software," it loses.

### 5.3 Hostinger AI Website Builder — the other price floor
- **India (48-month term, paid upfront, ex-GST): Premium ₹139–₹149/mo (₹6,672–₹7,152 upfront), renews ₹449/mo; Unlimited ₹199–₹249/mo, renews ₹649/mo; Cloud/Pro ₹599/mo, renews ₹1,599/mo** — Hostinger's own India pages (crawled Dec 2026; prices vary by sale). Includes AI builder, templates, free domain year 1, 14-day trial / 30-day money-back (conditions apply).
- **Strength:** cheapest credible "AI website in minutes," hosting+domain+email bundle.
- **Gap:** 48-month upfront lock-in to get the headline price; renewal 2.6–3.2× the intro rate; DIY; generic templates; no local service delivery.
- **Implication:** never compete on headline ₹/month. Compete on "aaj live, humari team ke saath, mahina-mahina, band karna hai toh band."

### 5.4 Shopify — template-store benchmark (not a direct rival)
- **India: Basic ₹1,994/mo monthly-billed; Grow ₹7,447; Advanced ₹30,164; Plus from ₹1,75,000/mo; +18% GST; plus Shopify's own fee on third-party-gateway orders (2% Basic / 1% Grow / 0.6% Advanced) because Shopify Payments is not available in India** — checked against Shopify India pricing Nov–Dec 2026 by several sources. Yearly-billed Basic is reported as **₹1,499/mo by one source (5 Dec 2026) and ₹1,800/mo by others (15 Nov–10 Dec 2026) — CONFLICT, treat yearly figure as UNVERIFIED.**
- **Themes:** 24 free themes; **paid themes $100–$500 one-time** (some reads $190–$500) on the Shopify Theme Store, priced in USD.
- **Implication for Louis Agent paid templates:** Shopify proves owners *do* pay one-time for premium design — but at $100–$500 (≈₹9,000–₹45,000) for a revenue-generating store. For a local service website, doc 01's assumed **₹1,999/₹2,999/₹4,999** one-time template tiers are the right order of magnitude; even ₹4,999 needs visibly better design + team setup help to sell. **Template price willingness in our segment: UNVERIFIED until pilots.**

### 5.5 GoHighLevel & Thryv — the "agency OS" ceiling
- **GoHighLevel: Starter $97/mo ($970/yr), Unlimited $297/mo, Agency Pro/SaaS Pro $497/mo**, unlimited contacts/users, plus usage fees (texts/calls/email/AI) and per-sub-account add-ons — vendor pricing page reads Sep–Dec 2026. White-label/resell is the core agency pitch.
- **Thryv: Marketing Center Starter $99/mo (AI website builder, 60+ listings, review management, trackable numbers), Signature $399/mo (adds social management + custom SEO website), $250 onboarding (shown waived), 15% off yearly** — vendor pricing reads Oct–Nov 2026. CRM/Business Center priced separately (third-party estimates ~$185–$299/mo — **UNVERIFIED**).
- **Implication:** the all-in-one dashboard model is proven globally at $97+/mo — but that is ~₹8,500+/mo before usage, in English, without WhatsApp-API/UPI/Hindi/local delivery. Louis Agent's wedge is the same *shape* at India SMB price + human delivery. Do not copy their complexity; copy their one-login, one-bill clarity.

### 5.6 WhatsApp BSPs — AiSensy / Interakt / Wati
- **Entry plans (monthly billing, ex-GST, vendor pages read Oct–Dec 2026): AiSensy Basic ₹1,500/mo (Pro ₹3,200); Interakt Growth ₹2,799/mo + taxes (Starter yearly-only ≈₹1,000/mo); Wati Growth ₹2,999/mo (₹2,199 yearly-billed).**
- **Per-message (India, Meta charge included): Meta direct marketing ₹0.8631, utility/service ₹0.115** (Meta INR rate card eff. 1 Oct 2026). BSP markups: Interakt marketing ₹0.958 (+11%), Wati Growth ₹1.0357 (+20%), AiSensy ₹1.09 (+26%); utility markups +26–30%. GST extra on top.
- **Implication:** Louis Agent WhatsApp at ₹1,499/mo (doc 01 seed) sits exactly at AiSensy's entry — credible **only if** Meta conversation charges are passed through transparently ("message ka kharcha alag, Meta rate par") and the plan is positioned as *setup + campaign service by team*, not as cheaper API access. If we ever resell messages, publish our per-message rate vs Meta's — BSPs' hidden markup is a known trust fault to beat, not copy. WhatsApp Business *app* (free) is also a competitor for tiny shops — our plan must sell broadcasts/catalogue/automation help beyond the free app, or not sell to that segment.

### 5.7 Social media agencies (Jaipur / India)
- **Jaipur social media management: ₹5,000–₹30,000/mo** across published price lists; national median **₹15,000/mo** across 173 Indian agency rate cards (25th percentile ₹8,000) — The Consulting Crew benchmark, Aug 2026. Jaipur all-in digital spend for SMBs typically **₹15,000–₹60,000/mo** (fee + ad spend).
- **Published Jaipur examples:** design-only packages from **₹1,699/15 days (13 posts)** and **₹4,199/mo (25 posts)** (Hyper Software, Oct 2026); full management **₹16,999/mo** for 30 posts + 30 reels + daily stories (Ad Infoweb, Jaipur); premium agencies **₹20,000–₹50,000/mo** (Apensia). Ad spend always separate.
- **Implication:** doc 01's Social seed **₹4,999/mo for 12 posts, 2 platforms** is at the *bottom* of the Jaipur band — sellable as a productised starter (design+caption, client approves, no shoot, no reels or capped reels), but it must have hard caps. The moment it includes shoots/daily reels/community management, it loses money. Upsell path to ₹9,999–₹14,999 tiers is where margin lives.

### 5.8 Ads management fees (Meta/Google)
- **Market models (agency-published ranges, Nov 2026 reads; no independent survey exists — Helium guide, 27 Nov 2026):** flat retainer **₹15,000–₹60,000/mo** for small accounts (starter ₹14,999–₹20,000 for spend up to ₹50,000/mo); or **10–20% of ad spend** (15% most common) often with minimums; hybrid base + %. Ad spend is always separate, paid to Meta/Google, +18% GST on fees.
- **Implication:** doc 01's Ads seed **₹3,999/mo is 4–5× below the cheapest credible agency retainer.** It can only work as: one platform, one campaign, client-funded spend with a cap (e.g. up to ₹15,000–₹20,000/mo spend), templated creative from existing posts, monthly report, no landing-page builds. Anything more and each Ads client burns team hours. Alternatives: price Ads at ₹7,999–₹9,999/mo, or ₹3,999 + 10% of spend above a threshold, or sell Ads only as an add-on to Social/Website clients. **Owner decision needed (§10) — do not launch Ads at ₹3,999 with undefined scope.**

---

## 6. Where Louis Agent Phase 1 wins / loses

**Wins (build the pitch on these):**
- **Done-with-you in Hindi** vs DIY English tools — the actual gap the data shows.
- **Monthly, published, GST-clear pricing** vs Boost360 opacity + annual lock-in; vs Hostinger 48-month upfront + renewal jumps.
- **One dashboard, one bill, Active/Upgrade clarity** vs juggling Wix + AiSensy + agency WhatsApp chats.
- **Client owns domain, WhatsApp number, ad accounts** — direct counter to the category's lock-in fault.
- **Visible delivery** (task status in dashboard) vs agency/Boost360 black box.
- **Local category templates + fixed prompts** (salon/café/clinic…) vs generic global templates; 9-minute target with honest timer.
- **Bundle economics:** Website+WhatsApp+Social together at ~₹7,500/mo undercuts a Jaipur agency's social-only median (₹15,000) — if delivery is productised.

**Loses (don't fight here):**
- **Pure website price/features** vs Wix/Hostinger (cheaper, deeper editors, more templates).
- **E-commerce** vs Shopify (payments, catalogue depth, apps) — Phase 1 sites are presence/lead sites, not stores.
- **WhatsApp API depth** vs AiSensy/Interakt/Wati (inbox, chatbots, integrations) — we are a service layer, not a BSP.
- **Automation depth** vs GoHighLevel (workflows, funnels, AI employees) — later phases, if ever.
- **Brand/trust on day one** vs Reliance/Boost360, Wix, Shopify — must be earned via pilots, transparent terms, real support.
- **Ads sophistication** vs performance agencies — Phase 1 Ads is starter lead campaigns only; say so.

---

## 7. Pricing benchmark vs doc 01 seed prices

Doc 01 seeds (ASSUMPTION, admin-editable): Website ₹999/mo, WhatsApp ₹1,499, Social ₹4,999, Ads ₹3,999; yearly = 10× monthly; +18% GST; paid templates ₹1,999/₹2,999/₹4,999 one-time; domain ₹899/yr test price.

| Plan | Seed | Market evidence | Verdict |
|---|---|---|---|
| Website | ₹999/mo (₹9,990/yr) | Wix ₹250–₹900/mo; Hostinger ₹139–₹249/mo (48-mo upfront, renews ₹449–₹649); Boost360 from ₹5,770/yr (app claim) to ₹29,999+/yr (old brochure) | **Defensible only as done-with-you** (setup help, Hindi support, subdomain, edits). Consider ₹799 entry or first-month setup-included framing; yearly 10× is fair and matches GoHighLevel-style "2 months free" |
| WhatsApp | ₹1,499/mo | AiSensy Basic ₹1,500; Interakt Growth ₹2,799; Wati Growth ₹2,999; Meta marketing msg ₹0.8631 + BSP markup | **Right zone.** Must state message charges extra at published rate; define included broadcasts/campaigns per month |
| Social Media | ₹4,999/mo (12 posts, 2 platforms) | Jaipur ₹5,000–₹30,000; national median ₹15,000; design-only ₹4,199/mo for 25 posts | **Bottom-of-band, viable if capped** (no shoot, limited/no reels, approval flow, 1 revision round). Plan ₹9,999 growth tier from day one |
| Ads | ₹3,999/mo | Retainers ₹15,000–₹60,000 or 10–20% of spend; starter (≤₹50k spend) ₹14,999–₹20,000 | **Too low for open scope.** Cap hard (1 platform, spend cap, templated creative) or reprice ₹7,999–₹9,999 / hybrid %. Owner decision |
| Paid templates | ₹1,999–₹4,999 one-time | Shopify themes $100–$500 one-time; free themes exist everywhere | **Plausible for India SMB**; top tier needs setup help included. Licence = 1 site (doc 01) is correct |
| Domain .com | ₹899/yr (test) | Registrar retail varies; **UNVERIFIED** in this research | Show renewal price upfront; never bait-price year 1 |

**Bundle suggestion to test (hypothesis, not a promise):** "Dukaan Online" bundle Website+WhatsApp+Social at ₹6,999/mo (vs ₹7,497 separate) — one bill, one dashboard; Ads as add-on. Test with pilots before publishing.

**Pricing rules (from competitor faults):** publish prices; show GST; show renewal price = same price; ad spend and WhatsApp message charges always separate lines; no "₹0" or struck-through fake MRP; refund/cancel terms on the pricing page, not buried.

---

## 8. Feature priority — Phase 1 (MoSCoW)

### Must have (Phase 1 fails without these)
- Marketing site (10 pages) with published pricing, inclusions/exclusions per plan, honest FAQ (no ranking/lead guarantees).
- Signup/login, client dashboard (Active/Upgrade ledger), admin CRM (inquiries, orders, invoices, delivery tasks).
- Checkout with GST breakup, invoice generation, subscription expiry/renewal/cancel-at-period-end (docs 01/03 state machines).
- Website builder: ≥6 category templates (salon/spa, café/restaurant, clinic, boutique/retail, coaching, services), fixed prompt chips per template, generate → preview (mobile/desktop) → refine → publish on subdomain; draft autosave; honest elapsed timer.
- Domain: free subdomain claim (reserved words), connect-own-domain with real DNS verification + Namecheap/Cloudflare/manual instructions, buy-domain as honest pending/manual queue until registrar exists.
- Paid template purchase gate (server-side), 1-site licence stated pre-purchase.
- Delivery task queue for WhatsApp/Social/Ads with client-visible status — this is the anti-black-box differentiator.
- Test-mode honesty badges wherever payment/domain/AI/WhatsApp is not live (docs 01/03 §9/§12).
- Support channel that actually answers (WhatsApp number on site/dashboard) + response-time expectation we can keep.
- Legal basics before real money: terms, privacy, refund/cancel policy, GST invoice details, client-owns-accounts clause.

### Should have (Phase 1 if capacity allows, else Phase 1.5)
- GEO/AI register-interest tile (lead capture only).
- QR code + WhatsApp share on publish; Google Business Profile setup checklist/assistance as part of Website onboarding (free from Google — helping set it up is high-value, low-cost; do not charge for Google itself).
- Renewal reminders (7/3/1 days), expiry grace handling.
- Admin plan/template price editing, CSV export of leads/orders.
- Hindi/Hinglish copy throughout client-facing surfaces (doc 02 already specifies this).
- Basic analytics slot (visits/calls/WhatsApp clicks on generated site) — owners renew what they can see.

### Could have (later, only if pilots demand it)
- More templates/categories, template bundle pricing.
- Social calendar view + client approval in dashboard; Ads monthly report view.
- WhatsApp catalogue setup assistance; click-to-WhatsApp ad starter pack.
- Referral/partner program for local resellers (Boost360/GoHighLevel prove channel works — but only after delivery is stable).

### Won't have (Phase 1 — say no clearly)
- AI voice calling, inventory/e-commerce OS, copilot, repeat-order automation (owner-locked later phases).
- Online store/checkout on client sites, appointment booking engine, POS, CRM for client's own customers.
- Guaranteed ranking/leads/sales claims; fake testimonials/stats; selling GEO/AI as a product.
- Native mobile apps; multi-location/multi-business per account; auto-debit subscriptions before mandates exist.

---

## 9. Risks

1. **Delivery capacity (highest risk).** Social + Ads + WhatsApp are human services. At seed prices, one team member can serve only a capped number of clients. Mitigation: hard deliverable caps per plan, templates/checklists, pilot with 5 clients, measure minutes/client before scaling sales.
2. **Undefined scope = disputes.** PDF defines no inclusions. Mitigation: §7/§8 caps written into pricing page, checkout and invoice notes before first sale.
3. **Trust/category reputation.** Boost360-style opacity and agency black boxes made owners suspicious. Mitigation: published prices, own-accounts policy, visible tasks, GST invoices, monthly cancel, no guarantees.
4. **Taking money before basics exist.** Razorpay live KYC, GSTIN/seller details, refund policy, registrar, WhatsApp Business access. Mitigation: test mode labelled honestly (docs 01/03); manual payment + proforma until ready; never fake success.
5. **Price anchoring against free/cheap.** Wix free, Hostinger ₹139, WhatsApp Business app free, Google Business Profile free. Mitigation: sell outcome + human help, never sell the free parts as paid.
6. **Ads/WhatsApp cost pass-through anger.** Ad spend and per-message charges surprise owners. Mitigation: separate lines everywhere, spend caps, prepaid message wallet or client-paid Meta billing.
7. **Builder quality.** Generic AI output = the exact thing the owner rejected; also Wix/Hostinger AI is mature. Mitigation: category templates + fixed prompts + human refine option; anti-generic design system (doc 02).
8. **Churn at month 2–3.** Website is one-time value; retention must come from Social/WhatsApp/Ads delivery + visible results. Mitigation: bundle, monthly report, renewal reminders, progress visibility.
9. **Name/brand confusion.** "Louis Agent" vs PDF "AgentLuice" vs subdomain `agentluice.com` in PDF. Mitigation: lock spelling/domain/trademark check before printing anything (§10).
10. **Compliance.** WhatsApp opt-in/template rules, ad account ownership, DPDP data handling, GST invoicing. Mitigation: client-owned accounts, opt-in lists only, audit log (doc 03), CA-reviewed invoice format.

---

## 10. Open questions for the owner (decide before build locks)

1. **Name lock:** final spelling — "Louis Agent"? Domain to buy (louisagent.?), subdomain pattern, logo/brand assets, support email/WhatsApp number.
2. **Beachhead:** Jaipur first? Which 2–3 categories first (salon/spa + café + clinic recommended)?
3. **Prices final:** confirm/adjust seed prices; Ads model (₹3,999 capped vs ₹7,999+ vs hybrid %); bundle price; template tiers; setup fee yes/no.
4. **Deliverable caps:** Social posts/reels/platforms/revisions; WhatsApp campaigns/messages included; Ads platform/spend cap/reporting; Website edits included per month.
5. **Delivery team:** who delivers Social/Ads/WhatsApp on day one, how many clients can they handle, Hindi support hours?
6. **Money/legal:** legal entity name, GSTIN, seller address/state; Razorpay KYC timeline; refund policy (doc 01 draft: 7-day on unused services — confirm); grace period (doc 01: 15-day site grace vs doc 03: 3-day — pick one).
7. **Accounts policy confirm:** domain/WhatsApp/ad accounts always in client's name — yes? (Recommended yes; it is the positioning.)
8. **GEO/AI tile:** show register-interest or omit in Phase 1?
9. **Pilot plan:** 5 pilot clients — who, at what price, success criteria for going wider?
10. **AI provider/budget** for builder enrichment, or launch on deterministic generator (doc 03 fallback) and add AI later?

---

## 11. Positioning (simple words)

**One line:** "Louis Agent — aapki dukaan ka online kaam, ek jagah, mahina-mahina. Website, WhatsApp, Social Media aur Ads — team ke saath, bina jhanjhat, bina bandhan."

**Say this:**
- "Template chuno, jawab do — website taiyaar. Atko toh team hai."
- "Har service ka status dashboard par dikhega — Active hai ya Upgrade, bill kitna, kaam kahan tak pahuncha."
- "Domain, number, ad account — sab aapke naam par. Band karna hai toh mahine ke end par band, koi saal bhar ka bandhan nahi."
- "Ad ka kharcha aur WhatsApp message ka kharcha alag saaf dikhega — chhupa kuch nahi."

**Never say:** "Google par #1 rank guarantee", "9 minute mein pakka", "leads ki guarantee", fake client counts/testimonials, "AI sab kar dega" when a human team delivers it.

**Against each rival, in one breath:** Wix/Hostinger se mehenga, par kaam hum karte hain; agency se sasta, par sab dashboard par dikhta hai; Boost360 jaisa system, par mahina-mahina, saaf daam, aapka domain aapka.

---

## 12. Sources (all accessed 18 Dec 2026; prices as sources state)

- Boost360 Google Play listing (plans from ₹5,770/yr): https://play.google.com/store/apps/details?id=com.biz2.nowfloats&hl=en
- Boost360 salon pricing reads, Oct 2026 (₹0 display, taxes extra, 15-day trial): https://www.techbloat.com/software/boost360/ · https://pcnmobile.com/tools/boost360/
- Boost360 services brochure (older, ₹29,999–₹69,999/yr): https://web.s-cdn.boostkit.dev/webaction-files/597c6bbfee786c8284e8d3bb_uploadpdf/servicesbrochure-68538f8dbd64efb0447dae5c.pdf
- NowFloats alternatives India (indicative ₹10,000–₹25,000/yr, Aug 2026): https://siriusstar.in/cloud-solutions/alternatives-to-nowfloats-india/
- Wix India pricing (₹250/₹500/₹900/₹1,800, yearly, ex-tax; checked Nov–Dec 2026): https://productgrowth.in/tools/compare/wix-vs-hostinger/ · https://findthatsoftware.com/tools/wix/pricing · https://www.photonstores.com/compare/wix
- Hostinger AI Builder India (₹139–₹149/₹199–₹249/₹599, 48-mo upfront, renewals ₹449/₹649/₹1,599): https://www.hostinger.com/in/ai-builder · https://www.hostinger.com/in/website-builder
- Shopify India pricing + themes (Basic ₹1,994/mo; paid themes $100–$500; checked Nov–Dec 2026; yearly Basic conflict noted): https://100xfounder.com/shopify-pricing-india/ · https://selzix.com/blog/shopify-pricing-india · https://kredosys.com/blog/shopify-store-cost-india.html
- GoHighLevel vs Thryv pricing ($97/$297/$497; Thryv $99/$399 + $250 onboarding; checked Sep–Dec 2026): https://handledagency.co/resources/thryv-vs-gohighlevel/ · https://leadstruct.com/blog/gohighlevel-vs-thryv · https://messageagent.ai/blog/thryv-vs-gohighlevel-pricing
- WhatsApp BSP pricing (AiSensy ₹1,500, Interakt ₹2,799, Wati ₹2,999 entry; Meta marketing ₹0.8631; markups; read Oct–Dec 2026): https://jeedesigns.com/insights/wati-vs-aisensy-vs-interakt-pricing/ · https://www.reachlee.co/compare/wati-vs-interakt-vs-aisensy/ · https://www.fast2sms.com/help/wati-vs-aisensy-vs-interakt/
- Social media agency pricing Jaipur/India (₹5,000–₹30,000 Jaipur; median ₹15,000; examples ₹4,199–₹16,999): https://www.theconsultingcrew.in/blog/digital-marketing-cost-jaipur · https://hypersoftware.in/social-media-marketing-agency-in-jaipur-posts-reels-and-ads-that-turn-followers-into-customers · https://adinfoweb.com/services/social-media-management/
- Ads management fees India (retainer ₹15,000–₹60,000; 10–20% of spend; no independent survey): https://www.gethelium.co/guides/what-agencies-charge-india-ad-management-fees · https://www.lenoretech.in/blog/google-ads-management-fees-india-2026.html · https://www.straightup.co.in/blog/performance-marketing-agency-pricing-india
- MSME digital adoption (13% use digital marketing — Google/India SME Forum, 3,249 MSMEs, June 2026): https://www.fortuneindia.com/business-news/msme-digital-advertising-generated-49731-crore-in-economic-output-in-2025-google-report/147073 · https://yourstory.com/ai-story/google-study-digital-ads-msme-growth-india-2025
- MSME website/social/CRM adoption (19%/29%/13% — RIS/Kantar 2,882 MSMEs, non-probability): https://hypemarketer.in/blogs/india-mumbai-digital-statistics/
- Local business digital presence 29% (VDOlocal 2025, vendor report): https://www.vdolocal.com/vdolocal-india-digitalisation-report-2025

**Explicitly UNVERIFIED in this research:** Boost360's exact current salon plan prices; Wix India monthly-billing prices; Shopify yearly-billed Basic (₹1,499 vs ₹1,800 conflict); Thryv Business Center price; domain retail/renewal prices; owner willingness-to-pay at seed prices; template price willingness; which plan is the best entry wedge.
