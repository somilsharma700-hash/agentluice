# Agent Louis — Mistakes Log (repo copy)

**Rule: read this before future work. Every mistake gets root cause + guard.
A repeated logged mistake is a gate fail. Prices/copy/template names change
only with a recorded owner decision — never inside a bundle.**

Approved seed pricing (owner): Website ₹999, WhatsApp ₹1,499, GEO ₹1,499,
Social ₹4,999, Ads ₹5,999/month; yearly = 10x. Premium templates:
Salon Signature ₹3,999, Boutique Rail ₹4,999.

| Date | Mistake | Root cause | Guard |
|---|---|---|---|
| 2026-12-19 | Header/sticky overlap, toast under bottom nav, table clipping | Fixed elements tested page-by-page, not together | Smoke regression guards; stacked mobile cards with labels |
| 2026-12-19 | Sample photos 404 live, local fine | Binary files rejected by UTF-8 push path, never verified live | Photos served from code; guard fetches every sample |
| 2026-12-19 | Black band under template photos | Blanket gradient overlay over photos | Scrim only behind word tiles; live screenshot check |
| 2026-12-19 | Live verify reported wrong catalog/prices | Browser check without exact URL/text record | Exact address-bar URL + exact text; mismatch = immediate recheck |
| 2026-12-20 | Mobile menu drawer off-screen/clipped, duplicate Get started, badge/artwork overlap | Drawer anchored to small relative container; responsive tests never opened menu | Menu-open checks 320/360/390/430; drawer full-width; duplicate CTA removed |
| 2026-12-20 | Unauthorized pricing model seen live (setup ₹4,999, Growth ₹2,999, 7-day trial, renamed templates) | DB catalogue rows could drift from approved seed; seed used `update:{}` for plans and never restored template price/tier, so a stray/admin/bundle change persisted across deploys | Seed now restores approved plan/template identity+prices every deploy; `scripts/pricing-demo-guard.mjs` asserts exact seed prices/names and bans trial/Growth/setup-fee copy |
| 2026-12-20 | Demo site fake phone/WhatsApp number could ring a stranger | Demo carried an invented number; click interception is not enough (number visible/copyable, tel:/wa.me hrefs in HTML) | Demo phone/whatsapp empty; inert CTA spans, no tel:/wa.me href; guard asserts no fake number in demo page |
| 2026-12-20 | Demo enquiry form missing live | Demo route passed no enquiryAction/subdomain, so SitePreview hid the form | Demo enquiry action (no lead created, labelled demo) + form rendered; guard asserts wiring |
| 2026-12-20 | Maps embed blank live | External embed added without CSP check | CSP frame-src allows google.com; rule: check CSP for every embed |
| 2026-12-20 | Orders card half-empty on mobile, CSV clipped, duplicate bottom icons | Stacked label/value cards + header offset missed | Compact 2-col cards, scroll-padding, distinct icons, screenshot evidence |
| 2026-12-20 | Inflated scores (code score presented as user score) | Scoring working code, not user-eye | Code/user scores separate; below 8 = FAIL; user judges |
| 2026-12-20 | Parallel teams risked file collision / loop | Same files, no ownership | One file one team; max 2 tries then route change; one batched push |

## Pre-work checklist
1. Read this log + approved pricing above.
2. Intent lock: goal, entity, non-goals, done definition.
3. Menu-open + logged-in/out + phone/laptop click-through, not code-read only.
4. No fake number/stat/testimonial; demo labelled and inert.
5. Independent checker + Devil + Guardian before push; live verify exact URL after.
| 2026-12-20 | Admin called complete while lead pipeline lacked source/follow-up and overview lacked jobs/follow-up queues | Feature list checked, operating workflow not benchmarked end-to-end | Super-admin completeness checklist (docs/86); lead stages/source/follow-up + queues implemented with guard |
| 2026-12-20 | Admin overview duplicate brand/logout, search x3, sidebar bottom cut, zero density, no chart; built did not match shown mockup | Shell layers stacked without single-shell rule; empty-state screenshot judged as design | Single shell, one search, compact scrollable nav, trend/today/activity with real data; mockup gap doc 87; populated+empty screenshots |
| 2026-12-20 | Footer giant dark block, too long | 14 links + repeated contact/trust copy, py-14 dark band | Compact light footer: brand+tagline, Product/Services/Company, honest contact, slim bottom bar; screenshot 390/1440 |
| 2026-12-20 | Mobile dashboard felt like an app (bottom nav), not a dashboard | Bottom tab bar + bottom sheet copied app pattern; no business/plan header | Mobile dashboard header (hamburger drawer left, business, plan status, setup %, notifications) + top tabs; bottom nav removed; same single-shell admin mobile |
| 2026-12-20 | Proactive sweep: footer 662px mobile, home 11k px, template imgs lazy-count | No close-look sweep before user | Sweep script 15 routes x 390/1440 overflow/footer/img metrics in docs/88; footer compacted |
| 2026-12-20 | Analytics scattered, dead search code left in nav | Ponytail not applied: duplicate search removed but its state/filter code stayed | /admin/analytics real funnel/revenue/by-plan/buyers; dead nav search code removed, line count measured in report |
| 2026-12-20 | Analytics RBAC leak + rejected gold logo publicly reachable | New page skipped permission scrub; rejected kit left in public/ | Analytics revenue/amounts gated invoices:view; gold SVGs overwritten with blue A mark (push tool cannot delete — overwrite is the removal); CSV invoice cols gated |

## 2026-12-20 — Brand name galat: Agent Louis vs AgentLuice
- Mentor Saurabh Sharma ne correct kiya: sahi naam **AgentLuice** (one word). Site/dashboard/admin/mentor message me "Agent Louis" gaya, taunt mila.
- Root cause: PDF/repo me AgentLuice tha, baad ki baaton me Louis final maan liya, source document se dobara verify nahi kiya.
- Fix: har user-visible jagah rename + grep evidence. Gate: naam/brand hamesha original brief/PDF se verify, memory se nahi.
