// Pending MFA enrollment secret: shown ONCE.
// The first page load that displays the pending secret stamps
// mfaPendingShownAt (atomic conditional update); later loads never
// re-display it. If the user missed it, they restart enrollment, which
// issues a fresh secret (old pending secret is overwritten).
import { db } from "./db";
import { decryptSecret, mfaConfigured } from "./mfa";

export async function claimPendingSecret(userId: string): Promise<{
  secret: string | null;
  /** A pending secret exists but was already shown — offer restart. */
  hidden: boolean;
}> {
  if (!mfaConfigured()) return { secret: null, hidden: false };
  const row = await db.user.findUnique({
    where: { id: userId },
    select: { mfaEnabledAt: true, mfaPendingSecretEnc: true, mfaPendingShownAt: true },
  });
  if (!row || row.mfaEnabledAt || !row.mfaPendingSecretEnc)
    return { secret: null, hidden: false };
  if (row.mfaPendingShownAt) return { secret: null, hidden: true };
  // Claim the single display atomically: parallel loads cannot both show it.
  const claimed = await db.user.updateMany({
    where: { id: userId, mfaPendingShownAt: null, mfaPendingSecretEnc: row.mfaPendingSecretEnc },
    data: { mfaPendingShownAt: new Date() },
  });
  if (claimed.count !== 1) return { secret: null, hidden: true };
  try {
    return { secret: decryptSecret(row.mfaPendingSecretEnc), hidden: false };
  } catch {
    return { secret: null, hidden: true };
  }
}
