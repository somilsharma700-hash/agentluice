# Louis Agent Phase 1 — UX Research, Design Audit & Journeys

**Role:** UX Researcher + Design Auditor · **Status:** Pre-build audit — NO CODING in this document
**Product name (locked by owner):** **Louis Agent** — the PDF says "AgentLuice"; every screen, logo, invoice and subdomain example must be renamed before build. Do not ship mixed names.
**Sources audited:** `AgentLuice_Strategy__1_.pdf.pdf` (3 pages), `01-architecture-loopholes-qa.md`, `02-frontend-design-system.md` (the design spec under audit), `03-backend-data-security.md`.
**Scope lock:** Phase 1 only — marketing site, Website/WhatsApp/Social Media/Ads monthly+yearly plans, template-first website builder with fixed prompt suggestions (~9-minute target), free/paid templates, client dashboard (Active/Upgrade, domain options), admin/team CRM (inquiries, orders, invoices, delivery). No voice agent, inventory, copilot, repeat orders.

> **Research honesty note:** No real shop owners have been interviewed yet. Personas and friction points below are **assumptions built from the PDF + Indian local-business context**, not verified research. §11 lists the 5-owner validation test that must run before or alongside build. Anything marked **UNVERIFIED** must not be presented to the owner/client as fact.

---

## 0. Verdict in one page

Doc 02 is a strong, unusually honest design spec. Its "Digital Bahi-Khata" identity is the right instinct and genuinely anti-generic. But it has **five UX risks that would hurt real shop owners** if built as written:

1. **The metaphor can become a costume.** Ledger lines + stamps + ticket edges + signboard serif + mono everywhere is one step from "themed restaurant" — pretty, but slower to scan for a salon owner on a ₹12,000 Android in sunlight. The identity must be a seasoning (10–15% of the surface), not the whole meal.
2. **Roman Hinglish is assumed, not tested.** "Dukaan online. Bina jhanjhat." reads fine to a young, English-schooled owner. A 45-year-old clinic or kirana owner may read Devanagari or plain simple English better. Hinglish headlines + English body + Hindi fallback font is a guess. It needs a language decision (§4.4), not just a font stack.
3. **Three specs contradict each other on things the user sees.** Domain-first vs domain-skippable; GST extra vs GST-inclusive; seed prices shown vs "jald aa raha hai". A user cannot trust a price screen that the team itself hasn't agreed on. §10 resolves each conflict into one locked UX decision.
4. **The builder asks too much, too early.** Doc 02 Step 2 collects name, type, city, tagline, services+prices, about, timings, phone, address, Instagram, logo, photos, palette — that is a form, not a 9-minute conversation. Owners stall on "about likho" and "photo upload karo", not on template choice. §7 cuts the required path to 6 answers.
5. **"Active / Upgrade" is seller language, not owner language.** An owner does not think "I shall upgrade WhatsApp." They think "WhatsApp wala kaam chalu hai ya nahi? Aur chalu karne ke kitne paise?" Every status needs a plain-language pair: **Chalu hai / Chalu karo — ₹X/mahina** (§8.1).

Fix those five and doc 02 is buildable. The rest of this document is the detail.

---

## 1. Audit of doc 02 — what is strong (keep, do not dilute)

| # | Strength | Why it matters for this user |
|---|---|---|
| S1 | **One identity idea** (bahi-khata) driving colour, type, status, pricing shape | Memorability. A Jaipur salon owner comparing Louis Agent vs Boost360 vs a local agency needs one visual hook. Warm paper + stamp is ownable; blue SaaS is not. |
| S2 | **No fake proof rule** — no testimonials, logos, stats, ratings, placeholder prices | This is the exact trust fault of competitors (Boost360-style overclaiming). Honesty is the product's differentiator; doc 02 protects it at the design level. |
| S3 | **Real coded product preview in hero**, not stock photos | Owners believe what they can see working. A mini-builder they can tap answers "yeh mere liye hai kya?" faster than any headline. |
| S4 | **Analogy-per-technical-term copy rule** (domain = board par likha naam, dashboard = control room) | Correct for the audience's technical level. This rule should be promoted from copy guideline to acceptance criterion (§11). |
| S5 | **States for every screen** (§9 of doc 02: loading/empty/error/success/offline/permission) | Most generic AI builds ship only the happy path. Empty/error states are where a first-time owner decides the product is "kharab" and leaves. |
| S6 | **Mobile patterns named concretely** (bottom tab bar, sticky CTA, 16px inputs, 44px targets, 360px check) | The majority of owners will do everything on a phone, often mid-work at the shop counter. |
| S7 | **Honest timer + "target ~9 minute"** instead of a guarantee countdown | Prevents the false-promise trap; also gives QA something measurable. |
| S8 | **Anti-generic banned list with merge gate + screenshots at 1280/360** | Turns "generic mat banao" from a wish into a checkable gate. §9.5 strengthens it. |
| S9 | **Inactive services stay visible but muted** (faithful to PDF) with upgrade pitch instead of a 403 wall | Correct upsell UX: the owner sees the full khata, pays for what they choose. |
| S10 | **Sample template content labelled "Sample"** | Prevents the classic demo-site-becomes-fake-client deception. |

## 2. Audit of doc 02 — what is generic, risky, or owner-hostile (fix before build)

### 2.1 Identity risks
- **R1 — Metaphor overload.** Ruled lines + numbered entries + stamps + perforation + ticket notches + signboard serif + mono data + ledger chapters: applied together on every screen this reads as a *theme*, and themes date fast and slow scanning. **Fix:** identity budget — stamps only for status, perforation only on pricing/invoice, numbered entries only on marketing sections, mono only for money/domain/dates/status. Dashboard and builder are *tools*: quieter, denser, faster.
- **R2 — Fraunces everywhere = wedding-card risk.** A high-contrast serif with italic accents can read "boutique/wedding" to a clinic, coaching or repair owner — i.e., "yeh mere type ke business ke liye nahi hai." **Fix:** Fraunces for marketing headlines and template names only; dashboard/builder/admin headings in Plus Jakarta Sans 700. Test hero headline in both fonts in the 5-owner test (§11).
- **R3 — Palette reads "festival" if misused.** Marigold + brick + teal on warm paper is one decorative illustration away from a Diwali sale banner. **Fix:** colour discipline — paper/ink carry 85% of every screen; marigold = primary action + brand mark; brick = paid/error only; teal = active/success only. No coloured section backgrounds except ink CTA band and night footer.
- **R4 — Rotated stamp text hurts readability.** −2° rotation + double border + mono uppercase at small size is hard for older eyes and screen readers get no benefit. **Fix:** stamp rotation only on the large success moment (publish/payment); in lists, status is a flat pill with icon + plain words (§8.1). Never colour-alone (doc 02 already says this — enforce it).
- **R5 — "Digital Bahi-Khata" tagline under the logo** (`DUKAAN KA DIGITAL KHATA`) is clever but unexplained to a first visitor, and with the name change to **Louis Agent** (an English, person-like name) the ledger metaphor needs re-anchoring: Louis is the *munshi/agent who keeps your khata*. That story actually works — "Louis aapki dukaan ka digital khata sambhalta hai" — but it must be said in one plain line on the home page, or the name + ledger look feel random. **UNVERIFIED** whether owners connect with "Louis" as a helper name; test it (§11).

### 2.2 Comprehension risks — words a shop owner will not understand
Doc 02's copy is better than most, but these terms survive in it and will bounce off a non-technical owner. Locked replacements in §4.3:
- "Dashboard" (keep only as secondary label; primary = **Mera Khata**), "template" (owners know "design" from WhatsApp/Instagram — say **Design (template)** first time), "domain/subdomain/DNS" (never bare — always with analogy), "checkout", "invoice" (= **Bill**), "inquiry" (= **Baat karo / Jaankari maango**), "upgrade" (= **Chalu karo**), "active" (= **Chalu hai**), "publish" (= **Live karo**), "refine" (= **Theek karo / Badlo**), "generate" (= **Website banao**), "SEO/GEO/AI" (never unexplained; GEO must not appear as a sellable-looking row — doc 01 already locks register-interest only), "monthly/yearly billing cycle", "GST extra" without a total.
- **"Prompt" must never reach the UI.** The PDF's "fixed prompt suggestions" are an internal mechanism. Owner-facing copy: *"Taiyaar jawab chuno, ya apna likho."* Any screen containing the word "prompt" fails review.
- **Hinglish spelling consistency:** doc 02 mixes "banao/chuno/karo" imperatives (tum-form). For a 40+ owner, tum-form from a company can feel disrespectful; aap-form ("banaiye, chuniye") feels formal-cold to a 25-year-old salon owner. **Locked:** aap-form for money/legal/errors ("Aapka payment ho gaya"), friendly-neutral for builder guidance ("Design chuno" → "Design chuniye" is too stiff; use noun phrases: "Pehle design, phir jaankari"). Decide once, apply everywhere, list in copy guide. **UNVERIFIED** — include in owner test.

### 2.3 Flow risks in doc 02 as written
- **R6 — Domain card blocks the dashboard home** ("cannot be dismissed until done or explicitly skipped") contradicts doc 01 J4 (domain only gates publishing). A WhatsApp-only buyer landing on a domain wall thinks they bought the wrong thing. **Fix:** §10, decision D1.
- **R7 — Builder Step 2 is a 12-field form.** See §7.2 for the 6-answer required path; everything else becomes "baad mein bharo" with sensible defaults, and the generated site must look complete with only the 6.
- **R8 — Free-text prompt box + "regenerate section" chips in refine** reintroduces exactly the cost/abuse/garbage-output surface doc 03 §10.2 forbids, and owners will type Hindi, half-sentences and phone numbers into it. **Fix:** refine = edit fields + fixed chips only in Phase 1; free-text box removed or capped + labelled experimental. §7.5.
- **R9 — Click-to-edit in preview** is delightful in demos and miserable on a 360px phone (tiny tap targets, keyboard covering preview, accidental edits). **Fix:** field-list editing with live preview below/beside; tap-on-preview only scrolls to the field.
- **R10 — Photo upload as a builder step.** Owners' photos live in WhatsApp galleries, are blurry, rotated, or of the wrong thing; upload on slow data stalls the 9 minutes. **Fix:** photos optional, template imagery as default, "photo baad mein WhatsApp par bhej dena, team laga degi" escape hatch — which also matches how owners already work with agencies.
- **R11 — Template preview iframes + hover-scroll** on `/templates`: 6+ live iframes on a mid-range Android = jank, data burn, and accidental taps. **Fix:** static scaled screenshot/render per card (generated from seed), live iframe only on detail page, no hover-scroll (it also fails reduced-motion and touch).
- **R12 — Admin charts (Recharts) before admin basics.** Revenue-by-month charts are vanity for a team with 12 clients; what the team needs at 9am is "aaj kisko call karna hai, kiska kaam atka hai, kiska plan khatam ho raha hai." **Fix:** admin home = action lists first (§6.3); charts Phase 1.5.
- **R13 — Library weight vs owner devices.** TanStack Query + Table + zustand + motion + sonner + recharts + embla is a heavy bundle for the marketing pages an owner opens from a WhatsApp forward on 4G. Doc 02 budgets LCP <2.5s but doesn't assign bundle ownership. **Fix:** marketing bundle = no table/charts/carousel; admin-only code split (already noted) + a hard JS budget per route group in acceptance criteria.
- **R14 — OTP vs password left open** ("UI supports both"). Supporting both = building both = confusion. **Locked in §10 D6:** mobile number + password for Phase 1 (owners forget email passwords; they never forget their mobile number), email optional for bill copy. OTP only if an SMS/WhatsApp OTP provider is actually contracted — a fake OTP screen is worse than none.
- **R15 — "Jald aa raha hai" pricing** (doc 02) vs seed prices (doc 01) vs placeholder prices (doc 03). Three answers to "kitne paise?" **Fix:** §10 D2/D3 — one price presentation rule, GST-inclusive total always visible.
- **R16 — Checkout receipt shows GST as a line but not whether the headline price included it.** Owners compare the final total with the number they saw on pricing; any jump = "dhokha". **Fix:** pricing page price = checkout total for that plan, GST breakup shown *inside* that total.
- **R17 — Success states promise team behaviour** ("team WhatsApp karegi", "Hindi support", response times) gated only by "config". If the config is wrong, the UI lies. **Fix:** every such claim needs a named owner + a switch that defaults OFF until the team commits (§4.5 trust rules).

### 2.4 What doc 02 misses entirely
- **Language choice for the generated site** (Hindi / English / Hinglish content) — a Jaipur salon may want Hindi headlines; the builder never asks. Add one chip question (§7.3).
- **Returning-owner re-entry:** owner pays, closes phone, returns 3 days later — where do they land? Needs "wahi se shuru karo jahan chhoda tha" resume card on dashboard + WhatsApp reminder link (team-sent in Phase 1).
- **Shared-phone reality:** shop phone is often handled by staff/family. Session length, logout visibility, and "bill phone par dikhega" privacy need a line in settings + short admin sessions (doc 03 has this for admin; client side unaddressed).
- **Failure of the owner's own inputs:** wrong WhatsApp number typed at signup = bills and leads go nowhere. Needs number confirmation step (read-back screen) since OTP may not exist.
- **Price anchoring for yearly:** "2 mahine free" only works if monthly price is believed. Show both totals in rupees, not just per-month equivalents.
- **Accessibility beyond checklist:** Hindi/Hinglish screen-reader pronunciation, 200% zoom on builder, focus order in step wizard, error summary for form-heavy screens. §8.5/§11 make these testable.
- **Print/share of bill:** owners forward bills to their CA on WhatsApp. Invoice needs a clean PDF + WhatsApp-share button, not just download.


---

## 3. Personas and their top jobs (assumptions — validate per §11)

### P1 — Salon/spa owner, 28–40, Jaipur (primary)
Phone-first, Instagram-active, WhatsApp for bookings. Has a Google listing maybe, no website. Time-poor, works standing.
- **Top jobs:** "Customer ko price/services dikha sakun bina har baar WhatsApp par bheje." · "Google par naam aaye." · "Offer chalana hai is hafte."
- **Fears:** paisa phans jayega; technical cheez mein atak jaunga; agency wala bhaag jayega.
- **Success signal:** website link WhatsApp status par lagaya; pehli inquiry website se aayi.

### P2 — Café/restaurant owner, 25–38
Menu changes often, Zomato/Swiggy dependent, wants direct orders/enquiries and Instagram presence.
- **Top jobs:** menu + timing + location ek link mein; photos achhi dikhen; "aaj ka special" badalna aasan ho.
- **Fears:** purani price dikhti rahegi; edit karne ke liye har baar kisi ko phone karna padega.
- **Success signal:** menu edit khud kiya bina help ke.

### P3 — Clinic owner/doctor, 35–55 (trust-critical)
Reads Devanagari or formal English; Roman Hinglish may feel unprofessional. Reputation-sensitive; will not tolerate fake claims or spelling errors.
- **Top jobs:** sahi jaankari, timing, appointment ke liye call/WhatsApp; professional dikhna.
- **Fears:** galat medical claim publish ho jayega; patient data idhar-udhar hoga.
- **Success signal:** site par ek bhi galti nahi; bill proper GST ke saath mila.
- **UX consequence:** builder must never auto-generate medical claims; clinic template copy is factual-only; aap-form language; no hype words anywhere near this persona.

### P4 — Boutique/retail owner, 30–50 (often woman owner, home-or-shop based)
Instagram/WhatsApp selling already; photos are the business. May share phone with family/staff.
- **Top jobs:** collection dikhana, price ke saath; WhatsApp par order lena; naya stock jaldi update.
- **Fears:** photo quality kharab hogi; privacy (personal number sabko dikhega).
- **Success signal:** collection page ka link customer ko bheja; number-display choice samajh aaya.

### P5 — Louis Agent team member / admin (internal)
2–5 people doing sales follow-up, service delivery, billing. Desktop for CRM, phone for WhatsApp follow-ups.
- **Top jobs:** nayi inquiry 1 ghante ke andar contact; atka hua kaam dikhe; bill bhejna 2 minute mein; kiska plan khatam ho raha hai pehle pata chale.
- **Fears:** lead miss ho gayi; client ko galat status dikha; price galat chala gaya.
- **Success signal:** subah ka action list khaali karke din khatam.

**Cross-persona truths (design for these):** sab phone par hain; WhatsApp hi unka "internet" hai; paisa dene se pehle insaan se baat karna chahte hain; "baad mein kar lunga" matlab kabhi nahi — isliye har flow ek sitting mein khatam ya resume-able ho; English padh lete hain, likhna mushkil hai — isliye chips/tap > typing, har jagah.

---

## 4. Information architecture — final

### 4.1 Marketing pages (10, inside PDF's 7–12) + legal
| # | Route | Page (owner-facing name) | One job |
|---|---|---|---|
| 1 | `/` | Home | 10 second mein samjhe: kya hai, kiske liye, kitne mein shuru |
| 2 | `/services` | Saari Services | 4 services ek khata-page par, compare + sahi wala chuno |
| 3 | `/services/website` | Website | Design chuno → jaankari do → website live |
| 4 | `/services/whatsapp` | WhatsApp | Customer se seedhi baat, setup team karegi |
| 5 | `/services/social-media` | Social Media | Instagram/Facebook par post, aap approve karo |
| 6 | `/services/ads` | Ads (Vigyapan) | Sahi customer tak; ad ka kharcha alag, saaf likha |
| 7 | `/templates` (+ `/templates/[slug]`) | Design (Templates) | Apne business jaisa design dekho, free/paid saaf |
| 8 | `/pricing` | Daam (Pricing) | Mahina/saal, kul kitna dena hai, GST samet |
| 9 | `/how-it-works` | Kaise Kaam Karta Hai | Plan → design → jaankari → live → khata sambhalo |
| 10 | `/contact` | Baat Karo | Form + WhatsApp + phone; jawab kab milega, sach mein |
| — | `/privacy` `/terms` `/refund` | Niyam (legal) | Plain language, owner-approved, date ke saath |

Doc 01 lists `/about` instead of `/how-it-works`; doc 02 the reverse. **Locked: how-it-works wins** (owners ask "kaise hoga", not "aap kaun ho" — the who/where is answered by the trust block on home + contact, §4.5). Template detail and service pages are dynamic routes, not extra "pages" against the 7–12 budget.

### 4.2 Navigation
- **Header (desktop):** Louis Agent wordmark · Website · WhatsApp · Social Media · Ads · Design · Daam · [Login] [Shuru Karo]. Four services flat in nav (no dropdown hunt); "Kaise kaam karta hai" and "Baat karo" in footer + home sections. Rationale: owners arrive looking for *their* service name, not a category.
- **Mobile:** wordmark + Login + hamburger; menu = big numbered list (01 Website … 06 Daam, 07 Baat Karo) + WhatsApp button pinned at bottom. Sticky bottom bar on service/pricing pages: `[Daam Dekho] [WhatsApp par Baat Karo]` — the two real intents.
- **Client app nav (bottom tabs, mobile):** Mera Khata · Website · Bill · Aur (domain, settings, help). Desktop sidebar same labels.
- **Admin nav:** Aaj Ka Kaam · Inquiries (Nayi Baat) · Orders · Bill · Clients · Kaam (delivery) · Design/Plan settings. Internal labels can stay English where team prefers, but status words match client-facing words exactly (team must never translate status mentally).

### 4.3 Naming / language lock (owner-facing)
| Internal term | Owner-facing (primary) | First-use explanation |
|---|---|---|
| Dashboard | **Mera Khata** | "Aapki saari service, bill aur website — ek jagah" |
| Template | **Design** | "Taiyaar design, aapki jaankari ke saath" |
| Domain | **Website ka naam (address)** | "Jaise dukaan ke board par naam — `aapkidukaan.com`" |
| Subdomain | **Free wala naam** | "`aapkidukaan.louisagent…` — plan ke saath free" (exact suffix from real domain config; never invent) |
| DNS records | **2 line jodni hain** | "Apne domain wale account mein ye 2 line daalni hain — team bhi kar degi" |
| Active | **Chalu hai** ✓ | renewal date saath mein |
| Upgrade | **Chalu karo — ₹X/mahina** | price button par hi |
| Invoice | **Bill** | GST breakup andar |
| Inquiry/lead | **Baat karo / Jaankari maango** | reference number milega |
| Publish | **Live karo** | "Ab sabko dikhegi" |
| Generate | **Website banao** | timer ke saath |
| Refine/edit | **Badlo / Theek karo** | |
| Checkout | **Payment** | kul rakam pehle screen par |
| Prompt suggestions | **Taiyaar jawab** | "Chuno ya apna likho" |
| GEO/AI plan | **Jald aa raha hai — jaankari chahiye?** | bechna nahi, sirf interest |

### 4.4 Language decision (locked for Phase 1, validate in §11)
- **UI language:** simple English structure + Hinglish warmth in headlines/CTAs, exactly as doc 02 — BUT every money, error, legal and status string also passes the "clinic owner test": would P3 find it professional and unambiguous? If not, rewrite in plain English/aap-form.
- **Generated site language:** owner chooses in builder — English / Hindi (Devanagari) / Hinglish — default English, changeable later. This is the one language choice that affects *their* customers, so it belongs to the owner, not us.
- **No full Hindi UI in Phase 1** (doc 01 scope), but copy must avoid idioms that only Roman-Hindi readers get. Devanagari appears only where owner typed it or chose Hindi site content; Hind font fallback stays.

### 4.5 Trust elements without fake proof (home + pricing + contact)
Allowed, and required before launch:
- Real team identity: owner/team first names + real photo if they consent; city (Jaipur) and working hours; real WhatsApp number + email from config — **hide the element if config is empty, never placeholder**.
- "Paisa kahan jata hai" block: plan price, GST, ad-spend alag, Meta charges alag, domain renewal alag — with rupee examples.
- Ownership promise in plain words: "Domain, WhatsApp number aur ad account aapke naam par. Plan band karo toh bhi aapke rahenge." (This is the anti-Boost360 proof; doc 01 loophole #8.)
- Sample website clearly labelled "Sample — aisi website banegi", linked live so owners can tap through on their own phone.
- Cancellation/refund in 3 plain lines with link to full policy; renewal price same rahega (or exact rule) stated before payment.
- Test-mode honesty: while payments/domains are test mode, a visible badge + "abhi team ke through hoga" copy. Never a fake success screen (doc 03 §6).
- Response-time claim ONLY if team commits and staffs it; otherwise "hum WhatsApp par jawab denge" with no time.
Banned forever: testimonials/logos/ratings/counts until real + permissioned; "trusted by", countdown timers, "sirf aaj", ranking/income guarantees, before/after screenshots.


---

## 5. End-to-end journeys with friction points

Format: step → what owner feels/asks → friction → locked fix. Times are targets to measure in §11 test, not promises.

### J-A Discover → samajhna (WhatsApp forward / Google / dost ki salah se aaya)
1. **Home khula (phone, 4G).** "Ye mere kaam ka hai?" → Friction: slow load, English-heavy hero, price kahin nahi. → Fix: LCP budget (§9), hero = outcome + "₹999/mahina se shuru" (real config price) + tap-able mini-builder; pehle screen par hi WhatsApp button.
2. **Service page.** "Ismein milega kya, nahi milega kya?" → Fix: doc 02 ki included/excluded ledger — keep, aur exclusions upar rakho (ad spend, Meta charges) chhupao mat.
3. **Design dekha.** "Mere salon jaisa hai?" → Fix: business-type filter pehle, sample labelled, mobile preview default (owner ke customer bhi phone par hain).
4. **Daam page.** "Kul kitna dena padega? Chhupa kharcha?" → Fix: GST-samet kul rakam, mahina vs saal dono kul mein, "aur koi kharcha?" FAQ wahi par.

### J-B Signup → payment
5. **Plan chuna → signup.** "Account kyun? Pehle baat kar loon?" → Friction: lamba form, email-password jhanjhat. → Fix: signup = naam, mobile number, password, business naam (4 field); mobile number read-back confirm; "pehle baat karo" WhatsApp escape har step par; cart intent signup ke baad bhi yaad rahe (doc 01 J2).
6. **Payment screen.** "Paisa gaya toh?" → Fix: receipt-style summary, kul rakam pricing page wali hi, kya milega/kab milega 3 line, refund niyam link, test-mode badge jab tak live nahi. Payment fail → order wahi, dobara try, service chalu nahi hui ye saaf likha.
7. **Payment ho gaya.** "Ab kya?" → Fix: stamp success + bill WhatsApp-share + ek hi agla step bada button: Website plan hai toh "Design chuno", WhatsApp/Social/Ads hai toh "Team ko jaankari do" (delivery checklist). Kabhi khaali dashboard par mat phenko.

### J-C Domain (sirf website publish ke liye; baaki services iske bina chalu)
8. **Teen raaste:** free wala naam / naya naam kharido / apna naam jodo. → Friction: "domain" shabd, keemat ka darr, galat naam chun lena. → Fix: §4.3 naming; free wala default-selected (sabse aasan, baad mein badal sakte ho ye likho); availability turant ✓/✗; naya naam = keemat + renewal keemat dono; apna naam = "2 line jodni hain" + team-help button.
9. **DNS pending.** "Atak gaya kya?" → Fix: pending state mein ghante-bhar ka sach ("kuch ghante lag sakte hain"), "dobara check karo" button, team ko WhatsApp, aur tab tak free wale naam par site live karne ka option — owner kabhi dead-end par nahi.

### J-D Builder → publish (detail §7)
10. Design chuna (paid hai toh keemat + ek-site licence pehle screen par) → 6 zaroori jawab chips se → website banti dikhi (ledger ticks + elapsed timer) → preview phone par dekha → 2–3 badlaav → Live karo → link + QR + WhatsApp share. Friction points aur fixes §7 mein.

### J-E Roz ka istemal + renewal
11. **Dashboard khola.** "Mera kaam kahan tak pahuncha?" → Fix: pehle screen par service status + delivery progress + agla kaam owner ke liye hai toh woh (§8).
12. **Renewal nazdeek (7/3/1 din).** → Fix: banner + WhatsApp reminder (team-sent Phase 1), ek-tap renew, jaldi renew par din barbaad nahi (doc 03 stacking) — ye line copy mein likho, ye trust banata hai.
13. **Plan khatam.** → Fix: grace period mein site chalu + saaf banner; builder band lekin data safe; "dobara chalu karo" ek button; kabhi achanak site gayab nahi (grace length = owner decision, §10 D5).

### J-F Admin/team journey
1. **Subah login → Aaj Ka Kaam:** nayi inquiries (umr ke saath — "2 ghante se jawab nahi"), atke delivery kaam, aaj khatam hone wale plan, pending domain. Charts baad mein.
2. **Inquiry → WhatsApp tap → baat → status badlo** (Nayi → Baat Hui → Pakka → Band, band ka kaaran zaroori). Duplicate number merge (doc 01) team ko dikhe, chhupa na ho.
3. **Order aaya → delivery kaam auto-bana → checklist tick → client ko progress dikha.** Team jo note client ke liye likhe wahi dikhe; internal note alag, galti se client ko na jaye (do alag box, rang se alag).
4. **Bill bhejna:** auto-bill payment par; offline payment par manual bill + "paisa mila" mark audit ke saath. Bill WhatsApp-share ek tap.
5. **Price/design badalna:** sirf admin, confirm screen "purane client par asar nahi padega" ke saath.

---

## 6. Dashboard & admin UX detail

### 6.1 Client dashboard (Mera Khata)
- **Pehla screen, upar se neeche:** (1) Namaste + business naam; (2) agar koi kaam owner par atka hai — ek bada card ("WhatsApp number confirm karo", "Design chuno", "Renewal 3 din mein"); (3) Services khata — 4 rows + GEO interest row; (4) Website card (live link, copy, QR, Badlo); (5) Bill snapshot. Domain card sirf tab bada dikhe jab website publish atka ho uspar (D1).
- **Service row anatomy:** colour chip + naam + status pill (**Chalu hai ✓ · 12 Jan tak** / **Chalu karo — ₹1,499/mahina**) + ek action. Inactive row muted lekin padhne layak (contrast AA) — PDF ka "visible but not highlighted" matlab gayab nahi, halka.
- **Delivery progress (WhatsApp/Social/Ads):** checklist owner ki bhasha mein — "Number setup ho gaya ✓ · Pehla message taiyaar hai, aapki haan chahiye · Bheja gaya" — har step par tareekh. "In progress" jaisa khaali status kabhi nahi; atka hai toh kiske paas atka hai (team/aap) saaf.
- **Approval moments:** Social post / ad creative approve karna = bada preview + [Haan, chalao] [Badlaav chahiye] — comment box optional. Ye Phase 1 ka sabse zyada istemal hone wala screen ban sakta hai; isey form mat banao.
- **Billing:** plan, kul rakam, agli tareekh, bill list (PDF + WhatsApp share), renew/cancel wahi se. Cancel = "period khatam par band hoga, site grace tak chalegi" pehle screen par, dark-pattern bilkul nahi (koi chhupa button, koi guilt copy).
- **Help hamesha ek tap:** har screen par WhatsApp help button (config number) — owner ke liye yehi "support ticket" hai.

### 6.2 Mobile-first patterns (locked)
Bottom tab bar (4 tab, label ke saath, icon akela nahi) · sticky action bar har lambe flow mein · tap target ≥44px, service row ≥56px · input font 16px · number field = numeric keypad, mobile field = tel keypad · tables phone par card-rows · koi horizontal scroll nahi (360px par test) · builder ek sawal-ek screen feel (§7) · preview toggle hamesha dikhe.

### 6.3 Admin UX
Action-first home (§5 J-F) · inquiry/order/bill tables desktop-dense, phone par card + status-change usable · WhatsApp tap-to-chat har jagah number ke saath · status shabd client wale hi · price edit par purane-order-suraksha confirm · har destructive action par confirm + audit · khaali state mein agla kaam likha ho ("Abhi koi inquiry nahi — website live hote hi yahan aayengi").

### 6.4 Accessibility (testable, §11)
WCAG 2.2 AA target · status kabhi sirf rang se nahi (shabd + icon) · focus ring dikhe, keyboard se pura builder/admin · form error field ke neeche + upar summary, Hindi-simple bhasha mein · aria-live generation/availability/toast par · 200% zoom par builder toote nahi · reduced-motion par stamp/hover band · alt text design previews par · `lang` attributes sahi (en-IN, Devanagari par hi).

---

## 7. Builder UX deep-dive

### 7.1 Sahi kram (PDF ke hisaab se, owner ke hisaab se theek kiya)
Design chuno → 6 zaroori jawab → Website banao (ledger + timer) → Dekho/Badlo → Live karo (naam jodo agar baki hai) → Share (link/QR/WhatsApp).
Domain publish par, shuru mein nahi — pehle website banti dikhe, phir naam ki baat. Owner ko pehle *apni* website dikhna hi 9-minute ka asli inaam hai.

### 7.2 Sirf 6 zaroori jawab (baaki sab "baad mein")
1. Business ka naam (signup se prefilled)
2. Business type (chip; design se prefilled, badal sakte ho)
3. Shahar/area (chip + type)
4. WhatsApp number (signup se prefilled, confirm)
5. Kya-kya milta hai — services/products (chips se chuno, daam optional; kam se kam 3 chip default-selected)
6. Site ki bhasha — English / Hindi / Hinglish (chip)
Optional, ek "aur jaankari (baad mein bhi chalega)" section mein: tagline (chips), about (chip starters), timing (taiyaar options: "Subah 10 – Raat 9" aadi), address, Instagram, logo/photo, rang (3–4 curated swatch). **Generated site sirf 6 jawabon se bhi poori aur achhi dikhni chahiye** — ye builder ki sabse badi quality kasauti hai.
Har sawal: ek screen-section, bada label owner ki bhasha mein, taiyaar jawab chips upar, apna likhne ki jagah neeche, "ye kyun pooch rahe hain" ek line jahan zaroori (number kyun — "customer isi par WhatsApp karega").

### 7.3 Fixed taiyaar jawab (chips) per business type — namune
Chips = shuruaat, zabardasti nahi; har chip editable. Daam kabhi chip mein mat do (galat daam publish = jhagda) — service naam chip mein, daam owner likhe toh hi.
- **Salon/Spa:** services — Haircut, Beard Trim, Facial, Hair Colour, Bridal Makeup, Mehndi, Manicure-Pedicure, Head Massage · tagline — "Style jo sabko pasand aaye", "Aapke sheher ka apna salon" · about starter — "Hum __ saal se __ mein hain…" (saal owner bhare)
- **Café/Restaurant:** services — Nashta, Thali, Chinese, South Indian, Chai-Coffee, Cake/Bakery, Home Delivery, Party Order · tagline — "Ghar jaisa khana, roz taaza" · timing chips alag (subah nashta / dopahar / raat)
- **Clinic:** services — General Checkup, Bukhar/Sardi, Sugar/BP Check, Bachchon ka ilaaj, Dressing, Report dekhna · **koi ilaaj ka daava chip mein nahi** ("100% ilaaj" type copy banned) · timing + "appointment ke liye call karein" default line
- **Boutique/Retail:** services — Saree, Suit, Kurti, Lehenga, Bachchon ke kapde, Silai/Blouse, Naya collection har hafte · tagline — "Har tyohar ke liye naya design"
- **Coaching:** courses chips (Class 9–10 Maths/Science, 11–12, Spoken English, Computer) · "pehli class free" chip sirf owner chune toh
- **Gym/Repair/Services:** membership/personal training; AC/fridge/RO repair, ghar par service — "ghar aakar theek karte hain" chip
Har template ke chips usi template ke saath seed hon (doc 02/03 schema), admin badal sake. Chip list chhoti rakho (6–10), "aur likho" hamesha.

### 7.4 Preview / Badlo / Live
- Preview default **mobile** (owner ke customer phone par hain), desktop toggle saath mein. Page tabs (Home/Services/About/Contact) bade tap target.
- Badlo = field list (naam, tagline, services, timing, number, rang, photo) — badlaav preview mein turant dikhe; section upar/neeche button se (drag-only nahi).
- Taiyaar badlaav chips: "Offer wala banner jodo", "Headline bada karo", "Timing upar dikhao" — fixed, surakshit. **Free-text "AI ko bolo" box Phase 1 mein nahi** (R8); agar owner maange toh inquiry/team-help raasta.
- Live karo → naam chuno/jodo (free wala turant) → success stamp + link + QR (dukaan counter ke liye) + WhatsApp share taiyaar message ke saath. "Baad mein badalna hai toh Mera Khata → Website → Badlo" ek line.
- Publish ke baad edit = draft badle, live site tab tak purani jab tak dobara Live na karo — ye baat Badlo screen par likhi ho ("Badlaav abhi sirf aapko dikh raha hai").

### 7.5 Failure states (builder)
- Generate fail → jawab safe, ek-tap dobara try, team-help button; kabhi khaali screen ya English error code nahi.
- Photo upload fail/slow → "photo baad mein WhatsApp par bhej dena" + template photo se aage badho.
- Naam (subdomain) liya hua → 3 taiyaar sujhaav turant, owner ko sochna na pade.
- Beech mein chhoda → draft save, dashboard par "Website aadhi bani hai — wahi se shuru karo" card; login ke baad wahi step.
- Plan khatam builder ke beech → data safe, renew card, kaam gayab nahi.

### 7.6 9-minute imaandari
- Copy: "Lagbhag 9 minute ka target — design se live tak." Kabhi guarantee nahi, kabhi countdown jo sharminda kare.
- Timer elapsed dikhaye (doc 02) lekin owner ki raftaar par koi comment nahi. Generation asal mein seconds mein ho toh ledger steps sach mein tick hon — nakli lambi waiting (doc 02 ka 2.5s staged reveal) zyada se zyada 2–3 second, usse zyada = dhokha aur data/time barbaad.
- Agar AI key nahi hai aur deterministic generator chal raha hai, UI "AI" ka daava na kare (doc 03 §10.4) — owner-facing shabd sirf "Website bann rahi hai" rakho, dono mode mein sach.
- 9 minute mein domain DNS judna shamil nahi — how-it-works par saaf likho; free wale naam par site turant live hoti hai, yehi 9-minute wala raasta hai.


---

## 8. Design system — final decisions (doc 02, audit ke baad)

### 8.1 Identity budget (R1 ka ilaaj)
- **Marketing:** poori bahi-khata pehchan — ruled lines, numbered sections, Fraunces headlines, stamp, ticket pricing.
- **Client app + builder:** shaant tool — paper/ink, hairline rules, Jakarta headings, status pill (shabd + icon), stamp sirf success pal par. Koi perforation/ticket sajawat roz ke screen par nahi.
- **Admin:** sabse shaant — density, saaf table, rang sirf status par. Dark sidebar rakho (doc 02) lekin content paper hi rahe.
- **Generated client sites:** template ki apni pehchan; Louis Agent branding sirf chhota footer line (owner chahe toh plan ke hisaab se) — client ki dukaan, client ka board.

### 8.2 Rang (doc 02 tokens, kasauti ke saath)
Paper `#FAF6EE`, ink `#1A1710`, marigold `#E8A020` (action/brand), marigold-deep `#B97A0E` (chhota text/link), brick `#B3402A` (paid/error), teal `#0E6B5C` (chalu/success). Service chips doc 02 wale hi. **Kasauti:** har screen 85% paper/ink; marigold button par ink text (safed nahi — contrast); koi gradient nahi (paper ruling texture ek jagah, hero par); rang kabhi akela signal nahi. Contrast AA har text/background jodi par build se pehle table bana kar check (§11).

### 8.3 Fonts
Fraunces (marketing headline + design naam), Plus Jakarta Sans (UI/body + app headings), IBM Plex Mono (paisa, naam/address, tareekh, bill number — iske alawa nahi), Hind (Devanagari fallback). Font subset + swap; marketing par 4 font parivaar ka bojh naap kar rakho — Plex Mono sirf 400/600, Fraunces variable ek file. **Kasauti:** 4G par pehla text 1.5s ke andar dikhe, font badalne se layout na hile.

### 8.4 Components (doc 02 inventory, katauti ke saath)
Rakho: Button/Input/Select/RadioTiles/StatusPill/Money/Empty/Error/Skeleton, Header/Footer, PlanTicket, TemplateCard (static preview), InquiryForm, DomainWizard, BuilderShell + chips + preview, ServiceRow, Admin tables, Invoice/Bill view.
Phase 1 se hatao/taalo: Recharts overview, embla carousel, motion page-reveals (CSS transition kaafi), click-to-edit preview, free-text AI box, OTP input (jab tak provider pakka nahi), hover-scroll preview.
Har component ke saath: khaali/loading/error haalat, 360px roop, keyboard roop — bina iske component "bana" nahi maana jayega.

### 8.5 Anti-generic checklist (merge gate — doc 02 §12 + ye kasautiyan)
Banned list doc 02 wali poori laagu (purple/blue gradient, glass, default shadcn zinc, teen ek-jaise card, stock/AI photo, nakli proof, emoji icon, sparkle badge, sab-centre layout, neon dark dashboard). Uske upar:
- [ ] Screen par Louis Agent ki pehchan ek nazar mein (paper/ink/stamp/mono-paisa mein se kam se kam 2) — lekin sajawat kaam se zyada nahi
- [ ] Har technical shabd ke saath analogy ya §4.3 wala naam; "prompt/dashboard/upgrade/checkout" akela kahin nahi
- [ ] Paisa jahan dikhe, kul rakam (GST samet) wahi dikhe; chhupa kharcha usi screen par likha ho
- [ ] Koi daava (support, samay, result) bina config/owner-manzuri ke nahi; test-mode badge jahan mock hai
- [ ] Asli product preview, sajawati tasveer nahi; sample hamesha "Sample" likha
- [ ] 360px + 1280px screenshot, keyboard walk, reduced-motion — teeno PR mein
- [ ] Ek screen, ek mukhya kaam, ek bada button; do barabar ke CTA nahi (WhatsApp help hamesha dusra, chhota)

### 8.6 Screenshot review gates
Har screen merge se pehle: 360px aur 1280px screenshot design review mein; home/pricing/builder/dashboard ke screenshot owner ko dikha kar manzuri (yehi "generic nahi chahiye" ki asal kasauti hai). Screenshot mein asli seed data dikhe, lorem kabhi nahi. Jo screen screenshot mein "koi bhi SaaS" lage, woh fail — logo badal kar pehchan bachi toh pass.

---

## 9. Performance & device kasauti (UX ka hissa hai)
- Marketing: LCP < 2.5s mid-Android/4G (doc 02), JS budget per route-group likha ho; admin/builder code marketing bundle mein nahi.
- Template card = static preview image/render; live iframe sirf detail par, lazy.
- Builder draft local save + server save; slow net par "save ho raha hai / save ho gaya" mono status.
- Photo upload: compress phone par hi, progress dikhe, fail par WhatsApp wala raasta.
- Har list/form ka skeleton asal layout jaisa; spinner-akela screen banned.

---

## 10. Spec conflicts — locked UX decisions (team ek hi baat bole)
| # | Conflict | Locked decision |
|---|---|---|
| D1 | Domain pehle (PDF/doc 02) vs sirf publish par (doc 01) | **Publish par.** Dashboard domain card sirf tab bada jab website atki ho; WhatsApp-only client ko domain kabhi na dikhe bada karke. |
| D2 | Keemat: seed ₹999… (doc 01) vs "jald aa raha hai" (doc 02) vs placeholder (doc 03) | Owner keemat pakki kare tabhi pricing live; tab tak demo/test mode mein seed keemat **"test keemat" badge** ke saath. Asli client ko kabhi andaza-keemat par payment nahi. |
| D3 | GST extra (doc 01) vs GST-inclusive (doc 03) | **Owner ko kul rakam GST samet** har jagah; bill ke andar breakup. Pricing page ki keemat = payment ki kul rakam. |
| D4 | Naam AgentLuice (PDF/docs) vs **Louis Agent** (owner) | Har jagah Louis Agent; subdomain/email/logo config se; purana naam kahin bacha toh bug. |
| D5 | Grace 15 din (doc 01) vs 3 din (doc 03) | Owner faisla kare; UX dono mein ek jaisa (banner + site chalu + renew button) — sirf din ki sankhya copy/config se aaye. **UNVERIFIED/pending owner.** |
| D6 | Login: email+password (doc 01) vs OTP option (doc 02) | **Mobile number + password**; email optional bill ke liye; OTP tabhi jab provider pakka ho. Number read-back confirm signup par. |
| D7 | GEO row (PDF/doc 02) vs bechna nahi (doc 01) | Sirf "Jald aa raha hai — jaankari chahiye?" interest row; keemat/Upgrade button kabhi nahi. |
| D8 | Admin charts (doc 02) vs action list | Action list pehle; charts Phase 1.5. |
| D9 | Free-text AI prompt (doc 02 refine) vs fixed-only (doc 03/PDF) | **Fixed chips + field edit hi.** Free-text Phase 1 mein nahi. |
| D10 | "AI" daava jab generator deterministic ho | UI mein "AI" shabd tabhi jab asal AI chal raha ho; warna sirf "Website banao/bann rahi hai". |

---

## 11. UX acceptance criteria (launch se pehle, testable)

### 11.1 5-owner validation test (build ke saath-saath, launch se pehle zaroor)
5 asli dukaan-daar (salon, café, clinic, boutique + 1 aur), apne phone par, bina sikhaaye:
1. Home dekh kar 10 second mein bataye ye kya hai aur kiske liye — **5 mein se 4 sahi.**
2. Apne business ka design dhundhe aur daam bataye (kul rakam, GST samet) — **4/5 bina help.**
3. Signup + test payment + design chun kar website live kare (free wala naam) — **4/5 poora karein, median samay naapo** (9-minute target ka sach yahi se milega).
4. Dashboard par bataye kaunsi service chalu hai, kaunsi nahi, aur WhatsApp chalu karne ke kitne paise — **5/5 sahi** (status bhasha ki kasauti).
5. Bill dhundh kar WhatsApp par bhejne layak haalat tak pahunche — **4/5.**
6. Naam/boli kasauti: "Louis Agent" aur Hinglish copy par raay — clinic owner ko professional laga ya nahi, likh kar rakho.
Jo task fail ho, woh screen dobara bane — owner ko "samjhaya" nahi jayega, design theek hoga.

### 11.2 Screen-level criteria (har screen)
- [ ] Ek mukhya kaam, ek bada button; agla step bina soche dikhe
- [ ] §4.3 naming; koi akela technical shabd nahi; "prompt" kahin nahi
- [ ] Paisa = kul rakam GST samet; chhupa kharcha usi screen par
- [ ] Khaali/loading/error/success haalat bane aur screenshot mein dikhe
- [ ] 360px par bina horizontal scroll, tap target ≥44px, input 16px
- [ ] Keyboard se poora flow; focus dikhe; error screen-reader ko sunai de
- [ ] Contrast AA table pass; status rang+shabd dono se
- [ ] Test-mode badge jahan mock hai; nakli proof/daava kahin nahi
- [ ] Anti-generic checklist (§8.5) + 360/1280 screenshot manzuri

### 11.3 Flow-level criteria
- [ ] Signup se live website tak ek sitting mein, beech mein chhodne par resume
- [ ] Payment fail/double-tap/refresh par ek hi order, service galti se chalu nahi
- [ ] WhatsApp-only client ko domain wall kabhi nahi
- [ ] Paid design bina kharide builder mein khule nahi, keemat pehle dikhe
- [ ] DNS pending mein owner dead-end par nahi (free naam + team help)
- [ ] Renewal jaldi karne par din barbaad nahi — copy aur hisaab dono mein
- [ ] Admin status badle toh client ko wahi shabd dikhe, turant
- [ ] Bill PDF + WhatsApp share; bill number mein gap nahi

---

## 12. Sabse bade UX risks — summary for the team
1. **Bhasha ka andaza** (Roman Hinglish + tum/aap) bina owner test ke — galat nikla toh har screen dobara likhni padegi. Isiliye §11.1 build ke *saath*, baad mein nahi.
2. **Keemat/GST par team ki ek raay na hona** — owner ka bharosa pehle payment par hi tootta hai. D2/D3 owner se pakka karaye bina pricing live nahi.
3. **Builder ka bojh** — 12-field form 9-minute ke vaade ko khud todta hai. 6 zaroori jawab + achha default hi raasta hai.
4. **Pehchan ka costume ban jana** — bahi-khata sajawat zyada, kaam dheema. Identity budget (§8.1) har review mein naapo.
5. **Delivery black-box** — WhatsApp/Social/Ads mein paisa lene ke baad khaamoshi sabse bada churn kaaran hoga; progress + approval screen hi product hai wahan.
6. **Naam badlaav aadha reh jana** — Louis Agent har jagah, ek bhi AgentLuice bacha toh laparwahi dikhegi.
