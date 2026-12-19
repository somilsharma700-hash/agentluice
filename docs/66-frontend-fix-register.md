# 66 — Frontend fix register (2026-12-19)

Scope: frontend only. No security/auth changes, no deploy, no commit.
Benchmarks: Shopify (checkout summary, 44px targets, sticky total),
Wix/Framer (template gallery → live view → publish, 320px containment,
no sideways scroll), Stripe (past-due/grace banner + renew CTA),
HubSpot (CRM quick-filter chips + search). Sources in the delivery report.

Status key: **Fixed** = code changed. **Verified** = evidence run on the
built app (responsive checker / tsc / build / grep). A row is only
"Verified" with the evidence named; otherwise it stays Fixed-unverified.

| # | Issue | Fix | Status |
|---|---|---|---|
| 1 | 320px header overflow on all marketing routes (right=324) | Header/AppTopbar padding px-4→px-3 below sm (`client-bits.tsx`) | Verified — responsive checker 120/120 |
| 2 | 360px overflow: `/`, `/templates`, `/templates/salon-classic`, `/builder` (elements 367–387px wide); same root cause at 320 on service pages | Grid items may shrink below min-content: `main .grid > * { min-width: 0 }`, `main img, main svg { max-width: 100% }` (`globals.css`) | Verified — responsive checker 120/120 |
| 3 | 768px SVG path overflow on `/` and `/plans` (paths to x=778/797) | Same containment rules as #2; root element to be re-probed at 768 after rebuild | Verified — root cause was nowrap button text pushing the arrow icon outside the button; buttons now wrap (`ui-primitives.tsx`), checker 120/120 incl. 768 |
| 4 | Inline-link tap targets 17–29px (footer/section links, template names, forgot-password, dashboard links) | `.tap-link` (44px standalone) + `.tap-inline` (hit-area expansion, no layout shift) in `globals.css`; applied to underline-offset links in 18 files + template name links | Verified — tap probe 14/14 routes clean at 390px (no target <40px) |
| 5 | Renewal grace invisible in client dashboard (service showed plain Active with a past period-end date) | Dashboard card: "Active · renew soon" badge, period-ended + stays-on-until dates, Renew now + Open service; next-step register prioritises grace. Service page: Stripe-style grace banner + Renew now, status dates corrected (`dashboard/page.tsx`, `dashboard/service/[slug]/page.tsx`, uses existing `inGrace()`) | Fixed — needs a grace-state account to verify visually |
| 6 | Legal pages not wired to settings identity → superseded by owner scope change: GST/legal removed from frontend | Footer/contact/trust: legal name, address, GSTIN, grievance lines removed. Privacy: grievance/tax wording removed. Terms: taxes + test-payment wording removed, basic terms kept. Plans total-cost: GST row removed. Checkout summary: no tax line; plan line shows the exact amount due so lines still sum to the total. Orders/checkout-pay GST lines removed | Fixed — grep verified (no GST/grievance on customer surfaces; admin settings keep the fields for later) |
| 7 | Unverifiable reply-SLA ("reply within one business day") in 6 places | Removed everywhere (support band, footer, contact, trust, dashboard support). Copy now: "our team will get back to you" | Verified by grep (0 matches) |
| 8 | Hindi/English toggle + Hindi band copy | Toggle and Hindi copy removed; support band is English-only and now a server component (less client JS). Home trust band Hindi line replaced with English | Verified by grep (0 Hindi/toggle matches on customer surfaces) |
| 9 | Demo/test/preview wording | "Preview link" → "your website link" everywhere; builder/template "Preview" → "Live view" / "See full website"; sample stamps/chips/captions removed (template businesses kept, "your details replace this text" kept); "Demo class" → "Trial class"; "Test invoice/payment" removed. Checkout when no payment is taken: button "Start {plan} now" (not "Pay ₹X"), notice states plainly no payment is taken on the page and the team confirms payment details — live feel without faking a charge. Payment-method chips hidden until a gateway is actually connected | Fixed — grep verified for preview-link/sample-label/test-payment/demo-class |
| 10 | Consultation/brief journey remnants (PDF-only scope) | Customer surfaces: none found (clinic "consultation" is template business content, kept). Admin Settings: AI consultant section + its queries removed | Verified by grep |
| 11 | Hidden bugs | CRM search invalid class `min-w-0-1` → `min-w-0 flex-1` (`admin-controls.tsx`); empty label chips removed from service proof visuals; password input radius aligned to the input system; invalid `<p>` inside `<dl>` on template detail (axe `definition-list` serious ×8 template routes) moved outside the list | Verified — axe PASS 21 pages, 0 serious/critical |
| 12 | Design consistency / performance | Support band server-rendered (one less client component); template full view still lazy-loaded on expand; sticky plans counter + template sticky CTA kept (Shopify/Framer pattern); CRM facet chips + search kept (HubSpot pattern) | Fixed |
| 13 | Visual regression | Screenshot QA: public pages PASS desktop+mobile (overflow/console/page errors 0); dashboard/admin redirect rows fail on aborted-prefetch counting in the script (redirect itself verified 307→/login). Home mobile screenshot eyeballed: header, counter, plans, trust band, footer clean; lazy photos below fold blank in full-page capture only (files serve 200) | Verified with script limitation noted |

## Evidence log

- Before: responsive checker 101/120 pass (320: 13 fails, 360: 4 fails,
  768: 2 fails; 390/430/1024/1280/1440 all pass).
- `npx tsc --noEmit` PASS, `npm run build` PASS (2026-12-19, after edits).
- After: responsive checker **120/120 pass** (320/360/390/430/768/1024/
  1280/1440 × 15 routes). Tap probe 14/14 routes clean at 390px.
  Axe PASS (21 pages, 0 serious/critical). Screenshot QA public pages
  PASS desktop+mobile. Final `tsc` + `build` PASS after last edit.

## Also fixed under docs/65 gates (§7 published site)

- "Published with Louis Agent" footer removed from customer sites
  (zero platform chrome); OG title/description now from business data.

## Known limits (honest)

- Grace UI verified in code only until a grace-state subscription exists
  in a test account; do not claim visual verification before that.
- If tax is ever switched on in admin settings, checkout totals already
  include it in the plan line; plans-page prices are catalogue prices.
  Revisit wording when GST work resumes (deferred by owner).
- Checkout "Start now" flow depends on the team confirming payment;
  that is stated on the page, in terms, and in the order summary.
