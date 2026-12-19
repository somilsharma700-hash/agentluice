# Persona Re-score (independent checker) — 2026-12-19

Checker ne kuch build nahi kiya. Doc59 audit ke baad ke fixes (docs/60 backend
+ frontend slice: buyer trust settings, Hindi toggle, total/GST clarity,
template sticky CTA/preview scroll, tablet, GST invoice, renewal grace,
pending resume, refund integrity, MFA recovery, domain ₹0 block, legal
settings) code padh kar + tests chala kar verify kiye. Koi code fix nahi,
koi deploy nahi. Live site is round me dobara nahi kholi — ye score local
code (uncommitted working tree, 77 files) par hai, live par nahi.

## Test evidence (checker ne khud chalaya)
- `npx tsx scripts/backend-persona-test.ts` — **39/39 pass** (settings/GST
  validation, tax math, pending cancel, grace, refund once/definite/
  ambiguous, invoice state machine, renewal stages, domain no-order,
  MFA drill wiring, break-glass confirm).
- `npm run test:acceptance` — **31/31 pass**.
- `npm run test:rbac` — **57/57 pass**.
- `npx tsc --noEmit` — clean. `npx next build` — pass (35s).

## Verdict
- **Real customers / real money: NO-GO (unchanged).** Demo/controlled
  pilot: GO.
- Persona average doc59 ~5.5–6 → **~6.1/10**. 8 gate ab bhi FAIL.
- Score cap ki wajah saaf hai: machinery ban gayi hai, par **settings
  khaali hain** (phone/WhatsApp/email/legal/GSTIN kuch enter nahi),
  **Neon pending, Razorpay pending**. Buyer ko aaj jo dikhega wo machinery
  nahi, khaali jagah hai — isliye buyer-facing score ~6.5 se upar ja hi
  nahi sakta jab tak owner real values + Neon + Razorpay na lagaye.

## Scorecard per persona (doc59 → ab)
| Persona | Doc59 | Ab | Benchmark | Kyun |
|---|---:|---:|---|---|
| 1 Mobile Hindi shop owner | 4.5 | **5.2** | Boost360/Wix ~7.5 | Hindi toggle sirf support band ka hai, poori site English; contact number ab bhi 0 (settings khaali) |
| 2 Salon owner buying | 5.5 | **6.0** | Wix/Shopify ~8.5 | Total-cost checklist + sticky CTA + preview scroll real; payment test, saboot/customer 0 |
| 3 Restaurant/clinic/coaching | 5 | **5.5** | Wix vertical ~8 | Upar wale gains sabko mile, vertical depth nahi badhi |
| 4 Paying client dashboard | 6.5 | **6.8** | Shopify/Wix/GHL | Pending Pay now/Cancel real; grace dashboard me dikhta hi nahi |
| 5 Renew/cancel/refund/support | 5.5 | **6.3** | Stripe/Shopify | Grace+reminders backend, refund integrity strong; client refund-request ab bhi nahi, grace UI nahi |
| 6 Admin Owner | 6.2 | **7.0** | Shopify/Stripe/HubSpot | Business settings + MFA drill/break-glass + refund claim; exports/pipeline ab bhi nahi |
| 7 Manager/Delivery/Support/Sales/Finance | 5.4–6.1 | **5.6–6.3** | HubSpot | Finance (invoice/refund) upar, baaki roles ko is slice se lagbhag kuch nahi mila |
| 8 Attacker resistance | 6.8 | **7.2** | OWASP | Refund claim, ₹0 block, settings step-up; GSTIN checksum nahi (neeche) |
| 9 Google/search visitor | 4 | **4.3** | Framer/Wix SEO ~8.5 | Sitemap/robots pehle fix; schema/JSON-LD ab bhi 0 (grep verify) |
| 10 Devil + Guardian | 5.5 | **6.0** | — | Fake-data discipline achhi, par SLA claim aur Hindi ka daawa aadha sach (neeche) |
| Responsive | 6 | **6.6** | — | Sticky CTA (<lg, footer par hide), preview internal scroll, tablet 768–1279 CSS; checker ne live device par nahi dekha |

## Attack results

### Fake contact / GSTIN kahin hai? — NAHI (ek kamzori ke saath)
- `src/` me GSTIN-format string sirf ek hai: validation error message me
  sample `08ABCDE1234F1Z5` (`src/lib/settings.ts:53`), "never enter a
  sample GSTIN" warning ke saath. Render kahin nahi hota.
- Hardcoded phone/WhatsApp/email: **0**. Saare `wa.me`/`tel:`/`mailto:`
  settings ya client ke apne data se bante hain; khaali setting = element
  hidden (`buyer-trust.tsx`, `support-band.tsx` padh kar verify).
- Fake social proof (trusted-by/testimonial/rating): grep me **0**.
- **Kamzori:** GSTIN validation sirf format hai, checksum nahi. Wahi
  sample `08ABCDE1234F1Z5` agar owner galti se enter kar de to system
  accept kar lega aur GST on ho jayega. "Fake GSTIN impossible" daawa
  isliye aadha sach hai — galti rokne wala checksum/blocklist nahi hai.

### Double refund? — Code level par NAHI, ek stuck-state risk hai
- `refundOrder()` gateway call se pehle atomic claim
  (`refundState=PROCESSING`, conditional updateMany) leta hai; dusra
  admin/double-click/webhook claim nahi jeet sakta. Webhook refund
  unique receipt se dedupe. Test: second refund par gateway dobara call
  nahi hua (39/39 me shaamil).
- Definite failure → claim release, retry allowed. Ambiguous (network)
  → claim held, fake success nahi. Sahi design.
- **Risk:** ambiguous case me agar gateway par refund asal me fail hua
  aur webhook kabhi nahi aaya, order hamesha PROCESSING me atka rahega —
  na timeout, na admin reconcile/release UI (grep: PROCESSING sirf
  orders.ts + webhook me hai). Paisa atka, admin ke paas button nahi.
  Razorpay live hone se pehle ye chahiye.

### Pending dead-end bacha hai? — Lagbhag nahi, ek honest caveat
- Orders page par Pay now + Cancel order dono real hain, ownership
  check ke saath; >48h expiry invoice void + pending sub cancel karta
  hai; zero-amount resume par order band + saaf message.
- Caveat: Razorpay nahi + test payments off ho to Pay now sirf note
  dikhata hai ("online payment is being connected… cancel kar sakte
  ho"). Dead-end nahi hai (cancel + expiry hai), par payment ka raasta
  tab tak band hai — ye Neon/Razorpay pending ka hi hissa hai.
- Test mode me Pay now ek click me activate kar deta hai, label baad me
  aata hai ("Test payment complete"). Demo me theek, real launch par
  test mode off hona hi chahiye.

### Baaki claims ki jaanch
- **Hindi toggle:** real hai (localStorage+cookie, aria-pressed), par
  sirf support band translate hota hai. Header/plans/checkout English
  hi rehte hain. "Hindi me poori site" koi daawa code me nahi hai —
  par persona 1 ke liye ye aadha fix hai, poora nahi.
- **Total/GST clarity:** Plans par "Your total cost, in one place"
  checklist live prices se banta hai; checkout par first-period total
  (plan+template+GST) aur GST line real settings se. Settings khaali
  hone par wording hai "GST extra if applicable — shown before you
  pay": imaandaar hai, par buyer ko asal total ab bhi nahi pata.
  Plans counter total me GST shaamil nahi, note me likha hai.
- **GST invoice:** snapshot (seller/buyer/rate/SAC/place-of-supply),
  inclusive/exclusive math test-pass, refund par credit note
  `CN-YYYY-NNNN`, cancel par VOID, paid invoice void/unpaid nahi ho
  sakta. GSTIN na ho to PDF saaf kehta hai ye GST tax invoice **nahi**
  hai. Machinery sahi; aaj ke settings par invoice non-GST hi niklega.
- **Renewal grace:** `graceUntil` activation par, service grace me
  live, cancel-at-end ko grace nahi, cron reminders 7/3/1d + expiry,
  dedupe claim. **Par client ko dashboard me grace dikhta hi nahi**
  (dashboard/service page me grace ka koi UI nahi) — "active until"
  ke baad bhi site chalti rahegi, client ko pata nahi kyun/kab tak.
  Cron din me ek baar (03:00) — reminder ek din late ho sakta hai.
- **MFA recovery:** drill non-consuming + `mfaRecoveryDrillAt` stamp +
  ≤2 codes warning, break-glass script exact-confirm + session revoke
  + audit, web backdoor nahi. Ye slice ka sabse pakka hissa hai.
- **Domain ₹0:** request-only, koi order/invoice nahi, legacy ₹0
  migration cleanup, zero-amount activation/mark-paid teeno jagah
  refused. Custom domain serve (host routing) ab bhi nahi hai — doc59
  P0 ka wo hissa khula hai.
- **Legal settings:** footer + contact page settings se legal
  name/address/GSTIN/grievance dikhate hain (khaali = hidden).
  **Par privacy/terms/trust pages settings se wired nahi hain** —
  wahan grievance ab bhi "Contact page se bhejo" hai. Aadha fix.
- **Tablet:** 768–1279 media query hai (type scale, preview, scroll
  padding) — sudhaar hai, par halka hai; admin tablet layout is slice
  me nahi chhua gaya. Checker ne render karke nahi dekha.
- **SLA claim:** "We reply within one business day" ab 7 jagah hai
  (support band, footer, contact, trust, dashboard support). Ye
  operational daawa hai jiska koi saboot/system (SLA tracking, alert)
  code me nahi. Contact khaali hote hue ye daawa aur bada lagta hai.
  Guardian note: ya to team asal me ye nibhaye, ya wording naram ho.

## Devil's Advocate — objections + jawab
1. **"Machinery banayi, buyer ko kuch nahi mila."** — Aadha sach.
   Sticky CTA, preview scroll, total checklist, pending resume buyer ko
   aaj milte hain. Contact/GST/legal tab milenge jab owner settings
   bharega. Isliye score cap rakha hai, machinery ke number nahi diye.
2. **"Hindi toggle dikhawa hai."** — Band tak sach hai. Poori site
   Hindi Phase-1 scope se bahar ho sakta hai, par persona 1 ka score
   tab tak 5 ke aas-paas hi rahega; benchmark se gap kabul hai.
3. **"Why not just ChatGPT/Wix?"** — Jawab ab bhi kamzor hai: total-cost
   imaandaari + Hindi support + domain apne naam par — ye tabhi bikega
   jab contact number aur real payment live ho. Aaj ye vaada hai,
   saboot nahi.
4. **"Refund PROCESSING me atka to?"** — Valid. Reconcile/release ka
   admin raasta Razorpay se pehle chahiye (P0 list me hai).
5. **"Owner sample GSTIN daal de to?"** — Valid. Checksum validation
   chhota fix hai, launch se pehle hona chahiye.
6. **"Grace hai par client ko dikhta nahi — to hai hi kyun?"** —
   Backend suraksha (site achanak band nahi) asal fayda hai, par UI
   bina ye feature aadha hai. Dashboard banner chahiye.
7. **Guardian:** fake data 0, test-mode label saaf, approval budget is
   slice me 0 — pass. SLA daawa aur "GST extra if applicable" ki
   dhundhlahat par warning ke saath pass.

## Launch Go/No-Go
**NO-GO real money (doc59 wala hi).** GO ke liye baaki P0, order me:
1. Neon live + backup/restore drill (settings bhi wahin rahenge —
   SQLite preview par bhari settings deploy par udd sakti hain).
2. Owner real settings bhare: phone/WhatsApp/email, legal name/address,
   asal GSTIN, grievance, GST rate + inclusive/exclusive, SAC. Uske
   baad hi buyer-trust/GST/legal ka score asal me badhega.
3. Razorpay live + refund reconciliation, saath me PROCESSING
   stuck-refund ka admin reconcile/release raasta.
4. GSTIN checksum validation (sample GSTIN accept na ho).
5. Custom domain serving ya imaandaar manual SLA wording (host routing
   ab bhi nahi hai).
6. Grace ka client-facing UI (dashboard banner: "grace me hai, X tak
   renew karo") + privacy/terms/trust ko legal settings se wire karna.
7. Owner MFA recovery drill asal me chalana (code ready hai, drill
   `mfaRecoveryDrillAt` par stamp hoga — wahi saboot hoga).

P1 (doc59 se khule, is slice me nahi chhue): client refund-request,
SEO schema, analytics/quota, email alerts asal delivery, CRM
exports/pipeline/SLA, RBAC record scope, support category/SLA,
published-site lead form/sticky CTA.

## Ek line me
Backend imaandaari aur paisa-suraksha asal me sudhri hai (tests saboot
hain), par buyer ke saamne aaj bhi khaali contact, test payment aur
temporary DB hai — **~6.1/10, 8 gate FAIL, real money NO-GO**, aur
agla bada jump code se nahi, Neon + Razorpay + owner settings se aayega.
