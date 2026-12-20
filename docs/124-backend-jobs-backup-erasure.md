# Backend slice — jobs starvation, backup schedule, deletion erasure (2026-12-20)

## 1. Jobs starvation (fixed)
Root cause: `processJobs` took the oldest due rows including parked jobs
(provider not connected, re-due hourly). With a daily cron and batch 25,
~20 parked rows filled the batch and runnable due jobs behind them starved.
Fix (`src/lib/jobs.ts`): parked jobs are eligible only when their provider
(email/AI) is actually configured; otherwise they stay QUEUED, visible in
health as parked, and consume no worker slot. `skippedParked` is returned
for visibility. Evidence: `scripts/backend-slice-test.ts setup` — 30 parked
jobs ahead of one runnable due job, batch 5: due job reached, parked
attempts untouched, 3/3 PASS (local).

## 2. Backup schedule (script + freshness warning; scheduler is external)
`scripts/backup-scheduled.mjs` (`npm run db:backup:scheduled`): dump ->
verify manifest -> prune older than `BACKUP_KEEP_DAYS` (14) -> record
`backups/last-verified.json`; exits non-zero on failure so a scheduler can
alert. `/api/health` now warns when no verified scheduled backup is
recorded (`BACKUP_LAST_VERIFIED_AT`) or it is over 48h old — freshness is
surfaced, never assumed. Honest limit: no scheduler/storage is connected
in-repo (serverless cron cannot store a dump); a host cron/CI schedule or
Neon PITR must run it. Backup/restore drill PASS locally.

## 3. Account-deletion erasure (completed)
Previous deletion left personal data on invoices (buyer name/email/GSTIN),
site content + version snapshots, media bytes, domains, support
conversations, CRM leads, job payloads and audit rows — and then logged
the real email in the audit trail. `src/lib/account-actions.ts` now, in
one transaction: deletes sessions/passkeys/resets/verifications/challenges/
auth attempts/notifications/feedback/AI logs/support tickets/leads/media/
domains/sites (versions cascade)/workspaces; scrubs delivery free text;
anonymises invoice buyer identity while retaining amounts/statuses for tax
records; cancels subscriptions; deletes job payloads containing the email;
scrubs event/audit rows; anonymises the user including MFA recovery hashes.
Audit is written under the anonymised identity.
Evidence: account E2E 9/9 via the real UI action + erasure verify 10/10
(local test DB; script refuses postgres).

## Tests (local fresh build)
tsc clean, build PASS, smoke 63/63, security 46/46, backup-restore PASS,
account E2E 9/9, backend-slice setup 3/3 + verify 10/10.
NOT TESTED: live deletion (owner account must not be test-deleted),
external backup scheduler run, provider-connected parked-job drain.
Score unchanged by builder: overall 7/10, 8 gate FAIL.
