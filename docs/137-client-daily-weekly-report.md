# 137 — Client daily & weekly report

User order (2026-12-20 night): dashboard me daily report aur weekly
report honi chahiye. Clarified: **admin nahi, client dashboard** —
orders, payment, leads, kaam (work) sab mandatory.

## Kya bana

- **`/dashboard/reports`** — Daily (aaj, IST) / Weekly (last 7 IST
  days) toggle, server-rendered links, phone + laptop.
- Summary strip: Leads, Orders, Payment received, Work recorded —
  har ek ke saath previous period se delta (vs yesterday / vs
  previous 7 days).
- Mandatory sections, empty ho to bhi sach likha aata hai, section
  gayab nahi hota:
  1. **Leads** — client ki published website se aaye enquiries
     (`Lead.userId = client`, `source = "Published website"`), naam,
     number, message, Call + WhatsApp doors. Admin CRM leads client
     ko kabhi nahi dikhte.
  2. **Orders & payment** — orders, payment received (real money),
     pending payment, refunded, invoice number, test payment label.
  3. **Work done for you** — deliverables, approved / in progress /
     waiting for your approval.
  4. **Your services in this period** — har service Active / Not
     purchased / Expired, work items, team status, renewal date.
  5. **Activity** — leads + orders + work + support timeline.
- Doors: sidebar/drawer "Daily & weekly report", phone tab
  "Report", dashboard overview par summary strip + "View report".
- Periods IST day par hain (`src/lib/report-period.ts`), server UTC
  day par nahi.

## Honest-data rules

- Har number client ke apne records se; kuch estimated nahi.
- Test payments money received me nahi ginte, alag label hota hai.
- Visitors / ad spend / social reach nahi dikhaye — jab real
  measure hoga tabhi aayega, page par ye saaf likha hai.
- Report records ko created date (IST) se count karta hai.

## Evidence (local, 2026-12-20 night IST)

- `scripts/client-report-test.ts` — IST period boundaries +
  mandatory-section / privacy / test-payment guards: PASS.
- `tsc --noEmit`: PASS. `next build`: PASS, `/dashboard/reports`
  route present.
- `security-regression`: 55 pass, 0 fail.
- Authenticated local QA (seeded QA client in local DB copy):
  daily + weekly 200, apna website lead dikha, admin-CRM lead
  hidden raha, ₹999 paid order, waiting-approval work dikha,
  overview strip + View report door PASS.
- Unauth `/dashboard/reports` → 307 login with return-to.

## NOT TESTED

- Live authenticated visual (phone/laptop) is round ke baad —
  parent browser recheck.
- Score builder nahi badhata: overall 7/10, 8 gate FAIL barkarar.
