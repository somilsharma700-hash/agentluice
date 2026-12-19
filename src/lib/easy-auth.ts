// Easy login: Google OIDC + passkeys (WebAuthn/Face ID) + remember-me.
// Env slots: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, APP_URL.
// Without Google keys the button is hidden and routes fail honestly —
// never fake success. Passkeys need no keys (RP ID = site hostname).
import { createHash, randomBytes } from "crypto";
import { db, audit } from "./db";
import { createSession, hashPassword, hashToken, safeNext } from "./auth";
import { appUrl } from "./integrations";

export const googleConfigured = () =>
  Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
export const googleRedirectUri = () => `${appUrl()}/api/auth/google/callback`;
export const rpId = () => { try { return new URL(appUrl()).hostname; } catch { return "localhost"; } };
export const expectedOrigins = () => {
  const o = [appUrl()];
  if (process.env.NODE_ENV !== "production") o.push("http://localhost:3000", "http://localhost:3100");
  return o;
};
export const b64url = (b: Uint8Array) => Buffer.from(b).toString("base64url");
export const fromB64url = (s: string) => new Uint8Array(Buffer.from(s, "base64url"));

/** After any strong login: staff MFA rules identical to password login,
 *  except passkey with user-verification satisfies MFA (phishing-resistant). */
export async function finishLogin(
  user: { id: string; email: string; role: string; mfaEnabledAt: Date | null; mfaGraceUntil: Date | null },
  method: "google" | "passkey", remember: boolean, next: string,
): Promise<string> {
  await audit(user.email, `login-${method}`, "", user.id);
  const { mfaRequiredForRole, MFA_GRACE_DAYS, mfaConfigured } = await import("./mfa");
  if (mfaRequiredForRole(user.role) && !(method === "passkey" && user.mfaEnabledAt)) {
    if (user.mfaEnabledAt) {
      await createSession(user.id, user.role, { mfaPending: true, remember, authMethod: method });
      return "/login/mfa";
    }
    let grace = user.mfaGraceUntil;
    if (!grace) {
      grace = new Date(Date.now() + MFA_GRACE_DAYS * 86400000);
      await db.user.update({ where: { id: user.id }, data: { mfaGraceUntil: grace } }).catch(() => {});
    }
    if (grace < new Date() && mfaConfigured()) {
      await createSession(user.id, user.role, { mfaPending: true, remember, authMethod: method });
      return "/login/mfa";
    }
    await createSession(user.id, user.role, { remember, authMethod: method });
    return `/admin/settings?notice=${encodeURIComponent(`Two-factor authentication is required for your role. Please set it up below by ${grace.toISOString().slice(0, 10)}.`)}#security`;
  }
  await createSession(user.id, user.role, { remember, authMethod: method });
  return safeNext(next) || (user.role !== "CLIENT" ? "/admin" : "/dashboard");
}

/** Google account -> local user. Link by googleSub first; else verified
 *  email match links (Google verified it); else create CLIENT only —
 *  Google login can never mint staff. */
export async function googleUser(sub: string, email: string, name: string) {
  const bySub = await db.user.findUnique({ where: { googleSub: sub } });
  if (bySub) return bySub.disabled ? null : bySub;
  const byEmail = await db.user.findUnique({ where: { email } });
  if (byEmail) {
    if (byEmail.disabled) return null;
    if (byEmail.googleSub && byEmail.googleSub !== sub) return null;
    // Pre-hijacking guard: never auto-link to a local account whose email
    // was never verified (attacker may have pre-registered victim's email).
    // Such users log in with password, then link Google from Security page.
    if (!byEmail.emailVerifiedAt) return null;
    const claimed = await db.user.updateMany({
      where: { id: byEmail.id, googleSub: null }, data: { googleSub: sub },
    });
    if (claimed.count !== 1) return null;
    await audit(email, "google-linked", "", byEmail.id);
    return db.user.findUnique({ where: { id: byEmail.id } });
  }
  return db.user.create({
    data: {
      name: name.slice(0, 80) || email.split("@")[0], email, googleSub: sub,
      passwordHash: await hashPassword(randomBytes(32).toString("hex")),
      role: "CLIENT", emailVerifiedAt: new Date(),
    },
  }).catch(() => null);
}

// --- Passkey challenges: hashed, single-use, 5-minute expiry ---
export async function saveChallenge(kind: string, challenge: string, userId?: string) {
  await db.authChallenge.deleteMany({ where: { expiresAt: { lt: new Date() } } }).catch(() => {});
  await db.authChallenge.create({
    data: { kind, challengeHash: hashToken(challenge), userId: userId ?? null, expiresAt: new Date(Date.now() + 300000) },
  });
}
export async function consumeChallenge(kind: string, challenge: string) {
  const row = await db.authChallenge.findUnique({ where: { challengeHash: hashToken(challenge) } });
  if (!row || row.kind !== kind || row.expiresAt < new Date()) return null;
  const del = await db.authChallenge.deleteMany({ where: { id: row.id } });
  return del.count === 1 ? row : null; // single-use even under parallel replay
}
export const challengeFromClientData = (clientDataJSON: string) => {
  try {
    const parsed = JSON.parse(Buffer.from(clientDataJSON, "base64url").toString("utf8"));
    return typeof parsed.challenge === "string" ? parsed.challenge : "";
  } catch { return ""; }
};
export const sha256hex = (s: string) => createHash("sha256").update(s).digest("hex");

/** Re-auth for adding/removing login methods: fresh session (<10m) OR
 *  password/TOTP. A stolen long session alone cannot mint a passkey. */
export async function reauthOk(userId: string, sessionId: string, credential: string): Promise<boolean> {
  const session = await db.session.findUnique({ where: { id: sessionId }, select: { createdAt: true, stepUpUntil: true } });
  if (session && Date.now() - session.createdAt.getTime() < 600000) return true;
  if (session?.stepUpUntil && session.stepUpUntil > new Date()) return true;
  if (!credential) return false;
  const { reserveCap } = await import("./ratelimit");
  if (!(await reserveCap(`reauth:${userId}`, 10, 900000, true))) return false;
  const row = await db.user.findUnique({ where: { id: userId }, select: { passwordHash: true, mfaEnabledAt: true } });
  if (!row) return false;
  const { verifyPassword, verifyMfaCode } = await import("./auth");
  return (await verifyPassword(credential, row.passwordHash))
    || (!!row.mfaEnabledAt && await verifyMfaCode(userId, credential));
}
export async function ipRateOk(kind: string, limit: number): Promise<boolean> {
  const { clientIp } = await import("./auth");
  const { reserveCap } = await import("./ratelimit");
  const ip = await clientIp();
  return reserveCap(`easy-auth:${kind}:${ip || "unknown"}`, limit, 900000, true);
}
