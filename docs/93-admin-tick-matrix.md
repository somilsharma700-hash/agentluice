# Admin tick matrix — fresh spec round (2026-12-20)
Spec: docs/92. Screenshots: docs/screenshots/admin-fresh (390+1440, light; dark = light-only by user order, toggle removed) + admin-fresh-before.
Checks per screen: P paragraph, C chips, K kata, V vertical, S search/CtrlK, D duplicate, F dead button, N old name, E empty, W password collapsed, T technical, A count cards, O overflow, M menu, DK dark.
Result (local dev, seed data): overflow 0 all screens, dead href 0, CtrlK phone false / laptop true, clipped 0.
Fixed this round: Today compact queue rows + "Today's work" (Hinglish 0), CRM lead labels off + email break + message clamp + extra fields collapsed, delivery/support/audit/users/client360 compact expand-behind, StepUp confirm-password collapsed (CRM visible pw 20->1), drawer/modal scroll lock (html+body+overscroll, test PASS), menu bar solid.
NOT TESTED: live admin visual behind login, dark mode (removed), invoices list route (404 by design, invoices live in CRM orders), old-name in local test DB data only (live DB cleanup already seeded).
