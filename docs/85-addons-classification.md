# 85 — Add-ons classification (Slice C, 2026-12-20)

Rule: Phase-1 "now" only if it serves the PDF product (plans, builder,
published site, dashboard, admin CRM), needs no new paid service/KYC, and
makes no fake claim. Verified in code 2026-12-20 (builder lane; independent
re-check pending — see docs/84 status column).

## Now — implemented / verified present

| Add-on | Verdict | Where / evidence |
|---|---|---|
| WhatsApp deep links, prefilled | NOW, present | `src/lib/site-visit.ts` waLink/offerWaLink; published site + offer claim |
| Maps directions link + embed | NOW, present | directionsLink/mapsEmbedSrc, Timings & location block |
| Enquiry form published → CRM lead | NOW, present | `src/app/site/[subdomain]/actions.ts` (honeypot, consent, rate caps) wired in site page |
| Offer section | NOW, present | SitePreview offers block + WhatsApp claim |
| Gallery lightbox | NOW, present | GalleryLightbox in `src/components/site-visit-bits.tsx` (published only) |
| Open-now badge | NOW, present | OpenNowBadge from owner's timing lines |
| Sticky visit bar (call/WhatsApp/directions) | NOW, present | StickyVisitBar, mobile published site |
| Plan comparison + sticky total | NOW, present | `/plans` compare table + sticky counter total (plans-client) |
| Template device toggle | NOW, present | `templates/[slug]/preview-stage.tsx` Desktop/Mobile |
| Onboarding checklist + progress % | NOW, present | Dashboard setup progress (real counts) + sidebar setup % |
| Renewal reminder UI | NOW, present | Dashboard grace/expired banners, Renew badges, checkout deep link |
| GST-ready invoice fields | NOW, present | invoice-pdf seller/buyer GSTIN, SAC, place of supply; honest "not a GST tax invoice" when GSTIN absent; GST cannot enable without real GSTIN (admin-actions) |
| Image compression on upload | NOW, present | builder-tools MediaUpload shrinks phone photos in browser before upload |
| SEO checker in builder | NOW, present | SeoScore "Google readiness score", no ranking promise |
| Admin command palette | NOW, added this slice | `src/components/command-palette.tsx`, Ctrl/Cmd+K, permission-filtered items, wired in admin layout |
| WhatsApp share invoice | NOW, added this slice | Dashboard Orders & invoices: prefilled wa.me share (invoice no./item/amount; PDF stays behind login, text says so) |
| Realistic demo website | NOW, added this slice | `/site/demo` Glow Studio Salon, labelled demo, inert call/WhatsApp, linked from homepage hero + admin palette. Env-gated seeded `/site/glow-studio-jaipur` also exists in seed |
| Keyboard shortcut (palette only) | NOW, trivial | Ctrl/Cmd+K above; full shortcut set = later |

## Later — not Phase 1

| Add-on | Why later |
|---|---|
| Hindi toggle (full UI) | Whole-surface translation + copy QA; Phase-1 frontend first. Published-site content is already owner's language |
| Dark mode | Design-system pass across marketing/dashboard/admin/published; risk of half-dark screens |
| PWA / installable app | Needs offline + push decisions; dashboard is responsive web first |
| Full keyboard shortcuts | Palette covers admin jump; shortcut map + help overlay later |
| WhatsApp Business API automation | Needs WABA/BSP connection (admin settings shows not connected); team-delivered meanwhile, stated honestly |
| Real payment gateway / domain registrar / email | Owner/KYC connections pending; test payments labelled, no fake claims |
| Review collection, loyalty, booking calendar | Beyond PDF Phase-1 scope; owner directs later phases |

## Reject — will not do

| Idea | Reason |
|---|---|
| Fake reviews/ratings/testimonials on demo or marketing | Fake claims banned |
| Invented phone number that rings a stranger | Demo buttons inert + labelled instead |
| 100% auto-publish content / auto-renew charges | Human approval + no automatic charges are product rules |
| Ranking/customer guarantees in SEO checker | Guidance only, stated on screen |
| Demo enquiry form creating CRM leads | Would pollute CRM with fake leads; demo has no form, real sites do |
