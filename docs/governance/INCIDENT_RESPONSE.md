# AgentLuice — Incident Response

Status: Governing document. Companion docs: `QUALITY_GATES.md`, `RELEASE_APPROVAL.md`.
Goal order in every incident: **stop the harm → protect customer data → restore service
→ communicate honestly → learn**. Never hide an incident to protect a launch date.

---

## 1. Severity levels

| Level | Definition | Examples | Response |
|---|---|---|---|
| SEV-1 Critical | Customer data exposed/lost, security breach, uncontrolled spend, product down for all | Cross-customer data visible, API key leaked, cost kill-switch failed, DB corruption | Immediate, all hands; halt releases; owner informed at once |
| SEV-2 High | Core flow broken for many users, AI down, wrong billing/cost data | AI provider outage, brief generation failing, usage totals wrong, login broken | Same day, priority over feature work |
| SEV-3 Medium | Degraded experience, workaround exists | Slow AI responses, one template/flow broken, admin report delayed | Next working cycle, tracked bug |
| SEV-4 Low | Minor/cosmetic | Copy errors, rare empty-state issue | Backlog |

Anyone may raise severity; lowering it needs lead + QA agreement recorded on the incident.

## 2. First 30 minutes (any SEV-1/2)

1. **Declare**: open an incident record (time, reporter, symptoms, severity guess).
   One incident lead named; everyone else works through them.
2. **Contain**: stop the harm first — pause AI (kill-switch), tighten caps, disable the
   faulty feature/route, revoke leaked keys/sessions, block abusive accounts/IPs.
   Containment beats diagnosis.
3. **Preserve evidence**: logs, usage records, audit trail, affected user/workspace IDs,
   deploy/config/prompt versions in play. Do not "clean up" before capturing state.
4. **Assess scope**: who is affected, what data, since when, is it still happening.
   Unknown scope is treated as worst-case until proven otherwise.
5. **Communicate internally**: owner + team informed with facts, unknowns and next update time.
6. **Decide rollback vs forward-fix** using the release rollback plan; if in doubt and
   harm is ongoing, roll back.

## 3. Playbooks

### 3.1 AI provider outage / degradation
- Detect: failed-request rate, latency and error alerts in admin; provider status check.
- Contain: retry budget already caps automatic retries (QUALITY_GATES.md §6) — verify
  no retry storm; switch to fallback provider/model if configured and eval-approved;
  otherwise graceful degradation: chat pauses with an honest message, user input and
  workspace state preserved, briefs/memory remain readable and editable.
- Never fake AI answers during an outage. Labelled fallback only, clearly shown.
- Recover: provider healthy → drain queued/failed requests idempotently (no duplicate
  charges), verify usage log completeness for the outage window, then reopen fully.
- Follow-up: provider reliability note in decision log; consider second-provider readiness.

### 3.2 Data leak / cross-customer access
- Treat as SEV-1 always, even if "only one record".
- Contain: disable the leaking route/feature immediately; revoke affected sessions/keys;
  if cause unknown, take the affected surface offline rather than leave it exposed.
- Scope: audit logs determine exactly whose data was visible to whom and when.
  No guessing, no minimising.
- Fix + regression test proving the leak is closed (IDOR suite) before re-enabling.
- Communicate: affected customers informed honestly — what happened, what data, what
  we did, what they should do. Legal/privacy obligations checked with qualified advice;
  timelines recorded. Owner approves external wording; facts are never softened into lies.
- Postmortem mandatory (§5); security gate added so this class of bug is caught pre-release.

### 3.3 Cost spike / abuse
- Detect: budget alerts (50/80/100%), per-user/per-consultation cost anomalies,
  request-velocity alerts, failed-request cost.
- Contain in order: tighten caps → pause AI for abusive accounts → global kill-switch
  if spend is uncontrolled. Protecting the budget outranks uptime of AI features.
- Diagnose: bug (retry loop, context blow-up, wrong model routing), abuse (free-tier
  farming, scripted requests), or genuine demand. Usage log is the source of truth.
- Recover: fix root cause, verify idempotency and retry budgets, restore caps gradually
  while watching spend; reconcile provider invoice vs internal usage log and record variance.
- Follow-up: cap/alert thresholds reviewed; abuse patterns added to protection rules.

### 3.4 Data loss / corruption / bad migration
- Stop writes to affected area; preserve current state before any restore attempt.
- Restore from the pre-release/pre-migration backup to a separate environment first;
  verify integrity (accounts, workspaces, brief versions, audit log) before cutover.
- State the data-loss window honestly to affected users; brief versions and
  conversations are customer work product — recovery effort matches that.
- No silent "we fixed it" if any customer content was lost.

### 3.5 Bad release / regression
- Roll back per RELEASE_APPROVAL.md §4; verify golden path after rollback.
- The faulty build is never re-deployed as-is; fix requires new evidence + sign-off.

### 3.6 Prompt/model misbehaviour
- Symptoms: invented facts, memory failures, repeated questions, tone/length collapse,
  eval-score drop, user reports of wrong advice.
- Contain: revert to previous prompt/model version from admin (audited); if harm is
  active (misleading advice at scale), pause AI consultation with honest messaging.
- Diagnose with golden-set eval; add failing cases to the golden set before re-activation.

## 4. Communication

- **Internal**: incident lead posts updates at declared intervals (SEV-1: at least
  hourly) — facts, impact, actions, next update. No speculation presented as fact.
- **Customers**: informed when they are affected — what happened, what it means for
  their data/work, what we are doing, when the next update comes. Plain language,
  no jargon shield, no blame-shifting to providers.
- **Owner**: SEV-1 immediately, SEV-2 same day, with decisions needed stated explicitly
  (spend, downtime, external wording, legal advice).
- Status claims match evidence: "fixed" means verified in production, not "deployed".

## 5. Postmortem (SEV-1/2, within 3 working days)

Blameless, written, stored with governance docs. Required sections:
- Timeline (detection → containment → recovery), with times.
- Root cause and contributing factors — including process failures (gate skipped,
  test missing, agent claim accepted without evidence).
- Impact: users, data, cost, duration — measured, not estimated away.
- What detected it, what should have detected it earlier.
- Corrective actions: each with owner and due date; at least one must strengthen a
  quality gate, test suite, alert or cap so the same failure is caught pre-release.
- Follow-up verification: how we will prove the fix holds (test, drill, metric).

An incident is closed only when corrective actions are done or explicitly accepted
as risk by the owner in the decision log.

## 6. Readiness (before launch, then quarterly)

- [ ] Kill-switch, cap-tightening and AI-pause tested in staging.
- [ ] Backup restore drilled end-to-end; rollback rehearsed.
- [ ] Alert paths tested (budget, error rate, failed AI requests, health checks).
- [ ] Incident record template + contact/owner escalation list current.
- [ ] Provider outage and data-leak tabletop exercise run with the team.
