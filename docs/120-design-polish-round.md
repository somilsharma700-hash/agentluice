# 120 — Whole-product design polish (2026-12-20)
Benchmark: Shopify admin / Linear — compact header, kaam pehle, faltu jagah nahi.
- Admin Today: eyebrow + lambi date line hatayi; title ke saath short date +
  attention count ek line me, buttons usi row me. Section gaps mt-4 -> mt-3.
- Client dashboard: eyebrow hataya, header compact, sub-line chhoti.
- Shared: display-md chhota (1.28-1.55rem) — admin/client/public sab headers;
  panel radius 16 -> 12px (Linear-style tight).
- Layouts: admin/dashboard top padding kam.
- Plans compare table: min-w-0/max-w-full guard, section mt-16 -> mt-12.
Checklist: fake href 0, old name 0 (src grep). Screenshots
docs/screenshots/polish-round/ 390+1440 home/plans/templates/builder/login:
9/10 PASS overflow 0; plans 390 compare table intentional swipe region
(overflow metric me dikha, wrapper guard lagaya).
Tests: tsc clean, build PASS, smoke 63/63, security 46/46.
NOT TESTED: live-browser authenticated visual, Lighthouse.
Score builder nahi badhata: overall 7/10, 8 gate FAIL.
