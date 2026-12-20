# Home compact — 2026-12-20

Intent: home page phone par ~11,000px lamba tha (marketing sweep,
docs/97). Compact karo, kuch khoye bina.

## Kya badla (`src/app/page.tsx` sirf)

- Duplicate hata: "What you can buy" list aur "Plans, with what is
  included" grid ek hi baat do baar kehte the. Ab ek list hai —
  naam, plain line, pehle 2 inclusions, monthly + yearly price,
  Website par "Start here" badge. Full inclusions `/plans` par,
  section link wahi jaata hai. "Not sure" card ek line ka link bana.
- Templates phone par side-scroll (snap), laptop par 3-column grid
  jaisa tha. Teeno template ab bhi hain, kata kuch nahi.
- Section padding py-14 → py-10, hero aur final CTA tighter,
  cards p-6 → p-5/p-4, FAQ rows tighter.
- Prices, copy ke daave, naam (AgentLuice) — kuch nahi badla.
  Fake button/stat pehle bhi 0, ab bhi 0.

## Saboot (local dev, 2026-12-20 ~11:52 IST ke baad)

- Playwright: phone 390 height **7,064px**, laptop 1440 height
  4,484px; overflow 0 dono; h1 = 1; `href="#"` = 0; purana naam 0.
- Prices page par: ₹999 / ₹1,499 / ₹4,999 / ₹5,999 sab maujood.
- Screenshots: `docs/screenshots/home-compact/` (390, 390-full,
  1440, 1440-full) — aankh se dekhe, services rows pehle tang the,
  icon phone par chhupakar + inclusion 2-line clamp karke theek kiye.
- `tsc --noEmit` exit 0.

## NOT TESTED / sach

- Live deploy confirm push ke baad parent karega; height ka purana
  ~11,000px 360px width par tha, naya 7,064px 390px par — direction
  pakki, exact % ka daava nahi.
- Screenshot local dev data par hai; dev overlay screenshot se hataya
  gaya tha (production me hota hi nahi).

## Devil + Guardian (independent, builder nahi)

Pehla verdict BLOCK 6.5/10 FAIL tha: inclusions ellipsis par kate,
mobile row par arrow nahi, hero template strip me repeat, do grey
section chipke, premium pill included jaisa. Paancho fix kiye —
ek poori inclusion line, arrow wapas + row `/plans` par, hero
template strip se bahar, trust safed / FAQ grey, premium pill
amber + "Swipe to see more templates" label. Re-audit score
independent team degi; builder apna score nahi dega.
