# AgentLuice — Release Approval

Status: Governing document. No merge to the release branch and no production deploy
happens outside this process. Companion docs: `QUALITY_GATES.md`,
`INCIDENT_RESPONSE.md`, `docs/11-engineering-operating-instructions.md`.

Principles:
- **No premature launch.** A date is not a quality gate. Critical bugs and security
  issues are resolved before release, or the release does not happen.
- **No production experiments.** Production changes need approval, a rollback plan and
  a named person watching the result.
- **Approval is explicit.** Silence, absence or "looks fine" on a screenshot is not
  approval. UI-only approval is invalid — backend, security, cost and data behaviour
  are part of what is being approved.

---

## 1. Release types

| Type | Examples | Approval needed |
|---|---|---|
| Patch | Bug fix, copy fix, no schema/prompt change | QA + Independent Reviewer |
| Minor | New module/feature within approved Phase 1 scope | QA + Reviewer + Product/Owner informed with evidence |
| Major / risky | Schema migration, auth/permission change, prompt/model change, AI provider change, cost-cap change, scope change | Owner approval **before** merge and again before deploy |
| Emergency | Security fix, cost kill-switch, outage mitigation | Lead + QA immediately; owner informed same day; postmortem required |

## 2. Release checklist (every release, no exceptions)

### Scope and evidence
- [ ] Release notes: what changed, what did not, known limitations — in plain language.
- [ ] Every included task has a complete evidence block (QUALITY_GATES.md §1).
- [ ] No out-of-scope Phase 1 features slipped in (builder, marketing automation,
      payments, advanced research automation). Scope additions need owner approval.
- [ ] No fake functionality, dead buttons, demo data presented as real, or unlabelled
      AI fallback anywhere in the release.

### Tests
- [ ] Unit + integration suites pass on the exact commit being released.
- [ ] End-to-end golden path passes: signup → workspace → chat → brief → edit/version
      → recommendation → support → admin.
- [ ] Security suite passes: IDOR/cross-customer, role separation, prompt-injection
      probes, rate limits (QUALITY_GATES.md §5).
- [ ] AI golden-set eval passes with cost/latency recorded; prompt/model versions in
      the release are named and rollback-able.
- [ ] Regression suite passes — old working features still work. New feature breaking
      an old one is a release blocker, not a trade-off.
- [ ] Browser verification: desktop + mobile (360px), slow network, empty/error states.

### Data and migrations
- [ ] Migrations reviewed as code; run successfully on a staging/copy database first.
- [ ] Production backup taken immediately before deploy; restore tested (not assumed)
      at least once per release cycle and after any backup-tooling change.
- [ ] Migration is reversible, or a documented restore/forward-fix path exists.
- [ ] No production data used in testing; no test/demo rows shipped as real data.
- [ ] Customer data isolation re-verified after migration (spot-check two accounts).

### Cost and AI controls
- [ ] Usage logging verified end-to-end: test AI calls appear in admin with correct
      user/workspace/model/tokens/cost; totals reconcile.
- [ ] Caps verified: per-user, per-workspace, per-consultation and global daily
      kill-switch actually stop calls at the limit with an honest user message.
- [ ] Idempotency verified: duplicate submission = one AI call, one charge.
- [ ] Retry budget verified: simulated provider failure does not create a retry storm.
- [ ] Budget alerts (50/80/100%) tested; current month spend and forecast reviewed.
- [ ] Free-tier abuse protections on: rate limits, velocity checks, suspend switch.

### Operations
- [ ] Environment/config changes listed; secrets present in secret storage, absent
      from repo, frontend and logs; any rotated keys confirmed working.
- [ ] Health checks, error logging and alerts working; failed AI requests visible in admin.
- [ ] Support path staffed: who watches escalations after release, response expectation set.
- [ ] Rollback plan written (§4) and the person executing it named.
- [ ] GitHub: release commit tagged; code + docs pushed; nothing essential local-only.

## 3. Sign-off roles

Each sign-off is a named person/role recording approve / approve-with-conditions /
veto, with date and commit SHA. One person may hold multiple roles only if QA and
Independent Reviewer remain different from the code author for risky changes.

| Role | Signs off on | Veto power |
|---|---|---|
| Product Manager | Scope matches approved requirements; acceptance criteria met; no scope creep | Yes — wrong product does not ship |
| QA Engineer | Test evidence complete; bug list triaged; no Critical open | Yes |
| Independent Code Reviewer | Code quality, architecture adherence, no silent shortcuts | Yes |
| Security Engineer | §5 security gates, permissions, secrets, privacy | Yes — absolute on data-leak risk |
| AI Engineer | Eval results, prompt/model versions, claim labelling, fallback behaviour | Yes on AI behaviour regressions |
| DevOps Engineer | Backup/restore, migration safety, monitoring, rollback readiness | Yes on unsafe deploy mechanics |
| Product Owner | Major/risky releases, spend changes, launch decision | Final authority |

A veto is overridden only by the Product Owner in writing, with the risk recorded in
the decision log. Security vetoes on cross-customer data exposure cannot be overridden
for a launch date.

## 4. Rollback plan (written before deploy, every time)

1. **Trigger**: what observation starts rollback (error rate, failed logins, cost spike,
   data-integrity alarm, security report) and who may call it — anyone on the team may
   call a halt; lead + DevOps execute.
2. **Code rollback**: previous known-good commit/tag redeployed; steps and expected
   duration written down; config/prompt/model versions reverted with it.
3. **Data rollback**: restore from pre-release backup, or forward-fix migration —
   chosen in advance per migration, with expected data-loss window stated honestly.
   Brief versions and audit logs are never silently discarded.
4. **AI rollback**: previous prompt/model version re-activated from admin; caps can be
   tightened or AI paused (kill-switch) without taking the whole product down.
5. **Verification after rollback**: golden path + login + one AI call + usage log
   checked; users informed if they were affected (INCIDENT_RESPONSE.md).
6. **No re-deploy** of the same build after rollback without a fix, new evidence and
   fresh sign-off.

## 5. Production change approval

- Production database, configuration, prompt/model and cap changes follow the same
  approval as code releases of the same risk level. "Just a config change" is how
  uncontrolled spend and silent behaviour changes happen.
- Direct manual edits to production data are forbidden except through an approved,
  logged procedure with before/after records in the audit log.
- Agents (AI coding or otherwise) never deploy, migrate or change production
  configuration on their own initiative. They prepare, evidence and request; a named
  human/lead approves; the action and result are recorded.
- Every production change records: who, what, why, approval reference, commit/config
  version, backup reference, rollback path, verification result.

## 6. Launch gates (first public launch, in addition to §2)

All must be true; any "no" is a No-Go until fixed or explicitly accepted by the owner
in writing with the risk recorded:

- [ ] Target customer segment defined and validated with real users (not assumed);
      consultation has a defined end-result (structured brief) users find valuable.
- [ ] AI eval pass rate on golden set meets the agreed threshold; claim labelling works.
- [ ] Cost per consultation measured; caps, alerts and kill-switch proven under load/abuse test.
- [ ] Security suite green; privacy policy, terms and AI-limitation disclosure published.
- [ ] Support escalation staffed with response-time expectation; incident process rehearsed.
- [ ] Backup + restore drilled end-to-end; rollback rehearsed on staging.
- [ ] Admin control center complete: users, usage/cost, prompt/model versions, failed
      requests, support queue, audit logs, system health.
- [ ] Release sign-offs (§3) recorded for the exact launch commit.
