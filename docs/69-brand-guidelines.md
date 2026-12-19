# Agent Louis — Complete Brand Identity Kit & Guidelines

> Name FINAL: **Agent Louis** (supersedes Louis Agent everywhere).
> Tagline: **Your AI Business Co-Founder**
> No ® symbol anywhere until trademark registration is granted.

## 1. Logo system (`public/brand/`)
Gold **A** (Agent + upward growth) + orbit swoosh (business in motion, worldwide) + four-point sparkle (AI). Clean vector geometry, manually specified paths, verified spelling "Agent Louis".

| Asset | Files |
|---|---|
| Primary / horizontal | logo-primary.svg, logo-horizontal.svg (+ -dark) |
| Stacked | logo-stacked.svg, logo-stacked-dark.svg |
| Icon / monogram | logo-mark.svg, monogram.svg (+ -dark, -mono, -mono-white) |
| Black & white / single-colour | logo-black-white.svg, logo-primary-mono.svg, logo-primary-mono-white.svg |
| Favicon | favicon.svg, favicon-16/32/48/180/192/512.png |
| App icon / social profile / avatar | app-icon.svg/.png/.webp, social-profile.svg/.png/.webp, avatar.svg |
| Raster/print | logo-primary.png/.webp, logo-primary-dark.png/.webp/.pdf (300dpi) |

Clear-space: height of sparkle on all sides. Minimum size: lockup 120px wide digital / 30mm print; mark 16px. Don't: stretch, recolour outside palette, add shadows/glow, place gold lockup on busy photos, use ®, redraw wordmark in another font.
Wordmark in SVG is live text (Inter/Helvetica) — outline conversion required before print/trademark filing.

## 2. Brand DNA
| Colour | HEX | RGB | CMYK |
|---|---|---|---|
| Deep Green (primary) | #06231B | 6,35,27 | 83,0,23,86 |
| Green 2 | #0B3D2E | 11,61,46 | 82,0,25,76 |
| Gold (accent) | #C9A227 | 201,162,39 | 0,19,81,21 |
| Gold Light | #F2D98C | 242,217,140 | 0,10,42,5 |
| Gold Dark | #8A6D1F | 138,109,31 | 0,21,78,46 |
| Cream | #F6F1E3 | 246,241,227 | 0,2,8,4 |
| Ink | #14201B | 20,32,27 | 38,0,16,87 |

Gold gradient: #F2D98C → #C9A227 (55%) → #8A6D1F, diagonal. Use only on mark/accent word, never body text/backgrounds.
Typography: Headings Inter ExtraBold (product) / Fraunces for editorial moments; Body Inter Regular/Medium; tagline Inter, letter-spacing 3, uppercase.
Personality: premium, trustworthy, human co-founder — not a robot, not a discount agency. Positioning: done-for-you website, WhatsApp, social and ads for local businesses, monthly, owner keeps domain/data.
Tone: simple professional English, no hype ("unlock/supercharge" banned), no fake claims/numbers/testimonials.
Story/mission: every local business deserves a team that builds and runs its online presence. Vision: the operating partner for local business growth, worldwide. Values: honesty, ownership for client, craft, speed with evidence.

## 3. Website & product
Header/footer/dashboard/admin/login use `src/components/logo.tsx` (one geometry). Favicon `/brand/favicon.svg`, app icon `/brand/app-icon.svg`, avatar `/brand/avatar.svg`, pattern `patterns/pattern-dark.svg`. Buttons: deep green primary, gold accent sparingly, cream surfaces. Empty states/loading: mark + one clear next action, no fake illustration claims. Customer published sites carry NO Agent Louis logo — their business, their brand. Screenshot style: real product, device frames, no fake metrics.

## 4. Social kit (`public/brand/social/`)
profile, cover-banner, post, carousel, story, reel-cover, announcement, launch templates (SVG, editable text). Instagram/LinkedIn/Facebook/YouTube use social-profile + cover-banner.

## 5. Marketing kit (`public/brand/marketing/`)
presentation, pitch-deck, pricing, company-profile, brochure, proposal, business-card, letterhead, invoice, quotation, report, email-signature templates (SVG).

## 6. Communication
Short intro: "Agent Louis is your AI business co-founder — website, WhatsApp, social media and ads, done for you monthly."
Long intro: add owner-owned domain, Active/Upgrade dashboard, template-first website in minutes, human support. Never claim customers/results not proven.

## 7. Technical files
SVG (vector source), PNG transparent-style exports, WebP, PDF print, favicon package, app exports — all in `public/brand/`. Naming: logo-{variant}[-dark|-mono], favicon-{size}.png.

## 8. Legal (note only)
Trademark name/logo search, class assessment (likely 35/42 — lawyer to confirm), font licensing (Inter/Fraunces open licences), ownership records: NOT done yet. No ® until registered. Similar gold-A logos exist in market — clearance search mandatory before filing/launch spend.

## Scorecard
Logo system 8/10 (geometry clean, outline+trademark pending) · Brand DNA 8.5 · Digital kit 8 · Social/marketing templates 7 (SVG starters, need real content) · Legal 4 (search pending). Overall kit ~7.5/10 honest.

## 9. Logo deep understanding (what / how / why)
- **What:** gold capital A, elliptical orbit ring tilted -16°, four-point sparkle top-right, cream+gold wordmark, tracked uppercase tagline, deep-green field.
- **Why it works:** A = Agent + peak/growth + roof of a shop; orbit = business in motion, worldwide reach, always-on agent; sparkle = AI moment, premium finish; gold on deep green = trust + prosperity, distinct from purple/blue AI SaaS.
- **Typography:** bold geometric-humanist sans (Inter ExtraBold in product), tight tracking, "Agent" cream/ink + "Louis" gold — name reads as a person (Louis) with a role (Agent). Tagline letter-spaced uppercase = co-founder positioning, quiet luxury.
- **Material:** metallic gold gradient #F2D98C→#C9A227→#8A6D1F simulates brushed metal; flat gold #C9A227 for small sizes/mono to avoid muddy favicon. No glow/shadow in vector master (reference image glow removed for scalability).
- **Geometry:** A apex 50,8; legs to 14/86,92; counter triangle cut; orbit rx48 ry14 stroke5; sparkle 32px box. Verified at 16px favicon (orbit+sparkle simplify, A remains).
- **Improvements made without losing identity:** removed fake ®, removed raster glow, flat+gradient versions, mono versions, clear-space/min-size rules, dark/light lockups.
- **Risks:** gold-A + orbit is a crowded motif — trademark/similar-logo clearance mandatory; gradient must never carry body text; sparkle alone is generic, only ownable in full lockup.

## 10. Owners & libraries (top-2% per checklist point)
| Area | Owner profile | Tools/libraries |
|---|---|---|
| Logo/vector | Brand identity designer | SVG hand geometry, Inter/Fraunces (open licence) |
| Digital kit | Frontend engineer | Next.js, src/components/logo.tsx, ImageResponse favicon |
| Social/marketing | Visual designer | SVG templates in public/brand/social+marketing |
| Guidelines/copy | Brand strategist | This doc, simple professional English |
| Legal | Trademark lawyer (external) | Search pending, no ® |
| QA/Guardian | Independent checker | Screenshot sheet, tsc, favicon sizes |
