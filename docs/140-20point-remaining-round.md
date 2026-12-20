# 140 — 20-point list: remaining verified + fixed (2026-12-20 night)

Base live c066110. Every edited file byte-compared with remote main
before editing; dashboard/not-found/pdf-actions/title pages were
rebased on the remote version first so parallel work (daily report
strip, demo-label removal, checker status fix) is not reverted.
One batched manifest push only.

## Fixed this round
- Doc-136 slice finally live: templates "See all N templates"
  primary in sticky bar + bottom; GEO H1 plain "Be found correctly
  on Google and in AI answers" (code override until DB tagline
  updated in admin); client dashboard unpurchased services explain
  what they do + collapsed "Price and what happens after buying"
  before the checkout door (point 11, 17).
- Checkout honesty (point 2): instant mode now says "Order total —
  no payment taken on this page today" and "no payment is taken on
  this page today and no card details are asked. Confirm to start;
  your invoice appears in your dashboard." Queued services each get
  a Remove link (point 2 queue option).
- Phone validation (point 4): contact form + server enquiry accept
  only Indian mobile 10 digits starting 6-9, optional +91/91,
  normalised to +91XXXXXXXXXX; error under the phone field
  client-side, form data preserved by react-hook-form (point 13).
- Page titles (point 16): own metadata title on dashboard,
  orders, domain, builder, support, admin overview, CRM, delivery,
  support, clients, catalog, users, audit, analytics, and 404
  ("Page not found — AgentLuice").

## Verified already fixed (evidence in code/live, not re-touched)
1. Premium template price single source: catalog/DB pricePaise;
   no hardcoded premium price outside catalog seed.
3. Domain states: Saved / Registration requested / Waiting for
   verification / Connected / Live only when ACTIVE/published.
5. Invoice one status: test orders show "Test invoice", not
   Paid+Test together; one nextInvoiceNumber series.
7. Demo/test money separated and labelled in admin/client totals;
   counts unified in earlier rounds (132/138).
12. Login state consistent; auth flicker fixed earlier (133).
14. Demo site call/WhatsApp switched off, labelled sample.
15. Plans sticky bar is lg-only bottom bar; filters wrap.
18-20. Demo contact/proof/WhatsApp central config live, public
   demo label removed per user; internal swap + Owner 2FA reminder
   stays in site-config. 2FA NOT touched per user order.

## Still remaining (honest)
- Point 6 false-success sweep: spot-checked, no full sweep proof.
- Point 8 tab-instant: CRM sections split earlier; no fresh
  click-timing proof this round.
- Point 9 draft/enquiry delete + duplicate: NOT built yet.
- Point 10 owner names distinct + last login: names distinct in
  Settings; last-login not shown (no column; sessions exist).
- Authenticated phone visual + real device: NOT TESTED.
- Real pilot proof: deferred by user. Score stays 7/10, 8 FAIL
  until independent checker + proof.
