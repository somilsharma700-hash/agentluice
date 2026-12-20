# Marketing website sweep — 2026-12-20

Tools (register doc 96): Playwright (screen/screenshot/overflow),
axe-core (accessibility), live curl (status/title/name), tsc.
Lighthouse NOT TESTED (proxy blocks live Chrome, doc 95).

## Checked
17 pages: / /plans /templates /contact /faq /how-it-works /whatsapp
/social-media /ads /geo /trust /privacy /terms /refund /login /signup
/site/demo — phone 360 + 430 + laptop 1440, isolated local build
(parallel teams ki .next takraav se bachne ke liye alag copy).
- Sab 200, overflow 0 har page har size, ek h1 har page.
- Live: sab 200, title AgentLuice, purana naam 0, href="#" 0.
- Prices final wale hi: 999/1499/4999/5999/1499, yearly 10x.
- Fake review/stat/trial/setup-fee copy: nahi mila.

## Galtiyaan mili aur fix
1. Home phone par 3 bade CTA button ek ke neeche ek — demo ab
   chhota text link, 2 main button.
2. Footer me purani tagline "Your AI Business Co-Founder" (user ne
   tagline chhodne ko kaha tha) — hata di.
3. axe serious: Search button aria-label visible text se alag
   (har page laptop) — label ab "Search".
4. axe serious: logo link aria-label wordmark se alag — hata diya.
5. axe serious: WhatsApp mock chat time text contrast kam
   (white/70) — white/90.
6. axe serious: GEO comparison table keyboard se scroll nahi —
   focusable region + label.
7. Templates phone filter me "Premium" chip kata dikhta tha —
   tier row ab wrap hoti hai.

## Bacha / NOT TESTED
- Home page bahut lamba hai phone par (~11,000px) — sections
  sahi hain par compact karna alag design slice hai.
- Template preview photos par alt khaali (decorative thumb) —
  axe serious nahi, par screen-reader ke liye naam behtar hoga.
- Contact par phone/WhatsApp/email nahi (owner ne abhi chhoda hai).
- Authenticated screens is sweep me nahi (admin/client teams).
- Live visual after push: health version + curl se verify.
