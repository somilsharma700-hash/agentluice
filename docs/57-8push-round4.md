# 57 — 8/10 round 4 (19 Dec 2026)
Builder live-typing preview: LiveSitePreview syncs headline/about/offers,
business basics, services and every section block on each keystroke from
local state; autosave no longer router.refresh() mid-typing; preview
remounts on server change (updatedAt/template/media key) so section order
and photos never revert to a stale snapshot. Test: live-preview 10/10
(static regression; real browser type-and-see still owed via CI Playwright).
Templates: docs/56 — 8 templates deepened to 8–10 sections, per-template
sample blocks, trade-specific suggestion cards, honesty pass; seed syncs
catalogue fields, preserves admin price/tier/active AND description.
GitHub route solved: one batched push-files snapshot to main (account
somilsharma700-hash), retired routes overwritten with 404 stubs because
snapshot cannot delete; 7 binary sample WebP cannot ride the snapshot
(known gap: remote/CI 404s them, screenshot job continue-on-error;
Vercel deploy includes them). CI screenshot BASE_URL bug fixed
(step env BASE_URL=""), live-preview test added to CI.
Independent audit + Devil: overall ~7.7/10 FAIL 8 gate (builder 7.3,
templates 7.8, CI 7.2, design 7.5, admin 8, backend 8 code/6.5 prod).
Must-fix next: CI green incl. screenshots then drop continue-on-error,
browser type-and-see test, Neon login (user), real gateway.
Neon pending user Google login — not faked. Test payments ON, labelled.
Real customers/real money No-Go. Honest score ~7.7/10, below 8 gate.
