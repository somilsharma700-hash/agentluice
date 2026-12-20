# Round 117 — live visual 3rd route, CRM light, jobs due reason, account export/deletion

Date: 2026-12-20 IST. Baseline live d092b2d.

## Live-browser visual + Lighthouse — NOT TESTED (3rd route tried)
- Playwright Chromium (project install) with proxy-auth, proxy-noauth and
  direct: all `ERR_TUNNEL_CONNECTION_FAILED` to the live site. VM egress
  proxy gives Chromium no tunnel; curl works, visual proof does not.
- PageSpeed Insights API (Lighthouse) mobile + desktop: HTTP 429 quota.
- Snapshot-render is NOT live-browser visual and is not claimed as such.
- Unblock: parent live-browser task with updated vault login, or proxy fix.

## CRM heavy page
- Six sections rendered 20 rows each (~587KB HTML, doc 115) plus a
  200-client picker. Now 10 rows/section and 50-client picker (newest
  first); search/pagination unchanged. Expected roughly half the HTML;
  live size re-measured after deploy in the audit round.

## Jobs due reason in health
- Health now warns: "N job(s) due: retry time reached, waiting for the
  next worker/cron run (not parked, not failed)" — due, parked and dead
  are three different states and now all three explain themselves.

## Account data export + deletion (new)
- GET /api/account/export: signed-in client downloads own profile,
  orders+invoices, subscriptions, sites, domains, tickets+replies,
  deliverables, notifications as JSON. No password hash/MFA/tokens.
  401 signed out, 403 must-change-password.
- Delete my account (dashboard/security, collapsed): password + type
  DELETE; personal data erased, login destroyed, sessions/passkeys/
  resets/notifications deleted, sites unpublished, active plans
  cancelled. Orders/invoices retained anonymised (tax records) — UI
  says so before confirming. Staff cannot self-delete here.
- E2E scripts/account-e2e.mjs 9/9 (local; pre-made test user because
  local signup IP cap). Smoke 63/63, security-regression 46/46,
  tsc clean, build PASS.
