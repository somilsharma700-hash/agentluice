# 116 — CRM section split + plans speed (2026-12-20)

## Problem
Doc 115: CRM page ~587KB HTML — six sections (leads/orders/delivery/
deliverables/domains/clients) all queried and rendered on one page,
PAGE=10 each. Plans ~81,935B live, 0.45–0.69s curl (3 samples).

## Change
- CRM `?tab=` split: only the active section queries rows and renders;
  nav cards show counts for all six (count queries only). Default leads;
  `os`/`ts` filters infer orders/delivery tab. Search, filters, pagers
  preserve tab. RBAC scrubbing unchanged.
- Old hash links (`/admin/crm#orders` from analytics/nav/invoices) map to
  `?tab=orders` client-side in HashScroll (tabs prop, CRM only; settings
  behaviour unchanged).
- Plans: plan query selects only rendered fields (RSC payload trim);
  revalidate=60 already present.

## Tests (local fresh build)
- tsc clean, build PASS.
- smoke 63/63, security-regression 46/46.
- edge 12/39 — local signup rate-limit ("Too many accounts created from
  this connection today") blocks the journey; pre-existing local env
  state, not this change. NOT TESTED locally for that reason.
- CRM unauthenticated ?tab=orders → 307 login with next preserved.

## NOT TESTED
- Live-browser visual, live Lighthouse, real device.
- Authenticated CRM HTML size before/after (owner login is server-action;
  measured after deploy via live markers + tab behaviour instead).
