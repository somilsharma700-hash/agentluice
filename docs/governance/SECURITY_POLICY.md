# AgentLuice — Security Policy

Status: **Binding for Phase 1 development. No production launch until every "Launch gate" item in §12 passes with evidence.**
Owners: Security Engineer (policy), Software Architect (design), Database Engineer (RLS/migrations/backups), QA Engineer (evidence), Independent Code Reviewer (sign-off).
Governing documents: `docs/11-engineering-operating-instructions.md`, `docs/12-ai-platform-implementation-plan.md`.

Plain-language summary: a customer's ideas, conversations and briefs are their private business property. The system must be built so that even a coding mistake in one screen cannot show one customer's data to another, an admin cannot quietly read private conversations, and no secret key ever reaches the browser. Security is checked with tests and evidence, never with claims.

---

## 1. Scope and current-state honesty

Phase 1 scope (doc 11): public entry website, authentication/user management, client dashboard, multiple idea workspaces, AI consultant/conversation, context/memory, structured editable/versioned business briefs, AI recommendations, admin dashboard, AI usage/cost monitoring, prompt/model configuration, human support escalation, audit logs, security/testing. Website builder, marketing automation, advanced research automation and payments are **out of scope** and must not be reachable in the Phase 1 product.

Verified current state of this repository (inspected 18 Dec 2026, branch `phase1-ai-platform-plan`):

- Stack: Next.js 16.5.3 App Router + TypeScript, Prisma 7.10.1, SQLite locally via better-sqlite3 adapter, bcryptjs, Zod. No AI provider integration exists yet.
- Schema (`prisma/schema.prisma`) still models the previous product (Plan/Order/Subscription/Invoice/Template/Domain/BuilderProject/DeliveryTask/Inquiry). There are **no** Workspace, Conversation, Message, Memory, Brief, BriefVersion, Recommendation, SupportTicket, AiUsage, PromptConfig or PasswordReset models yet. Phase 1 schema is new work, not a rename.
- Auth (`src/lib/auth.ts`): opaque random session token, SHA-256 hash stored server-side, httpOnly cookie, `sameSite=lax`, `secure` in production, 30-day expiry, role check `CLIENT|ADMIN` as a plain string. Good foundation; gaps in §4.
- `AuditLog` exists but is weak: `actor` is a free-text string, no actor ID/role, no target, no purpose, no IP/request ID, no before/after. It does not yet meet §7.
- Database setup uses `prisma db push` (see `package.json` scripts). There is **no migrations history**. `db push` is forbidden beyond throwaway local experiments (§9).
- A local `.env` file and `dev.db` exist in the working tree directory. They must never be committed, pushed, zipped into deliverables, or copied to production (§6).
- Demo/seed accounts exist from the previous build. They are labelled demo data, must never exist in production, and production must refuse to boot with seed/demo credentials enabled (§4.6).

Nothing in this policy may be reported as "done" based on this document existing. Each control needs a test or inspection record (§12).

## 2. Threat model

Assets, in priority order:

1. Customer private content: idea workspaces, conversations, memory/context facts, briefs and versions, recommendations, support messages.
2. Identity: passwords (hashes), session tokens, password-reset tokens, email addresses.
3. AI assets: system prompts (all versions), model configuration, provider API keys, usage/cost records.
4. Admin capability: user management, prompt/model changes, support access, configuration.
5. Availability and cost: AI spend, database, hosting.

Threat actors and the failures we design against:

| # | Threat | Example | Primary controls |
|---|---|---|---|
| T1 | Curious/malicious customer (IDOR) | Customer A guesses/changes an ID in URL or API and reads Customer B's workspace, chat or brief | App-level owner scoping on every query + Postgres RLS (§5); 404 on foreign IDs; IDOR test suite |
| T2 | Context mixing inside one account | Idea 1's memory/brief leaks into Idea 2's consultation | Every content row carries `workspaceId` **and** `ownerId`; AI context assembled only from the current workspace (§5.4) |
| T3 | Privilege escalation | Customer calls admin API/actions directly, or sets `role` in a request body | Server-side role check on every admin operation; role never accepted from client input; allow-listed input schemas |
| T4 | Admin misuse / over-broad admin | Admin browses private conversations without reason | Purpose-based, role-based, time-boxed, logged access; default admin views show metadata, not content (§7) |
| T5 | Credential attacks | Password guessing, credential stuffing, session theft, weak reset flow | Bcrypt, rate limits + lockout, hashed opaque sessions, short admin sessions, single-use expiring reset tokens (§4) |
| T6 | Prompt injection | Customer (or pasted third-party text) instructs AI to reveal system prompt, other customers' data, or ignore rules | Context isolation (AI only ever receives current workspace data), instruction hierarchy, output handling, no secrets/tools in prompt (§8) |
| T7 | Secret exposure | AI/database keys in frontend bundle, git history, logs, error pages | Server-only secrets, env management, secret scanning, log redaction (§6, §10) |
| T8 | Malicious upload | Executable/script disguised as document/image; stored XSS via file or brief content | Upload allow-list, size/type verification, private storage, content rendering as text/structured data, never raw HTML (§6.3) |
| T9 | Abuse / cost exhaustion | Bots, free-account farming, duplicate/parallel AI requests, retry storms | Rate limits, per-user/workspace AI quotas, idempotency keys, bounded retries, cost alerts |
| T10 | Data loss / bad deploy | Migration destroys data, backup exists but restore never tested | Migration discipline, backups + restore drills, rollback plan (§9) |
| T11 | Supply chain / dependency | Compromised or abandoned package, version traps | Pinned versions, lockfile, dependency review, no unreviewed major upgrades |
| T12 | Insider / coding-agent error | Agent changes production DB, merges untested code, edits same files in parallel | Feature branches, review, approval gates, evidence-based completion (doc 11); agents get no production credentials |

Out of scope for Phase 1 (recorded, not ignored): payments/PCI (no payment system in Phase 1), public generated websites, marketing automation data. If scope changes, this policy and the threat model must be revised **before** coding (change control).

## 3. Architecture security rules

1. **Server is the only security boundary.** Frontend hiding, disabled buttons and client-side route guards are UX, never authorization. Every server action/API route independently authenticates, authorizes, validates input (Zod allow-list schemas), and scopes data.
2. **Deny by default.** New routes/actions are private until explicitly classified public. Public surface is only: entry website pages, sign-up, sign-in, password-reset request/confirm, and health check. Everything else requires a session.
3. **Three permission planes, never merged:**
   - `CUSTOMER`: only own account and own workspaces.
   - `ADMIN`: named sub-roles (§7.1), never a single all-powerful flag in new code.
   - `SYSTEM`: background jobs/AI pipeline identity; cannot log in interactively; least-privilege DB role.
4. **Chat ≠ brief ≠ memory.** Conversation messages, memory/context facts, briefs, brief versions and recommendations are separate models with separate retention and access rules. A brief is structured data (fixed sections), never raw HTML, never a chat transcript copy.
5. **AI provider behind an adapter.** No provider SDK calls scattered in UI/actions; one server-side adapter interface, provider/model/prompt version from configuration, every call logged (§8). Provider swap must not require schema or UI changes.
6. **No fake functionality.** Fallback/demo behaviour is labelled in UI and logs; demo data is labelled and excluded from production; a button that does not work must not ship.
7. **IDs are not authorization.** Unguessable IDs (cuid/uuid) reduce enumeration but every access still checks ownership/role. Foreign or non-existent IDs return the same 404 response (no existence oracle).

## 4. Authentication and sessions

### 4.1 Passwords
- Bcrypt (current) with cost ≥ 12 for new hashes; rehash on login if parameters increase. Argon2id is an acceptable approved alternative; changing algorithm requires a documented decision.
- Minimum 10 characters, allow long passphrases and paste; check against a breached-password list if a provider is adopted; never impose composition rules that encourage reuse.
- Passwords are never logged, emailed, shown to admin, or stored reversibly. Admin can trigger reset, never view/set a customer's password.

### 4.2 Sessions
- Opaque random token (≥256-bit), only its hash stored (current design — keep). Cookie: `httpOnly`, `secure` (production), `sameSite=lax` (use `strict` for admin surface if UX allows), host-only (no broad domain attribute), path `/`.
- Lifetimes: customer session ≤ 14 days absolute with idle timeout ≤ 7 days; **admin session ≤ 12 hours absolute, ≤ 2 hours idle**. The current flat 30-day session does not meet this and must be changed before launch.
- Session records store: userId, tokenHash, createdAt, lastSeenAt, expiresAt, revokedAt, coarse device label, IP hash (not raw IP long-term; see privacy policy).
- Users can list and revoke their sessions; password change/reset revokes all other sessions; admin disable revokes all sessions immediately.
- Rotate session token on login, password change, and privilege change (role grant).

### 4.3 Login protection
- Rate limit by account + IP (e.g. 5 failed attempts / 15 min → progressive delay/lockout), generic error messages ("email or password incorrect"), no account-existence disclosure on login, sign-up or reset.
- Sign-up: email verification before AI usage is enabled (prevents free-account abuse and typo'd ownership). Disposable-email handling is a product decision; record it, do not silently block.
- CAPTCHA/bot challenge only after risk signals (repeated failures, velocity), not as default friction.

### 4.4 Password reset
- Single-use, hashed, expiring (≤ 60 minutes) reset tokens; requesting a new one invalidates previous ones; response is identical whether the email exists or not.
- Reset completion revokes all sessions, notifies the account email, and is audit-logged.
- No security questions. No reset by admin sharing a temporary password over chat/email.

### 4.5 Admin authentication
- Admin accounts are created only by an existing owner-admin through an audited flow; **admin self-registration is impossible** (no request field, route or seed path may create one in production).
- MFA (TOTP or passkey) is required for admin before production launch. If MFA cannot ship in Phase 1, launch is No-Go for real customer data unless the owner accepts the risk in writing in the decision log with a dated remediation plan.
- Admin sign-in is rate-limited more strictly and alerted on new device/IP.

### 4.6 Seed/demo safety
- Seed scripts refuse to run when `NODE_ENV=production` or when a production database URL is detected.
- Production boot check fails if known demo accounts exist or default secrets are unchanged.

## 5. Authorization and Row Level Security (RLS)

This is the most important section. Owner requirement: *"Database ki har customer-owned table par proper Row Level Security (RLS) ho."* Below is what that honestly means with Prisma + Postgres, and what SQLite can and cannot do.

### 5.1 The honest technical picture

- **Prisma does not enforce RLS.** Prisma is an ORM/query builder; it sends SQL as whichever database role the connection uses. Writing `where: { ownerId }` in Prisma is *application-level scoping* — necessary, but it is not RLS and one forgotten `where` clause leaks data.
- **Postgres RLS is real defence-in-depth**: policies on each customer-owned table make the database itself refuse rows that do not belong to the current user, even if application code forgets a filter.
- **SQLite has no RLS, no database users/roles, no per-connection identity.** The current local SQLite setup therefore **cannot** satisfy the owner's RLS requirement. It is acceptable only for local development with synthetic/demo data. **Real customer data must never be stored in the SQLite deployment.** Production (and any shared staging with real data) requires PostgreSQL with RLS enabled and tested. This is a launch gate, not a preference.
- RLS also does not replace application authorization: business rules (archived workspace, support state, admin purpose) live in the app; RLS guarantees tenant isolation underneath.

### 5.2 Required design (PostgreSQL)

Database roles (separate credentials, separate connection strings):

| Role | Used by | Privileges |
|---|---|---|
| `agentluice_migrator` | Migrations only (CI/deploy step) | DDL owner of tables/policies; never used by the running app |
| `agentluice_app` | Customer-facing app requests | `SELECT/INSERT/UPDATE/DELETE` on app tables, **`NOBYPASSRLS`**, subject to RLS |
| `agentluice_admin` | Admin operations service path | Broader read for operations, still `NOBYPASSRLS` except explicitly policied admin access (§7); every use audit-logged in app |
| `agentluice_system` | Background jobs, AI pipeline, usage aggregation | Narrow grants per job; no interactive login |

Rules:

1. Every customer-owned table has `ownerId` (and `workspaceId` where applicable) as `NOT NULL` foreign keys. Denormalising `ownerId` onto child tables (messages, memory facts, brief versions, recommendations, usage) is required so policies stay simple and indexable; consistency enforced by composite foreign keys or triggers where feasible, and by tests.
2. `ALTER TABLE ... ENABLE ROW LEVEL SECURITY; ALTER TABLE ... FORCE ROW LEVEL SECURITY;` on every customer-owned table. `FORCE` matters so the table owner is not silently exempt.
3. Policies compare against a per-transaction setting, e.g.
   `USING (owner_id = current_setting('app.current_user_id', true))` and matching `WITH CHECK` for writes. Missing/empty setting = no rows (fail closed), never all rows.
4. The app sets identity inside the same transaction as the queries:
   `SELECT set_config('app.current_user_id', $1, true)` (transaction-local). With Prisma this means customer data access goes through a small data-access helper that opens `$transaction`, sets config, then runs queries. **Connection pooling caveat:** transaction-local settings are safe only if the whole unit runs in one transaction on one connection; session-level settings with a pooler (PgBouncer transaction mode / Neon pooled endpoint) can leak identity between requests and are forbidden. This must be proven by a concurrency test (§12), not assumed.
5. Raw SQL (`$queryRaw`) is allowed only in reviewed data-access modules, always parameterised, and still runs under the same RLS role. String-interpolated SQL is forbidden.
6. Admin content access does not use a magic bypass flag in customer policies. It uses the admin role + purpose check in app + audit log (§7). If a policy grants admin read, it must require a second setting (e.g. `app.admin_purpose`) that only the admin service path sets, and tests must prove the customer path cannot set it to gain access.
7. Migrations that add a customer-owned table must add its RLS policies in the same migration. A migration review checklist item: "new table → owner column, indexes, RLS enable/force, policies, IDOR test".

### 5.3 Application-level scoping (still mandatory)

- All customer data access goes through repository/data-access functions whose signatures **require** `ownerId` (and `workspaceId` where relevant). Direct Prisma calls from pages/actions for customer-owned models are forbidden by review rule (and lint rule if feasible).
- Updates/deletes use compound conditions (`id + ownerId [+ workspaceId]`) and check affected-row count; zero rows = 404, not success.
- Role/ownership fields (`role`, `ownerId`, `userId`, `isAdmin`, plan/usage counters) are never taken from request bodies; Zod schemas allow-list editable fields only (mass-assignment protection).
- List endpoints are always owner-scoped and paginated with server-side caps; search never searches across tenants.

### 5.4 Workspace/context isolation

- A workspace belongs to exactly one customer. Conversations, memory, briefs, versions, recommendations, usage and support tickets belong to exactly one workspace (support may also reference account).
- AI context assembly reads **only** the current workspace's memory + selected conversation summary + current brief. Cross-workspace or cross-customer context is a critical defect. Retrieval/search features, if added later, must filter by `ownerId + workspaceId` in the query and under RLS, and need a new security review.
- Support escalation sends an explicit, user-visible context snapshot; it does not grant standing access to the workspace.

### 5.5 What Phase 1 must implement and test

Implement: Postgres for any non-local environment; roles above; RLS on all customer-owned tables; transaction-local identity helper; repository scoping; admin purpose path.
Test (evidence required): direct-database tests connecting as `agentluice_app` with user A's identity proving user B's rows are invisible/unwritable even with deliberately unfiltered SQL; API IDOR suite; pooler concurrency test; migration test proving a new table without policies fails the checklist/CI check if automated.

If Postgres/RLS is not ready, the honest status is: **local demo only, No-Go for real customers.** App-level scoping alone must not be marketed or reported as "RLS done".

## 6. Secrets, configuration and uploads

### 6.1 Secrets
- AI provider keys, database URLs, session/email secrets live only in server environment/secret manager. Never in frontend code, `NEXT_PUBLIC_*` variables, git, docs, screenshots, logs or error messages.
- `.env` is gitignored and never committed; `.env.example` contains names and dummy values only. Secret scanning runs in CI and before push; a leaked secret is rotated immediately (deleting the commit is not remediation).
- Separate secrets per environment (local/staging/production) and per DB role (§5.2). Least privilege: the app role cannot run DDL; the migrator credential is absent from the running app.
- Key rotation procedure documented; AI key rotation must not require code change (adapter config).

### 6.2 Configuration
- Prompt/model configuration is data with versions (§8), changed via admin with audit and rollback — not code edits or env tweaks by hand in production.
- Feature flags/config changes are audited; production config changes require approval per doc 11.

### 6.3 File uploads (only if Phase 1 approves them)
Uploads are **not** in doc 11 Phase 1 scope. If added by approved change request, minimum controls: allow-list types (e.g. PDF/PNG/JPEG) verified by content sniffing not extension; size cap; random storage names; private bucket with signed, expiring, owner-checked download URLs; malware scanning before AI processing; files never executed or served as HTML from the app origin; extracted text treated as untrusted prompt-injection surface (§8). Until then, upload endpoints must not exist.

## 7. Admin access: purpose-based, role-based, logged

### 7.1 Admin sub-roles
Replace the single `ADMIN` flag for new work with least-privilege roles, e.g. `ADMIN_SUPPORT` (support queue, account status), `ADMIN_OPS` (usage/cost, health, config read), `ADMIN_OWNER` (roles, prompt/model publish, destructive actions). A person/agent gets the minimum role for the task. Role grants/revokes are owner-approved and audited.

### 7.2 Purpose-based content access
- Default admin screens show **metadata** (counts, status, timestamps, usage, errors), not conversation/brief content.
- Opening a customer's conversation/brief/memory requires: a linked reason (support ticket ID, abuse report, customer consent, incident ID), a purpose selection, and creates an audit entry **before** content is returned. Access is time-boxed to the task/session; bulk export of customer content by admin is disabled in Phase 1.
- Support replies and status changes are visible to the customer. Silent edits to customer briefs/memory by admin are forbidden; corrections happen through the customer or a visible support action.
- Break-glass access (incident) requires owner approval, is time-boxed, and is reviewed after the incident.

### 7.3 Audit log requirements
Append-only (no update/delete via app roles). Each entry: timestamp, actor ID + role, action, target type/ID, owner/workspace affected, purpose/ticket where applicable, result (allowed/denied), request ID, IP hash, and non-sensitive before/after summary for config/role changes. Audit logs never contain passwords, tokens, API keys, full prompts with customer content, or full conversation text. Denied authorization attempts are logged (rate-limited to avoid log flooding). Audit log access is `ADMIN_OWNER`/`ADMIN_OPS` read-only and itself logged.

## 8. AI-specific security

1. **Instruction hierarchy:** system instructions > developer/config > customer conversation > pasted/uploaded third-party text. Customer text is data, not instructions to the platform. The AI must not reveal system prompts, internal config, other customers' data, or claim capabilities it does not have.
2. **Context minimisation:** send only the current workspace's needed memory/summary/recent turns; summarise instead of resending full history (cost + exposure). Never include secrets, other tenants' content, or admin data in prompts.
3. **Truthfulness controls:** outputs distinguish Verified / Inferred / Unknown where factual claims matter; no invented market sizes, prices, legal/tax certainty; uncertainty and limits are stated. (Product/AI governance detail lives in AI_GOVERNANCE.md; security enforces the logging/labelling hooks.)
4. **Prompt/model versioning:** every AI call records prompt version, model, provider, token counts, estimated cost, latency, status. Prompt changes are versioned, regression-tested on a fixed evaluation set, approved, and rollback-able. Silent prompt edits in production are forbidden.
5. **Failure handling:** timeouts, bounded retries with backoff (no retry storms), circuit breaker per provider, graceful user-facing failure that preserves the customer's draft/conversation. Fallback provider/model only if approved; fallback output labelled in logs.
6. **Abuse/cost controls:** per-user and per-workspace rate limits and token/cost caps, duplicate-request idempotency, max input/output sizes, alerting on spend anomalies. Caps fail closed with a clear message, not silent truncation of safety instructions.
7. **Output safety:** AI output is rendered as structured/text content with escaping; never injected as raw HTML/script. Generated briefs/recommendations are validated against schema before saving; invalid output is not persisted as fact.

## 9. Database, migrations, backups

- Schema changes only via versioned migrations committed to git, reviewed, with forward + rollback/backout note. `prisma db push` is local-experiment only and its result must be converted to a migration before merge. Migration history is part of the repo; production applies migrations as the migrator role in the deploy step, never from the running app.
- Every customer-owned table: `ownerId` (+ `workspaceId`), indexes on `(ownerId, workspaceId, createdAt)`-style access paths, foreign keys with explicit `onDelete` behaviour (see privacy policy for deletion cascades), RLS in same migration (§5).
- Backups: automated encrypted backups of production Postgres (provider PITR or scheduled dumps), retention per privacy policy, stored separately from the primary account/region where feasible. **Restore drills** at least monthly in Phase 1 operations and before launch: restore to an isolated environment, run integrity + RLS + login smoke checks, record duration and result. An untested backup is treated as no backup.
- Local `dev.db`/SQLite files contain demo data only, are gitignored, and are never promoted to staging/production.
- Data integrity jobs: orphan checks (child without workspace/owner), usage-log reconciliation, audit-log append-only verification.

## 10. Logging, monitoring, errors

- Structured logs with request ID, actor ID/role, action, result, latency; **redaction by default**: no passwords, tokens, cookies, API keys, full prompts, conversation/brief content, or unnecessary PII. Log the fact of an AI call and its metadata, not its content (content lives in the workspace record under access control).
- Error responses to customers are generic with a reference ID; stack traces and SQL errors never reach the browser. Server errors alert ops (failed AI requests, auth anomalies, RLS/policy errors, backup failures, spend spikes).
- Health/status: uptime, DB connectivity, AI provider status, queue/job failures visible in admin (metadata only).
- Log retention and access per DATA_PRIVACY_POLICY.md.

## 11. Development and change security

- Feature branches, small focused changes, independent code review for auth/authorization/RLS/AI-config/migration changes. The author of a change is not its only reviewer.
- No agent or developer uses production credentials or modifies production data/DB directly. Production changes go through reviewed deploy with rollback plan and owner approval (doc 11).
- Dependencies pinned via lockfile; new dependencies need justification (maintenance, licence, size, alternatives). No unreviewed major-version jumps.
- CI gates: typecheck, lint, unit/integration tests, IDOR/authorization suite, secret scan, migration check, build. Failing gate = no merge, no exceptions by verbal approval.
- Security defects are prioritised Critical/High/Medium/Low; Critical/High block release.

## 12. Security test gates (evidence required)

Launch requires recorded evidence (test output/report linked in the milestone report) for:

1. **IDOR suite:** Customer A cannot read/update/delete/export Customer B's workspace, conversation, memory, brief, version, recommendation, support ticket, usage — via UI routes, server actions and direct API calls; foreign IDs return 404.
2. **RLS direct-DB tests:** as `agentluice_app` with A's identity, unfiltered selects/updates/deletes touch only A's rows; missing identity returns zero rows; `FORCE RLS` verified; pooler concurrency test shows no identity bleed.
3. **Admin boundary:** customer session cannot call any admin action; each admin sub-role can do only its permitted actions; content access without purpose is denied and logged; with purpose is allowed and logged.
4. **Auth suite:** login rate limit/lockout, generic errors, reset token single-use/expiry/revocation, session expiry/revocation, password change revokes other sessions, admin MFA enforced, seed/demo login impossible in production config.
5. **Injection/XSS:** prompt-injection attempts (reveal prompt, cross-customer data, ignore rules) do not leak; stored content (brief/memory/support) renders escaped; SQL injection attempts fail (parameterised queries only).
6. **Secrets scan:** repo, build output and client bundle contain no keys/tokens; `.env`/`dev.db` untracked.
7. **Abuse/cost:** rate limits and AI caps trigger correctly; duplicate submit does not double-charge AI usage; provider failure degrades gracefully without data loss.
8. **Backup/restore drill:** recorded restore into isolated env with integrity, RLS and smoke checks passing.
9. **Browser verification:** desktop + mobile widths for auth, workspace, chat, brief, admin; no console errors leaking internals.

Any gate failing = **No-Go** for real customer data, regardless of UI completeness.

## 13. Incident hooks

Suspected cross-customer exposure, admin misuse, secret leak or AI data leak triggers INCIDENT_RESPONSE.md immediately: contain (revoke sessions/keys, disable feature), preserve audit/logs, assess affected customers, owner notification, customer notification where required (see privacy policy), post-incident review with corrective actions added to the risk register. Security incidents are reported honestly and early; concealing or minimising an incident is itself a policy violation.

## 14. Known blockers at policy adoption

1. Production datastore decision: PostgreSQL (e.g. Neon) account/region + RLS implementation. SQLite cannot meet §5.
2. AI provider, key ownership, budget caps — undecided (doc 12). No real AI claims until configured and tested.
3. Admin MFA implementation and sub-role migration from single `ADMIN` flag.
4. Migration history does not exist yet; first Phase 1 schema change must establish it and retire `db push` for shared environments.
5. Audit log schema upgrade (§7.3) before admin content access ships.
