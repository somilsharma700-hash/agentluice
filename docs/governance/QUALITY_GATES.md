# AgentLuice — Quality Gates

Status: Governing document. Applies to every task, module, branch and release in Phase 1.
Owners: QA Engineer (gates), DevOps Engineer (pipeline/backups), Independent Code Reviewer (veto).
Companion docs: `docs/11-engineering-operating-instructions.md`, `docs/12-ai-platform-implementation-plan.md`, `RELEASE_APPROVAL.md`, `INCIDENT_RESPONSE.md`.

Core rule, stated once and applied everywhere:

> **A coding agent's claim is not evidence.** A task is complete only when its evidence
> (below) is attached, tests have actually run, and an independent reviewer has checked it.
> Demo data, seed data and labelled AI fallback are never real functionality.

---

## 1. Evidence template — required for every completed task

No task, PR or milestone may be reported "done" without this block, filled honestly.
"None" and "not tested" are acceptable answers; silence is not.

```markdown
### Evidence — <task / module name> (<date>, branch: <branch>, commit: <sha>)
- Planned: <what was approved, link to requirement/acceptance criteria>
- Built: <what actually works now, in plain language>
- Files changed: <list, grouped; note schema/migration/config files separately>
- Tests run: <exact commands>
- Tests passed: <count + which suites>
- Tests failed: <count + names + why; link to bug entries>
- Not tested: <what was not covered and why>
- Browser verification: <pages/flows checked, desktop + mobile widths, screenshots if UI>
- Security impact: <auth, permissions, data access, secrets, new inputs — or "none" with reason>
- Cost impact: <new AI calls, model, expected cost per use, caps affected — or "none">
- Incomplete / known limitations: <honest list>
- Approval needed: <merge / deploy / schema / prompt / spend decisions for owner>
- Reviewer: <independent reviewer name/role + verdict: approve / changes requested / veto>
```

Rules:
- Test output is pasted or linked, never paraphrased as "all passing" without the run.
- A failing test that is skipped, deleted or weakened to go green must be declared in
  "Tests failed" with the reason and reviewer approval. Silent test removal is a gate failure.
- If the same agent wrote the code and the tests, the Independent Code Reviewer must
  re-run the key tests personally before approving. Self-certification is not review.

## 2. How work is sliced (anti "whole product at once")

- One module per branch, one concern per commit. A branch that touches auth + billing +
  UI in one go is rejected at review regardless of quality.
- No two agents (human or AI) edit the same files in parallel. File/module ownership is
  declared before work starts; conflicts are resolved by the lead, not by force-push.
- Architecture is never accepted on an agent's say-so: schema, API contracts and
  permission model are reviewed and frozen (doc 12, module order) before dependent
  modules build on them. Significant architecture change = owner approval first.
- Database and production are never changed by an agent without explicit approval:
  migrations are reviewed as code, run first on a copy/staging, and are reversible or
  have a documented restore path (see §7 and RELEASE_APPROVAL.md).
- Every meaningful change is committed to GitHub the same day. Work that exists only
  on one machine/VM does not exist. Backups: repo on GitHub + database backup before
  any migration or release; restore is tested, not assumed.

## 3. Test pyramid

Proportions are guidance; the order of trust is not. Cheap, fast, deterministic tests
carry the weight; expensive end-to-end tests guard the golden paths only.

| Layer | What it covers | Examples for AgentLuice | Gate |
|---|---|---|---|
| Unit | Pure logic | Cost calculation, token→₹ conversion, brief section validation, cap checks, idempotency-key logic, permission predicates | Must pass on every commit |
| Integration | DB + API/actions together | Workspace CRUD scoped by owner, brief versioning/restore, usage log written per AI call, support escalation flow, audit entries | Must pass before merge |
| Contract | API/action shapes | Request/response schemas (Zod), error codes, pagination; frontend and backend agree | Breaking change needs version note + approval |
| End-to-end (few) | Golden paths in a real browser | Signup → workspace → chat → brief → edit/version → recommendation → support → admin (doc 12 acceptance) | Must pass before release |
| Security | See §5 | Cross-user access (IDOR) on every customer-owned resource, admin-route denial for customers, prompt-injection probes | Zero failures tolerated |
| AI evaluation | See §4 | Golden consultation set, brief quality, claim labelling | Regression = release blocker |
| Manual / exploratory | Judgement | Mobile 360px, slow network, empty/error states, Hinglish copy sense-check | Checklist signed per release |

Additional rules:
- Tests use isolated test data, clearly labelled. Seed/demo accounts never touch
  production data, and production never contains demo rows presented as real.
- A bug fix ships with a regression test that fails before the fix and passes after.
  "Fixed, trust me" is not a state this project recognises.
- Flaky tests are quarantined with a bug entry and an owner, not re-run until green.

## 4. AI evaluation and regression

The AI consultant is the product; its behaviour is tested like code, not vibes.

- **Golden set**: a fixed set of consultation scenarios (different idea types, budgets,
  cities, vague vs detailed users, Hindi/Hinglish/English input) with expected behaviours:
  asks clarifying questions, uses known facts, does not repeat answered questions,
  labels claims, produces a complete brief. Stored in repo, versioned.
- **Claim labelling check**: outputs must separate Verified / Inferred / Unknown.
  Invented market sizes, prices or statistics presented as fact = eval failure.
  (Example failure: "Jaipur me ₹50 lakh ka market hai" without evidence.)
- **Memory check**: facts given early in a workspace must be respected later and across
  sessions; facts from workspace A must never appear in workspace B or another user.
- **Brief consistency check**: brief sections must not contradict each other or the
  conversation; contradictions are flagged, not silently merged.
- **Prompt/model regression**: any prompt or model-config change runs the full golden
  set before activation. Prompt versions are immutable and rollback-able from admin;
  a worse eval score blocks activation unless the owner explicitly approves.
- **Cost/latency budget per eval run**: average tokens, cost per consultation and
  response time are recorded with every eval; a change that doubles cost for equal
  quality is a regression, not an improvement.
- **Failure behaviour**: provider timeout/error must produce a graceful, honest message
  and preserve the user's input — never a fake AI answer, never a lost message.

## 5. Security gates

All of these must pass before merge of anything touching auth, data or AI; the full
suite must pass before release. One failure = no-go (see §8).

1. **Ownership/IDOR**: user B cannot read, edit, export or delete user A's workspace,
   conversation, brief, recommendation or support ticket — by URL, API or ID guessing.
   Denied access returns the same response as "does not exist".
2. **Role separation**: CUSTOMER cannot reach any admin route/action; ADMIN access to
   customer conversations is purpose-based, role-based and audit-logged — no unlimited
   silent browsing of private chats.
3. **Server-side enforcement**: every permission check runs on the server. Hiding a
   button in the UI is presentation, not security.
4. **Secrets**: no API keys in frontend code, repo, logs or error messages. Keys live
   in environment/secret storage only; a leaked key is rotated, not just removed.
5. **Sessions & passwords**: hashed passwords, revocable sessions, sane expiry,
   password reset that cannot be enumerated or replayed.
6. **Prompt injection**: user text (and any pasted/uploaded content) cannot extract
   system prompts, other customers' context, or admin configuration. Tested with a
   standing probe set, re-run on prompt changes.
7. **Input handling**: all inputs validated server-side (Zod); uploads (if any) checked
   for type/size and never executed; AI output rendered safely (no raw HTML injection).
8. **Data minimisation & logs**: collect only what Phase 1 needs; logs contain no
   passwords, tokens or full private conversations; audit log covers sensitive actions
   (admin views, config changes, exports, deletions).
9. **Rate limits & abuse**: auth endpoints, AI endpoints and support creation are
   rate-limited per user/IP; free-tier limits enforced server-side (see §6).

## 6. Financial controls (cost is a quality gate)

Phase 1 has no payments, but it must be billing-ready and incapable of uncontrolled spend.

- **Every AI call is metered**: user, workspace, consultation, model, prompt version,
  input/output tokens, estimated cost, latency, success/failure — written to the usage
  log in the same transaction path as the response. Admin totals must reconcile with
  the raw log; a mismatch is a bug, not a rounding note.
- **Caps, enforced server-side before the call**: per-user daily/monthly cap,
  per-workspace cap, per-consultation cap, and a global daily kill-switch cap.
  Hitting a cap gives the user an honest message and a human-support path — never a
  silent failure or an unbounded bill.
- **Cheapest sufficient model**: routing by task (small model for classification/
  summaries, stronger model only where quality needs it). Model choice per task is
  admin configuration, reviewed with eval scores (§4), not hardcoded per call site.
- **Context discipline**: send summaries + retrieved relevant facts, not the entire
  chat history every turn. Context size per call is logged; growth beyond budget
  triggers review.
- **Idempotency**: every AI request carries an idempotency key (user + workspace +
  client request id). Double-click, refresh, network retry or duplicate submission
  returns the original result — one consultation step, one charge. Duplicate
  in-flight requests for the same step are deduplicated server-side.
- **Retry budget**: automatic retries are capped (count + total time + cost), use
  backoff, and stop on non-retryable errors. A provider outage must not turn into a
  retry storm that multiplies cost (see INCIDENT_RESPONSE.md).
- **Free-tier abuse protection**: verified account required for AI use, per-account
  and per-IP rate limits, velocity checks (many accounts / rapid-fire requests),
  and admin ability to suspend AI access per user without deleting their data.
- **Alerts**: admin alert at 50% / 80% / 100% of daily and monthly AI budget;
  per-customer and per-consultation cost visible in admin before it becomes a surprise.
- **Billing readiness without payments**: usage records are priced (rate card per model,
  versioned), attributable to a customer and period, and exportable — so a future
  subscription/billing module reads history instead of reconstructing it. No payment
  UI, checkout or fake billing states in Phase 1.

## 7. Definition of Done

A task/module is Done only when **all** are true:

- [ ] Approved requirement + acceptance criteria exist and are linked in the evidence.
- [ ] Code reviewed by someone who did not write it (Independent Code Reviewer for
      auth, data, AI, money/cost paths); review comments resolved or explicitly waived.
- [ ] Unit + integration tests pass; new logic has tests; bug fixes have regression tests.
- [ ] Security gates (§5) relevant to the change pass; IDOR checks included for any
      new customer-owned resource.
- [ ] AI changes pass the golden-set eval (§4) with cost/latency recorded.
- [ ] Browser-verified on desktop and mobile width; empty, loading, error and
      offline/slow states checked; no fake or dead buttons — every visible control works
      or is removed/hidden with a documented reason.
- [ ] Documentation updated in the same branch (API contracts, schema, decisions).
- [ ] Migrations reviewed, tested on a copy, backup taken, rollback/restore path noted.
- [ ] Evidence template (§1) complete, including failures and incomplete items.
- [ ] Committed and pushed to GitHub; nothing essential exists only locally.
- [ ] Owner approval obtained where required (merge, deploy, schema, prompt, spend).

## 8. Bug priority

| Priority | Meaning | Examples | Rule |
|---|---|---|---|
| Critical | Data loss, security breach, wrong-customer data, uncontrolled spend, product unusable | IDOR leak, key exposed, cap bypass, brief versions destroyed | Stop-the-line. No release. Fix + regression test + incident review if it reached users |
| High | Core flow broken or misleading | Chat loses memory, brief contradicts itself, usage totals wrong, admin cannot handle support | Blocks release unless owner explicitly accepts in writing |
| Medium | Degraded but usable | Slow responses, confusing copy, minor UI breakage on one width | Scheduled fix; may ship with known-issues note |
| Low | Cosmetic / edge polish | Spacing, wording, rare empty-state text | Backlog; never blocks |

Priority is set by user impact, not by how easy the fix is. Downgrading a Critical/High
bug requires QA + reviewer agreement recorded on the bug.

## 9. No-go list — release/merge is forbidden if any is true

- Any Critical bug open, or any security gate (§5) failing.
- Cross-customer data access possible, or admin access unlogged.
- AI presenting invented facts without Verified/Inferred/Unknown labelling in evals.
- Usage/cost logging missing, unreconciled, or caps not enforced server-side.
- Duplicate AI requests can double-charge; retries unbounded.
- Fake functionality: buttons/flows that look real but do nothing, demo data shown as
  real, fallback AI presented as real AI.
- Tests skipped/deleted/weakened without declaration; evidence template incomplete.
- Schema migration without backup + tested restore; production change without approval
  and rollback plan (RELEASE_APPROVAL.md).
- Secrets in repo/frontend/logs; production data used for testing.
- Prompt/model change activated without golden-set regression run.
- Work uncommitted or only on one machine; no GitHub backup of code and docs.
- Owner approval missing where §7 requires it. Silence is not approval.
