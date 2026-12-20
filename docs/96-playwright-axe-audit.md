# Playwright + axe audit — har screen scroll + screenshot (2026-12-20)

Separate independent team, code edit NAHI. Sirf report + screenshots.

## Evidence packet
- Time: 2026-12-20 ~11:44–11:49 IST
- Environment: isolated local copy (`~/workspace/al-axe-copy`, usi time ke tree se rsync),
  production build PASS, `next start` port 3212, CSS 200 verify karke audit chalaya.
  Live site par Chromium proxy tunnel se nahi pahuncha (ERR_TUNNEL_CONNECTION_FAILED),
  isliye live visual is round me NOT TESTED. Live health us time ok/degraded tha.
- Tool: Playwright 1.66.1 (Chromium) + axe-core 4.14.1, bypassCSP context.
- Coverage: 52 routes × 2 viewport (390×844 phone, 1440×900 laptop) = **104 page loads**.
  Har page: poora scroll step-by-step (lazy load trigger), phir full-page screenshot,
  phir axe run. Screenshots: `docs/screenshots/playwright-axe-audit/` (104 PNG,
  naam `390-<route>.png` / `1440-<route>.png`).
- Routes: home, plans, pricing(→plans), templates + 8 template pages, builder,
  whatsapp, social-media, ads, geo, how-it-works, faq, contact, trust, privacy,
  terms, refund, login, signup, forgot, checkout, site/demo, dashboard ke 10
  routes, admin ke 13 routes.
- Dashboard/admin routes bina login ke sab `/login` par redirect hue (48 redirects
  kul) — matlab **authenticated dashboard/admin screens is round me NOT TESTED**
  (login is team ke paas nahi tha). Unke screenshots login page ke hain.

## Result summary
- Page errors (console/pageerror): **0** / 104.
- Horizontal overflow: **0** har screen, dono viewport (plans phone aur demo
  phone samet — pehle wale stale-server run ke overflow nakli the, CSS hi load
  nahi hua tha; wo run discard kiya).
- Broken images: 0. Bina alt images: 0. H1 har page par exactly 1.
  `lang` + skip link har page par present.
- axe violations kul 2 type, dono **serious**, critical 0:

### 1. label-content-name-mismatch (serious)
- 1440 laptop par 51/52 screens par 1 node (builder par 4), 390 phone par
  sirf `/builder` par 3 node.
- Matlab: kisi button/link ka aria-label uske dikhne wale text se match nahi
  karta (voice-control users ke liye galat). Laptop header me dikhne wala
  element sabse sambhavit hai (phone par wo hidden hai, isliye phone saaf).
  Home HTML me aria-labels: "Talk to us first", "Search", "Notifications
  alt+T", "Open menu" — inme se jo visible text se alag hai wahi node hai;
  fix team selector `.px-3.5` se pakde.
- `/builder` par extra nodes: template cards ke links
  (`a[href$="salon-signature"]` sample).

### 2. color-contrast (serious)
- Sirf `/whatsapp`, dono viewport, 2 node.
- Selector: chat bubble ke andar `text-white/90` chhota text accent background
  par — contrast 4.5:1 se kam. Fix: text pure white ya background gehra.

## Chhote tap targets (axe rule nahi, apna check)
Height <40px ya width <24px wale links/buttons har page par kuch hain
(sabse zyada /refund 19, salon-signature 18, whatsapp 17) — zyada tar footer/
inline text links hain. Phone par primary buttons theek hain; footer links
ko 44px karna zaroori nahi, par list fix team ke paas hai.

## NOT TESTED
- Authenticated client dashboard + admin panel screens (login nahi tha).
- Live site visual (Chromium proxy fail; local isolated build par audit hua —
  tree usi time ka tha, baad ke fix isme shamil nahi ho sakte).
- Menu-open / modal / drawer states, keyboard-only flow, screen reader.
- Dynamic routes: /admin/clients/[id], /dashboard/builder/[siteId],
  /checkout/[id], /services/[slug], /reset/[token], /verify/[token],
  /site/[subdomain] (demo ke alawa) — data/token chahiye tha.

## Fix list (priority)
1. Header aria-label visible text se match karo (51 laptop screens ek fix se saaf).
2. /builder template-card links ka aria-label visible naam se shuru karo.
3. /whatsapp chat bubble chhota text contrast badhao.
4. Phir authenticated audit login ke saath dobara chalao — tabhi dashboard/
   admin a11y claim hoga.

## Fix status (2026-12-20, axe fix team)
1. Header: PaletteHint `aria-label="Search"` hataya, `⌘K` kbd `aria-hidden` — accessible name ab visible "Search" hi hai.
2. /builder template-card links: `aria-label` hataya (visible name+badge+"View template" hi link name hai), decorative preview `aria-hidden`.
3. /whatsapp chat bubble: `bg-accent` → `bg-accent-deep`, time text `text-white/90` → pure white medium.
- Saboot: isolated copy build PASS, axe-core label-content-name-mismatch + color-contrast — `/`, `/builder`, `/whatsapp`, `/plans`, `/templates` × 1440/390 = **10/10 CLEAN**. tsc exit 0.
- NOT TESTED: authenticated dashboard/admin (login nahi), live deploy version.
