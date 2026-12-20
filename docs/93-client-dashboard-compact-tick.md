# Client dashboard compact tick (2026-12-20)
Rule: zaroori dikhe, faltu expand peeche, paragraph ≤1 line, fake button 0, cards clickable, kata text nahi, duplicate nahi, purana naam 0.
Screens checked in code: Overview, Builder, Domain, Orders, Support, Notifications, Security, Change password, Service detail.
Fixes: Overview stats clickable (Active/Paid/Deliverables/Waiting), service card copy 1 line, domain empty 1 line, sidebar duplicate footer hata, builder/support/security/notifications heading+copy compact.
Evidence: tsc clean, dashboard-shell-test 28/28, grep href="#" dashboard 0, purana naam dashboard 0.
NOT TESTED: authenticated phone+laptop screenshot is round (parallel builds, .next takraav risk) — live par user-eye verify baki.
