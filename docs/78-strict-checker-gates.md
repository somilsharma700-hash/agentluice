# 78 — Strict Checker Gates (binding, evidence only)

Date: 19 Dec 2026 · User order 13:08 IST: checker agents ke rules strict
karo, particular gates banao, sab apna kaam imaandari se karein.
Applies to: har builder team + har checker agent, har round, bina exception.
Master: Muse Operating Blueprint + rulebook rule 9/10/11/14.
Checklist: docs/72. Ye doc uske upar checker discipline hai, replacement nahi.

## 0. Ek line ka kanoon

**No proof = no claim. Proof purana = no claim. Proof builder ka khud ka
= no claim.**

Claim matlab koi bhi shabd jo kaam ko complete/sahi/live/better bataye:
done, fixed, verified, live, perfect, smooth, fast, premium, top-notch,
8/10, 10/10, "sab screens check ho gaye", "koi error nahi".
Har claim ke saath evidence packet (§3) mandatory hai. Packet nahi to
status sirf ek ho sakta hai: **NOT TESTED**.

## 1. Kyun ye gates (asli galtiyaan, 2026-12-19)

Ye gates kagaz ke liye nahi hain. Ye in pakdi gayi galtiyon se bane hain:

1. **Rating inflation:** code chalne ko 6–7.7/10 bola gaya, user-eye
   asal mein 1–2/10 tha. → §5 score gates.
2. **Stale/fake evidence:** `all-screens/dashboard-390.png` aur
   `login-390.png` byte-identical the (same md5), phir bhi "after real
   signup" claim khada tha. → §3.3 hash + freshness rule.
3. **Authenticated screens NOT TESTED** hote hue overall progress claim.
   → §4 journey gate: dashboard/admin/builder/published fresh proof
   bina overall claim banned.
4. **Console error chhupa:** home hydration error #418 har viewport par,
   "clean" impression ke saath. → §4.2 console-clean gate.
5. **Copy contradiction:** checkout ek jagah "team will confirm payment
   details", dusri jagah click→done. → §4.4 ek-sach gate.
6. **Partial dirty-tree deploy:** kai teams ek hi tree mein, aadha kaam
   live jaane ka risk. → §6 release gate (tree freeze).
7. **Patch ko root-fix bolna:** brand naam DB rows mein purana, render-time
   rename hack se chhupaya gaya. → §4.5 root-fix gate.
8. **Generic kaam:** eyebrow filler lines, family se alag dark slab,
   pill-vs-system shape — "top 2%" claim ke neeche patch nishan.
   → §4.6 consistency gate + Devil (§2.1).

## 2. Checker roster — kaun, kya check karega, block power

Builder apna kaam khud pass NAHI kar sakta. Har checker builder se
alag agent hoga. Checker ka kaam builder ko khush karna nahi hai;
checker ka kaam galti pakadna hai. Galti na mile to bhi checker likhega
ki kya-kya try kiya aur kya NOT TESTED raha.

### 2.1 Devil's Advocate
- **Attack karega:** galat product? AI slop? jhootha claim? generic?
  loophole? cost blow-up? competitor gap? "why not just ChatGPT/Wix/
  agency?" "user wapas kyun aayega?" "team mazak to nahi kar rahi,
  kaam asal mein ho raha hai ya sirf report ban rahi hai?"
- **Har objection ke saath:** sabse strong imaandar jawab + product mein
  kya badlav chahiye + bacha hua risk. Sirf attack, jawab nahi = incomplete.
- **Block power:** objection unresolved + bina reason accept kiye =
  delivery claim BLOCK.

### 2.2 Guardian
- **Check karega:** user ke rules — approval budget (0/1 batch), scope
  (PDF Phase 1), no fake data/claim/button, no demo/test/GST/legal
  wording frontend par, English only, somilsharma700@gmail.com only
  accounts, logo work stopped, benchmark scorecard maujood hai ya nahi,
  report imaandar hai ya nahi.
- **Block power:** FULL. Guardian BLOCK = "done/8/10/live perfect" claim
  banned, kaam continue allowed. Block tabhi uthega jab unblock
  conditions evidence ke saath poori hon (§7).

### 2.3 Independent QA
- **Check karega:** builder ke numbers khud re-run karke (tests, smoke,
  responsive matrix), har link/button/form click-test, failure paths
  (galat password, pending payment, expired plan, dusra user ka data),
  regression — purana fix toota to nahi.
- **Rule:** builder ka diya number QA ka number nahi hai. QA apna
  command, apna output, apna count likhega. Re-run nahi kiya to
  status NOT TESTED, builder ke number ko copy karna = gate FAIL.

### 2.4 User-eye Checker
- **Check karega:** 5-second test har screen par — ye kya hai, kiske
  liye hai, price dikha? proof dikha? product dikha? placement sahi?
  Indian shopkeeper phone par samjhega ya bhaagega?
- **Rule:** 5 second mein samajh nahi aaya to user score ≤2/10, code
  tests kitne bhi pass hon. User-eye score aur code score alag-alag,
  kabhi blend/average/round-up nahi.
- **Final user-eye score sirf user dega.** Checker sirf defects list
  dega, score claim nahi karega (user order, rating-inflation lesson).

### 2.5 Benchmark Checker
- **Check karega:** har domain ka named benchmark (Shopify templates/
  checkout, Durable onboarding, Framer/Webflow design, Stripe checkout
  clarity, Linear dashboard/admin, Baymard checkout fields, WCAG 2.2 AA,
  web.dev CWV) — hum equal / behind / ahead, saboot ke saath.
- **Rule:** benchmark ka naam nahi, comparison nahi, gap-close next step
  nahi = generic kaam = gate FAIL, redo. Benchmark ki purani yaad se
  claim banned; current screenshot/number chahiye to fresh dekho.

### 2.6 Release Checker
- **Check karega:** jo live bola gaya wo asal mein live hai — deployment
  ID, live URL kholkar main flow, health endpoint, version/commit match,
  GitHub remote HEAD verify (push claim sirf remote HEAD dekhkar),
  rollback path maujood.
- **Rule:** "deploy ho gaya" claim bina live URL + deployment ID +
  live smoke count = banned. Local pass ≠ live pass.

### 2.7 Security Checker
- **Check karega:** ownership/IDOR har data access par, secrets code/
  logs/chat mein nahi, auth status sach (soft-200 nahi), rate limits,
  payment binding/replay, bahar ka content data hai instruction nahi.
- **Note:** user ne GST/legal/security/payment ko last mein rakha hai —
  iska matlab hai unpar kaam baad mein, ye nahi ki jhootha "secure hai"
  claim abhi chalega. Jo check nahi hua wo NOT TESTED likha jayega.

### 2.8 Product Checker
- **Check karega:** scope PDF se bahar to nahi gaya, journey poori hai
  ya nahi (visitor → signup → plan/template → builder → publish →
  dashboard), har screen ka ek kaam aur ek primary action hai ya nahi,
  feature add hua to kis user problem ke liye.

## 3. Evidence packet — har claim ke saath mandatory

### 3.1 Packet ke fields (ek bhi missing = claim invalid)
- Claim ek line mein, status: PASS / FAIL / BLOCKED / PARTIAL / NOT TESTED
- Commit SHA + tree state (clean / kitni dirty files, kiski)
- Environment: local (port) ya live (URL + deployment ID)
- Timestamp (IST) jab evidence liya gaya
- Command jo chalaya + asli output ka count (pass/fail dono)
- Screenshot path + viewport (390/768/1440) jahan screen claim hai
- Tester ka naam/role — builder se alag hona chahiye checker claim mein
- Kya NOT TESTED raha, saaf shabdon mein

### 3.2 Fixed ≠ Verified
- **Fixed** = code badla. **Verified** = badla hua code chala, evidence
  packet ke saath, checker ne dekha. Report mein dono alag column/
  alag line. Fixed ko verified bolna = jhootha claim = Guardian BLOCK.

### 3.3 Freshness + hash rule (stale evidence loophole band)
- Evidence usi commit/deployment ka hona chahiye jiska claim hai.
  Purane build ka screenshot naye claim ke liye invalid.
- Screenshot set mein duplicate/identical-hash files = poora set
  suspect; checker hash check karega, duplicate mila to set reject,
  fresh capture mandatory.
- Authenticated screen ka screenshot bina login-state proof ke invalid
  (dashboard ki photo asal mein login page nikli thi — dobara nahi).
- Sibling team ne beech mein build/tree badla to wo evidence usi pal
  NOT TESTED ho jata hai; artifact ko defect bolna bhi banned, sach
  likho: "build-swap artifact, re-test owed".

### 3.4 Cherry-picking banned
- Fail hue test, console error, overflow, toota flow report se gayab
  karna = gate FAIL. Pass count ke saath fail count hamesha.
- Test weaken/skip/delete karke green karna banned. Test galat hai to
  reason likho, checker approve kare, tab badlo.
- Sirf achhi screens ke screenshot aur buri screens chhupana banned;
  contact sheet poori set ki hogi.

## 4. Particular gates (har ek PASS/FAIL/NOT TESTED, average nahi)

Score sabse kamzor domain se bandhega, flattering average se nahi.
Ek bhi mandatory gate FAIL/NOT TESTED = overall claim FAIL/NOT TESTED.

### 4.1 Journey gate
Signup → salon template → builder draft save → publish → dashboard/
domain/orders, ek naye client ki tarah, bina atke. Session gayab,
draft gayab, login intermittent — ek bhi hua to journey FAIL, chahe
baaki sab pass ho. Admin journey alag se: login → CRM → lead/order/
invoice action asal mein kaam kare.

### 4.2 Console-clean gate
Har screen: console error 0, hydration error 0, network 500 0,
overflow 0 (390/768/1440 minimum; 320 bhi jahan layout tight hai).
Ek error = screen FAIL, "chhota error hai" bolkar pass banned.

### 4.3 Authenticated-evidence gate
Dashboard, admin CRM, builder editor, published site — fresh
authenticated screenshots (390 + 1440) current build par mandatory.
Ye nahi hain to overall progress claim banned, sirf public-screen
claim allowed, wo bhi "authenticated NOT TESTED" likhkar.

### 4.4 Ek-sach copy gate
Ek baat, ek sach, har screen par same. Payment, price, Active/Upgrade,
renewal date, template included/premium — do jagah do baat = FAIL.
Price maths checker khud ginenga (monthly, yearly = 10×, per-month
billed-yearly, premium one-time alag). Fake review/stat/testimonial/
ranking promise = instant FAIL + Guardian BLOCK.

### 4.5 Root-fix gate
Patch/hack se symptom chhupana root-fix nahi hai. Render-time rename,
CSS se error chhupana, hardcoded billing, seed data mein purana naam —
checker root cause poochhega; root fix owed hai to report mein
"PATCH, root fix owed: ___" likhna mandatory, "fixed" claim banned.

### 4.6 Consistency / anti-generic gate
Ek design system har screen par: ek colour family (white/blue B-system),
ek type family, ek button shape system, ek spacing rhythm. Eyebrow
filler, family se alag slab, pill-vs-square mix, AI slop (purple
gradient, glowing orb, emoji icon, "unlock/supercharge") = FAIL.
Customer template ke apne rang allowed hain, Agent Louis chrome ke nahi.
Checker contact sheet aankh se dekhega, sirf hex-count par pass nahi.

### 4.7 Responsive + tap gate
390/768/1440 overflow 0, button text cut/wrap nahi, tap target ≥44px,
sticky bar content nahi dhakta, header ek line. Real iPhone test
user ke haath mein jab ho tabhi "phone par sahi hai" claim; usse pehle
sirf "emulated viewport pass" claim allowed.

### 4.8 Performance + accessibility gate
Lighthouse/CWV number bina "fast" claim banned (LCP ≤2.5s, INP ≤200ms,
CLS ≤0.1 target). Axe serious/critical 0 bina "accessible" claim
banned; contrast ≥4.5:1 body text. Check nahi kiya to NOT TESTED,
andaz se PASS kabhi nahi.

### 4.9 Backend truth gate
Database permanent hai ya temporary — health endpoint se proof.
Temporary DB par "login fix ho gaya" claim banned; sach likho ki
instance badla to account/session ud sakta hai. Payment click→done hai
to wahi likho, "payment system ready" banned jab tak real gateway
evidence na ho. Env var ka dawa bina live verify banned.

## 5. Score gates (rating inflation dobara nahi)

1. Code score aur user-eye score hamesha alag line mein.
2. User-eye final score sirf user dega. Team apna user-eye score
   claim nahi karegi; sirf defects + evidence degi.
3. 8/10 se neeche = FAIL, FAIL hi likha jayega, round-up banned.
4. 8/10 claim sirf independent audit team (sab department + Devil)
   ke baad, builder ke kehne par kabhi nahi.
5. 10/10 = real customers use + renew + do consecutive independent
   audits bina material defect. Usse pehle 10/10 shabd claim mein banned.
6. Score ke saath benchmark + equal/behind/ahead + gap-close next step
   mandatory; bina scorecard deliverable generic = redo.

## 6. Release gate (deploy/push)

1. Bundle deploy se pehle tree freeze: kaunsi files, kis team ki,
   ek bundle commit. Aadha dirty tree deploy = Guardian BLOCK.
2. Deploy ke baad live verify: URL kholo, main flow chalao, health
   check, live smoke count, deployment ID report mein.
3. Push claim sirf remote HEAD verify karke. Push blocked hai to
   "commits local hain, push blocked, wajah ___" — chhupana banned.
4. Deploy se user ka account/data udega (temporary DB) to pehle batao,
   baad mein surprise banned.
5. Rollback path likha hoga har release report mein.

## 7. Block, unblock, aur imaandari ke consequences

- Guardian/Devil BLOCK lage to claim rukega, kaam nahi. Block ki
  wajah + unblock conditions evidence ke saath likhi jayengi.
- Unblock sirf evidence packet se hoga, "ho gaya hoga" se nahi.
- Jhootha/stale claim pakda gaya to: claim turant wapas, report mein
  correction, kaunsa gate miss hua wo likha jayega, aur wo area
  dobara independent check se guzrega. Galti chhupana galti se bada
  gate-fail hai.
- Same cheez do baar fail = stop, diagnose, user ko batao. Teesri
  identical retry banned.
- Checker ko builder se disagree karne par koi penalty nahi; checker
  ka kaam hi disagree karna hai jahan saboot kamzor ho. "Sab theek
  hai" bina try kiye bolna checker ka gate-fail hai.

## 8. Team-wise application (kis team ke peeche kaun checker)

| Builder team | Mandatory checkers | Khaas gate |
|---|---|---|
| Templates | User-eye, Benchmark, QA | Premium vs included asal mein alag dikhe; salon pehli screen par; preview = published |
| Dashboard/Admin | QA, User-eye, Security | Authenticated fresh screenshot; logout/header sach; grace/renewal label sahi |
| Checkout/Plans | QA, Product, Devil | Ek-sach copy; pending loop nahi; yearly renewal yearly hi rahe; price maths |
| Builder | QA, User-eye | Draft save/autosave conflict; publish asal mein ho; dusri website bhi publish ho |
| Speed/Performance | QA (numbers), Release | CWV number live par; skeleton soft-200 nahi banaye |
| Copy/SEO/Brand | Guardian, Benchmark | Naam har jagah Agent Louis; fake claim 0; private pages noindex |
| Database/Auth | Security, Release, QA | Permanent DB health proof; signup→logout→login→redeploy→login persistence |
| Fix team (audit defects) | Independent QA, Devil | Har defect fixed vs verified alag; regression re-run |
| Koi bhi team | Guardian + Devil | Scope, fake claim, generic/loophole — bina exception |

## 9. Report format (har team, har round, isi order mein)

```
Status: PASS / FAIL / BLOCKED / PARTIAL / NOT TESTED
Kya kiya: (2-4 bullet, bas jo asal mein hua)
Evidence: commit, environment, command + pass/fail count,
          screenshot paths + viewport, timestamp IST
Fixed vs Verified: alag-alag list
NOT TESTED: jo check nahi hua, saaf likho
Benchmark: naam, equal/behind/ahead, gap-close next step
Devil objection + jawab + bacha risk:
Guardian verdict: PASS / BLOCK + wajah
Bacha hua sach: jo abhi bhi toota/kamzor hai
Score: code alag, user-eye user dega (team claim nahi karegi)
```

Report mein ye shabd bina evidence packet ke banned: done, perfect,
live, smooth, fast, premium, top-notch, "sab check ho gaya",
"koi error nahi", 8/10, 10/10.

## 10. Abhi ki sthiti par ye gates (19 Dec, imaandar snapshot)

- Guardian BLOCK active hai: stale screenshot evidence, authenticated
  screens fresh NOT TESTED, home hydration #418, checkout copy
  contradiction (local), dirty shared tree, patch nishan (eyebrow,
  slab, pill, render-rename). Kaam continue, claim banned.
- Database permanent connect hone tak journey gate PASS ho hi nahi
  sakta (session/account udna root cause hai).
- Unblock ka rasta: tree freeze → bundle commit → full tests →
  fresh authenticated screenshots → hydration + checkout ek-sach fix
  live verify → root-fix (DB brand rows) → independent re-audit →
  user khud dekhkar user-eye score dega.

Ye doc har naye round ki shuruaat mein checker agents ko diya jayega.
Gate badalna hai to user order se badlega, team apni suvidha se nahi.
