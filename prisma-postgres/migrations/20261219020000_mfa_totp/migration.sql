-- AlterTable
ALTER TABLE "User" ADD COLUMN     "mfaEnabledAt" TIMESTAMP(3),
ADD COLUMN     "mfaGraceUntil" TIMESTAMP(3),
ADD COLUMN     "mfaLastCounter" INTEGER NOT NULL DEFAULT -1,
ADD COLUMN     "mfaPendingSecretEnc" TEXT,
ADD COLUMN     "mfaRecoveryHashes" TEXT NOT NULL DEFAULT '[]',
ADD COLUMN     "mfaSecretEnc" TEXT;

-- AlterTable
ALTER TABLE "Session" ADD COLUMN     "mfaPending" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "stepUpUntil" TIMESTAMP(3);

