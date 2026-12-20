# Backup record + auth-visual tooling round (2026-12-20)

## Implemented
- `POST /api/ops/backup-record`: CRON_SECRET bearer (timing-safe), records
  server time in AppSetting `backup_last_verified_at`. No client-supplied
  time, so freshness cannot be faked.
- `/api/health` detail warnings read recorded backup time first, env
  `BACKUP_LAST_VERIFIED_AT` fallback; stale >48h still warns.
- `scripts/backup-scheduled.mjs`: optional offsite tar.gz PUT to
  `BACKUP_UPLOAD_URL` (presigned), optional POST to `BACKUP_RECORD_URL`
  with CRON_SECRET; either failure exits non-zero.
- `scripts/auth-visual.mjs`: env-credential Playwright login (never
  printed/hardcoded), admin+client screenshots 390/1440, overflow +
  console-error gate. Missing creds exit 2 = NOT TESTED, never a pass.
- security-regression: backup-record gate check added (55/55).

## Honest limits (approval/credential boundary, not code)
- No backup scheduler/storage connected: needs host cron/CI + storage
  bucket (paid infra / owner approval). Code path ready.
- Email provider: Resend code exists, needs RESEND_API_KEY/EMAIL_FROM;
  user deferred email. Parked jobs drain when connected.
- Authenticated live visual + real-device: tooling ready; needs updated
  saved login (secure card) or env creds run. NOT TESTED this round.
- Customer pilot / real payment: owner approval boundary, untouched.

## Tests
tsc clean, security-regression 55/55, auth-visual no-creds exit 2.
Build/smoke/live: see round report. Score unchanged by builder: 7/10 FAIL.
