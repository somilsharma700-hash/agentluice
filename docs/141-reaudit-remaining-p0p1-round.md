# 141 — Re-audit remaining P0/P1: draft/enquiry, last login, cancel, integrations (2026-12-21 night)

Base live 46091bb. Four disjoint lanes implemented in copies, merged
into one tree, one batched manifest push. Every edited file
byte-compared with remote main before push.

## Fixed this round
- Draft delete + duplicate (point 9 / builder P1): builder list
  Duplicate (own only, new DRAFT, subdomain null, photos copied,
  idem guard) and Delete draft (ConfirmButton name+consequence,
  published BLOCKED with "Unpublish to delete", transaction rollback
  if published in another tab, audit log).
- Enquiry delete: admin CRM lead delete, `leads:delete` permission
  (OWNER/ADMIN) server-side + button gated, confirm name+business,
  audit log. CRM notice render fixed (was invisible).
- Last login (point 10): admin Users column + Settings team list,
  derived from latest non-MFA Session, IST, honest "No login
  recorded" + footnote (sign-out clears session). No schema change.
- Cancel in billing (P0-7): dashboard Orders & invoices "Your plans"
  per active subscription with Cancel (name+effective date+refund
  policy line) and Resume; test-mode labelled. Service-page cancel
  already existed, verified.
- Integrations honesty (P0-2): dashboard service page "How this
  service is delivered" panel — WhatsApp/Website rows show Connected /
  Not connected yet from real env checks with manual-team wording;
  Social/Ads/GEO "Done by our team", no automatic claim. Public
  service pages carry the same honest line; WhatsApp proof caption
  conditional. Registrar stub never claims automatic registration.
- Public P1: /site/demo noindex (+ site not-found noindex; published
  client sites stay indexable — deviation from report's blanket
  /site/* noindex, reason: client SEO is the product), contact
  self-link CTA now "See plans & prices", "starting price" wording
  removed everywhere (fixed monthly price; numbers untouched), demo
  dead pills aria-disabled + gallery aria-labels, templates sticky
  filter one scrollable row on mobile (~130px with header by
  calculation, 44px tap targets kept; ≤120px target NOT met).

## Not done / honest remaining
- ₹0 test-order activation wording, demo-data toggle, reports depth,
  forgot-password email: earlier rounds / owner-deferred, unchanged.
- Placeholder contact: user order keeps demo values, no label.
- Authenticated phone/laptop visual of new controls, real
  duplicate/delete/cancel click-flow, connected-state render:
  NOT TESTED until live browser recheck.
- Score unchanged by builder: overall 7/10, 8 gate FAIL until
  independent checker + proof.
