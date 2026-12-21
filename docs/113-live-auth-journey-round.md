# 113 — Live auth + journey round (2026-12-20 ~16:15 IST)

Live version 4c54622, Postgres, jobs parked 14/due 0/dead 0.
Owner reset verified pehle se; is round me access-file password
script se padha, print kahin nahi.

## Live-browser visual: NOT TESTED (blocker exact)
Playwright Chromium (headless shell + full chrome, 2 route) dono
ERR_TUNNEL_CONNECTION_FAILED — VM egress proxy (IPv6-only host)
Chromium se tunnel nahi banta, curl/requests chalta hai. Loop band.
Screenshots `docs/screenshots/live-auth-4c54622/` (7 page x 390/1440
= 14, overflow 0/14) live authenticated HTML+CSS snapshot ka local
render hain — content live ka, asal live-browser visual NAHI.
Admin Today snapshot me loading skeleton dikha (JS stripped) —
isliye Today visual claim nahi. Client dashboard snapshot saaf:
Active/Upgrade, prices, setup 100%, kuch kata nahi (aankh se check).

## Authenticated HTTP evidence (live)
- Owner login 303, role OWNER, /admin /analytics /crm /delivery
  /support /audit /users sab 200, purana naam 0 sab par.
- Analytics: CRM links 6 (cards clickable), "Demo orders excluded"
  label + ₹39,480 demo labelled.
- CRM: search hai, "Showing 1-12 of 12", Preview link field hai,
  bulk hai. Delivery: Preview link field hai.
- Support: priority shabd hai, assignee UI nahi (slice baki).
- /admin/invoices 404 — orders/invoices dusre route par hai,
  purana path dead hai (minor).

## Client journey timed (test payment, fresh QA client)
Signup 303 (0.9s server) -> checkout Website ₹999 test-pay 303
"Payment complete. Website is now Active" (1.2s) -> orders me
AL- invoice + Paid -> dashboard Active + Upgrade -> builder
create draft 303 (0.5s) -> Publish 303 (0.3s) -> published site
/site/qa-timing-salon 200 live. Server-time kul ~3s; insaan ka
9-minute timed run ab bhi NOT TESTED, claim nahi.
Note: journey dobara chalane se checkout extend ho gaya (₹1,998
paid-this-month test data) — test mode hai, asal paisa nahi.

## NOT TESTED / baki
Live-browser visual, live Lighthouse (PageSpeed 429 quota),
real-device, preview-before-approve pura E2E (field live hai,
client button flow is round me nahi chala), renewal-value screen
MISSING, support assignee MISSING, proof/reviews zero,
Owner MFA grace 2026-12-27.

## Score (independent nazar, benchmark doc 98)
User-eye 7.5/10, code 7.5/10, overall 7/10 — 8 gate FAIL.
Badha nahi: live visual + pilot proof + renewal proof zero.
Devil: snapshot ko live bolna jhooth hoga; QA/test rows counts me.
Guardian: demo/review PASS caveats; real customer/money NO-GO.
Agla: parent live-browser (vault password update karke) ya proxy
fix; renewal+support slice code (local tree dirty, pehle sync).
