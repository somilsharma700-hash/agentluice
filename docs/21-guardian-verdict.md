# 21 — Guardian Verdict: Louis Agent Phase 1

Date: 18 Dec 2026 (IST, night) · Role: Guardian (user rules; can block delivery).
Report only — no code fixes, no commit, no deploy by this review.

## Overall verdict

**BLOCK — do not deploy yet, and never with real customer data in current form.**
The block is narrow and closable: (1) Guardian could not independently run the
test suites (see Gate 4 — a system security notice flagged a file read in this
review and prohibited executing project content until the user confirms), so
post-fix test evidence is unverified by an independent eye; (2) live verify has
not happened for this build. Everything else checked passes or is honestly
labelled. Once exact post-fix counts are produced by an independent run and a
preview deploy is live-verified, this becomes **PASS for preview/demo only**
under the conditions in §5. Real customer data remains **No-Go** (§5).

## 1. Gate-by-gate

| Gate | Verdict | Evidence |
|---|---|---|
| 0 Understand | PASS | Docs 15/16/20 state goal + non-goals; Phase 1 = consultant → evidence-labelled, versioned Business Brief; website builder/WhatsApp/ads/payments/voice/inventory explicitly out. Locked decisions (name Louis Agent, broad segment, pure English) recorded in doc 20 and now reflected in code (below). |
| 1 Plan + risk | PASS | Docs 15 (mapping, 480 lines), 16 (benchmark, 186), 17 (references), 18 (QA), 19 (security), 20 (Devil's Advocate, 652) exist; risks named with dispositions. |
| 2 Approval budget 0/1 | PASS with condition | No per-file approval pattern in this review. Working tree is one large uncommitted batch (~50 modified/new files on `phase1-ai-platform-build`) — it must go as **one batched commit/push**, never file-by-file cards. Deploy itself is the single approval to ask for. |
| 3 Verified build / no invention | PASS (grep-verified) | See §2–§3. No banned slop, no fake stats/testimonials/prices, test-mode labels present, name fixed, Hinglish errors gone. |
| 4 Test evidence | **BLOCK (unverified post-fix)** | QA (doc 18) and Security (doc 19) independently ran pre-fix: tsc exit 0, build exit 0, smoke **6/6**, flow **48/48**, plus 20 targeted attacker checks. But builders then changed ~50 files (fixes below) and updated the flow suite; **Guardian did not re-run tsc/build/smoke/flow** — a system security notice in this session flagged a read result and barred executing project content without fresh user confirmation, overriding the task's local-execution authorisation. Claimed post-fix counts are therefore **unverified**. No evidence = no pass, per gates. |
| 5 Security / data | PASS for preview, **BLOCK for real data** | Doc 19 criticals appear fixed in code (grep/read evidence §2): no `[REDACTED-CREDENTIAL]` anywhere in src/seed/README; admin password now seed-env or generated outside repo; purpose-bound 15-min `AdminAccessGrant` (purpose never in URL, audit in same transaction per schema); dev reset link refused when `VERCEL`/`VERCEL_ENV` set; idempotency scoped per workspace. Remaining structural limits (§4) still bar real customer data. These fixes are code-read, **not live-proven** until Gate 4 re-runs (flow suite claims a direct-URL bypass regression check). |
| 6 Live verify | **PENDING — BLOCK until done** | This build has not been deployed/live-checked. "Live" must not be claimed until preview is opened, demo + admin login run, and main flow exercised on the deployed URL. |
| 7 Report + memory | PASS if parent reports honestly | This verdict + docs 15–20. Report must state: preview/test-mode, no live AI, data may reset, post-fix tests unverified until re-run, benchmark score behind (below). |
| B Benchmark scorecard | PASS (present, honest, behind) | Doc 16: direction 7.5/10 vs IdeaProof/DimeADozen/Stripe/Mercury. Doc 20: **built product 3.5/10 vs DimeADozen ~8/10** — ahead only in design intent (sufficiency gate, living versioned brief, operator transparency), behind on real AI, cited research, financials, entry friction, validation (2/10). Scorecard exists and does not flatter; that satisfies the gate. It also means: no launch/price claims yet. |

## 2. Current-state checks (Guardian grep/read, 18 Dec night)

- **Name:** "Louis Agent" ×18 in `src/`; "AgentLuice/agentluice" remains only as
  repo/Vercel slug comments (`src/lib/db.ts`, generated Prisma schema comment),
  explicitly noted as slug-not-product. PASS.
- **Published admin password:** `[REDACTED-CREDENTIAL]` — **zero hits** in `src/`,
  `prisma/seed.ts`, README, docs 15–16. (It still appears inside doc 19 as the
  historical finding — correct to keep as record; that password must be treated
  as burned and never reused anywhere.) Demo login `demo@louisagent.in /
  [REDACTED-CREDENTIAL]` is printed on the login page and README, labelled demo/test-mode.
  Acceptable for preview only; demo workspace must never hold real data.
- **Banned slop:** zero hits in `src/` for delve/leverage/seamless/
  revolutionize/game-changer/cutting-edge/supercharge/synergy/unlock your/
  elevate your/world-class/trusted by/testimonial.
- **Fake claims:** no user counts, star ratings, testimonials, or prices in
  `src/app`/`src/components`; pricing honestly "not decided / no payment"
  (QA doc 18; README). Sample brief on home is the known parity risk (doc 20
  O8: sample 49/100 vs generated 36/100) — must stay labelled sample.
- **Test-mode labels:** present on home/signup/dashboard/workspace/brief/
  export/print/recommendations/admin (grep: 18+ label sites). PASS.
- **English:** Hinglish error strings from QA-1/doc 20 (`galat hai`,
  `nahi mila`, `pehle se hai`, `uplabdh nahi`, …) — **zero hits** in `src/`
  (excluding generated). Pure-English decision now implemented in errors.
  Consultant mirroring user language is by design, not a leak.
- **Scope creep:** none. Only WhatsApp/website mention in app code is the
  explicit "Not a website or ads tool" non-goal copy. No payments/checkout/
  builder code. Additions (feedback, print, admin metrics) trace to doc 15
  rows 14–17 per doc 20.
- **README honest limits:** present — preview data may reset, no real customer
  data / no RLS, no email provider, no live AI by default, no payments/pricing,
  draft Privacy/Terms. Naming note explains slug. PASS.
- **Benchmark docs:** 15/16/20 present with sourced competitor facts, conflicts
  marked unverified, vendor claims labelled. PASS.

## 3. Devil's Advocate / checker objections — disposition check

Doc 20 "fix now" list vs current code: Verified→"Stated by you" semantics
(schema comment + README), invented confidence removed (legacy column, not
displayed), admin purpose bypass → grant model, printed admin credentials
removed, test labels added, rebrand + English done, next-test tracking
(recommendation ACCEPTED/DONE statuses), caps on all AI paths (README claim —
**unverified until Gate 4 re-run**). Still open/accepted: brief quality
36/100, no eval gate, no unit-economics scaffold, signup-before-value,
customer validation 2/10, admin freeze. None of these block a labelled
preview; all block launch claims and pricing.

## 4. Honest limits (must appear in any user-facing report)

- Test mode: no live AI connected; briefs/recommendations are structured
  templates from recorded facts, labelled as such.
- Preview data (SQLite in /tmp) may reset on redeploy/cold start; no backups.
- No real customer data: no PostgreSQL/RLS, isolation is app-layer only.
- No email provider: password reset cannot be emailed; dev link is local-only
  and refused on Vercel.
- No payments, pricing undecided; Privacy/Terms are drafts pending legal review.
- Demo account is public by design; admin password is generated/seed-env only.
- Visual/responsive QA not done (no browser in QA env, doc 18 QA-4).
- Post-fix test counts unverified by Guardian (Gate 4 block above).
- Product vs benchmark: 3.5/10 built vs DimeADozen ~8/10; validation 2/10.

## 5. Conditions

**To unblock preview deploy (all required):**
1. User confirms executing the project locally despite the security notice, OR
   an independent checker re-runs and records exact counts: `tsc --noEmit`,
   build, smoke, flow on `PORT=3100 ALLOW_DEV_RESET_LINK=1` — including the
   purpose-bypass regression, cap-on-all-paths, and rate-limit checks. Any
   fail = fix code, never weaken tests.
2. One batched commit/push (approval budget: 1), then preview deploy as the
   single user approval, effect stated plainly.
3. Live verify on the deployed URL: home, demo login, workspace flow, brief
   export, admin login with generated password, test-mode labels visible,
   dev reset link absent. Record what was checked.
4. Preview banner/labels stay; demo data only; no real customer invited to
   store anything important.

**Real customer data — No-Go until:** PostgreSQL + RLS + cross-tenant tests,
durable storage + tested backups, real email reset, live-AI caps/abuse
controls proven, legal review of Privacy/Terms, eval gate for prompt/model
changes, and customer-validation evidence (doc 14/20 kill criteria).

## Guardian sign-off

Rules guarded: approval budget, scope, fake data/claims, test-mode labels,
gates, benchmark scorecard, honest report. **Verdict: BLOCK deploy until
Gate 4 evidence + Gate 6 live verify; PASS preview-only thereafter under §5;
BLOCK real customer data.** No generic-work violation: benchmark scorecard
exists and is unflattering, which is exactly what the gate is for.
