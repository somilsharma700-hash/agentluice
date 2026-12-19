# Persona Deep Audit — 2026-12-19

Live https://agentluice.vercel.app + code. 3 independent persona teams (visitor/buyer, client lifecycle, admin/staff/attacker), har device responsive, har template scroll. Mobile header fix dusri team ke paas tha — duplicate nahi kiya, verify pending unke deploy par.

## Verdict
- **Real customers / real money: NO-GO.** Demo/controlled pilot: GO.
- Overall ~5.5-6/10 persona average, 8 gate FAIL. Pehle ke 7.7 design/backend score se ye kam hai kyunki ye score khareedne wale insaan ke bharose par hai, code quality par nahi.

## Scorecard per persona
| Persona | Score | Benchmark |
|---|---:|---|
| 1 Mobile Hindi shop owner | 4.5 | Boost360/Wix ~7.5 |
| 2 Salon owner buying | 5.5 | Wix/Shopify ~8.5 |
| 3 Restaurant/clinic/coaching | 5 | Wix vertical ~8 |
| 4 Paying client dashboard | 6.5 | Shopify/Wix/GHL |
| 5 Renew/cancel/refund/support | 5.5 | Stripe/Shopify |
| 6 Admin Owner | 6.2 | Shopify/Stripe/HubSpot |
| 7 Manager/Delivery/Support/Sales/Finance | 5.4-6.1 | HubSpot |
| 8 Attacker resistance | 6.8 | OWASP |
| 9 Google/search visitor | 4 | Framer/Wix SEO ~8.5 |
| 10 Devil+Guardian | 5.5 | — |
| Responsive | 6 | phone 5.2 admin, tablet neglected, laptop 7.4 |

## P0 (launch blockers)
- Live DB temporary SQLite preview (`/api/health` db:sqlite-preview) — Neon connect chal raha hai dusri team se.
- Real payment nahi, test payment activation; "Pay" button paisa nahi kaat-ta.
- Custom domain serve nahi hota (host routing nahi, sirf /site/slug), domain buy ₹0 fake order/invoice.
- GST tax invoice nahi, tax total me add hi nahi hota.
- Renewal reminder/grace nahi, site achanak band. Pending order dead-end (Pay/Cancel nahi).
- Refund fake-success/double-refund risk, invoice/mark-paid integrity, maker-checker nahi.
- Owner MFA lockout risk, legal identity/GSTIN/grievance missing.
- Buyer trust: phone/WhatsApp/email contact 0, Hindi 0, total kharcha ek jagah nahi, saboot/customer 0.

## P1 bade gaps
Template checkout me gum (FIXED is round), paid-this-month galat (FIXED), sitemap hardcoded domain (FIXED), robots auth pages (FIXED), refund client request nahi, Website plan cancel link chhupa, mobile notifications unreachable, email alerts nahi, analytics/quota nahi, builder unlimited sites, published site lead form/schema/sticky CTA nahi, support SLA/category nahi, approvals preview nahi, account settings nahi, RBAC record scope nahi, profile purpose leak, CRM mega-page, catalog draft/approve nahi, audit before/after nahi, exports nahi, MFA sab staff par nahi, session controls weak, SEO duplicate titles/schema 0, template preview lambi scroll/sticky CTA nahi/do-website confusion, tablet 768-1279 neglected.

## Salon flow (example, har template same pattern)
Home counter salon -> do price confusion -> Choose Website par template gum tha (fixed) -> detail lambi scroll, sticky CTA nahi -> signup par template/plan summary gayab -> builder form achha -> publish par do payment deewaar -> dashboard -> publish lamba vercel address. Har template preview: 8-10 sections, repetition, sample nav jump, desktop preview phone par sikudta hai.

## External audit cross-check (5 hisse)
| Hissa | External claim type | Sach? | Evidence |
|---|---|---|---|
| Frontend/journey | generic, confusion | Aadha sach | Design apni pehchan hai, par buyer trust/total/Hindi/contact gaps sach |
| CRM | module checklist gaps | Sach | Exports, pipeline, SLA, saved views missing (code verified) |
| Backend | data leakage | Zyada tar jhooth | IDOR nahi mila, ownership checks, RBAC 57/57, security 41/41; profile purpose/email-lead leak sach P1 |
| Payment/integration failure | Razorpay detected | Aadha sach | Code/CSP me Razorpay hai, keys live nahi, test payment chalta hai |
| Production/SaaS reliability | not production | Sach | SQLite preview, cron daily, email/domain/payment pending |
| Navigation architecture proposal | badi nav/module todna | PDF scope se bahar aadha | CRM focused modules sahi direction, par naye modules Phase 2; Phase 1 me sirf dead-door/empty-section fix |
| Turnstile detected | — | JHOOTH | Code/live HTML me turnstile 0 |
| Cal.com detected | — | JHOOTH | Code/live me cal.com 0 |
| Cloudflare | — | JHOOTH (site par) | Server: Vercel, cf headers nahi; Neon signup par Cloudflare check alag baat |
| DNSSEC/DMARC/DKIM/SPF | missing | Sach par galat jagah | agentluice.vercel.app subdomain par TXT/DMARC/DS nahi (DoH verify); ye Vercel ka domain hai, hamara nahi — apna domain + email aane par hi set honge |

Module checklist: Auth ✓(easy login chal raha), Plans ✓, Templates ✓, Builder ✓, Checkout test ⚠, Dashboard ✓, Domain ⚠, Orders/invoice ⚠, CRM ✓, Delivery ✓, Support ⚠, RBAC/MFA ✓, Analytics ✗, Email ✗, WhatsApp delivery ✗, Legal ⚠.

## Is round fixes (deploy bundle me)
- Hero counter: template checkout tak carry + first-month total line.
- Checkout: template naam + premium one-time + first-month total summary, billing toggle/signup next me template preserve.
- Dashboard paid-this-month: real payments only, full-month aggregate.
- Sitemap APP_URL, robots auth/api disallow.
- tsc clean. Deploy dusri teams (mobile/auth/Neon) ke bundle ke saath hoga taaki aadha code live na jaye — is audit team ne alag deploy nahi kiya, conflict avoid.

## Launch Go/No-Go
NO-GO real money. GO hone ke liye: Neon live+backup drill, Razorpay+refund reconciliation, domain serving ya honest manual SLA, GST invoice+legal identity, contact WhatsApp/phone, total-cost clarity, Owner MFA recovery drill.
