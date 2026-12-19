# 55 — 8/10 round 3 (19 Dec 2026)
Builder: click-to-edit sections in preview (mouse + keyboard Enter/Space,
focusable role=button, hero/services/offers/blocks), section reorder
up/down persisted in content.sectionOrder (ownership + template-section
validation, version snapshot, audit), preview re-renders after autosave,
autosave sequence guard, slug field ids.
Templates/a11y: docs/54 — 8/8 deeper sections, distinct sample businesses,
skip links, focus, 44px, aria, contrast maths; axe 21 public pages
(template detail 404 on stale local DB; seed now updates template
sections/suggestions/description, price/tier admin-owned).
CI: .github/workflows/ci.yml secret-free build+tsc+security/rbac/
acceptance/smoke/a11y/edge/pdf-flow + screenshots job (continue-on-error
first run). Screenshot QA local still blocked: no Playwright browser,
system Chromium refuses launch; CI runner is the path.
Independent audit: design 7.5, builder 6.5 pre-fix, templates 7.5,
admin/RBAC/MFA 8, backend/security 8, CI 7, overall ~7.4 FAIL.
Fixes after audit: keyboard edit, hero clickable, honest reorder copy,
test-payment hard expiry (ALLOW_TEST_PAYMENTS_UNTIL, default 2027-01-31),
seed template update, autosave stale-save guard + preview refresh.
Tests: tsc clean, build pass, security 41/41, rbac 57/57, acceptance
31/31, mfa 44/44, smoke 38/38, edge 35/35; pdf-flow 48/56 local
(admin password mismatch on local DB, CI fresh DB path), a11y public
pages 0 violations except stale-DB template-detail 404s.
External: Neon pending user Google login — not faked. Test payments ON.
Real customers/real money No-Go. Honest score ~7.6/10, below 8 gate.
