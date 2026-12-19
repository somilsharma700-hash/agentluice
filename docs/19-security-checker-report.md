# 19 — Independent Security Checker Report (Agent Louis Phase 1)

- **Role:** Independent security checker (not the builder). Report only — no fixes, no deploy, no commit made by this review.
- **Date:** 2026-12-18 · **Scope reviewed:** `src/lib/auth.ts`, `actions.ts`, `ai.ts`, `consultant.ts`, `admin-metrics.ts`, `db.ts`, all `src/app/admin/**` pages, dashboard workspace/print/export, feedback + language actions, `prisma/schema.prisma`, `prisma/seed.ts`, `next.config.ts`, README preview instructions.
- **Method:** Full code read + live tests on a throwaway DB (`DATABASE_URL=file:/tmp/agentluice-sec.db`, `ALLOW_DEV_RESET_LINK=1`, port 3101 — port 3100 was already occupied by another process, left untouched; test DB deleted after).
  - Existing flow test: **48 passed, 0 failed**.
  - Extra targeted attacker tests (this review): **20/20 checks behaved as recorded below** (mass-assignment, cross-user feedback, XSS payloads in brief + feedback note, admin purpose bypass, hash-leak scan of admin HTML, feedback spam, cap bypass via workspace creation, unauthenticated admin reset with dev-link flag on).
- **Benchmark:** OWASP Top 10 / ASVS Level-1 style self-assessment. **Score: 5/10 for a public preview with demo data; 2/10 for real customer data** (blockers in §4). App-layer authorisation is unusually consistent for this stage; the failures are concentrated in preview/demo credentials, the admin content-access gate, and abuse/cost controls.

## 1. Direct answers to the brief's questions

| Question | Answer |
|---|---|
| Can admin see private chat without purpose/log? | **YES — without a log.** Purpose text is required in the URL, but any admin can open `/admin/workspaces/<id>?purpose=anything` directly; no audit row is written (proven live, F-02). The on-screen badge "Access recorded in audit log" is false on that path. |
| Do feedback / admin metrics leak? | Not to clients or anonymous users (admin layout gate holds; cross-user tests passed). But **within admin**, feedback notes, support bodies, workspace titles and user emails are all readable with no purpose and no audit (F-06) — inconsistent with the stated purpose policy. Metrics themselves are aggregates only; no fact/message values are rendered (verified), though full `passwordHash` rows are loaded server-side (not rendered — verified absent from HTML, F-07). |
| IDOR incl. print/feedback/language? | **No IDOR found.** Print, export, workspace page, and every workspace action scope by `ownerId`; feedback validates workspace ownership; language updates only the caller's own row with an allowlist. Cross-user print/export/workspace = 404 (flow test), cross-user feedback rejected and not stored (proven). |
| Mass assignment in new actions? | **None.** Feedback/language (and signup) use explicit field allowlists; `role=ADMIN` injected at signup and in the language action had no effect (proven). |
| XSS in brief/feedback? | **None found.** No `dangerouslySetInnerHTML` anywhere in `src/`; React escaping held for `<script>`/`<img onerror>` payloads in brief sections (print view) and feedback notes (admin view) — proven live. |
| Secrets in code/logs? | No API keys in code, no `NEXT_PUBLIC_*`, no console logging of secrets. **But demo admin/demo passwords are hardcoded in `prisma/seed.ts` and printed in README** (F-01), and the seeded DB is committed to git and shipped in the server bundle. |

## 2. Findings (severity · evidence · fix recommendation)

### CRITICAL

**F-01 — Publicly known admin credentials on any preview deployment.**
`prisma/seed.ts:8-19` hardcodes `admin@louisagent.in` / `[REDACTED-CREDENTIAL]` (ADMIN) and a demo client; README:18-20 prints both. `prisma/preview-seed.db` is force-tracked in git (`.gitignore` exception `!prisma/preview-seed.db`), shipped via `next.config.ts` `outputFileTracingIncludes`, and copied to `/tmp` on first use (`src/lib/db.ts:12-30`). Verified live: seed admin login succeeds and reaches full admin (all users, content access, prompt config, disable users). Anyone who finds the preview URL is admin. There is no forced password change, and re-seeding does not rotate it (`upsert` update clause doesn't touch the hash).
*Fix:* Treat current preview as public/demo-only with a banner; before any real data: remove seed accounts or generate a one-time random admin password via env, force change on first login, stop committing/shipping a credentialed DB, rotate the published passwords everywhere they were ever used.

**F-02 — Admin purpose gate is cosmetic: direct URL bypass, no audit, false "recorded" badge.**
`src/app/admin/workspaces/[id]/page.tsx:11` checks only `if (!sp.purpose) redirect(...)`. The audit write lives in a different place — `adminViewWorkspaceAction` (`actions.ts:359-366`) — which a direct GET never runs. Proven live: admin opened a workspace's full message history via `?purpose=bypass-no-audit-…`; audit search for that string returned "No audit entries", while the page still displayed "Access recorded in audit log". Additional weaknesses: purpose travels in the URL (browser history, server/proxy logs, Referer), never expires, is not bound to the workspace/admin, repeat views/refreshes are unlogged, and even the action path is fail-open because `audit()` swallows errors (`db.ts:35-39`) and the redirect to content happens regardless.
*Fix:* Move the check into the detail page itself: require a recent, server-side, single-workspace access grant created by the action (or write the audit row in the page, fail-closed — if the audit write fails, do not render content). Keep purpose out of the URL. Add a regression test: direct GET with a fabricated purpose must not render content / must create an audit row.

**F-03 — `ALLOW_DEV_RESET_LINK=1` in production = unauthenticated account takeover (incl. admin).**
`actions.ts:57-70`: with the flag on (README instructs setting it for the Vercel preview), `forgotAction` returns a live reset link to anyone who submits an email — no login, no rate limit. Proven live: unauthenticated request for the admin email returned `/reset/…`, and the admin password was successfully reset by the "attacker". The flag also leaks account existence (link only for real, enabled users).
*Fix:* Never enable on any internet-reachable deployment holding accounts that matter; gate additionally on a non-production environment check that cannot be overridden by one env var; ship a real email provider before real users. Until then, preview must be treated as fully public (see F-01).

### HIGH

**F-04 — Daily AI cap is bypassable; cost/abuse controls incomplete.**
Cap check exists only in `sendMessageAction` (`actions.ts:144-151`). `createWorkspaceAction` (`actions.ts:97-114`) calls `consultReply` with no cap check and no workspace-count limit — proven live: with caps set to 1/1, three new workspaces each produced an AI reply. `generateBriefAction`/`generateRecommendationsAction` also log AI calls with no cap. Further: `capBlocked` (`ai.ts:54-61`) counts only `SUCCESS` (failed provider calls still cost money), is a check-then-act race (parallel requests all pass), and signup has no email verification/CAPTCHA, so per-user caps are Sybil-bypassable (rate limit is per-email only, `auth.ts:57-66`). Feedback (proven: 5/5 rapid submissions accepted), support tickets, workspace creation and brief versions have no rate limits at all — DB-spam and admin-queue flooding are open to any free account.
*Fix:* Enforce cap + creation limits in every AI-calling/creating action (shared helper), count failed calls toward cost caps, add per-IP + per-account throttles and email verification before paid/live AI; consider a global daily spend kill-switch.

**F-05 — SQLite preview architecture cannot hold real customer data (known limit, confirmed).**
`prisma/schema.prisma:1-5` itself states no RLS; all isolation is app-layer `where: { ownerId }` discipline — good today, but one missed `where` in any future query = cross-tenant leak with no DB backstop. Preview DB lives in `/tmp` (ephemeral, per-instance: data resets/diverges on cold start, sessions and audit log included), there is no backup, no encryption-at-rest story, and the audit log is mutable by the same app/admin it is meant to constrain. The committed `preview-seed.db` currently contains only the 2 demo users + 1 demo workspace (verified by direct read) — but the `db:preview-seed` script (`cp dev.db prisma/preview-seed.db`) makes it one careless command away from committing real users' chats and password hashes to git.
*Fix:* PostgreSQL + RLS policies + cross-tenant tests, managed backups, append-only audit export, and remove/guard the seed-copy script before onboarding any real customer. (Already the documented No-Go; this review concurs.)

### MEDIUM

**F-06 — Purpose policy applied to chat only; other private content is ungated and unlogged for admin.**
Feedback notes verbatim + user email + workspace title (`admin/feedback/page.tsx`), all support ticket bodies/replies (`admin/support/page.tsx`, also unbounded `findMany` — every ticket ever, one page), workspace titles + owner identity (`admin/workspaces/page.tsx` — a title alone can reveal the idea), user list, and the audit log itself are all viewable with no purpose and no access log. This may be operationally intended for support, but it contradicts the privacy promise implied by the purpose gate and should be a conscious, documented decision.
*Fix:* Decide per surface: purpose+log, or explicitly "operator-visible" in the privacy policy. Paginate support queue.

**F-07 — Over-broad server-side data loading (`passwordHash` in memory / row objects).**
`admin/users/page.tsx:15-19` and `admin/page.tsx:36` do `db.user.findMany` with no `select`; `userRows()` (`admin-metrics.ts:44-62`) spreads the full row (`...u`) into its result, so password hashes ride along in row objects. Verified **not** present in rendered HTML today (server components, fields picked explicitly) — but any future client-component prop or JSON serialisation of these rows would leak hashes. Same pattern: `currentUser()` returns the full user incl. hash to every caller (`auth.ts:32-41`); `overviewMetrics` loads every message's date+owner and all brief-workspace fact values into memory to compute aggregates (`admin-metrics.ts:89-94`) — correctness fine, scale/DoS poor.
*Fix:* Explicit `select` allowlists everywhere; strip `passwordHash` in `currentUser`/`userRows`; push aggregates into SQL (`groupBy`/counts) instead of loading rows.

**F-08 — Prompt-injection surface in live-AI mode (fallback mode is safe).**
Deterministic fallback: injection regex (`consultant.ts:36-38`) is narrow and easily rephrased, but impact is nil because replies are templated and fact extraction is skipped. Live mode (`ai.ts:80-97`): `isInjection` is **not** checked before the provider call; user text is wrapped in `<user_data>…</user_data>` but can contain a closing `</user_data>` plus instructions; remembered fact values (user-editable via `editFactAction`) are interpolated into every future prompt unsanitised — a stored-injection channel. Mitigating: the model gets only the caller's own workspace facts, has no tools, and output is rendered escaped, so blast radius is the user's own brief quality + token cost. Admin-editable system prompt/model (`savePromptConfigAction`, admin-only, versioned + audited — good) can point at an expensive model; caps are the only guard (see F-04).
*Fix:* Strip/escape delimiter tags in user text and facts, keep the "user text is data" instruction, validate model against an allowlist, add output length/format checks (already truncates to 2000 chars — good).

**F-09 — Auth hardening gaps (rate limit scope, enumeration, lockout DoS).**
Login/signup limits are per-email only (`auth.ts:57-66`): credential stuffing across many emails from one IP is unthrottled, and an attacker can lock a victim out for 15 min with 8 bad attempts (no IP dimension, no CAPTCHA/backoff). User enumeration: signup says "Ye email pehle se hai" (`actions.ts:28`), and login skips `bcrypt.compare` for unknown emails (timing oracle, `actions.ts:42-46`). Passwords are silently `trim()`ed by `str()` everywhere — consistent, but a password with edge spaces is not the password the user thinks they set. Reset: token handling is otherwise strong (32-byte random, SHA-256 at rest, 1-hour expiry, single-use, all sessions revoked — `actions.ts:72-88`), but old unused reset tokens stay valid after a reset, `forgotAction` has no rate limit (token spam), reset has no max password length (bcrypt 72-byte truncation; signup caps at 128), and the token sits in the URL path (logs/history).
*Fix:* Add IP-based throttling + progressive delay, dummy-hash compare for unknown users, invalidate sibling reset tokens on use, rate-limit forgot, align password length rules, stop trimming passwords.

**F-10 — Session/cookie and header gaps.**
Sessions are server-side, token hashed at rest, `httpOnly`, `SameSite=Lax`, admin 12 h / client 7 days, disabled users rejected, disable revokes sessions — all good (`auth.ts:14-41`). Gaps: `secure` flag depends on `NODE_ENV==="production"` (an http-served "production" or misconfigured env silently drops it); no `__Host-` prefix; no session list/revoke UI (only logout-current, reset, disable); role changes don't revoke sessions. Headers (`next.config.ts`): `nosniff`, `X-Frame-Options: DENY`, Referrer-Policy, Permissions-Policy present (verified live); **CSP and HSTS absent** (verified live). Next.js server-action origin checks + SameSite cover CSRF reasonably; no explicit CSRF tokens (acceptable for this stack, note only).
*Fix:* Add CSP (start report-only) + HSTS at the edge, force `secure` when served over https, consider shorter client session + revoke-all control.

### LOW

**F-11 — Global idempotency key namespace.** `Message.idempotencyKey` is globally `@unique` (schema:87) and duplicate check isn't scoped to workspace/user (`actions.ts:139-143`). Proven live: user B reusing user A's key had B's legitimate message silently dropped. Also a weak existence oracle. *Fix:* scope uniqueness to `(workspaceId, idempotencyKey)`.

**F-12 — Admin pages rely solely on layout gate.** No admin page calls `requireAdmin()` itself (0/8 pages); protection comes from `admin/layout.tsx`. That works in Next.js today, but a future route-group refactor or a page moved out of the layout silently un-gates it. Actions each call `requireAdmin()` independently — good. *Fix:* defense-in-depth call in each admin page (or a shared data-access helper).

**F-13 — Misc robustness/info notes.** `JSON.parse(ws.brief.sections)` unguarded in print/export/workspace (corrupt row → 500 for owner only); admin search `contains` passes `%`/`_` LIKE wildcards (admin-only, cosmetic); `parsePage` unbounded (huge `skip`); brief export is Markdown — user content can inject links/images into the exported file when rendered elsewhere (filename itself is fixed/safe); `audit()` fail-open (see F-02); support-ticket creation accepts a workspace the user owns only (checked — good) but tickets/feedback notes can contain anything and are shown to admin verbatim (escaped — good).

## 3. What is genuinely strong (keep)

- Ownership scoping is consistent: `ownedWorkspace()` helper + `findFirst({ id, ownerId })` on workspace/print/export; recommendation/ticket/fact mutations scoped by workspace/user; flow test cross-user checks + this review's cross-user feedback test all blocked.
- No mass assignment anywhere reviewed; role is hardcoded `CLIENT` at signup; language/feedback/target/rating allowlists; numeric admin config clamped.
- Password/session/reset token hygiene (bcrypt cost 10, hashed tokens, expiry, single-use reset, session revocation on reset/disable, short admin sessions).
- No XSS sinks; no secrets in client code or logs; AI key server-only; provider error logged truncated without the key; fallback AI honestly labelled; injection refusal in fallback; recommendations gated on sufficiency.
- Admin actions individually `requireAdmin()` + audited (config save/rollback, disable toggle, support resolve); admin cannot disable another admin.

## 4. What must block real customer data (go/no-go)

**No-Go until all of these are done:**
1. F-01: demo/seed credentials removed or rotated + forced change; no credentialed DB in git/bundle; preview clearly demo-only.
2. F-03: `ALLOW_DEV_RESET_LINK` impossible in production; real email-based reset.
3. F-02: admin content access actually purpose-bound and audit-logged fail-closed (with regression test).
4. F-05: PostgreSQL + RLS + cross-tenant tests, durable storage, backups; seed-copy script guarded/removed.
5. F-04 (before live AI spend): caps enforced on every AI path + signup abuse controls.

**Should fix before scale/public launch:** F-06 privacy-policy decision, F-07 select allowlists, F-08 prompt delimiting, F-09 IP throttling/enumeration, F-10 CSP/HSTS.

## 5. Test evidence summary

- `scripts/flow-test.mjs` against throwaway DB: **48 passed, 0 failed** (auth, IDOR 404s, memory, brief version/restore/export, print share-safety, feedback, language, reset, login rate limit, admin metrics/feedback/users/workspaces, purpose action, config save/rollback, cap block on send, support reply, audit search).
- Targeted attacker script (this review, throwaway DB, deleted after): signup `role=ADMIN` blocked · language-action `role=ADMIN` blocked · cross-user feedback rejected + not stored · brief/feedback XSS payloads escaped in print + admin · seed admin login works · **direct `?purpose=` admin chat access with zero audit rows** · no-purpose admin detail redirects · no bcrypt hashes in admin home/users HTML · feedback spam 5/5 accepted · **cap=1 bypassed via 3 workspace creations** · cross-user idempotency collision drops message · CSP/HSTS absent, other headers present · **unauthenticated admin password reset via dev-link flag**.
- `prisma/preview-seed.db` read-only inspection: 2 users (admin + demo), 1 demo workspace, 0 sessions/resets/feedback/tickets/audit rows — no real customer data in the committed seed today.
