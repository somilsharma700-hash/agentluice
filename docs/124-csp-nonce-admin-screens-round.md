# 124 — CSP nonce migration + Admin CRM remaining screens

Date: 2026-12-20

## CSP nonce migration
- `src/middleware.ts` now generates a per-request nonce and sets
  `Content-Security-Policy` on every response (pages, rewrites, redirects):
  `script-src 'self' 'nonce-…' https://checkout.razorpay.com`.
  Inline scripts no longer run under `'unsafe-inline'`.
- `next.config.ts` no longer sets a static CSP (a second header would
  intersect with the middleware one and break the nonce).
- `src/components/json-ld.tsx` is async and stamps the JSON-LD script
  with the `x-nonce` request header.
- `'strict-dynamic'` was tried first and locally verified to break
  statically prerendered pages (privacy/terms/… ship framework scripts
  without a nonce), so `'self'` stays. Styles still use
  `'unsafe-inline'` (Tailwind + inline style attributes).
- New security-regression checks: CSP nonce-based with no script
  unsafe-inline; JSON-LD carries the nonce.

## Admin CRM remaining screens
- Client 360 (`/admin/clients/[id]`): section jump-nav
  (Services / Orders & invoices / Websites / Support / Leads / Notes /
  Timeline) with anchored headings and scroll-margin under the sticky bar.
- Orders & billing: `/admin/invoices` now redirects explicitly to
  `/admin/crm?tab=orders#orders`.
- Delivery: summary strip — open tasks, overdue, unassigned, deliverables.
- Support: priority filter chips (All/High/Medium/Low) using the existing
  `?p=` backend filter, preserving status + search.
- Analytics: already permission-gated server-side (verified in remote);
  local copy was stale and was synced from remote, not pushed.

## Evidence (local fresh build)
- `npx tsc --noEmit` clean; `npm run build` PASS.
- Smoke 63/63 against local production server.
- Security regression 54/54.
- CSP header verified by curl: nonce present, no script unsafe-inline;
  JSON-LD nonce present in home HTML.
- Live verification after push: health version + CSP header on live URL.

## Not tested
- Live-browser authenticated visual of the changed admin screens.
- Razorpay checkout under the new CSP (gateway not connected; host kept).
