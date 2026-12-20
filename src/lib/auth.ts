import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import { db } from "./db";
import { can, isStaff, type Permission } from "./rbac";
import {
  consumeRecoveryCode, decryptSecret, mfaConfigured, mfaRequiredForRole,
  parseRecoveryHashes, stepUpValid, STEP_UP_MINUTES, verifyTotp,
} from "./mfa";

const COOKIE = "al_session";
export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");
export const hashPassword = (p: string) => bcrypt.hash(p, 10);
export const verifyPassword = (p: string, h: string) => bcrypt.compare(p, h);

// Compared against when the email does not exist, so login timing does not
// reveal whether an account exists. Not a real credential.
export const DUMMY_PASSWORD_HASH = "$2b$10$1NTb/jlCuoZ/3ILj8/F8POrOJLx4Lg95mX1KDjmoxHtAJo7cQMu7q";

export const cookieSecure = () => process.env.NODE_ENV === "production";

/**
 * Return-to allowlist: only same-site paths, never auth pages (loop) and
 * never protocol-relative or backslash tricks. Preserves the plan/template
 * a guest chose before login/signup.
 */
export function safeNext(raw: string | null | undefined): string {
  const v = String(raw ?? "").trim();
  // Reject control characters: browsers strip tabs/newlines in URLs, so
  // "/\t/evil.example" would otherwise become an off-site redirect.
  if (/[\u0000-\u0020\u007f]/.test(v)) return "";
  if (!v.startsWith("/") || v.startsWith("//") || v.includes("\\") || v.length > 300) return "";
  if (/^\/(login|signup|forgot|reset)(\/|$|\?)/.test(v)) return "";
  return v;
}

export async function clientIp(): Promise<string> {
  try {
    const h = await headers();
    // Platform-trusted header first (Vercel sets x-real-ip); XFF last hop
    // is the closest proxy, first entry is client-spoofable.
    const real = h.get("x-real-ip")?.trim();
    if (real) return real.slice(0, 64);
    const parts = (h.get("x-forwarded-for") ?? "").split(",").map((x) => x.trim()).filter(Boolean);
    return (parts[parts.length - 1] ?? "").slice(0, 64);
  } catch { return ""; }
}

export function sessionHours(role: string, opts: { mfaPending?: boolean; remember?: boolean } = {}) {
  if (opts.mfaPending) return 0.25;
  if (isStaff(role)) {
    // Owner/Admin trusted-device remember-me: 7 days. Other staff stay 12h.
    // Step-up MFA still gates refund/team regardless of session length.
    return opts.remember && ["OWNER","ADMIN"].includes(role.toUpperCase()) ? 24 * 7 : 12;
  }
  return opts.remember ? 24 * 30 : 24 * 7;
}
export async function createSession(userId: string, role: string, opts: { mfaPending?: boolean; remember?: boolean; authMethod?: string } = {}) {
  const token = randomBytes(32).toString("hex");
  const hours = sessionHours(role, opts);
  // Clean expired sessions for this user on each login.
  await db.session.deleteMany({ where: { userId, expiresAt: { lt: new Date() } } }).catch(() => {});
  await db.session.create({
    data: { userId, tokenHash: hashToken(token), mfaPending: !!opts.mfaPending, remember: !!opts.remember, authMethod: opts.authMethod ?? "password", expiresAt: new Date(Date.now() + hours * 3600000) },
  });
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", path: "/",
    maxAge: hours * 3600, secure: cookieSecure(),
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  jar.delete({ name: COOKIE, path: "/" });
}

/** Current user, with passwordHash never loaded. */
export async function currentUser() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      id: true, expiresAt: true, mfaPending: true, stepUpUntil: true,
      user: {
        select: {
          id: true, name: true, email: true, phone: true, role: true,
          disabled: true, createdAt: true, emailVerifiedAt: true, mustChangePassword: true,
          mfaEnabledAt: true, mfaGraceUntil: true,
        },
      },
    },
  });
  // An MFA-pending session grants nothing beyond /login/mfa.
  if (!session || session.mfaPending || session.expiresAt < new Date() || session.user.disabled) return null;
  // MFA recheck on every request, not just login: a role promotion into a
  // required role (or grace expiring mid-session) ends full access until
  // enrollment. Re-login creates the MFA-pending enrollment session, so
  // this never hard-locks the account. Only enforced when enrollment is
  // actually possible (key set) — same rule as login.
  if (mfaRequiredForRole(session.user.role) && !session.user.mfaEnabledAt
      && mfaConfigured()
      && session.user.mfaGraceUntil && session.user.mfaGraceUntil < new Date())
    return null;
  return { ...session.user, sessionId: session.id, stepUpUntil: session.stepUpUntil };
}

/** API guard: a temporary password (mustChangePassword) grants nothing
 *  beyond the change-password screen — every authenticated API route
 *  returns 403 until it is changed. Pages use requireUser's redirect. */
export const mustChangePasswordBlocked = (u: { mustChangePassword?: boolean } | null) =>
  !!u?.mustChangePassword;

export async function requireUser() {
  const user = await currentUser();
  if (!user) {
    // Preserve intent: middleware stamps the requested path so login/signup
    // can return the user to the plan/template they chose.
    let next = "";
    try { next = safeNext((await headers()).get("x-pathname")); } catch { /* no header */ }
    redirect(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  }
  if (user!.mustChangePassword) {
    let path = "";
    try { path = (await headers()).get("x-pathname") ?? ""; } catch { /* */ }
    if (!path.startsWith("/dashboard/change-password"))
      redirect("/dashboard/change-password");
  }
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (!isStaff(user.role)) {
    // Signed in as a client: never silently bounce to the client
    // dashboard (owner clicked Admin and landed in a client account
    // with no explanation). Send them to the login form with the
    // reason stated and the admin page preserved as the return path;
    // signing in with the admin account replaces the client session.
    let next = "/admin";
    try { next = safeNext((await headers()).get("x-pathname")) || "/admin"; } catch { /* no header */ }
    const msg = `You are signed in as a client (${user.email}). The admin panel needs the admin account — log in with that email below.`;
    redirect(`/login?next=${encodeURIComponent(next)}&error=${encodeURIComponent(msg)}`);
  }
  return user;
}

/** Server-side permission gate (docs/48). Deny-by-default; UI hiding is not a control. */
export async function requirePermission(perm: Permission) {
  const user = await requireUser();
  if (!can(user.role, perm)) redirect("/admin?error=" + encodeURIComponent("You do not have permission for that action."));
  return user;
}

/** Rate limit by email AND by IP (rotating emails does not defeat it). */
export async function rateLimited(email: string, kind: string, max: number, windowMin: number) {
  const since = new Date(Date.now() - windowMin * 60000);
  const ip = await clientIp();
  // Failures only count since the last success for this email, so a real
  // user who logs in correctly is not locked out by earlier typos.
  const lastSuccess = await db.authAttempt.findFirst({
    where: { email: email.toLowerCase(), kind, success: true },
    orderBy: { createdAt: "desc" }, select: { createdAt: true },
  }).catch(() => null);
  const emailSince = lastSuccess && lastSuccess.createdAt > since ? lastSuccess.createdAt : since;
  const [byEmail, byIp] = await Promise.all([
    db.authAttempt.count({
      where: { email: email.toLowerCase(), kind, success: false, createdAt: { gte: emailSince } },
    }),
    ip
      ? db.authAttempt.count({ where: { ip, kind, success: false, createdAt: { gte: since } } })
      : Promise.resolve(0),
  ]);
  // Hard email lockout is weaponisable (anyone can lock a victim out), so
  // the email threshold only bites with IP correlation or a large total.
  return byIp >= max * 4 || (byEmail >= max && byIp >= max);
}

/** Successful-signup cap per IP: rotating emails must not mint unlimited
 *  free accounts (each account carries AI/support/checkout quotas). */
export async function signupIpCapped(): Promise<boolean> {
  const ip = await clientIp();
  if (!ip) return process.env.NODE_ENV === "production"; // fail closed in prod
  const { reserveCap } = await import("./ratelimit");
  return !(await reserveCap(`signup-ip:${ip}`, 20, 86400000, true));
}

export async function recordAttempt(email: string, kind: string, success: boolean) {
  const ip = await clientIp();
  await db.authAttempt
    .create({ data: { email: email.toLowerCase(), kind, success, ip } })
    .catch(() => {});
  // Prune old attempts so the table cannot grow without bound.
  await db.authAttempt
    .deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 7 * 86400000) } } })
    .catch(() => {});
}

/** User behind an MFA-pending session (password proven, MFA owed), else null.
 *  Only the /login/mfa screen and its actions may use this. */
export async function pendingMfaUser() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      id: true, expiresAt: true, mfaPending: true, stepUpUntil: true,
      user: { select: { id: true, name: true, email: true, role: true, disabled: true, mfaEnabledAt: true } },
    },
  });
  if (!session || !session.mfaPending || session.expiresAt < new Date() || session.user.disabled) return null;
  return { ...session.user, sessionId: session.id, stepUpUntil: session.stepUpUntil };
}

/** Promote the current MFA-pending session to a full staff session. */
export async function completeMfaSession(sessionId: string, role: string) {
  const existing = await db.session.findUnique({ where: { id: sessionId }, select: { remember: true } }).catch(() => null);
  const hours = sessionHours(role, { remember: !!existing?.remember });
  await db.session.update({
    where: { id: sessionId },
    data: { mfaPending: false, expiresAt: new Date(Date.now() + hours * 3600000) },
  });
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) jar.set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: hours * 3600, secure: cookieSecure(),
  });
}

/**
 * Check a TOTP or recovery code for an enrolled user. On success the code
 * is burned: TOTP counters at/below the accepted one are rejected on reuse
 * and recovery codes are removed. Returns false on any failure, including
 * a missing encryption key (fail closed, never bypass).
 */
export async function verifyMfaCode(userId: string, code: string): Promise<boolean> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { mfaSecretEnc: true, mfaEnabledAt: true, mfaRecoveryHashes: true, mfaLastCounter: true },
  });
  if (!user?.mfaEnabledAt || !user.mfaSecretEnc) return false;
  const clean = String(code ?? "").trim();
  if (/^\d{6}$/.test(clean.replace(/\s/g, ""))) {
    let secret: string;
    try { secret = decryptSecret(user.mfaSecretEnc); } catch { return false; }
    const counter = verifyTotp(secret, clean, Date.now(), user.mfaLastCounter);
    if (counter === null) return false;
    // Claim the counter atomically so parallel replays cannot both pass.
    const claimed = await db.user.updateMany({
      where: { id: userId, mfaLastCounter: { lt: counter } },
      data: { mfaLastCounter: counter },
    });
    return claimed.count === 1;
  }
  const remaining = consumeRecoveryCode(parseRecoveryHashes(user.mfaRecoveryHashes), clean);
  if (!remaining) return false;
  const claimed = await db.user.updateMany({
    where: { id: userId, mfaRecoveryHashes: user.mfaRecoveryHashes },
    data: { mfaRecoveryHashes: JSON.stringify(remaining) },
  });
  return claimed.count === 1;
}

/**
 * Step-up gate for sensitive actions (refund approve, team disable/role
 * change). Passes when this session re-authenticated within STEP_UP_MINUTES,
 * or when the form carries a fresh password/TOTP in `stepUp` (which then
 * opens the window). Otherwise redirects back with an honest error — the
 * action does not run.
 */
export async function assertStepUp(
  user: { id: string; sessionId: string; stepUpUntil: Date | null },
  fd: FormData, backPath: string,
): Promise<void> {
  if (stepUpValid(user.stepUpUntil)) return;
  const credential = String(fd.get("stepUp") ?? "");
  const fail = (message?: string) => redirect(
    `${backPath}${backPath.includes("?") ? "&" : "?"}error=${encodeURIComponent(
      message ?? `For security, confirm it is you first: enter your password or authenticator code in the step-up field, then retry. Confirmation lasts ${STEP_UP_MINUTES} minutes.`)}`);
  if (!credential || credential.length > 128) fail(); // bcrypt CPU guard
  const row = await db.user.findUnique({
    where: { id: user.id }, select: { email: true, passwordHash: true, mfaEnabledAt: true },
  });
  // Brute-force guard: a hijacked session must not get unlimited password/
  // TOTP guesses. Atomic bucket, fail-closed; every failure is audited.
  const { reserveCap } = await import("./ratelimit");
  if (!(await reserveCap(`stepup:${user.id}`, 10, 900000, true))) {
    await db.auditLog.create({
      data: { actor: row?.email ?? user.id, actorId: user.id, action: "step-up-locked", detail: backPath },
    }).catch(() => {});
    fail("Too many confirmation attempts. Please wait 15 minutes, then try again.");
  }
  const ok = row && (await verifyPassword(credential, row.passwordHash)
    || (!!row.mfaEnabledAt && await verifyMfaCode(user.id, credential)));
  if (!ok) {
    await db.auditLog.create({
      data: { actor: row?.email ?? user.id, actorId: user.id, action: "step-up-failed", detail: backPath },
    }).catch(() => {});
    fail();
  }
  await db.session.update({
    where: { id: user.sessionId },
    data: { stepUpUntil: new Date(Date.now() + STEP_UP_MINUTES * 60000) },
  });
  await db.auditLog.create({
    data: { actor: row!.email, actorId: user.id, action: "step-up-ok", detail: backPath },
  }).catch(() => {});
}
