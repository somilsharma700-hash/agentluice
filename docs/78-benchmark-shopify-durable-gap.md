# 78 — Benchmark checker: Agent Louis vs Shopify vs Durable (2026-12-19)

Role: independent benchmark checker (builder nahi). User-eye score nahi diya —
wo sirf user dega. Yahan sirf equal / behind / ahead + gap band karne ka next step.
Sources: live agentluice.vercel.app (fetched 2026-12-19), doc 77 checklist verify,
web search results Dec 2026 (Shopify/Durable pricing pages via secondary reads —
numbers unverified against official page directly, mark: secondary).

## Benchmark facts (secondary sources, Dec 2026)

- Shopify: India Basic ₹1,994/mo (₹1,499 yearly-billed), 3-day trial + 3 months
  $1 offer (US), 24 free themes, ~1,355 paid themes $100–$500 one-time,
  free myshopify subdomain + SSL, unlimited products, app store ecosystem.
- Durable: Free preview (durable.site subdomain, 300 AI credits, CRM 10 customers),
  Launch $25/mo ($22 yearly) custom domain included, Grow $49/$41.
  AI site draft ~30 seconds from business name + industry + location.
  Built-in CRM, bookings, invoicing, SEO/GEO agents, priority live chat.

## Gap table

| Domain | Shopify | Durable | Agent Louis | Verdict |
|---|---|---|---|---|
| 5-sec samajh / price visible | Price page clear, trial hook | "30 sec site" hook + free | Home: ₹999 + services above fold (doc77 PARTIAL) | EQUAL-ish, hook kamzor |
| Try before pay | 3-day trial, $1×3mo | Free preview, no card | Koi trial/free draft-preview nahi; pehle signup/checkout | BEHIND — sabse bada conversion gap |
| Onboarding speed | Store setup ghanton | ~30 sec AI draft | Template pick + form, publish journey auth se atka (real-user test) | BEHIND Durable, EQUAL Shopify |
| Templates | 24 free + 1,355 paid | AI-generated har business | 8 total (6 included + 2 premium) | BEHIND — depth 10x kam |
| Price (India) | ₹1,499–1,994/mo sirf store | ~₹2,370/mo Launch | ₹999 website; bundle services alag | AHEAD price par |
| Done-with-you services | Nahi (DIY + apps) | Nahi (DIY + AI) | WhatsApp/Social/Ads team-delivered, approval gate | AHEAD — asal wedge yahi hai |
| Trust/proof | Brand, reviews, scale | Reviews, funding, users | No proof, contact settings khali, vercel.app domain | BEHIND — sabse bada trust gap |
| Checkout/payment | Real payments, GST invoice | Stripe (India wall) | Click-to-done test payment, copy contradiction (doc77 FAIL) | BEHIND |
| Domain | Free subdomain + buy/connect live | Free custom domain Launch me | Subdomain suffix hai, custom domain serving nahi | BEHIND |
| Dashboard/CRM | Mature admin + apps | CRM+booking+invoice built-in | Dashboard/CRM hai par fresh authenticated evidence NOT TESTED (doc77) | BEHIND (evidence gap) |
| Reliability | Production infra | Production infra | Temporary DB, session udta hai, home hydration #418 | BEHIND — P0 |
| India fit | INR pricing, GST | USD, Stripe India limit | INR, WhatsApp-first, local trade templates | AHEAD |
| Support | 24/7 | Priority live chat | Contact form only (settings khali) | BEHIND |

## Devil ka sawal: "Shopify/Durable chhod ke Agent Louis kyun?"

Ek hi sachcha jawab: **done-with-you** — team WhatsApp/social/ads chala ke deti hai,
owner sirf approve karta hai, ₹999 se shuru, domain owner ke naam. Ye Shopify
(DIY store) aur Durable (DIY AI site) dono nahi dete. Lekin ye wedge tabhi bikega
jab foundation (DB/session), trial/preview, aur proof/contact gaps band hon —
warna sasta hona bhi kaam nahi karega, kyunki pehla experience hi toota hai.

## Gap band karne ka order (next steps)

1. P0 reliability: permanent DB (Neon) + session persistence + hydration #418 fix.
   Bina iske benchmark comparison hi bekaar hai.
2. Try-before-pay: free draft preview (Durable model) — template chuno, apna naam/
   services daalo, preview dekho, phir pay. Signup wall preview ke baad.
3. Trust basics: real contact (phone/WhatsApp/email settings me), apna domain,
   checkout ek-sach copy. Proof jab real client aaye tab — fake kabhi nahi.
4. Template depth: 8 → har trade me 2-3 distinct (salon/restaurant/clinic/gym/
   coaching/boutique), premium sach me alag dikhe.
5. Authenticated evidence: dashboard/admin/builder fresh screenshots + journey
   test pass — doc77 ke NOT TESTED band karo, tabhi koi score claim.
6. Onboarding speed measure: signup→publish time naapo, Durable 30-sec draft ke
   against apna number rakho (9-min claim tabhi jab measured ho).

## Verdict

Benchmark ke against: price + done-with-you + India fit me AHEAD; reliability,
trial, templates, trust, payment, domain, support me BEHIND. Overall 8/10 gate
FAIL (Guardian block sahi hai). Koi overall score nahi — user live dekh ke dega.
