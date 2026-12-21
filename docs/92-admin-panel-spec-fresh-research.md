# AgentLuice Admin Panel — Fresh Independent Spec (2026-12-20)

Research basis: mistakes-log (12 types), user screenshots 2026-12-20, Shopify Polaris + Stripe Dashboard patterns. Benchmark rule: Shopify = ek card ek kaam, ek primary button per screen, plain shopkeeper words. Stripe = job-based nav, density with calm hierarchy, table is truth, chart sirf summary, progressive disclosure (summary pehle, detail click par).

## 1. NEVER list — ye galtiyan kabhi nahi (har screen par lagu)
1. Bada paragraph: heading ke neeche max 1 chhoti line (≤90 chars). Explanation chahiye to collapsed "Details" ya tooltip. 2FA/security text bhi 1 line + button.
2. Permission chips / CAN OPEN list screen par kabhi nahi. Sirf "ADMIN · Full access" ya "Manager · 12 areas", detail tap par.
3. Kata hua button/text: "Pa", "Confirm" kata — button nowrap, min-width, phone 360px par bhi pura shabd. Overflow-x = fail.
4. Vertical letter-by-letter text (invoice number/PDF link): table cell phone par card bane, overflow-wrap:anywhere sirf email/URL par, number/code par kabhi nahi.
5. CtrlK / keyboard hint phone par kabhi nahi. Duplicate search ek screen par kabhi nahi (ek search, bas).
6. Duplicate sections: ek hi data do jagah (Today par chart+queue+KPI dobara) kabhi nahi. Ek cheez, ek jagah, baaki jagah link.
7. Fake/dead button: har button click par asli kaam ya screen. href="#" = 0. Jo feature nahi hai, button bhi nahi.
8. Purana naam: Agent Louis/Louis/Lewis/louisagent code+DB+domain+email+invoice prefix har jagah 0. Naam sirf AgentLuice.
9. Khaali bade boxes/columns: empty state = 1 line + 1 action, poori column height nahi.
10. Password boxes ki deewaar: har plan/template/team card par password field khula nahi — collapsed card, tap par khule.
11. Settings pehle kabhi nahi: login ke baad Today/Overview. Settings nav me sabse last.
12. Technical shabd user screen par nahi: env var naam, MFA_ENCRYPTION_KEY, aiCost jaisi keys — plain English ("AI cost").
13. Count plain text me nahi: Revenue/Clients/Leads/Orders = clickable cards, seedha usi screen par.
14. Do address/do sach ek screen par nahi (domain confusion jaisa). Ek asli value, baaki hatao.
15. Bina saboot claim nahi: screenshot phone+laptop, click test, grep count — teeno bina "done" nahi.

**Sabse bada rule (user, 2026-12-20): zaroori cheez dikhe, faltu lambi cheez click-expand ke peeche, screen badi-badi nahi — compact.** Har screen pehle 5 second me samajh aaye: kya kaam hai, kitna hai, kahan click karna hai. Detail, explanation, form, list — sab tap/click par khule, pehle se khula nahi.

## 2. Global layout spec
- Nav (job-based, Shopify/Stripe): Today · Leads (CRM) · Clients · Orders & Invoices · Delivery · Support · Plans & Templates · Analytics · Team & Users · Audit · Settings (last). Noun labels, verb nahi.
- Phone (360–430px): top sticky bar (menu + AgentLuice + role), drawer menu, bottom me kuch nahi chipka. Ek column cards. Table → card list (label: value). Filter chips ek row scroll, chhote.
- Laptop (≥1024px): left sidebar 240px, content max 1200px, tables asli table (numbers right-align, tabular-nums), CtrlK search sirf yahan.
- Har screen: H1 + 1 line + 1 primary button (upar right / phone par H1 ke neeche full-width). Baaki actions quiet secondary.
- Status = chhota badge (Active green, Pending amber, Failed red, Draft grey). Rang sirf matlab ke liye, sajawat nahi.
- Empty/loading/error teeno designed: empty = 1 line + action; error = kya hua + retry button; loading = skeleton, blank nahi.
- Dark mode: har screen light+dark screenshot, hardcoded safed rang grep 0, contrast 4.5:1 text / 3:1 button-border.

## 3. Screen-wise spec (kya rakho / kya hatao)
| Screen | Upar (pehle 5 sec) | Rakho | Hatao/collapse |
|---|---|---|---|
| Today | Aaj ka kaam queues (naye leads, pending payment, delivery, support, expiry) clickable cards | Revenue/Clients/Leads/Orders cards, 1 trend chart | Duplicate KPI/chart/activity sections, connections list |
| CRM/Leads | Count cards + search + status filter | Lead card: naam, phone, service, status, follow-up, Call/WhatsApp action | Bada paragraph, duplicate search, bade filter chips |
| Clients | Search + count | Client card: naam, plan Active/Upgrade, expiry, domain | Plain-text counts |
| Client 360 | Naam + plan + paisa summary | Orders, site, domain, support, notes tabs | "Why are you opening" jaisa lamba gate text (1 line reason bas) |
| Orders & Invoices | Pending pehle | Order card: client, plan, ₹, status, Invoice PDF ek line me | Vertical invoice text, "payment not taken" jaisi tooti grammar |
| Delivery | Aaj ke tasks | Kanban sirf bhare column; khaali column 1 line | Khaali lambe columns |
| Support | Open tickets pehle | Ticket: client, subject, age, reply box | Bada paragraph |
| Plans & Templates | Plan list price ke saath | Collapsed card, tap par edit + password confirm andar | Har card par khula password box, paragraph |
| Analytics | Revenue bada number + 1 chart | Funnel chhota, plan mix, renewals | Funnel paragraph, duplicate charts, demo paisa asli jaisa (Demo label saaf) |
| Team & Users | Team list chhote cards | Naam, email, role badge, Full access line, actions menu | CAN OPEN list, khula add-team form (collapsed), kata Confirm |
| Audit | Recent pehle, filter | Ek line per entry: time, kaun, kya | Lambe cards, toota email |
| Settings | Account security 1 line + 2FA button | Sections collapsed: Team, Business/GST, Connections, Your access | 60 chips, lamba 2FA paragraph, technical text, khula GST form |
| Config/Feedback/Workspaces | Sirf tab rakho jab asli kaam ho | — | Kaam nahi to nav se hatao (fake screen = fake button jaisa) |

## 4. Screen-wise tick checklist — HAR galti type HAR screen par
Har screen ke liye neeche ke 15 check phone (390) + laptop (1440) dono par tick karo. Ek bhi fail = screen fail.
Check codes: P=paragraph ≤1 line · C=chips/list deewaar nahi · K=kata button/text nahi · V=vertical text nahi · S=ek hi search, CtrlK phone par nahi · D=duplicate section/data nahi · F=fake/dead button 0 (har button click test) · N=purana naam 0 · E=empty state 1 line · W=password box collapsed · T=technical shabd nahi · A=count cards clickable · O=overflow-x 0 · M=menu/top bar sahi jagah, scroll top se · DK=dark mode readable

| Screen | P | C | K | V | S | D | F | N | E | W | T | A | O | M | DK |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Today | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| CRM/Leads | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| Clients | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| Client 360 | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| Orders/Invoices | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| Delivery | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| Support | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| Plans/Templates | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| Analytics | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| Team/Users | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| Audit | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| Settings | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| Login | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |

States bhi har screen: menu-open, modal-open, empty, error, loading, lamba naam/email, zyada data (50+ rows), kam data (0 rows) — har state screenshot.

## 5. Scorecard (benchmark)
- Shopify admin vs AgentLuice admin: nav/job labels barabar disha; card-per-task aur ek primary button me peeche (paragraph/chips/duplicate ki wajah se). Score abhi user-eye ~6.5/10 (Devil audit), target 8+ tab jab upar ki tick list 100% pass + independent re-audit.
- Stripe vs AgentLuice: table density, number alignment, progressive disclosure me peeche; seedha kaam (queues clickable) me barabar disha.

Sources: mistakes-log.md; user screenshots 2026-12-20; Shopify Polaris patterns (geeetansh.com/guides/polaris-app-design, designbycurio.com/learn/shopify-polaris-admin-2017); Stripe dashboard breakdown (925studios.co/blog/stripe-dashboard-design-breakdown).
