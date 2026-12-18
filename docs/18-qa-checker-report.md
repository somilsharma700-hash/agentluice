# 18 — Independent QA Checker Report (Agent Louis / AgentLuice Phase 1)

Date: 18 Dec 2026 (IST, evening) · Checker: independent QA subagent (did not build this code, made no code fixes, no commit, no deploy)
Scope executed locally only: typecheck, production build, seed, local server `PORT=3100 ALLOW_DEV_RESET_LINK=1`, smoke + flow suites, independent HTTP/cookie journey, grep checks, screenshot availability check.

## Verdict

**PASS with 1 medium + 2 low findings. No blocker/high bug found in the tested journeys.**
Benchmark scorecard (per workspace quality gates): benchmark = builder flow suite + a real user journey done independently over HTTP. Result vs benchmark: **equal on function (all journeys pass), behind on language consistency** (see QA-1). Score: **8/10**. Next step to close gap: translate server-action error messages to English (or follow the user's saved reply-language), then re-run flow (one flow assertion expects a Hinglish rate-limit string and would need updating by the builder).

## Evidence — exact counts

| Check | Command | Result |
|---|---|---|
| Typecheck | `npx tsc --noEmit` | exit 0, no errors |
| Build | `npm run build` | exit 0; Next.js 16.5.3, compiled 6.3s, TS 4.4s, 16/16 static pages, 19 routes listed |
| Seed | `npm run db:seed` | exit 0; admin + demo + demo workspace seeded |
| Smoke | `BASE_URL=http://localhost:3100 npm run test:smoke` | **6 passed, 0 failed** |
| Flow | `BASE_URL=http://localhost:3100 npm run test:flow` | **48 passed, 0 failed** |

Flow coverage confirmed by output: home honesty, `/pricing` 404, unauth redirect, signup, workspace create, consultant next-question, memory VERIFIED + persistence, 100% sufficiency, idempotent duplicate send, prompt-injection refusal, brief v1→edit v2→restore v3, markdown export, recommendations + accept, support ticket, feedback + thanks, print view share-safe, cross-user 404 (workspace/export/print), client blocked from admin, language preference, recommendation gate, password reset (dev-labelled link), login rate limit, admin login/usage/metrics/health, admin feedback list, admin users/workspaces/audit search, purpose-based content access, prompt config save + daily cap + rollback, admin support reply visible to user, audit log entries.

## Independent journey (own HTTP script, not the builder's suite)

Fresh user created during QA (unique `@test.in` address, timestamped):

- `GET /` → 200, contains "AgentLuice" and honest "Pricing has not been decided" copy.
- Signup → 303 `/dashboard`; dashboard rendered with 3 server actions.
- Create workspace "QA bakery" → 303 `/dashboard/w/<id>`; workspace page shows consultant customer question ("pehla customer…").
- Consultant message sent → 303 back to workspace; answer persisted ("families" visible on reload).
- Brief generate → 303 `#brief`; "Business Brief" visible. Export → 200 markdown starting `# QA bakery — Business Brief v1`, `## Idea`, `[VERIFIED]` label present. Print → 200, brief present.
- Feedback submit → 303 `?feedback=1#feedback`; admin feedback page lists the exact QA note.
- Support: first attempt returned 400 — **QA script error** (used a wrong server-action index for a workspace with fewer forms), not an app bug. Retest with the correct (second-last) action on a fresh workspace → 303 `?ticket=1#support`, ticket visible to user. Flow suite support checks also pass.
- Admin login (seeded admin) → 303 `/admin`. All admin pages 200: `/admin`, `/admin/users`, `/admin/workspaces`, `/admin/support`, `/admin/feedback`, `/admin/audit`, `/admin/config`.
- Admin search: users search finds the QA email; workspaces search finds "QA bakery"; audit search `q=feedback-submit` filters correctly.
- Anonymous workspace access → 307 `/login`. `/pricing` and unknown route → 404.
- Public pages timing/size spot check: `/` 200 66KB, `/login` 200, `/signup` 200, `/privacy` 200, `/terms` 200, `/forgot` 200 (all <0.1s locally).
- Security headers on `/`: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`. Session cookie: `HttpOnly; SameSite=lax; Secure; Max-Age=604800` (value not recorded).
- HTML basics: `<html lang="en">`, viewport meta, title + description present, no `<img>` tags (no missing-alt risk), form labels present (`htmlFor` in workspace/login/signup).

## Grep checks

- **Banned slop words in UI** (`delve, leverage, seamless, revolutionize, game-changer, cutting-edge, supercharge, synergy, unlock/elevate your, world-class, disrupt…`) in `src/app` + `src/components`: **NONE**.
- **Fake stats / prices / testimonials**: no testimonials, no "trusted by", no user-count/growth/satisfaction claims, no star ratings. Only `₹0` mentions are in admin, explicitly labelled: "No live AI is connected — the labelled fallback is running, so estimated AI cost is ₹0" — honest, not a fake price. Pricing copy is honest: "Phase 1 takes no payment. Pricing has not been decided yet…" (home) and same in Terms.
- **TODO/FIXME/lorem/dummy/fake-data** in app/components/lib: NONE. `console.log` in app/lib/components: NONE.

## Findings

### QA-1 — Medium — Hinglish error messages leak into the English UI (outside consultant text)
The UI is English, and consultant Hinglish is intentional (language preference exists), but server-action **error/notice messages are hard-coded Hinglish regardless of user language**:
- `src/lib/actions.ts` lines 24, 26, 28, 41, 45, 80, 93, 149, 255, 362 (signup validation, rate limits, wrong login, reset, workspace-not-found, AI cap, recommendation gate, admin purpose).
- `src/app/dashboard/w/[id]/export/route.ts:9` — 404 body "Brief nahi mila".
- `src/lib/ai.ts:96` — fallback label "(AI service abhi uplabdh nahi hai — ye labelled fallback jawab hai.)".
Evidence: wrong-password login over HTTP returned `Location: /login?error=Email ya password galat hai.` An English-only user hitting any error gets Hinglish. Fix direction (builder): English messages, or respect saved reply-language. Note flow test asserts the Hinglish rate-limit string, so update that assertion with the fix.

### QA-2 — Low — `Secure` session cookie vs plain-http local testing
Cookie is `Secure`, so non-browser clients (e.g. Python `cookiejar`) won't send it over `http://localhost` — my first journey script failed at dashboard (307) until I used a manual cookie jar like the flow suite. Browsers treat localhost as a secure context, and production is HTTPS, so real users are unaffected. Keep `Secure`; just note it for local API testing.

### QA-3 — Low — `X-Powered-By: Next.js` header exposed
Minor fingerprinting; consider `poweredByHeader: false`. Other security headers are present (see evidence).

### QA-4 — Info — Screenshots blocked
No headless browser available in this environment (no chromium/firefox binary, no Playwright/Puppeteer in `node_modules/.bin`, no Python playwright, no `~/.cache/ms-playwright`). Visual/layout QA (mobile overflow, contrast, print rendering) was **not** done — needs a browser pass before calling UI fully verified.

### QA-5 — Info — Working tree was already dirty before QA
`git status` shows many modified files (builders' uncommitted work). QA made no code changes; only this report was added, plus local DB rows from seed/test users and the `.next` build output. No commit/deploy/external send was performed. Local QA server on port 3100 was stopped after testing.

## Not verified (honest gaps)
- Visual rendering / responsive layout / accessibility beyond label presence (no browser — QA-4).
- Live AI provider path (fallback is what runs locally; admin labels it as such).
- Production deployment behaviour (out of scope; no deploy done).
- Load/concurrency, email delivery for reset (dev-labelled link only, by design in this run).
