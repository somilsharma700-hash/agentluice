# 63 — External audit: frontend (brand, journey, fake buttons, responsive, SEO, performance)

Audit only — no code edits by this auditor. Snapshot: HEAD `7d01ce7`, local prod build
(`next start`, port 3111), 2026-12-19 ~10:23–10:35 IST. Parallel fix agents were editing/building
during the audit; in-flight changes are flagged where they affect a finding. Re-verify after deploy.

## Verdict (brutal, short)

- **Live site was DOWN during most of the audit, came up at the end**: every route on
  `https://agentluice.vercel.app` returned Vercel `404 NOT_FOUND` (79 B) at audit start and
  mid-audit (all 28 probed paths, twice). Final re-probe (~10:59 IST, after deploy landed):
  public pages 200, `/checkout`+`/dashboard`+`/admin` 307→login with `next`, robots/sitemap/
  OG 200, `/api/health` 200, unknown 404, security headers present, `X-Vercel-Cache: HIT`.
  So the 404 window was the deploy — but it lasted the whole audit window (~35 min of probes),
  which is exactly what a customer/Google would have seen. Deploy should not take the domain
  dark; verify this was a one-off domain-assignment gap, not the normal deploy path.
- Locally the product is unusually honest: **0 dead buttons, 0 `href="#"`, 0 empty hrefs,
  0 forms without an action** across 327 CTAs. Fake-button problem is essentially solved in code.
- Real problems: mobile header overflow at HEAD (fix in flight), guest checkout journey bounces
  to login before showing price summary, `*.louisagent.site` / own-domain CNAME promise has no
  host routing behind it, 6 public pages share the homepage `<title>`, no JSON-LD anywhere,
  robots.txt has no `Sitemap:` line, OG image missing on the 3 pages that override OG.

## 1. Brand consistency — Louis Agent vs agentluice

Grep of user-visible code (`src/app` + `src/components`, 102 `.tsx` files):

| Term | Occurrences | Where |
|---|---|---|
| `Louis Agent` | 66 | Titles, header/footer, legal, checkout, OG image, passkey rpName |
| `agentluice` | 2 | Only as URL fallback: `src/app/layout.tsx:11` metadataBase, `src/app/sitemap.ts:7` |
| `AgentLuice` / `Luice` | 0 | — |

- User-visible brand is clean and consistent: **Louis Agent** everywhere (header
  `src/components/client-bits.tsx:338-340`, footer `src/components/buyer-trust.tsx:139,207`,
  OG `src/app/opengraph-image.tsx:11`, icon "L" `src/app/icon.tsx`).
- `agentluice` survives only where it must: package name, repo/Vercel slug, `APP_URL` fallback
  (`src/lib/integrations.ts:16`), reserved-subdomain list (`src/lib/pdf-actions.ts:34-36`),
  and comments that explicitly say "repository/Vercel slug remains agentluice; product name is
  Louis Agent" (`next.config.ts:5`, `prisma/schema.prisma:2`). Good hygiene.
- **Mismatch the customer sees**: brand says Louis Agent, URL says `agentluice.vercel.app`,
  dashboard promises `yourbusiness.louisagent.site` (`src/app/dashboard/domain/page.tsx:74`),
  admin seed email domain is `louisagent.in` (`prisma/seed.ts:31`), CSV export is
  `louis-agent-orders.csv`. Three domain spellings, none of them the live URL. Until a real
  domain is connected, every canonical/OG/sitemap URL also points at `agentluice.vercel.app`
  (verified in rendered HTML + sitemap), so search engines will index the wrong brand name.
- Stale brand in repo root: `DELIVERY_NOTES.md:1,56` still says "AgentLuice … Naam final:
  AgentLuice". Not user-visible, but it contradicts the current name — delete or update.
- `README.md:7` is correct: "Live: agentluice.vercel.app · Repository slug: agentluice".

## 2. Journey E2E (code + local prod routes)

Local route probe (28 paths): all 17 public pages 200; `/checkout`, `/dashboard`, `/admin`
307 → `/login?next=…` (return-to preserved, incl. plan+billing); unknown page, unknown
template, unknown site all proper 404; `/robots.txt`, `/sitemap.xml`, `/opengraph-image`,
`/icon` 200; `/api/health` 503 locally (SQLite preview guard — expected locally, but live it
404s with everything else).

| Journey | Path in code | Verdict |
|---|---|---|
| Discover → plan | `/` → `/plans` (monthly/yearly toggle + multi-select queue, `plans-client.tsx:57-144`) → `/checkout?plan=…` | Works, **but guest never sees checkout**: `src/middleware.ts` matcher includes `/checkout`, so guest CTA "Choose …" bounces straight to login. The guest checkout view (`checkout/page.tsx:167-170`, "Create account to continue") is **dead code — unreachable**. Price-summary-before-signup is lost; `next` is preserved so post-login lands back on checkout. Sach: return-to works. Jhooth-by-omission: CTA implies checkout, delivers login wall. |
| Template → build | `/templates` → `/templates/[slug]` → "Try it with your details" / "Start building — free to try" (`templates/[slug]/page.tsx:149,226-227`) → guest: `/signup?next=/dashboard/builder?template=…`, user: builder directly | Works; "free to try" is sach (draft before publish/payment, premium paid at publish). |
| Signup/login | `/signup`, `/login` (+ Google if configured, passkey always offered `easy-login.tsx:29,43`, MFA `/login/mfa`, forgot) | Works in code; Google button only rendered when configured (honest), passkey button always shown — a user with no passkey gets an error message, not a fake success. Forgot-password honestly switches copy + CTA when email is off (`forgot/page.tsx:44-91`). |
| Pay | Checkout → `checkoutPlanAction` (`pdf-actions.ts:130`) → Razorpay if keys, else test payment if allowed, else order saved + team confirms | Honest at every branch; notice at `checkout/page.tsx:87-88`, payment marks switch copy (`payment-marks.tsx:24-25`). Button still says "Pay ₹X" / "Processing payment…" in test mode — the honest line above it carries the truth, the button label alone does not. |
| Dashboard | Active vs Upgrade (`dashboard/page.tsx:152-153`), builder, domain, orders/invoice PDF+CSV, support, notifications, service approve/changes | All CTAs wired to real actions/routes (see §3). |
| Publish → live site | Builder publish → `/site/[subdomain]`; expired plan shows renew wall (`site/[subdomain]/page.tsx:60-73`) | Works as path URL. **Subdomain/own-domain serving does not exist**: no host-based rewrite in middleware (matcher is only dashboard/admin/checkout), so `x.louisagent.site` and a customer's own domain pointed at `sites.louisagent.site` (`domain/page.tsx:165`) have nothing answering them. Dashboard copy half-admits this ("live at …/site/yourbusiness right away", `domain/page.tsx:74-76`), marketing copy ("Use a Louis Agent subdomain", `page.tsx:22`, `how-it-works/page.tsx:8`) does not. |
| Contact/inquiry | `/contact` form → `inquiryAction` → lead in CRM; direct WhatsApp/call/email only if owner entered them in settings (`contact/page.tsx:14-18`, `buyer-trust.tsx:145-163`) | Works and honest — empty settings hide the buttons instead of showing a fake number. Corollary: with settings empty (default seed), there is **no phone/WhatsApp/email anywhere on the site** — only the form. "We reply within one business day" is then the only contact promise. |
| Admin | CRM, clients, delivery, catalog, users, settings, audit, support | All wired; catalog Save honestly disabled by role (`admin/catalog/page.tsx:58,113` + explanatory copy `:24`). |

## 3. Fake-button table

Enumeration: 102 `.tsx` files in `src/app` + `src/components` → **201 links (`<Link>`/`<a>`),
126 buttons (`<button>`/`<SubmitButton>`/`<CopyButton>`), 94 forms** across 64 files with CTAs
(full per-file inventory in Appendix A). Classification method: static href targets checked
against the route tree; every form checked for `action`/`onSubmit`; every `disabled` checked
for a reason; runtime link/button counts sampled on 18 public pages via Playwright.

| Class | Count | Evidence |
|---|---|---|
| Works (real route / server action / onClick handler) | 327 / 327 CTAs | All 94 forms have `action=` or `onSubmit` (0 exceptions). Static hrefs resolve to real routes (`/plans` ×12, `/contact` ×11, `/templates` ×10, `/login` ×5, …). Dynamic hrefs are templated from DB slugs/ids (checkout plan, template, client, invoice, site). |
| Dead (`href="#"`, `href=""`, `javascript:`, preventDefault-only) | **0** | Only hash links are legitimate: skip-to-content `#main` ×3 (`client-bits.tsx:42,64,336`), builder `#preview`, in-page anchors in privacy/terms/CRM/builder/site-preview — all have matching ids/sections. |
| Fake (looks functional, does nothing / fakes success) | **0 found** | Demo template CTAs ("Book on WhatsApp", "Call us", nav items) render as non-clickable `<span>` in demo mode, real `wa.me`/`tel:` links only with real numbers (`site-preview.tsx:284-313,663-676`). Contact buttons hidden when settings empty. Google button hidden when unconfigured. |
| Honest-disabled | 6 sites | Catalog Save ×2 (role, with copy), bulk-leads submit until selection (`bulk-leads.tsx:46`), builder Move up/down at list ends (`builder/[siteId]/page.tsx:242,248`), admin pagination Previous/Next as `aria-disabled` spans (`admin-controls.tsx:60,68`). Plus transient pending/busy disables (SubmitButton, Razorpay, passkey, mark-read) — all with pending labels. |
| Works but misleading label | 3 | (1) "Choose {plan}" → login wall, not checkout (middleware). (2) "Pay ₹X" in test-payment mode (honest notice above, label unchanged). (3) "Reserve name … yourbusiness.louisagent.site" — reserves a DB row; the subdomain itself does not resolve/serve (live URL is `/site/…`). |
| Unreachable code | 1 | Guest branch of checkout (`checkout/page.tsx:165-175`) — middleware redirects guests first. Either drop `/checkout` from the matcher or delete the branch; today it is tested by nobody and will rot. |

Sample-site prices (₹499 haircut etc., `service-page.tsx:551`) are inside labelled sample
previews — sach, not fake claims. No invented ratings/testimonials/customer counts found in
marketing copy; claims are process claims ("cancel any time", "refund in full if we cannot
deliver", "reply within one business day") — see §6.

## 4. Responsive — iPhone 390/393, laptop 1366/1440

Playwright (Chromium, local prod), 18 public routes × 4 widths = 72 checks: horizontal
overflow (element right-edge > viewport, excluding intended scroll containers), scrollWidth,
console errors, tap-target heights.

**Run 1 (HEAD `7d01ce7` build, clean): 42/72 pass.**
- 1366 and 1440: **36/36 pass**, no overflow anywhere.
- 390 and 393: **6/36 pass** — all 15 marketing-chrome routes fail the same way: header
  "Get started" button extends to x=405 on a 390/393 viewport (clipped by
  `overflow-x: clip`, `globals.css:40`, so no sideways scroll — the button is simply cut off).
  Root cause: `auth-buttons.tsx` (HEAD) put `hidden sm:inline-flex` on the Log in link, but
  `buttonVariants` also emits `inline-flex` and wins the CSS order, so Log in + Get started +
  Search + menu + logo don't fit 390px. Auth pages (login/signup/forgot, no marketing header)
  pass at both widths.
- **Fix already in flight** (parallel agent, uncommitted at audit time): wraps Log in in
  `<span className="hidden sm:contents">`. In run 2 the header overflow was gone on every
  route where CSS loaded. Do not re-fix; verify after deploy.
- Run 2 caveat: a concurrent rebuild replaced `.next` mid-run, so ~half the routes loaded
  without CSS (chunk 404s) — its 72/72 overflow pass is only trustworthy for routes with
  `consoleErr ≤ 1`. The `/plans` comparison table (`plans-client.tsx:160-161`, `min-w-[680px]`
  in `overflow-x-auto`) is an intended internal scroller; page itself does not scroll sideways
  (`window.scrollX` stays 0). Existing `scripts/responsive-check.mjs` covers 320–1440 but not
  393/1366 and would have caught the header bug (it flags offenders the same way) — it
  evidently wasn't run/gating on this build.
- Tap targets <40px at 390 (excluding skip-link): inline text links 17–20px (footer/section
  "Templates", "Ask us first", login "Forgot your password?"), template name links 29px on
  `/templates`. Primary CTAs are ≥44px (`min-h-11` pattern is consistent). Inline-link targets
  are a minor a11y/UX debt, not a blocker.
- Dashboard/admin responsive: not runtime-tested (needs auth; audit-only, no seeding). Code
  signals are good (mobile bottom bar, `min-h-11`, overflow-x-auto tables) but **unverified**.

## 5. SEO — titles/meta/schema/sitemap/robots

Rendered-head audit of 18 public routes (Playwright, 1440) + code:

| Item | State |
|---|---|
| Unique title+description | Only `/`, `/plans`, `/templates`, `/templates/[slug]`, `/builder`, `/whatsapp`, `/social-media`, `/ads`, `/geo` have their own. **`/how-it-works`, `/faq`, `/contact`, `/trust`, `/privacy`, `/terms` (and login/signup/forgot) all inherit the homepage title + description** (`layout.tsx:12-13`) — 6 indexable pages with duplicate titles. Biggest SEO defect. |
| Canonical | Only `/`, `/plans`, `/templates`, `/builder` set `alternates.canonical`. Service pages, template detail, and the 6 above have none. All canonicals point to `agentluice.vercel.app` (brand mismatch, §1). |
| Open Graph / Twitter | Root OG+Twitter set (`layout.tsx:14-15`), OG image generated (`opengraph-image.tsx`, 1200×630, 200, 47 KB). **But `/plans`, `/templates`, `/builder` override `openGraph` without images and render with no `og:image`** — the file-convention image is dropped on override. Service pages inherit generic "Louis Agent" OG title instead of their own. |
| JSON-LD schema | **None anywhere** (0 `application/ld+json` on all 18 routes; no Organization/LocalBusiness/FAQPage/Product in code). FAQ page is a natural FAQPage candidate; plans a Product/Offer candidate — only once prices/legal identity are final, else schema would publish seed prices as fact. |
| Sitemap | Works: 14 static + 8 template URLs from DB, `revalidate=3600`, DB-failure-safe (`sitemap.ts`). No `lastModified`. URLs on agentluice domain. |
| Robots | Works: allow `/`, disallow dashboard/admin/checkout/login/signup/forgot/reset/verify/api (`robots.ts`). **No `Sitemap:` line** (Next `MetadataRoute.Robots` supports `sitemap` field — one-line fix). `/site/*` client sites are crawlable (probably intended). |
| H1 / semantics | Exactly 1 H1 on all 18 routes. `lang="en"`. Favicon via `icon.tsx` (200). |
| Indexability today | Moot while live returns 404 (§0). If Google crawls during this window, the 404s are what gets indexed. |

## 6. Sach / jhooth cross-check

| Claim (where) | Sach / Jhooth | Evidence |
|---|---|---|
| "Louis Agent" product name | **Sach** in product; URL still agentluice | §1 grep; canonical/sitemap on vercel.app slug |
| "Choose a plan → checkout" | **Aadha sach** — guest hits login first, plan preserved | `middleware.ts` matcher; `checkout/page.tsx:167` unreachable |
| "Pay ₹X, service activates immediately" | **Sach in test mode with honest notice; jhooth if read as real payment** | `checkout/page.tsx:87,163-172`; `pdf-actions.ts` test branch; notice + post-payment message both say no money charged |
| "UPI, cards, net banking" | **Sach-labelled as future** when gateway off | `payment-marks.tsx:24-25` switches copy by `razorpayConfigured()` |
| "Use a Louis Agent subdomain" / `x.louisagent.site` | **Jhooth as DNS; sach as reserved name + `/site/x` URL** | No host routing in middleware; `domain/page.tsx:74-76` admits `/site/` URL |
| "Connect your own domain" (CNAME `sites.louisagent.site`) | **Unverified / likely jhooth** — TXT verification is real code, but nothing serves the domain after verification | `pdf-actions.ts:446-485` verifies TXT only; no host→site serving path found |
| "Buy a domain, stays in your name" | **Sach-labelled** — request saved, team registers, no payment taken | `HONEST.domainBuy` (`status.ts:81-82`), `domain/page.tsx:99,110`, `pdf-actions.ts:421-432` |
| "Start building — free to try", premium paid at publish | **Sach** | `templates/[slug]/page.tsx:226-227`; `buyTemplateAction` |
| "Cancel any time, active till period end" | **Sach in code** | `cancelSubscriptionAction` (`pdf-actions.ts:259`), copy consistent plans/checkout/terms |
| "Refund in full if we cannot deliver" | **Sach as policy copy; process is manual** (contact support; admin refund action exists) | `plans/page.tsx:17`, `faq/page.tsx:12`, admin order REFUND buttons |
| "We reply within one business day" | **Unverifiable promise** — inquiry→CRM is real, SLA is operational | `contact/page.tsx:24`, `trust/page.tsx:10`, footer |
| "No invented reviews/prices/results on your website" | **Sach** — sample content labelled, demo CTAs non-clickable | `page.tsx:36`, `site-preview.tsx` demo spans, `templates/[slug]/page.tsx:223-224` |
| Prices on plans/templates | **Seed prices, admin-editable — not owner-approved final** (per project memory); site presents them as real prices with tax clarity | `admin/catalog/page.tsx:24` "update the website immediately"; tax wording driven by settings (`buyer-trust.tsx:36-64`) |
| "Password reset by email not available yet" (when email off) | **Sach**, CTA changes to support request | `forgot/page.tsx:44-91`, `HONEST.forgot` |
| Google / passkey login buttons | **Sach** — Google hidden until configured; passkey real WebAuthn flow | `easy-login.tsx:27-51`, `/api/auth/passkey/*` routes exist |
| Live site availability | **Jhooth during deploy window, sach at audit end** | 404 on every route ×2 probes, then 200s on final probe |

## 7. Performance basics

Live at audit end: homepage 152 KB HTML, TTFB-class timings 0.34–0.99 s per route from this VM, security headers + prerender cache HIT confirmed. Local prod detail:

- HTML weight (uncompressed): `/` 151 KB, `/templates` 163 KB, `/templates/salon-classic`
  106 KB, `/builder` 87 KB, `/plans` 79 KB, service pages 45–62 KB, auth ~25–27 KB.
  Homepage/templates HTML is heavy (inline RSC payload + 8 template previews); gzip/brotli
  on Vercel will cut this a lot, but first-byte HTML is the thing to watch on cheap Android.
- JS: `.next/static` 2.1 MB total; largest chunk 418 KB (121 KB gzip), next 224/163/149 KB.
  23 client components; marketing pages still ship the palette/header/auth client bundle.
  No bundle analysis was run (build was being replaced concurrently) — per-route First Load JS
  **unverified**.
- Images: 7 sample WebP, 63–89 KB each (512 KB total), served via `next/image` with lazy
  loading on marketing pages; alt="" (decorative, inside labelled cards — acceptable).
  No `priority` on hero image — LCP candidate is lazy-loaded; check hero art direction.
  Client-site preview uses raw `<img>` (`site-preview.tsx:93,724`) with eager/lazy split.
- Fonts: Fraunces + Inter via `next/font/google` (`layout.tsx:2-7`) — self-hosted, subset
  latin. Fraunces variable axes (opsz/SOFT/WONK) add weight; display=swap default.
- Headers (local, from `next.config.ts`): CSP (self + Razorpay), HSTS, nosniff, DENY frame,
  referrer, permissions, COOP/CORP — strong set. `poweredByHeader:false`. Homepage
  `Cache-Control: s-maxage=60, stale-while-revalidate=…`, prerender HIT. Static chunk
  cache headers are Vercel/Next defaults (unverified live).
- Console errors: 0 on all routes in clean run 1 (until concurrent rebuild polluted run 2).

## 8. Tests evidence (this audit)

| Check | Result |
|---|---|
| Live route probe, 28 paths ×2 (start/mid) | **0/28 OK** — all Vercel 404 during deploy |
| Live re-probe at audit end (17 paths) | **17/17 correct** — 200s, 307 auth redirects, health 200, 404 unknown |
| Local route probe, 28 paths | 17 public 200, 3 auth-redirect 307 correct, 3× 404 correct, robots/sitemap/OG/icon 200, health 503 (expected local) |
| `npm run test:smoke` vs local prod (×3) | **38 passed, 0 failed** each time |
| Playwright responsive 18 routes × 390/393/1366/1440 (run 1, HEAD build) | **42/72 pass** (laptop 36/36; iPhone 6/36, single header root cause) |
| Playwright re-run after in-flight header fix | Header overflow gone where CSS loaded; run polluted by concurrent rebuild — not a clean pass |
| CTA enumeration | 201 links + 126 buttons + 94 forms; 0 dead, 0 fake, 6 honest-disabled sites |
| Brand grep | Louis Agent ×66 user-visible; agentluice ×2 (URL fallback only) |
| SEO head audit | 18 routes; duplicate title on 6 indexable pages; og:image missing on 3; JSON-LD 0 |
| Not run | Authenticated dashboard/admin responsive + journey click-through (audit-only, no seeding); Lighthouse/Core Web Vitals (live down); per-route bundle sizes (concurrent builds) |

## 9. Priority fix list (for parent, not done here)

1. **Confirm the deploy 404 window won't repeat** (domain stayed dark ~35 min of probing); live is 200 at audit end.
2. Ship the in-flight mobile header fix; add 393/1366 to `responsive-check.mjs` and gate on it.
3. Decide guest checkout: remove `/checkout` from middleware matcher (show summary, then
   signup) or delete the dead guest branch and relabel CTAs "Create account — {plan}".
4. Domain truth: either implement host routing for `*.louisagent.site` + own domains, or
   change marketing/dashboard copy to the `/site/…` reality and remove the CNAME instruction
   until `sites.louisagent.site` exists.
5. SEO quick wins: unique title/description for how-it-works/faq/contact/trust/privacy/terms;
   canonicals on service + template-detail pages; `og:image` on plans/templates/builder;
   `Sitemap:` line in robots; JSON-LD only after prices/legal identity are final.
6. Connect real domain + set `APP_URL` so canonical/OG/sitemap stop advertising agentluice;
   fill contact/legal settings or accept form-only contact; update/delete `DELIVERY_NOTES.md`.

## Appendix A — CTA inventory per file (links / buttons / forms)

Counts from static enumeration; labels are the distinct visible texts (dynamic parts shown
as {…}). Every row classified **works** unless noted in §3 (honest-disabled / misleading /
unreachable). Demo-mode spans in `site-preview.tsx` are not links and are not counted.
| File | Links | Buttons | Forms | Distinct CTA labels (sample) |
|---|---:|---:|---:|---|
| `src/app/admin/audit/page.tsx` | 0 | 1 | 1 | Requeue |
| `src/app/admin/catalog/page.tsx` | 2 | 2 | 2 | plans page; template library; Save plan; Save template |
| `src/app/admin/clients/[id]/page.tsx` | 14 | 17 | 17 | Admin · Clients; All clients; WhatsApp; In CRM; Delivery board; Support queue; Change purpose; Reset password; Email password reset link; Save |
| `src/app/admin/clients/page.tsx` | 3 | 0 | 0 | Open profile |
| `src/app/admin/crm/bulk-leads.tsx` | 0 | 1 | 1 | Mark selected as contacted |
| `src/app/admin/crm/page.tsx` | 14 | 13 | 13 | Previous; Next; delivery board; Add lead; WhatsApp; Save; View invoice PDF; Raise invoice; Mark paid & activate; Refund & revoke |
| `src/app/admin/delivery/page.tsx` | 2 | 3 | 3 | Save & move; Add deliverable |
| `src/app/admin/page.tsx` | 9 | 0 | 0 | Open CRM; Plans &amp; templates; Delivery board; Support queue |
| `src/app/admin/settings/page.tsx` | 0 | 11 | 11 | I have saved these codes; Issue new recovery codes; Run recovery drill; Switch off two-factor; Set role; Reset 2FA; Add team member; Save as new version; Save business settings |
| `src/app/admin/support/page.tsx` | 2 | 2 | 2 | Send reply; Resolve |
| `src/app/admin/users/page.tsx` | 1 | 3 | 3 | Email reset link; Reset password |
| `src/app/builder/page.tsx` | 6 | 0 | 0 | Browse templates; All templates; Ask us first |
| `src/app/checkout/page.tsx` | 5 | 1 | 1 | Create account to continue; Log in; terms |
| `src/app/checkout/pay/razorpay-checkout.tsx` | 0 | 1 | 0 |  |
| `src/app/contact/page.tsx` | 1 | 0 | 0 |  |
| `src/app/dashboard/builder/[siteId]/builder-tools.tsx` | 0 | 3 | 1 | router.refresh() |
| `src/app/dashboard/builder/[siteId]/page.tsx` | 9 | 12 | 12 | Website builder; choose the Website plan; Domain page; Preview; Apply suggestions; Save edits; ↑ Up; ↓ Down; Save business details; View |
| `src/app/dashboard/builder/page.tsx` | 4 | 1 | 1 | View live; Open; Generate my website draft |
| `src/app/dashboard/change-password/page.tsx` | 0 | 1 | 1 | Change password |
| `src/app/dashboard/domain/page.tsx` | 1 | 7 | 5 | Check connection; Remove; Reserve name; Save domain choice; Connect domain |
| `src/app/dashboard/mobile-bottom-bar.tsx` | 3 | 3 | 0 | Your services; Overview; setOpen(true)} aria-haspopup="dialog" aria-expan |
| `src/app/dashboard/notifications/mark-read.tsx` | 0 | 1 | 0 | router.ref |
| `src/app/dashboard/notifications/page.tsx` | 1 | 0 | 0 | Open |
| `src/app/dashboard/orders/page.tsx` | 3 | 2 | 2 | Download CSV; Download PDF; Pay now; Cancel order; See plans |
| `src/app/dashboard/page.tsx` | 12 | 0 | 0 | See plans; View support; Open service; Set up domain; Open website builder; View live; All orders &amp; invoices |
| `src/app/dashboard/service/[slug]/page.tsx` | 5 | 4 | 3 | Dashboard; Renew / extend; Keep my plan; Cancel plan; Message our team; Approve; Request changes; Talk to us |
| `src/app/dashboard/support/page.tsx` | 0 | 2 | 2 | Send to our team; Send reply |
| `src/app/error.tsx` | 1 | 1 | 0 | Try again; Contact support |
| `src/app/faq/page.tsx` | 1 | 0 | 0 | Send an inquiry |
| `src/app/forgot/page.tsx` | 3 | 2 | 2 | Send reset link; Contact support; Request help regaining access; Back to log in |
| `src/app/hero-counter.tsx` | 3 | 1 | 0 |  |
| `src/app/how-it-works/page.tsx` | 1 | 0 | 0 | See plans |
| `src/app/login/mfa/page.tsx` | 0 | 1 | 1 | Verify and continue |
| `src/app/login/page.tsx` | 2 | 1 | 1 | Log in; Forgot your password?; Get started |
| `src/app/login/password-field.tsx` | 0 | 1 | 0 |  |
| `src/app/not-found.tsx` | 2 | 0 | 0 | Go home; See plans |
| `src/app/page.tsx` | 8 | 0 | 0 | See plans; Browse templates; Templates |
| `src/app/plans/plans-client.tsx` | 2 | 3 | 0 |  |
| `src/app/privacy/page.tsx` | 1 | 0 | 0 |  |
| `src/app/reset/[token]/page.tsx` | 0 | 1 | 1 | Change password |
| `src/app/service-page.tsx` | 3 | 0 | 0 | Ask us first |
| `src/app/signup/page.tsx` | 3 | 1 | 1 | Create account; terms; privacy policy; Log in |
| `src/app/site/[subdomain]/page.tsx` | 2 | 0 | 0 | Log in to Louis Agent |
| `src/app/templates/[slug]/page.tsx` | 5 | 0 | 0 | All templates; Try it with your details; See Website plan pricing; Start building — free to try |
| `src/app/templates/[slug]/preview-stage.tsx` | 0 | 1 | 0 |  |
| `src/app/templates/[slug]/sticky-cta.tsx` | 2 | 0 | 0 | Plan pricing; Try it with your details |
| `src/app/templates/expandable-preview.tsx` | 0 | 1 | 0 |  |
| `src/app/templates/full-preview.tsx` | 0 | 1 | 0 |  |
| `src/app/templates/page.tsx` | 8 | 0 | 0 | View details; Use this template; See all templates |
| `src/app/terms/page.tsx` | 1 | 0 | 0 |  |
| `src/app/trust/page.tsx` | 1 | 0 | 0 | Talk to us |
| `src/app/verify/[token]/page.tsx` | 0 | 1 | 1 | Verify email |
| `src/components/admin-bits.tsx` | 1 | 1 | 0 |  |
| `src/components/admin-controls.tsx` | 3 | 1 | 1 | Search; Clear; Previous; Next |
| `src/components/admin-nav.tsx` | 1 | 0 | 0 |  |
| `src/components/auth-buttons.tsx` | 3 | 1 | 1 | Log out; Log in; Get started |
| `src/components/buyer-trust.tsx` | 24 | 0 | 0 | Contact; Trust &amp; support; Customer support; Website Builder; Templates; Plans; WhatsApp; Social Media; Ads |
| `src/components/client-bits.tsx` | 11 | 4 | 0 | Skip to content; L Louis Agent |
| `src/components/contact-form.tsx` | 0 | 1 | 1 | Send inquiry |
| `src/components/easy-login.tsx` | 1 | 5 | 0 | }}> Continue with Google; Remove; Unlink Google |
| `src/components/mfa-bits.tsx` | 1 | 3 | 3 | Switch on two-factor; Add Louis Agent to authenticator |
| `src/components/palette.tsx` | 0 | 2 | 0 | window.dispatchEvent(new Event(PALETTE_EVENT))} |
| `src/components/site-preview.tsx` | 6 | 0 | 0 |  |
| `src/components/support-band.tsx` | 4 | 1 | 0 |  |

Totals: 201 links, 126 buttons, 94 forms, 64 files with CTAs (of 102 `.tsx` in `src/app` + `src/components`).
