# 78 — Independent QA retest (2026-12-19 ~13:10 IST)

Checker did not build this work. Claims re-run, not trusted.
No deploy/push/build by this check (shared dirty tree, 27 files).

## Verified PASS (evidence re-run by QA)
- Live smoke: `BASE_URL=https://agentluice.vercel.app node scripts/smoke.mjs`
  → **38 passed, 0 failed** (17 routes 200 + copy-clean, no admin creds on
  /login, /dashboard unauth redirect with next=, 404 correct, forgot dev
  param cannot inject link).
- `npx tsc --noEmit` on current dirty tree → exit 0, clean.
- Logout present in code: dashboard mobile bar, admin nav, client bits,
  auth buttons (session-aware header claim plausible in code).
- Premium salon photo is a distinct file: `salon-signature.webp` 100,082 B
  vs `salon.webp` 63,832 B.
- noindex metadata present: dashboard/admin layouts, login, login/mfa.

## Verified FAIL (live, reproduced by QA)
1. **Checkout copy contradiction is LIVE**: guest `/checkout?plan=website`
   HTML contains BOTH "our team will confirm payment details with you"
   AND "Confirm your order here and your plan activates right away."
   One truth, one line — not yet true live.
2. **Grammar live**: "Publish on a Agent Louis address" on live checkout
   (checkout deliverables rename misses the "a Louis Agent" → "an" case
   that other pages handle; root cause DB rows still say Louis Agent,
   render-time rename hack everywhere else).
3. **"Active until 19 Jan 2027"** shown before payment with no
   "after payment" qualifier live — Team C fix (92efb09) is local only,
   bundle deploy still owed.
4. **Database still temporary**: live `/api/health` →
   `{"ok":true,"db":"sqlite-preview"}`. Login/session vanishing root
   cause NOT fixed live.
5. **Stale screenshot evidence confirmed**: md5
   `all-screens/dashboard-390.png` == `all-screens/login-390.png`
   (`530cdce3…`). Doc 74 authenticated claim does not hold for that file.

## NOT TESTED (honest, not PASS)
- Authenticated dashboard/admin/builder-editor/published fresh screens —
  no creds, DB temporary; Guardian block on this stands.
- Home hydration error #418: could not reproduce/deny — Playwright
  Chromium cannot reach live site from this VM (ERR_TUNNEL_CONNECTION_FAILED);
  local :3100 server is a stale build-swap (CSS chunk 500, unstyled),
  so its console/overflow numbers are artifacts, not product evidence.
- Performance (Lighthouse/CWV) and accessibility (axe/keyboard) this round.
- Pending-payment loop + yearly renewal behaviour end-to-end (code commit
  92efb09 exists, 4 files; behaviour not exercised authenticated).

## QA verdict
**PARTIAL — 8/10 gate FAIL, Guardian BLOCK upheld.**
Teams' code claims mostly check out in tree; live truth lags local commits
(checkout copy, grammar, Active-until) and foundation (permanent DB) is
still missing. Unblock = tree freeze → bundle deploy → fresh authenticated
screenshots → checkout one-truth live verify → DB postgres health.
No user-eye score from QA; user judges.
