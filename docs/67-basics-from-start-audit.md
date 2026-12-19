# 67 — Basics-from-start audit (day-1 launch checklist)

Date: 2026-12-19. Trigger: user caught logo missing — "ऐसे तो बहुत सारी चीजें छोड़ रखी होगी जो starting से ही होनी चाहिए."
Scope now: frontend basics, English only. GST/legal/security/payment/Hindi = later gates, listed honestly, not implemented here. No fake claims anywhere.

## Register — Present / Partial / Missing (code evidence)

| # | Basic | Status | Evidence |
|---|---|---|---|
| 1 | Logo system (primary/mark/mono/dark) | Partial→fixing | `public/brand/*.svg` created by logo team today; `src/components/logo.tsx` being integrated into header live. Was missing until user caught it. |
| 2 | Favicon | Present | `src/app/icon.tsx` (ink tile L) + `public/brand/favicon.svg` |
| 3 | App icon / Apple touch icon | Fixed now | `src/app/apple-icon.tsx` added; `public/brand/app-icon.svg` |
| 4 | Web app manifest (installable, theme) | Fixed now | `src/app/manifest.ts` added (name, theme #16211c, icons) |
| 5 | OG / social share image | Present | `src/app/opengraph-image.tsx` + OG/Twitter metadata in `layout.tsx` |
| 6 | Brand guidelines (colors/type/voice) | Fixed now | Section below; tokens in `globals.css`, Fraunces+Inter in `layout.tsx` |
| 7 | Domain | Missing (later) | User buys later; live on vercel.app. No fake domain claim in copy. |
| 8 | Business email | Missing (later) | Contact email is admin-settings driven (`buyer-trust.tsx`, `contact/page.tsx`); shows only if set — no fake address. |
| 9 | Social handles | Missing (later) | No handles claimed/linked in footer — correct until accounts exist. Create + link later. |
| 10 | Contact / support | Present | `/contact`, `/trust`, support band + footer render WhatsApp/phone/email only when admin sets them; in-app support `/dashboard/support`. Gap: real number/email not yet supplied by owner. |
| 11 | Legal pages | Partial (later) | `/privacy`, `/terms` exist and linked in footer; final legal/GST sign-off deferred per user order. |
| 12 | SEO sitemap/robots/metadata | Present | `robots.ts` (auth/admin disallowed + sitemap URL), `sitemap.ts` (static + template pages), per-page metadata via `lib/seo.ts` on key pages |
| 13 | Structured data | Present | Organization JSON-LD home, FAQ JSON-LD (`components/json-ld.tsx`) |
| 14 | Analytics | Missing (later) | No analytics installed. Add privacy-light analytics (e.g. Umami) when domain live; do not fake numbers meanwhile. |
| 15 | 404 page | Present | `not-found.tsx` branded, home/plans actions |
| 16 | Error page | Present | `error.tsx` retry + contact, no stack leak |
| 17 | Loading states | Fixed now | 13 route `loading.tsx` existed; root `src/app/loading.tsx` skeleton added |
| 18 | Empty states | Present | Dashboard/admin empty states with next action (orders, leads, domains…) |
| 19 | Onboarding / help / FAQ | Present | Dashboard "Getting started", `/how-it-works`, `/faq` |
| 20 | Accessibility basics | Partial | Skip-to-content links, aria labels, 44px targets, focus states; axe checks in test suite. Full screen-reader pass = later gate. |
| 21 | Performance basics | Partial | next/font, image handling in templates; Lighthouse budget = 10/10 gate doc 65, not yet evidenced. |
| 22 | Security basics | Note only (later) | RBAC/MFA/rate-limits exist in code (docs 45/48); user deferred security round. |
| 23 | Backup | Note only (later) | Backup/restore scripts exist; permanent DB (Neon) not yet connected — biggest later item. |
| 24 | Pricing clarity | Present | Plans monthly/yearly, checkout order summary + due today, guest sees summary before login |
| 25 | Trust proof | Partial | `/trust` page, no fake testimonials/stats (correct). Real customer proof = 0 until pilot. |
| 26 | Email templates | Missing (later) | In-app notifications durable (`lib/notify.ts`); email layer not connected (Resend later). No fake "email sent" claims. |
| 27 | Invoice branding | Present | `lib/invoice-pdf.ts` seller name branded PDF |
| 28 | Admin branding | Present | Admin topbar label + logo integration in progress |
| 29 | Published-site branding | Present | Customer site renders without Louis chrome (`site/[subdomain]`, shell "bare") |

## Brand guidelines (fixed now, one place)

- **Name:** Louis Agent everywhere. URL slug agentluice is temporary until domain bought.
- **Mark:** ink "L" ledger stroke + brass dot (the counter bell / stamp). Files: `public/brand/` primary, mark, mono, dark, favicon, app icon.
- **Colors:** ink `#16211c`, paper `#f6f3ec`, deep teal accent, brass `#b98a1e`. No purple/indigo gradients, no glowing orbs.
- **Typography:** Fraunces (display) + Inter (UI). Headlines sentence case, no shouting.
- **Voice:** plain professional English, shop-owner words, no "unlock/supercharge", no demo/test wording, no invented numbers/testimonials.
- **Usage:** logo left in header/footer, mark alone only where space is tight (favicon/app icon/mobile), clear space = height of the dot.

## Honest later list (not hidden, not faked)

Domain + business email + social handles · analytics · email templates (Resend) · permanent database + backup drill · real payment · GST/legal sign-off · Hindi · real customer proof · Lighthouse + screen-reader evidence.

## Scorecard

- Basics present before today: ~19/29. After this round: ~23/29 (logo integration finishing in parallel).
- Benchmark: Shopify/Stripe day-1 surface (logo/favicon/OG/manifest/404/help/pricing clarity) — now comparable on frontend basics; behind on domain/email/analytics/proof, all owner/later items.
- Basics score: **7.5/10** — frontend basics largely closed; 10 needs the later list + real customers (doc 65 definition).
