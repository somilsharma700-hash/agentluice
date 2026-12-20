# Video round — same admin errors checked in client dashboard (2026-12-20)

Owner video walked the admin panel (professional/reliable/usable bar).
Same error types audited in the client dashboard; parallel-safe slice —
only `src/app/dashboard/**` + its shell test touched, no admin files.

## Found and fixed
1. Money honesty: Overview "Paid this month" and Orders "Paid in total"
   counted test payments as money paid. Now excluded, with a visible
   "N test payments excluded" note (same rule as admin revenue).
   Order rows label "test payment — no money taken"; invoice status no
   longer hidden behind the word "Invoice" for test orders.
2. Duplicate doors / wasted first screen: Overview quick-actions grid
   duplicated sidebar + mobile tabs (Builder/Domain/Orders/Support) —
   removed. "Getting started" panel and sidebar setup progress hid
   themselves at 100% instead of taking space forever.
3. Raw/wrong labels: service badge "Inactive" -> "Not purchased" /
   "Cancelled" (matches Overview); "Queue status" -> "Team progress";
   support status fallback humanised; recent-order badge tone fixed for
   cancelled/refunded (was pending-amber); recent orders show date.
4. Dangerous action placement: "Cancel plan" sat beside Renew — now
   behind collapsed "Plan options" with consequence text. Orders
   "Cancel order" de-emphasised to ghost next to primary "Pay now".
5. Support: resolved tickets no longer show a reply form (new message
   instead); replies show date. Density: headers/spacing tightened,
   sidebar 280->260px for wider work area (same as admin round).

## Checked, already correct (no change)
Active/Upgrade badges, renewal value, preview-before-approve, domain
labels, deliverable labels, mobile sticky header, setup % from real
records. No admin features in client dashboard.

## NOT TESTED
Live authenticated client visual (saved login stale), real device.
Score not raised by builder: overall 7/10, 8 gate FAIL.

Guardian BLOCK points fixed before push: test invoice labelled
"Test invoice" (not Paid), WhatsApp share carries test marker,
resolved-support text direction-free, mobile drawer/header setup
hidden at 100%, duplicate cancel line removed + chevron on
"Plan options", shell test strengthened (mobile/drawer doors,
money exclusion, cancel collapse, resolved form) 33/33.
Mobile doors verified in code+test: tabs Builder/Orders/Support,
drawer sections Domain/Orders/Support. Screenshot NOT TESTED.
