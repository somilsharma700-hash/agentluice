# Client dashboard fresh check (2026-12-20)
Rule: admin wali galtiyan client me bhi nahi; admin features client me add nahi — client ko sirf apni cheezein (services Active/Upgrade, builder, domain, orders/invoices, support, security).
Fixes: drawer duplicate paragraph hata + duplicate scroll-lock code hata (useScrollLock ek jagah); nav badge "Upgrade · ₹/month" → "₹/month" (label kata nahi); duplicate "Website builder" nav item hata (service item + Builder tab pehle se); builder/domain/service/change-password lambe paragraph 1 line; pure English, Hinglish grep 0.
Tick: paragraph ✓ kata-button/badge ✓ duplicate ✓ sidebar/drawer scroll-lock ✓ (html+body hidden, wheel par scrollY 600→600) menu sticky top ✓ fake button href="#" 0 ✓ Hinglish 0 ✓ purana naam 0 ✓ admin feature client me 0 (grep) ✓
Evidence: tsc clean, production build PASS, dashboard-shell-test 28/28, fresh client signup local, screenshots docs/screenshots/client-fresh-check/ (390+1440 dashboard/domain/orders + 390 drawer, overflow 0 sab).
NOT TESTED: paid/Active client ke saath live screenshot; builder editor andar ka screenshot is round nahi.
