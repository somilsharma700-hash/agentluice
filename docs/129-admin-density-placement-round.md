# 129 — Admin density & placement round (2026-12-20, user video intent)

## Intent decoded from the video + standing orders
User walked every admin screen on a laptop (Overview, Analytics, CRM
leads/orders, Delivery, Support, Plans & templates, Users, Audit,
Settings). Audio words were not reliably recoverable locally (doc 127);
intent from screens + repeated orders: wasted space must go, work must
start at the top, placement must follow how the eye/brain scans —
attention first, counts that lead somewhere, no tall towers of
repeated buttons, professional tool feel (Shopify admin / Linear
benchmark), whole product not one screenshot.

## Already live before this slice (not redone)
Doc 127: 1440px work area, 232px sidebar, bar chart, View-all doors.
Admin polish: thin sidebar scrollbar, compact nav, recent activity
without login spam.

## This slice — every admin screen
1. Page headers (all 11 admin screens): eyebrow + title + subtitle
   block tightened (mt-5/pb-4 → mt-2/pb-3, title mt-0.5, subtitle
   15px → 14px). Work starts ~35px higher on every screen.
2. Panels: mt-4/mt-5 + p-4/p-5 → mt-3 + p-3/p-4 across admin.
   Table rows py-2 → py-1.5; admin-shell cell padding .5rem →
   .375rem; eyebrow 12px → 11px in admin only.
3. CRM section tabs: count and label on ONE line (was stacked tower),
   min-height 44px kept for tap/accessibility, tighter grid.
   Search/export toolbar, filter chips, saved views, add-lead
   disclosure all pulled closer to the list they control.
4. Users: Disable / Reset password side by side (was a stacked
   column making every row tall); order/site/ticket counts centred
   under their headers so the eye scans one column.
5. Audit: action humanised ("support triage", not "support-triage"
   mono), actor/detail truncated with full text on hover (title) —
   no break-all towers, rows stay one line.
6. Support: search + status + priority filters in one tight zone;
   ticket header/body padding reduced; triage and reply forms
   closer to the ticket they act on.
7. Delivery: board gap/card padding reduced; empty columns no
   longer look like missing work.
8. Accessibility kept: 44px CRM tabs, aria-current on filters/tabs,
   focus-visible ring unchanged, details summaries get 36px
   minimum tap height in admin, truncated text keeps title.

## Evidence
- Base: clean clone of live main 5401cc9 (edits rebased over
  88322f6/5401cc9, no conflict, nothing reverted).
- tsc --noEmit PASS (with generated Prisma client copied in,
  removed before push).
- Live verify + smoke: recorded in the round report to the user.
- NOT TESTED: live-browser authenticated visual (stale saved
  login), real-device eye test. Score unchanged by builder:
  overall 7/10, 8 gate FAIL.
