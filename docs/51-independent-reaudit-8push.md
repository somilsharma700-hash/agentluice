# 51 — Independent re-audit + 8/10 push (19 Dec 2026, night)

Two fresh independent teams (design/frontend/copy; backend/security/QA),
neither built the work. Scores: design overall ~7.7, backend 7, security
code 7 / deployed 6, RBAC 6.5, QA 6.5. Gate 8 FAIL, no inflation.

## Fixes landed after audit (this round)
- Photo publish snapshot: publishedMedia + publishedBasics snapshot at
  publish; draft upload/delete/basics edits stay private until republish;
  site-media serves snapshot ids only (legacy pre-snapshot sites fall back
  until next publish); cache 60s must-revalidate. Migration
  20261219010000_publish_snapshot (sqlite + postgres).
- Client-side photo compression (1600px JPEG) + Make main photo (sortOrder).
- Gallery captions no longer lie; block photos not repeated with <3 photos.
- Plans/checkout show ALL deliverables incl. "Not included" lines.
- aria-current removed from <summary>; draft preview copy honest.
- RBAC read gate: CRM sections, overview revenue/MRR/leads, users list
  scrubbed server-side per permission (direct URL safe).
- Admin refund refunds money at Razorpay first (failure = no state change);
  MARK_PAID now refunds:approve (Owner/Finance) only.
- Webhook refund replay dedupe by refund id; missing amount never revokes.
- Reset-link: rate-limited, no token created when email unconnected.
- Checkout queue cannot skip unpaid step (replay/pending/no-gateway paths).
- Profile paid/test totals via aggregate; stats strip group-gated.
- ALLOW_DEV_RESET_LINK removed from production/preview env (dev only, empty).
- vercel.json cron hourly -> daily (Hobby limit; was breaking deploy).

## Evidence
tsc clean; build pass; local smoke 38/38, edge 35/35, security-regression
30/30, rbac 39/39. Deploy dpl_FRLjyxosbiasQQK9cm8xjT4kvDfy READY,
alias agentluice.vercel.app; live smoke 38/38; routes 200/307 as expected.
Sample-photo compression NOT deployed (CLI arg-size limit; previous
samples kept) — deploy via git/CI to land them.
No screenshots (no headless browser in env) — visual scores ±0.5.

## Honest verdict
Estimated post-fix ~7.8/10, still below 8 gate; post-fix independent
re-audit not yet run. Remaining: MFA, template detail page, per-service
layout variety, eyebrow/system debt, retired /dashboard/w, behavioural
role-login tests, pdf-flow admin creds reconcile, screenshot QA.
External real-customer gate unchanged: Neon DATABASE_URL (user Google
login pending — env var exists but unverified, ALLOW_SQLITE_PREVIEW also
set), Razorpay+KYC (test payments ON), email, legal, staffing.
Approval cards: 0. Spend: 0.
