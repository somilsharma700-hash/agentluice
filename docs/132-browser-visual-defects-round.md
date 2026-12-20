# 132 — Browser visual defects round (2026-12-20)

Base: clean clone of live main `f99246b`. One batched push.

## Defects and fixes
1. **Overview Recent orders clipped (laptop):** the shared Table is
   `min-w-[640px]`, but the panel is half the admin column (~560px at
   1440), so Amount/Status sat behind horizontal scroll. Replaced with
   wrap-safe list rows (name/email, item, amount + status badge),
   same pattern as Recent leads. No table, no clip at phone or laptop.
2. **Sidebar active CRM wrong:** CRM renders one `?tab=` section and
   HashScroll rewrites `#orders` to `?tab=orders`, dropping the hash;
   the nav only read the hash, so Orders/Domains tabs highlighted
   "CRM · Leads". Nav now reads the `tab` param first (hash fallback);
   CRM tabs without a sidebar item (delivery/deliverables/clients)
   highlight none of the three instead of Leads.
3. **Delivery count mismatch:** nav/Overview badge counts open
   deliverables (QUEUED/IN_PROGRESS/CHANGES_REQUESTED) but the
   Delivery page summary never showed that number. Summary now shows
   "open deliverables" with the same definition, plus total labelled.
4. **Support count mismatch:** badge/Overview count OPEN+REPLIED;
   the page chip "Open" counts OPEN only. Queue renamed "Tickets to
   answer" (note: open + replied, not resolved), nav aria-label
   updated, Support header states the same need-attention count.
5. **Attention duplicated:** "{n} need attention" appeared in the
   header and again in Today's work. Now once, with honest
   "all queues clear" at zero.
6. **Connections mismatch:** Overview counted 5 integrations,
   Settings 6 (incl. checkout-without-payment). Same 6-item list
   both places; Overview copy "connections on".
7. **Loading labels:** root `admin/loading.tsx` said "Loading admin
   overview" on every admin screen. Root is now "Loading admin";
   analytics/feedback/workspaces/config got leaf loading screens
   naming themselves.

## Tests (local fresh build, clone)
- tsc clean, build PASS
- smoke 63/63, security-regression 55/55

## NOT TESTED
- Authenticated live-browser visual re-check after this push
  (parent browser task owns that proof).
- Score unchanged by builder: overall 7/10, 8 gate FAIL.
