# Independent QA / security / performance audit (2026-12-20)

Baseline live `4c004e9` (health-confirmed, Postgres). Audit on clean clone
of main; local dirty tree not trusted (its security-regression fails 4
checks against stale admin files — clone passes 52/52 after this slice).

## Findings fixed in this slice
1. **Public health information disclosure + DB cost (P1).** Unauthenticated
   `GET /api/health` returned config warnings (test payments on, email not
   connected, webhook secret missing, backup unknown), job counts, and ran
   five DB queries per hit. Now public response is `{ok, version,
   latencyMs}` after one `SELECT 1`; warnings/jobs/degraded require
   `Authorization: Bearer <CRON_SECRET>` (timing-safe compare, same
   credential as `/api/jobs/run`). Verified locally: public minimal,
   authorised detail complete.
2. **Public funnel body uncapped.** `POST /api/funnel` parsed arbitrary-size
   JSON before rate limiting. Now capped at 1024 bytes pre-parse (413);
   legitimate `{"page":"home"}` still 200, 2000-byte body 413 (local).
3. **Malformed Origin 500.** Media upload and notifications-read called
   `new URL(origin)` uncaught; a malformed Origin header 500'd instead of
   403. Now fail-closed 403, matching autosave/media-[id].

Guards added: security-regression +3 (52/52 clone), ops-guard live check
now asserts public health leaks no warnings/jobs.

## Audit evidence (no fix needed / honest limits)
- Live smoke 63/63; local fresh build smoke 63/63; build PASS; tsc PASS
  (clone, generated Prisma copied); RBAC 60/60; logic 13/13.
- Security headers live: CSP (script-src 'unsafe-inline' remains — Next
  inline runtime; nonce migration is a separate slice), HSTS, nosniff,
  frame-ancestors none, COOP/CORP same-origin, Permissions-Policy locked.
- API surface: every mutating route authenticated or secret/signature
  gated; media owner-only with audited admin view; site-media only
  published+entitled snapshot photos.
- Performance (live, compressed wire): home 17.3KB TTFB ~0.31s, plans
  12.3KB, templates 15.3KB, builder 14.4KB. Uncompressed HTML 82–134KB
  (RSC payload) — Lighthouse was 100s earlier today; no regression claim
  beyond these measurements.
- NOT TESTED: npm audit (registry policy 403), gitleaks/semgrep (not
  installed), live authenticated visual, real device. Score unchanged by
  builder: overall 7/10, 8 gate FAIL, NOT COMPLETE.

Independent checker first verdict BLOCK: funnel `null` body 500'd and the
cap buffered before checking. Fixed with streaming hard cap + `body?.page`;
re-verified locally null→400, 2000-byte→413, legit→200, public health
minimal. Checker also noted: if CRON_SECRET is unset on live, health
detail is fail-closed for everyone (observability needs the secret set).
