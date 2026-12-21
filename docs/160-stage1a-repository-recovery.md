# Stage 1A — Controlled Repository Recovery (2026-12-21)

Branch `recovery/stage-1a-2026-12-21` from verified GitHub main `389d080`.
Original dirty repo untouched (360 entries preserved); verified backup outside
repo with manifest + SHA-256 (databases in separate protected archive,
`.env` excluded).

Reconciliation of 360 entries / 1004 expanded files vs GitHub main:
208 identical to main, 98 differ (local older; main ahead — not transferred),
698 only-local (678 screenshot PNGs + 5 evidence JSON preserved in backup,
3 tmp scripts not transferred, 12 docs transferred in this branch).

Changes: QA synthetic password generated per run (env override
`QA_TEST_PASSWORD`/`QA_WRONG_PASSWORD`), Node 24 standard
(`.nvmrc`, `engines`, CI setup-node), CI workflow restored with
localhost base URL (127.0.0.1 returns 404 via host routing — verified)
and `ALLOW_SQLITE_PREVIEW=1` for the throwaway CI database.

Local verification (Node v24.22.1): build PASS, typecheck PASS,
security 55/55, RBAC 60/60, logic 13/13, smoke 93/93,
account-e2e 9/9, edge 37/39 (2 cancel-flow failures, pre-existing /
state-dependent, untouched by this change). `npm ci` failed twice with
registry ECONNRESET in this environment; dependencies verified identical
to the existing install and reused — CI must prove `npm ci` on GitHub.
No push, no deploy. Gitleaks full-history scan remains a pre-push gate.

## Pre-push gate (2026-12-21)
Gitleaks v8.30.1 (official release, SHA-256 checksum verified):
full history 132 commits scanned, 1 finding — RFC 4226 Appendix D public
test vector in scripts/mfa-test.ts, confirmed false positive, no whitelist
added. Working-tree scan: 17 further hits all in gitignored `.next/`
build artifacts. No real credential found.
Edge cancel failures root-caused: two-step cancel UI moved the submit
button to "Confirm cancellation"; the test still searched for the old
"Cancel plan" form marker. Test updated; edge now 39/39.
