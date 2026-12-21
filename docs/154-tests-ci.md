# 154 — Tests & CI (fix slice B, 2026-12-21)

Local evidence only. No push, no frontend layout/CSS touched.
Environment: `~/workspace/.al-fix` working copy (no `.git` here), Node v24.22.1.

## Red suites diagnosed — stale tests, code correct/intended

Both audit-named failures were reproduced first, then fixed in the test
only. No assertion was weakened: exact counts kept.

1. `test:security` was 54/55 — `admin nav four groups + Overview label`.
   The admin redesign renamed the four groups to **Owner Workspace /
   Operations / Product & Team / System** (still exactly 4; Overview
   label + `<h1>Overview</h1>` unchanged). Test updated to the current
   titles plus an exact group-count check. Note for the arrange team:
   the comment above `SECTIONS` in `src/components/admin-nav.tsx` still
   says "Workspace / Operations / Business / Management" (doc 122) —
   stale comment, not touched here (frontend file, separate team).
2. `test:rbac` was 59/60 — `step-up: catalog plan+template` expected
   exactly 2 `assertStepUp(admin, fd, "/admin/catalog")` calls. There
   are now 3, all `catalog:edit` + step-up: plan price edit, template
   price/tier edit, and template create (`adminTemplateCreateAction`).
   More protection, not less. Test updated to exact 3.

## Two more red safe suites found while composing `test:all`

Chaining a red suite or silently excluding it would both be dishonest,
so these were diagnosed under the same rule (fix test only if code is
correct/intended):

3. `test:live-preview` was 14/16.
   - Copy now says "updates as you type" (was "updates instantly") —
     same promise, test string updated.
   - `seed preserves admin description`: default seed update branch
     still excludes `description`/`tier`/`pricePaise`; only the explicit
     `SEED_RESTORE_CATALOG=1` branch overwrites them. The old regex
     matched any branch. Test now asserts the env gate exists and the
     default branch contains none of those fields.
4. `test:table-labels` was 5/6 — shared-Table census floor was ≥8
   files, now 7 after redesign consolidation. No bypass: raw `<table>`
   remains only in marketing comparison pages (`plans-client.tsx`,
   `service-page.tsx`) and component internals; the unlabelled
   `crm-cards` sweep passes. Floor updated to ≥7 with census date.

5. `test:mfa` crashed before any check: `npx prisma db push` needs a
   network engine download (ECONNRESET offline; `@prisma/engines` not
   in the symlinked `node_modules`). Harness now mirrors
   tenant/acceptance: copy schema DDL from `prisma/preview-seed.db` /
   `dev.db` via `sqlite3`, fall back to `prisma db push`. No check
   changed. Result 44/44.

## New scripts

- `npm run typecheck` → `tsc --noEmit` (clean, exit 0).
- `npm run test:all` → typecheck + safe local suites only:
  security, rbac, logic, live-preview, table-labels,
  builder-history (`BASE_URL=` forced empty so its optional unauth-API
  checks cannot hit a server), acceptance, mfa, tenant, demo-visual,
  site-visit, security-scan.
  DB suites use throwaway `/tmp` SQLite DBs; nothing touches
  dev/production data, no server, no browser, no backup/restore.
- Newly wired green static orphans: `test:demo-visual`,
  `test:site-visit`.
- Excluded from `test:all` by design: `test:smoke`, `test:pdf-flow`,
  `test:edge`, `test:builder-timing` (need a running server and write
  test data into its DB), `test:screenshots` (browser/screenshots),
  `test:backup-restore` (backup category). Run those explicitly
  against a local server when needed.
- `test:security-scan` semantics: gitleaks/semgrep are NOT INSTALLED
  here, so it prints NOT TESTED and exits 0. Green `test:all` does
  **not** mean secret/semgrep scanning passed.
- Lint: still no lint script. There is no ESLint dependency or config
  in the repo; adding one is a new-dependency decision, not done here.

## `test:all` evidence (2026-12-21 ~07:24 IST, exit 0, ~60s)

| Suite | Result |
|---|---|
| typecheck (`tsc --noEmit`) | clean, 0 errors |
| test:security | 55 pass, 0 fail |
| test:rbac | 60/60 |
| test:logic | 13 passed, 0 failed |
| test:live-preview | 16/16 |
| test:table-labels | 6 passed, 0 failed |
| test:builder-history | 13 passed, 0 failed |
| test:acceptance | 31 passed, 0 failed |
| test:mfa | 44 passed, 0 failed |
| test:tenant | 15 passed, 0 failed |
| test:demo-visual | 13/13 |
| test:site-visit | 26 passed, 0 failed |
| test:security-scan | NOT TESTED (tools not installed) |

Total: 292 checks passed, 0 failed, plus typecheck.

## Orphan scripts (no `package.json` entry)

Audit said ~15; actual count was **34** before this slice, **32**
after wiring demo-visual + site-visit. None deleted — several are
evidence tools for visual rounds. Grouped by what they need:

**Browser/screenshot, need server + Chromium (14):**
admin-drawer-test, admin-journey-click, admin-ops-test,
admin-sendable-shots, admin-shell-test, admin-tick-fresh, auth-visual,
click-audit, orders-shot, responsive-check, site-visit-screenshots,
slice-abc-shots, sweep-round, sweep-shots.

**Server E2E, need local server + test data (5):**
a11y-check, account-e2e, builder-history-e2e, flow-test, preview-e2e.

**Backend/DB slice or break-glass tool — not verified safe-local here (4):**
backend-persona-test, backend-slice-test, easy-auth-test,
mfa-owner-recovery (owner MFA break-glass tool, never CI).

**Static guards, currently RED/stale vs redesign — not wired, not
weakened; owner review needed before wiring (5):**
dashboard-shell-test 28/33, pricing-demo-guard 16/18,
slice-abc-test 10/11, super-admin-guard 6/9, ops-guard 23/24
(counts run 2026-12-21 in this slice).

**Utility/helper/generator (4):**
backup-verify (needs a backup directory argument),
ensure-preview-seed, gen-sample-photos (writes
`src/lib/sample-photos-data.ts`), test-helpers (shared library for
server E2E suites, not a test itself).

## NOT TESTED in this slice

- Server suites (smoke/pdf-flow/edge/builder-timing), screenshots,
  backup-restore — excluded above, not run.
- gitleaks/semgrep scanning — tools not installed.
- Live site, real iPhone/Safari, authenticated visual proof.
- The 5 red static orphan guards — counts recorded, fixes belong to
  their surface owners (dashboard/pricing/super-admin/ops).
