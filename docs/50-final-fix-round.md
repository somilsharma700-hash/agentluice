# 50 — Final fix round (doc 49 §5 sharp defects, 19 Dec 2026)

All six assigned defects fixed; no scope beyond them.

1. **Customer photos end-to-end.** `SitePreview` takes `photos[]`
   (upload order: first = hero in every layout incl. bold/grid/
   collection tiles, rest = gallery). Builder preview passes owner
   URLs (`/api/media/[id]`), published site passes
   `/api/site-media/[id]`, a new public route that serves a photo
   ONLY while the site is published + owner enabled + Website plan
   active + template entitled (same gates as `/site/[subdomain]`);
   unpublish/expiry/refund 404s the photo with the site. No photos =
   existing CSS-art fallback; sample photos still demo-only.
   Upload copy now says first photo = main photo, rest = gallery.
2. **Profile purpose+audit wired.** Shared gate
   `src/lib/client-profile.ts` (`recordClientProfileView`,
   fail-closed) used by BOTH the API and the profile page. Page
   without `?purpose=` renders a picker with no client identity and
   queries no client data; with purpose it writes the
   `client-profile-view` audit row before loading the profile.
   Actions return to the purpose-stated profile.
3. **Test money excluded.** `src/lib/revenue.ts`: MRR counts only
   subscriptions whose activating order was really paid
   ("MRR (real paid plans) · N test activations excluded"); profile
   and clients-list paid totals are real-only with the excluded
   test amount labelled; timeline marks test payments.
4. **Password reset power.** Known-password reset now requires
   `team:edit` (OWNER/ADMIN only in the matrix). SUPPORT/MANAGER get
   "Email password reset link" (1-hour hashed token, never shown to
   staff; honest error when email is not connected). UI in Users +
   profile matches; SUPPORT profile gained the actions group.
5. **Sequential checkout queue.** Plans counter queues picks
   (`?queue=slug,slug`); checkout shows "Next in your checkout
   queue" + per-step total; paying step 1 (test, saved-order, or
   Razorpay verify) redirects to step 2. Queue slugs re-validated
   against active plans at every step.
6. **Sample photos compressed.** `public/samples/*.webp` resized to
   max 1600px, WebP q72: 487–832KB → 103–187KB each, 4.3MB → 940KB.

## Evidence (this round, local prod build on :3101, ALLOW_TEST_PAYMENTS=1)
- `tsc --noEmit` clean; `npm run build` passes.
- `scripts/rbac-test.ts` 39/39 (was 30; +9 checks: profile-page gate,
  password power, revenue/MRR exclusion, queue parsing, photo wiring).
- `scripts/smoke.mjs` 38/38; `scripts/security-regression.mjs` 30/30;
  `scripts/edge-test.mjs` 35/35.
- Targeted e2e (temp owner/support/client, cleaned up): 16/16 —
  hero+gallery on published site, site-media 200/404-after-unpublish,
  builder preview, queue display + step1→step2 redirect, profile
  picker/no-identity → purpose+audit row, paid-total/MRR labels,
  owner vs support reset UI, API 400/200 purpose gate.
- `scripts/pdf-flow-test.mjs` 46/56: all 10 failures cascade from
  admin login — the credentials file password does not match the
  dev.db admin hash (verified programmatically; pre-existing DB/
  creds mismatch, login code untouched this round). Client journey
  incl. publish + public site passes. Re-run flow once admin creds
  are reconciled; do not reset the real admin password from tests.

Real-customer gate unchanged (doc 47): Neon, Razorpay+KYC, email,
legal, staffing. No deploy/commit in this round.
