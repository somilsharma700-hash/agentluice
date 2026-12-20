# 98 — Benchmark Scorecard Framework (AgentLuice)

Date: 2026-12-20 · Owner order: score user nahi dega — benchmark, criteria
aur pass threshold Muse set karega, framework se kaam hoga, badi team
jaisa system. Builder apna kaam khud score nahi karega.

## 0. Intent (shabd nahi, matlab)

User ko product aisa chahiye jo mentor/client ke saamne bhejne-layak ho,
client ko asaan lage, admin poora business ek jagah se bina thake chala
sake. Score ka matlab: "kya ye us benchmark ke barabar hai jise duniya
best maanti hai?" — feeling nahi, saboot.

## 1. Scoring rules (sab par lagu)

- **Do score alag-alag, kabhi blend nahi:** User-eye score (screen dekhkar,
  5-second samajh) aur Code score (tests/logic/security). Dono report me.
- **8/10 = pass threshold.** 8 se neeche = FAIL, FAIL likha jayega, chhupaya
  nahi jayega. 10/10 = real customers renew kar rahe + 2 lagatar
  independent audit clean (doc 65).
- **Overall = sabse kamzor entity ka score**, flattering average nahi.
  Ek toota link/button us entity ko 6 par cap kar deta hai.
- **Fake kuch bhi = automatic fail (≤5):** fake button, fake stat/review,
  invented number, demo data ko asli kehna, purana naam (Agent Louis/Lewis)
  kahin bhi user-visible.
- **Evidence or it did not happen:** screenshot (390 + 1440), test
  pass/fail count, live URL + health version. Bina saboot "done" banned.
- **Fixed ≠ Verified.** Code badla = Fixed. Live par kholkar chala kar
  dekha = Verified. Score sirf Verified par badhta hai.
- **NOT TESTED kabhi PASS nahi.** Jo nahi dekha, wahi likho.
- **Independent scoring:** builder team score nahi degi. Alag checker team
  + Devil's Advocate (attack karega: "why not just ChatGPT?", "client
  wapas kyun aayega?") + Guardian (user ke rules: approval budget, scope,
  no fake data, pure English, compact). Guardian gate fail par delivery
  rok sakta hai.

## 2. Score matlab kya hai (har entity par same)

| Score | Matlab |
|---|---|
| ≤5 | Fake/toota/generic. Bhejna banned. |
| 6 | Kaam karta hai, par trained aankh ko AI-slop/rough edge dikhta hai. |
| 7 | Professional lagta hai, benchmark se peeche hai, P1 defect bacha hai. |
| **8** | **Benchmark-equal. Side-by-side rakhne par sharminda nahi karta. Har button click-verified, phone+laptop screenshot independent aankh se pass, zero known P1.** |
| 9 | Benchmark se kisi visible cheez me aage; naya user bina madad flow pura kare; speed/accessibility budget saboot ke saath. |
| 10 | 9 + asli customer, renewal, 2 audit clean. Market me milta hai, code review me nahi. |

## 3. Universal criteria (har screen, har entity)

Har screen in 10 par tick hogi; ek fail = screen fail:

1. **5-second samajh:** pehli screen par kya hai, price/proof/product
   dikh raha hai ya nahi. Nahi to user-eye score ≤2, code test chahe pass ho.
2. **Compact:** zaroori dikhe, faltu lambi cheez click-expand ke peeche.
   Bada paragraph (1 line se zyada) = fail.
3. **Kata kuch nahi:** button/label/email kahin kata nahi (Pa/Confir type),
   horizontal scroll 360/390/430/1440 par zero.
4. **Menu/sidebar sahi jagah:** upar pinned, content dhakta nahi; drawer
   khulne par peeche scroll band.
5. **Fake button zero:** har button/card click par sahi screen/action.
   Count card clickable, seedha usi screen par.
6. **Duplicate zero:** ek cheez ek jagah; do search, do section, do sach
   ek screen par = fail.
7. **Pure English, sahi naam:** AgentLuice har jagah; Hinglish/technical
   shabd (CAN OPEN, MFA_ENCRYPTION_KEY type) user screen par nahi.
8. **States designed:** loading/empty/error/success/disabled sab sochkar
   bane, accidental nahi; lamba naam, 0 record, 50+ record par layout hold.
9. **Ek screen, ek sawal:** overview pehle (~5 cheez glance), detail
   click-expand/drawer me; rang sirf matlab ke liye.
10. **Workflow kam click me:** jo kaam roz ka hai wo sabse kam click me;
    button wahi jahan haath naturally jata hai.

## 4. Entity-wise benchmark + criteria + threshold

### A. Marketing website (home, plans, templates, services, contact, faq…)
- **Benchmark:** Durable (try-before-pay, 5-sec samajh), Shopify (template
  store, price clarity), Boost360 (India local-business fit).
- **Criteria:** ₹999 pehli screen par; plans monthly/yearly saaf, price
  har jagah ek jaisi (guard test); template preview bina account; enquiry
  form → CRM lead banta hai (E2E saboot); no fake review/stat; SEO
  title/description/sitemap sahi domain; speed budget (JS chunk, HTML size
  doc 95 se track).
- **Pass:** user-eye ≥8, axe serious/critical 0 (390+1440), prices grep
  guard pass, har link click-verified.

### B. Auth (signup, login, forgot/reset, verify, MFA)
- **Benchmark:** Stripe/Linear auth polish, OWASP ASVS.
- **Criteria:** galat password par saaf error, account-exists leak nahi;
  reset ka raasta dead-end nahi; session/rate-limit; mustChangePassword
  API par bhi band; client /admin me ghus nahi sakta (test saboot).
- **Pass:** security-regression + RBAC suite 100% pass, journey screenshot.

### C. Checkout / orders / invoice
- **Benchmark:** Shopify checkout, Stripe billing.
- **Criteria:** price server-side, double-submit par double order nahi;
  pending feedback (spinner + label); invoice PDF saaf (vertical text
  kabhi nahi), number prefix AL-; test payment sach likha, asli paisa
  tabhi jab gateway live + ₹1 test.
- **Pass:** checkout→Active E2E, invoice PDF kholkar dekha, idempotency test.

### D. Client dashboard (overview, builder, domain, orders, support…)
- **Benchmark:** Shopify admin (client side), Durable dashboard.
- **Criteria:** purchased = Active, baaki = Upgrade (price /month ke
  saath); ek hi live address, do-sach nahi; builder pehle, domain baad me
  next-step; **admin features client me kabhi nahi** (grep 0); client
  sirf apni cheezein.
- **Pass:** as-client persona walkthrough phone chhota+bada+laptop,
  screenshot saboot, IDOR test pass.

### E. Builder + published site
- **Benchmark:** Durable/Wix template-first builder, Shopify themes.
- **Criteria:** template chuno → fixed prompt suggestions → generate/
  review/publish; hero photo-less abstract nahi; duplicate CTA nahi;
  enquiry published site se CRM tak; 9-minute claim tabhi jab human
  timing measure ho, warna claim nahi.
- **Pass:** fresh client signup→publish journey timed + screenshot,
  published site phone par premium lage.

### F. Admin panel (Today, CRM, Clients/360, Delivery, Support, Analytics, Catalog, Team, Audit, Settings)
- **Benchmark:** Shopify Polaris + Stripe admin (overview-first, drawer
  detail, compact rows).
- **Criteria:** Today queues pehle, har count clickable; lead card compact
  row, detail expand; password box har card par khula nahi (collapsed);
  Settings sabse last, chips/CAN OPEN nahi; client 360 click-expand;
  fake button 0; admin efficiency — lead→order→delivery→invoice flow
  kam click me; demo data demo likha, asli revenue kabhi nahi.
- **Pass:** tick matrix 13 screens × 15 galti-types (doc 92/93) phone+
  laptop 100%, independent re-audit user-eye ≥8.

### G. Backend / logic / algorithms
- **Benchmark:** Stripe money logic, OWASP, Prisma/Next.js best practice.
- **Criteria:** entitlement ek hi sach (isActive); order activation
  idempotent + transactional; refund claim-before-gateway; expiry/grace/
  cancel logic test; double-order race band; Hindi naam slug kaam kare;
  cron/queue backoff + dead-letter; price seed-revert ka sach warning.
- **Pass:** logic/persona/acceptance suites 100%, tsc clean, build PASS.

### H. Security
- **Benchmark:** OWASP ASVS, GitHub tools register (doc 96): Gitleaks,
  OSV-Scanner, Semgrep custom rules.
- **Criteria:** secret leak 0; dependency vuln 0 (OSV rescan); RBAC
  deny-by-default; CSV export permission-scoped; analytics buyer naam
  scoped; rate-limit; env missing = fail-closed, health warnings sach.
- **Pass:** scan report saboot ke saath; tool na chala ho to NOT TESTED
  likha, PASS ka jhooth nahi.

### I. Speed / accessibility / SEO
- **Benchmark:** Lighthouse budgets, axe-core WCAG 2.2 AA.
- **Criteria:** pages bhaari nahi (HTML/JS size track, doc 95); axe
  serious 0 har main page; keyboard path pura; robots/sitemap sahi.
- **Pass:** asli Lighthouse score browser se (NOT TESTED ho to wahi
  likho), axe 390+1440 report.

### J. Code quality
- **Benchmark:** Knip (report 9/10, andha delete 3/10 — user ka shak sahi).
- **Criteria:** dead code list confirm karke hi delete, ek-ek karke test
  ke baad; badi file (1000+ line) todna plan me; test suite red = kaam
  ruka, red ko ignore karna banned.
- **Pass:** Knip report + har delete ka test saboot.

## 5. Independent scoring process (har round)

1. Fix team kaam karegi, score nahi degi.
2. Independent checker (builder nahi) har entity ko §3+§4 par tick karega,
   phone 360/390/430 + laptop 1440 screenshot lega.
3. Devil's Advocate attack karega; har objection fix ya reason ke saath
   accept.
4. Guardian verdict dega: gate pass/fail, bhejne-layak hai ya nahi.
5. Report format: ho gaya / test saboot / bacha hua / faisla chahiye to
   sirf wahi. User-eye aur code score alag-alag, benchmark ke saamne
   equal/behind/ahead + score /10 + gap band karne ka agla step.
6. 8 se neeche = wapas fix, phir re-audit. Same cheez do baar fail =
   route badlo, teesri identical try banned.

## 6. Abhi ka sach (2026-12-20, is framework se)

- User-eye ~6.5/10, code ~7/10 (independent audits) — **8 gate FAIL.**
- Bhejne-layak ka faisla: admin/client/name fixes live ke baad independent
  re-audit + screenshot saboot par hoga, feeling par nahi.
- Domain/payment/contact/email user ne abhi chhode hain — is framework me
  wo launch gate hai, abhi ki ladai product ko dhung se banana hai.
