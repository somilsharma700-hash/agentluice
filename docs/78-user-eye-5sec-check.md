# 78 — User-eye 5-second check (2026-12-19)

Method: freshest screenshots read by eye at 390px — point3-checklist
(22 screens, contact sheet + individual), team-b dashboard/admin,
templates-depth, audit-fix plans. Test per screen: in 5 seconds can a
first-time Indian shopkeeper answer — what is this, who is it for,
price/proof visible, what do I tap next? No score given; user judges.
Code score is separate and not claimed here.

## Verdicts

| Screen | 5-sec | Why |
|---|---|---|
| Home | PARTIAL PASS | Headline says website/WhatsApp/posts/ads, who (salon/restaurant/gym/clinic/local shop India), ₹999/month, one clear CTA, real template below. Fail points: no proof/contact anywhere in first screen; product example starts below fold; generic blue SaaS look, nothing ownable; template photo green/brown fights blue chrome. |
| Plans | FAIL | First screen is billing philosophy ("Monthly or yearly. You choose.") not the services. Only Website ₹999 visible; actual plan cards below fold. Shopkeeper cannot compare 5 services in 5 sec. Eyebrow filler line present. |
| Templates | PASS | "Website templates", included vs premium one-time explained in 3 lines, salon template + photo + prices first screen, filter counts clear. Minor: Premium chip cut at right edge (scroll hint unclear). |
| Template detail (salon) | PASS | Name, who for, Included with Website plan, Try CTA, preview below. |
| Checkout | FAIL | Price ₹999 + included list clear, BUT blue box contradicts itself: "service starts right away. No payment is taken on this page — our team will confirm payment details" vs click→done promise. Trust breaks in 5 sec. Step 3 unlabelled. |
| Signup | PARTIAL | Form clean, but generic "Get started" — selected plan/template summary not on this capture (audit-fix claims added; needs fresh shot to verify). No price reminder. |
| Login | PARTIAL | Clear form, but first thing offered is Face ID/passkey with zero explanation for a first-time user who never enrolled; pill shape breaks button system. |
| Dashboard (team-b, fresh) | PARTIAL | Next step clear ("No service bought yet — start with one plan", See plans). Fail points: heading "Team, your dashboard" reads odd; stats wall of zeros before services; duplicate See plans buttons; bottom nav labels cut/overlapped by dev badge in shot. |
| Admin CRM (team-b, fresh) | PARTIAL | Purpose line clear, search + counts visible, logout present. Fail points: nav card eats half the first screen before any work; "AGENT LOUIS ADMIN · ADMIN" repeated; counts row wraps untidily. |
| Service pages (WhatsApp/Ads/GEO) | PARTIAL PASS | Offer + ₹ price + CTA above fold. Eyebrow filler on each; GEO headline is jargon for a shopkeeper ("search and AI tools describe your business correctly"). |
| Social | FAIL (consistency) | Dark slab hero unlike every other service page — family break visible in contact sheet; copy still says "Louis Agent team" in capture. |
| How it works / FAQ / Trust / Contact | PARTIAL PASS | Plain headlines, honest rules. Contact shows form only, no phone/WhatsApp — a shopkeeper's first trust check fails. |
| Builder landing | PARTIAL | Offer clear, template preview visible; price not in first screen. |
| 404 / Privacy / Terms / Forgot | PASS | Plain, one clear next action. Forgot honestly says reset by email not available yet. |

## Cross-screen user-eye defects (fix order)

1. Checkout contradiction copy — trust killer, fix first.
2. Plans first screen must show services+prices, not billing toggle philosophy.
3. Home: proof/contact absent; product below fold; generic look remains.
4. Eyebrow filler lines on most pages (user already called this faltu).
5. Social dark slab + stale "Louis Agent" copy in DB rows.
6. Login passkey-first with no explanation; dashboard zero-stats wall + duplicate CTA; admin nav eating first screen.
7. Authenticated builder editor + published site: NOT TESTED — no fresh screenshots exist. 5-sec verdict impossible until captured.

Gate: user-eye FAIL overall (checkout + plans + home proof). No score —
user sees and judges. Benchmark: Shopify/Durable show product+price+proof
in first screen; we show price+product on home/templates only.
