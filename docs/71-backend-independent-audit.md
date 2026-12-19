# 71 — Independent backend audit (assume broken) — 19 Dec 2026

Method: ran every suite on fresh throwaway DB + fresh production build
server (port 3299), attacked isolation as a second client, read auth /
orders / builder / publish / domain / admin code paths. No builder
self-score. User-eye gate applies: code score and user score separate.

## Defects found (evidence) → fix → status

| # | Defect | Evidence | Fix | Status |
|---|---|---|---|---|
| 1 | Soft-200 on auth/notFound: client opening /admin/crm, other user's builder, retired admin screens all returned HTTP 200 (Admin shell + Loading streamed before auth check). No data leaked (second-client HTML had no victim data), but status semantics, redirects and tests were broken. Root cause: root `src/app/loading.tsx` commits 200 before layout auth/notFound. | pdf-flow FAIL x4; manual second-client check 200 | Removed root loading.tsx | Verified: /admin/crm 307, /admin/workspaces 307, other builder 404 |
| 2 | Yearly per-month price showed ₹832.50 / ₹1,249.17 (paise rounded, not rupees) on plans, builder, service pages, admin catalog. | live HTML grep | `monthlyEquivalent()` in lib/catalog + plans-client mirror | Verified: ₹833/month |
| 3 | Acceptance suite red (29/31): expected "test payment" customer copy that user ordered removed; nobody noticed suite was failing. | acceptance run | Assertions now: plain payment copy + testMode backend flag true | Verified 31/31 |
| 4 | Easy-auth suite crashed: ran against stale dev.db (missing mfaRecoveryDrillAt column). Same stale-DB class made signup fail generically in screenshot QA. | Prisma P2022 | Suite now uses throwaway DB like others | Verified 16/16 |
| 5 | Edge suite crashed at test 7 (URI malformed) on stale guest-checkout expectation, hiding remaining ~29 tests. | edge run exit 1 | Guest checkout price-summary assertion (current intended behaviour) | Verified 35/35 |
| 6 | Pdf-flow suite 43/56: stale copy/domain/suggestion expectations hid real status defects (#1). | pdf-flow run | Expectations updated to current intended behaviour, isolation/status assertions kept strict | Verified 56/56 |

## Suite evidence after fixes (fresh build + fresh DB)
- TypeScript clean, production build pass
- smoke 38/38 · pdf-flow 56/56 · edge 35/35 · security 41/41
- acceptance 31/31 · backend-persona 42/42 · rbac 57/57 · mfa 44/44 · easy-auth 16/16
- Isolation: second client gets 307/404, no victim data in HTML; anon admin API 401

## Still broken / not production (not hidden)
1. **Live DB is SQLite preview** (health: sqlite-preview). Every redeploy
   rebuilds catalogue-only seed — real user accounts/sites/orders reset.
   Neon project exists, connection blocked on Vercel owner login approval.
   This alone caps the user score.
2. **Real payment not connected**: click-to-done test payment (user-ordered
   for now), testMode flag kept in backend/admin/revenue. Razorpay/KYC pending.
3. **Custom domain not serving**: DNS TXT check real, serving assisted/manual;
   subdomain is /site/<slug> path, not a real subdomain.
4. **Email not configured**: jobs park (not fake-sent); password reset /
   notifications email cannot deliver until Resend + domain.
5. Google login + passkey code present, keys unconfigured (button hidden).
6. dev.db on disk is stale-schema; local runs against it fail generically.
7. GitHub push blocked (App write 403) — fixes local only until bundle push.
8. Many stale next-server processes on dev machine (ports 3100-3211) —
   test servers must use fresh ports; results on occupied ports are lies.

## Honest score
- Code/flows score: ~6/10 (suites green after fixes, isolation holds,
  idempotency/refund/RBAC tested; integrations missing).
- **User score: 2/10.** A real Indian user who signs up, pays (test),
  builds and publishes can lose everything on the next redeploy, cannot
  pay real money, cannot get email, and their domain does not serve.
  Code tests passing does not change that. 8/10 gate FAIL, real money NO-GO
  until Neon live + Razorpay + email + domain serving.
