# GitHub Repos Register — AgentLuice (2026-12-20)

Har direction ke repos/tools: score, decision, use kaise, risk, kab chalana.
Rule (user order 2026-12-20): jo use kar sakte hain sab use karo, lekin
dikkhat na aaye. **Report dene wale tool safe hain; delete/badlaav karne
wala kadam hamesha confirm + test ke baad.** Ek repo sab fix nahi karta.

Decision matlab: **Integrate** = project me lagao/chalao · **Adapt** =
pattern uthao, code copy nahi · **Reference** = sirf dekho/seekho ·
**Reject** = mat use karo (licence/risk/stale).

Score = AgentLuice ke kaam ke hisaab se usefulness /10, stars nahi.
Stars jahan likhe hain wo 2026-12-20 ki web search se hain, badal sakte hain.

---

## 1. Frontend — screen, button, galti pakadna

| Repo | Score | Decision | Use kaise | Risk | Kab chalana |
|---|---|---|---|---|---|
| microsoft/playwright (~102k★) | 10 | Integrate — **project me hai** (`@playwright/test`) | Har screen phone 360/390/430 + laptop 1440 kholo, scroll, menu-open, click, screenshot saboot | Parallel teams ek hi build par chalaye to `.next` takraav, jhooti fail report | Har fix ke baad, push se pehle; ek samay ek team build owner |
| dequelabs/axe-core | 9 | Integrate — **project me hai** (`axe-core`) | Contrast, label, aria galtiyaan real browser me (jsdom gate akela kaafi nahi — 2026-12-20 ko real Chromium ne serious issue pakda jo jsdom ne miss kiya) | ~57% WCAG hi auto pakadta hai; pass = perfect nahi | Har screen change ke baad, Playwright ke saath |
| GoogleChrome/lighthouse | 8 | Integrate (baad me gate) | Speed/SEO/accessibility score + budget | Is machine par proxy ke kaaran live Chrome nahi chala (doc 95, NOT TESTED); score lab ka hai, asli user ka nahi | Browser team/PageSpeed se; launch se pehle, phir har bade change par |
| shadcn-ui/ui (~131k★, MIT) | 9 | Adapt | Premium components/patterns (sidebar, table, drawer, command) apne design system me dhalaav karke | Poora template ghusa diya to backend phir jodna padega, collapse risk | Admin/client compact redesign me pattern ke liye, abhi |
| Kiranism/next-shadcn-dashboard-starter (MIT) | 7 | Reference/Adapt | Next.js 16 admin ke table/form/billing patterns | Auth Clerk se bandha hai — apna auth hai, copy mat karo | Admin redesign reference |
| arhamkhnz/next-shadcn-admin-dashboard (MIT) | 7 | Reference/Adapt | CRM/finance/analytics dashboard layouts, collapsible sidebar | Bahut saare demo pages — scope creep | Admin overview/CRM layout reference |
| satnaing/shadcn-admin (Vite) | 6 | Reference | Command search, table patterns | Next.js nahi hai, code direct nahi chalega | Sirf pattern dekhne |

## 2. Backend — logic, data, workflow

| Repo | Score | Decision | Use kaise | Risk | Kab chalana |
|---|---|---|---|---|---|
| vercel/next.js (~144k★) | 10 | Integrate — **hai** (16.5.3) | Framework; upgrade se pehle `node_modules/next/dist/docs` padho (AGENTS.md rule) | Version breaking changes | Har kaam; upgrade alag slice me, test ke saath |
| prisma/prisma (~47k★) | 9 | Integrate — **hai** (7.10.1) | DB schema/migration; schema change additive rakho | Migration galat = live data risk; purana code naye schema par test nahi hua | Schema change sirf migration + rollback plan ke saath |
| colinhacks/zod | 9 | Integrate — **hai** | Har input validation server par | Sirf frontend validation = bypass | Har naya form/API |
| TanStack/table | 8 | Integrate — **hai** | Admin badi lists: sort/filter/pagination | Phone par table = card layout alag chahiye | Admin lists 50+ rows par |
| twentyhq/twenty (AGPL) | 8 pattern / 0 code | Reference only | CRM client-360, pipeline patterns | AGPL — code copy = licence bandhan | Design sochne me, code kabhi nahi |
| marmelab/atomic-crm (MIT) | 7.5 | Adapt | CRM patterns | Apna CRM bana hai, dobara mat banao | Lead/client screen sudhaar me |
| frappe/crm, espocrm (AGPL) | 6 | Reference | Workflow ideas | AGPL, bhaari | Sirf idea |
| refinedev/refine, react-admin | 6 | Reference | Admin CRUD patterns | Framework badalna = collapse | Sirf pattern |

## 3. Security — chor-darwaza band karna

| Repo | Score | Decision | Use kaise | Risk | Kab chalana |
|---|---|---|---|---|---|
| semgrep/semgrep | 8 | Integrate (custom rules) | Code pattern galtiyaan: injection, unsafe HTML, secret in code | **Abhi installed nahi** (capability audit 2026-12-19); rules licence dhyaan se; false positive aayenge | Install karke pehle chhota test, phir har bade push se pehle report-only |
| gitleaks/gitleaks (MIT) | 9 | Integrate | Repo/history me password/key leak scan | Purane burned credentials history me milenge — report ko sach samajhkar ghabrana nahi, rotate confirm karo | Abhi ek baar, phir har push se pehle |
| google/osv-scanner (Apache-2.0) | 8 | Integrate | Library (dependency) purani-khatarnak hai ya nahi; npm audit registry 403 se band tha, ye uska raasta hai | Fix auto chalaya to package scripts chal sakte hain — sirf scan, fix haath se | Abhi ek baar, phir mahine me ek baar |
| aquasecurity/trivy (Apache-2.0) | 7 | Integrate (pinned version) | Dependency + secret + config ek saath | **Abhi installed nahi**; version pin karo, `@latest` kabhi nahi (supply-chain hamla ho chuka hai is ecosystem me) | OSV ke saath doosri raay; launch se pehle |
| OWASP cheat sheets (reference) | 8 | Reference | Auth/session/upload sahi tareeka | Padhna hai, code nahi | Naya auth/payment feature se pehle |

Note: scanner access-control (kaun kya dekh sakta hai) nahi pakadta —
wo apne RBAC tests (58/58) aur independent audit ka kaam hai. Scanner
report = list, fix confirm karke.

## 4. Speed — page halka, tez

| Repo | Score | Decision | Use kaise | Risk | Kab chalana |
|---|---|---|---|---|---|
| GoogleChrome/lighthouse | 8 | Upar dekho | Score + budget gate | Lab score | Launch gate |
| vercel/next.js bundle analysis (`@next/bundle-analyzer`) | 8 | Integrate (dev only) | Kaunsa chunk 420KB hai, admin code public page par to nahi (doc 95) | Sirf dev tool, production me mat ghusao | Speed fix slice me |
| Squoosh / image optimise (next/image) | 7 | Adapt | Template images halki, lazy load | Quality zyada ghatai to photo kharab | Templates page (sabse bhaari, 162KB HTML) fix me |

## 5. Code safai — mara code (ponytail wala kaam)

| Repo | Score | Decision | Use kaise | Risk | Kab chalana |
|---|---|---|---|---|---|
| webpro-nl/knip | 9 report / 3 delete | Integrate report-only | `npx knip` — unused file/export/dependency list (doc 95: 26 files, pg dep, consultant.ts 15 exports) | **User ka shak sahi hai:** list dekhkar andha delete = collapse. Server action/framework export par false positive hota hai; 25 scripts jaanbujhkar rakhe test tools hain | Report kabhi bhi; **delete sirf ek-ek confirm + tsc + test + chhota push**; bade fix round ke beech me safai mat ghusao |
| TypeScript `tsc --noEmit` | 10 | Integrate — **hai** | Har change ke baad type galti pakdo | Pass = logic sahi nahi | Har push se pehle, bina exception |
| ESLint/Biome | 6 | Baad me socho | Style/pattern lint | Abhi lagaya to hazaaron warning, kaam rukega | Phase 1 ke baad, chhote rule set se |

## 6. Design patterns — premium feel, AI slop zero

| Source | Score | Decision | Use kaise | Risk | Kab |
|---|---|---|---|---|---|
| Shopify Polaris + Stripe admin (benchmark, repo nahi) | 9 | Benchmark | Overview pehle, 5 cheez glance, click-expand drawer, colour = matlab | Copy nahi, seekho | Har admin screen |
| shadcn blocks (dashboard-01 aadi) | 8 | Adapt | Sidebar/header/table block apne rang me | Default look = generic pehchan | Admin/client shell |
| lucide-react | 9 | Integrate — **hai** | Icons ek hi set se | Emoji icon kabhi nahi | Har screen |

## 7. Baad me (Phase 1 ke baad / launch par)

| Repo | Score | Decision | Kab |
|---|---|---|---|
| getsentry/sentry | 8 | Integrate launch par | Asli customer aane se pehle — error khabar turant mile |
| PostHog/posthog | 7 | Socho | User behaviour samajhne, privacy note ke saath |
| promptfoo/promptfoo | 7 | Phase 2 | AI builder quality test, abhi nahi |
| adminjs | 2 | Reject | Stale hai |
| LangGraph/Kubernetes/observability machinery | — | Reject abhi | Task mange tabhi (Blueprint rule) |

---

## Chalane ka order (collapse na ho isliye)

1. **Report wale pehle, parallel, alag teams:** Playwright+axe (screen),
   Knip (mara code), Gitleaks+OSV (security), Lighthouse (speed).
   Ye code nahi chhoote, takraav nahi.
2. **Fix ek team, ek file-owner:** reports milakar priority list, chhote
   slice, har slice ke baad tsc + test + screenshot.
3. **Delete/safai sabse aakhir me,** alag chhota push, confirm karke.
4. **Naya repo install:** pehle licence + security score, chhota test,
   phir use ka saboot. 50 repo ek saath kabhi nahi.
5. Har tool ka result doc me date ke saath; NOT TESTED ko PASS kabhi nahi.

## Abhi ki sach sthiti (2026-12-20)

- Project me hai aur chala hai: Playwright, axe-core, Knip (npx), tsc,
  Next.js, Prisma, Zod, TanStack Table, lucide.
- Installed nahi: Semgrep, Trivy, Gitleaks, OSV-Scanner, Lighthouse
  score (proxy se live nahi chala — doc 95). Inka claim tabhi jab
  sach me chal jaye.
- Agla kadam: Gitleaks + OSV pehle (halke, report-only), Semgrep
  custom rules ke saath chhota test, Lighthouse browser team se.
