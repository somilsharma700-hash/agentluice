# 52 — MFA key, enrollment rules, break-glass (audit-B fix round)

## The one env var you must set (no secret in code/chat, ever)

`MFA_ENCRYPTION_KEY` in hosting settings (Vercel → Project → Settings →
Environment Variables), for Production and Preview:

- Generate it yourself, on your own machine: `openssl rand -hex 32`
  (64 hex chars = 32 bytes; base64 of 32 bytes also works).
- Paste it only into the hosting env settings. Never commit it, never
  paste it into chat/docs/tickets.
- Until it is set, MFA enrollment is honestly unavailable (Settings says
  so) and required-role sign-in continues with password + grace rules —
  the owner is never locked out by a missing server setting.
- Changing/rotating the key invalidates every enrolled TOTP secret
  (they are AES-256-GCM encrypted with it). After rotation, each required
  account must be reset (below) and re-enroll. Recovery codes keep
  working (they are hashes, not encrypted with this key).

## Enrollment rules (after this fix round)

- Required roles: OWNER, ADMIN (legacy Owner), FINANCE, MANAGER.
- Start enrollment needs step-up (password/TOTP); confirming enrollment
  also needs step-up (the start window normally covers a prompt confirm).
- The pending setup key is shown **once**. Reloading does not re-display
  it; restart setup to get a fresh key (the old pending key is replaced).
- Role promotion into a required role revokes all sessions and ends the
  MFA grace immediately: next sign-in goes through enrollment before any
  admin access. `currentUser()` rechecks this on every request.
- Step-up confirmations are rate-limited (10 attempts / 15 min per user,
  fail-closed) and failures/lockouts are audit-logged
  (`step-up-failed`, `step-up-locked`, `step-up-ok`).

## Break-glass (lost phone + no recovery codes)

1. **Staff member (not Owner/Admin):** Owner/Admin opens Admin →
   Settings → Team, uses **Reset 2FA** (step-up required). Their sessions
   end; next sign-in re-enrolls. This is audit-logged
   (`mfa-reset-by-admin`).
2. **Owner/Admin account itself:** there is deliberately no in-app reset
   (nobody can reset the Owner from the UI). Recovery order:
   a. Use a recovery code at the MFA screen (each works once), then
      issue fresh recovery codes in Settings.
   b. If no recovery code: the person with hosting + database access
      (Neon console) clears MFA for that one user row directly:
      set `mfaSecretEnc`, `mfaPendingSecretEnc`, `mfaPendingShownAt`,
      `mfaEnabledAt`, `mfaGraceUntil` to NULL, `mfaRecoveryHashes` to
      `[]`, `mfaLastCounter` to -1, and delete that user's `Session`
      rows. Next sign-in starts the grace/enrollment flow. Record who
      did this and why in the audit log afterwards (insert an
      `AuditLog` row, action `mfa-break-glass`) — break-glass is a
      documented, attributable event, never a silent backdoor.
   c. If the encryption key itself is lost: set a new
      `MFA_ENCRYPTION_KEY`, then reset MFA for every enrolled account
      (step 1 for staff, step 2b for Owner) and re-enroll.
3. Never share the key or recovery codes over WhatsApp/email/chat.
   Store recovery codes offline (printed, in a safe place).

## Honest limits

- Neon DATABASE_URL is still pending user verification; nothing here
  claims production MFA is live until the key is set in hosting and a
  real enrollment is tested on the deployed site.
