-- MFA TOTP (OWNER/ADMIN/FINANCE/MANAGER) + step-up window on Session.
-- Additive columns only; existing rows default to MFA not enrolled.
ALTER TABLE "User" ADD COLUMN "mfaSecretEnc" TEXT;
ALTER TABLE "User" ADD COLUMN "mfaPendingSecretEnc" TEXT;
ALTER TABLE "User" ADD COLUMN "mfaEnabledAt" DATETIME;
ALTER TABLE "User" ADD COLUMN "mfaGraceUntil" DATETIME;
ALTER TABLE "User" ADD COLUMN "mfaRecoveryHashes" TEXT NOT NULL DEFAULT '[]';
ALTER TABLE "User" ADD COLUMN "mfaLastCounter" INTEGER NOT NULL DEFAULT -1;
ALTER TABLE "Session" ADD COLUMN "mfaPending" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Session" ADD COLUMN "stepUpUntil" DATETIME;
