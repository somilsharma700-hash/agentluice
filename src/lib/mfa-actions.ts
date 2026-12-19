"use server";

/* MFA enrollment / verification / recovery actions (docs/51 gap).
   Required for OWNER, ADMIN (legacy Owner), FINANCE and MANAGER; other
   staff may enroll voluntarily. Every action re-checks identity server-side;
   enrollment and recovery changes need step-up re-authentication. */

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { db, audit } from "./db";
import {
  assertStepUp, completeMfaSession, cookieSecure, currentUser,
  pendingMfaUser, verifyMfaCode,
} from "./auth";
import {
  decryptSecret, encryptSecret, generateRecoveryCodes, generateTotpSecret,
  mfaConfigured, mfaRequiredForRole, verifyTotp,
} from "./mfa";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const RECOVERY_COOKIE = "la_mfa_recovery";

/** Where enrollment happens for this request: settings when signed in,
 *  /login/mfa when the session is restricted pending enrollment. */
async function actor(): Promise<
  | { kind: "full"; user: NonNullable<Awaited<ReturnType<typeof currentUser>>>; back: string }
  | { kind: "pending"; user: NonNullable<Awaited<ReturnType<typeof pendingMfaUser>>>; back: string }
  | null
> {
  const full = await currentUser();
  if (full) return { kind: "full", user: full, back: "/admin/settings" };
  const pending = await pendingMfaUser();
  if (pending) return { kind: "pending", user: pending, back: "/login/mfa" };
  return null;
}

const backErr = (back: string, m: string) =>
  `${back}?error=${encodeURIComponent(m)}${back === "/admin/settings" ? "#security" : ""}`;

/** Begin enrollment: store a pending secret (encrypted). It only becomes
 *  active after a correct code proves the authenticator was set up. */
export async function startMfaEnrollmentAction(fd: FormData) {
  const a = await actor();
  if (!a) redirect("/login");
  if (!mfaConfigured())
    redirect(backErr(a!.back, "Two-factor setup is not available yet: the server encryption key (MFA_ENCRYPTION_KEY) has not been set in hosting settings. Nothing was changed."));
  const row = await db.user.findUnique({
    where: { id: a!.user.id }, select: { mfaEnabledAt: true, passwordHash: true },
  });
  if (row?.mfaEnabledAt) redirect(backErr(a!.back, "Two-factor authentication is already on for your account."));
  // A pending session just proved the password; a full session must step up,
  // so a hijacked session cannot silently attach an attacker's authenticator.
  if (a!.kind === "full") await assertStepUp(a!.user, fd, a!.back);
  const secret = generateTotpSecret();
  await db.user.update({
    where: { id: a!.user.id },
    data: { mfaPendingSecretEnc: encryptSecret(secret), mfaPendingShownAt: null },
  });
  await audit(a!.user.email, "mfa-enrollment-started", "", a!.user.id);
  revalidatePath(a!.back);
  redirect(`${a!.back}?notice=${encodeURIComponent("Add the key below to your authenticator app, then enter the 6-digit code to switch two-factor on.")}${a!.back === "/admin/settings" ? "#security" : ""}`);
}

/** Confirm enrollment with a code from the authenticator; issues recovery
 *  codes (shown once via a short-lived httpOnly cookie, stored hashed). */
export async function confirmMfaEnrollmentAction(fd: FormData) {
  const a = await actor();
  if (!a) redirect("/login");
  // Confirming enrollment binds an authenticator to the account: step-up
  // re-authentication required (full session: password/TOTP; pending
  // session: password again — the start-enrollment step-up window covers
  // a prompt confirm, so this is normally already satisfied).
  await assertStepUp(a!.user, fd, a!.back);
  const { reserveCap } = await import("./ratelimit");
  if (!(await reserveCap(`mfa-confirm:${a!.user.id}`, 10, 900000, true)))
    redirect(backErr(a!.back, "Too many attempts. Please try again in 15 minutes."));
  const row = await db.user.findUnique({
    where: { id: a!.user.id },
    select: { mfaPendingSecretEnc: true, mfaEnabledAt: true },
  });
  if (!row?.mfaPendingSecretEnc || row.mfaEnabledAt)
    redirect(backErr(a!.back, "Start two-factor setup first, then enter the code."));
  let secret = "";
  try { secret = decryptSecret(row!.mfaPendingSecretEnc!); } catch { /* key changed/missing */ }
  const counter = secret ? verifyTotp(secret, str(fd, "code")) : null;
  if (counter === null)
    redirect(backErr(a!.back, "That code did not match. Check your authenticator app and try the current code."));
  const { plain, hashes } = generateRecoveryCodes();
  await db.user.update({
    where: { id: a!.user.id },
    data: {
      mfaSecretEnc: row!.mfaPendingSecretEnc, mfaPendingSecretEnc: null, mfaPendingShownAt: null,
      mfaEnabledAt: new Date(), mfaGraceUntil: null,
      mfaRecoveryHashes: JSON.stringify(hashes), mfaLastCounter: counter!,
    },
  });
  await audit(a!.user.email, "mfa-enrolled", "", a!.user.id);
  const jar = await cookies();
  jar.set(RECOVERY_COOKIE, plain.join(" "), {
    httpOnly: true, sameSite: "lax", path: "/admin", maxAge: 600, secure: cookieSecure(),
  });
  if (a!.kind === "pending") await completeMfaSession(a!.user.sessionId, a!.user.role);
  revalidatePath("/admin/settings");
  redirect(`/admin/settings?notice=${encodeURIComponent("Two-factor authentication is on. Save your recovery codes below — they are shown once.")}#security`);
}

/** Second factor at sign-in (TOTP or a single-use recovery code). */
export async function verifyMfaLoginAction(fd: FormData) {
  const pending = await pendingMfaUser();
  if (!pending) redirect("/login");
  const { reserveCap } = await import("./ratelimit");
  if (!(await reserveCap(`mfa-login:${pending!.id}`, 10, 900000, true)))
    redirect(backErr("/login/mfa", "Too many attempts. Please try again in 15 minutes."));
  if (!pending!.mfaEnabledAt) redirect("/login/mfa");
  const ok = await verifyMfaCode(pending!.id, str(fd, "code"));
  if (!ok) {
    await audit(pending!.email, "mfa-login-failed", "", pending!.id);
    redirect(backErr("/login/mfa", "That code did not match. Try the current code from your authenticator app, or a recovery code."));
  }
  await audit(pending!.email, "mfa-login-ok", "", pending!.id);
  await completeMfaSession(pending!.sessionId, pending!.role);
  redirect("/admin");
}

/** New recovery codes (old ones stop working). Step-up required. */
export async function regenerateRecoveryCodesAction(fd: FormData) {
  const user = await currentUser();
  if (!user) redirect("/login");
  await assertStepUp(user!, fd, "/admin/settings");
  if (!user!.mfaEnabledAt) redirect(backErr("/admin/settings", "Two-factor authentication is not on yet."));
  const { plain, hashes } = generateRecoveryCodes();
  await db.user.update({ where: { id: user!.id }, data: { mfaRecoveryHashes: JSON.stringify(hashes) } });
  await audit(user!.email, "mfa-recovery-regenerated", "", user!.id);
  const jar = await cookies();
  jar.set(RECOVERY_COOKIE, plain.join(" "), {
    httpOnly: true, sameSite: "lax", path: "/admin", maxAge: 600, secure: cookieSecure(),
  });
  redirect(`/admin/settings?notice=${encodeURIComponent("New recovery codes issued. The old codes no longer work — save these now.")}#security`);
}

/** Switch MFA off. Required roles cannot: they reset via recovery codes or
 *  an Owner reset, then re-enroll — otherwise the requirement is theatre. */
export async function disableMfaAction(fd: FormData) {
  const user = await currentUser();
  if (!user) redirect("/login");
  await assertStepUp(user!, fd, "/admin/settings");
  if (mfaRequiredForRole(user!.role))
    redirect(backErr("/admin/settings", "Your role requires two-factor authentication, so it cannot be switched off. Use a recovery code, or ask the Owner to reset it so you can set it up again."));
  await db.user.update({
    where: { id: user!.id },
    data: { mfaSecretEnc: null, mfaPendingSecretEnc: null, mfaEnabledAt: null, mfaRecoveryHashes: "[]", mfaLastCounter: -1 },
  });
  await audit(user!.email, "mfa-disabled", "", user!.id);
  revalidatePath("/admin/settings");
  redirect(`/admin/settings?notice=${encodeURIComponent("Two-factor authentication is off.")}#security`);
}

/** Owner/Admin resets a team member's MFA (lost phone + no recovery codes).
 *  Step-up required; never yourself, never the Owner/Admin account. Their
 *  next sign-in goes through enrollment again (grace restarts). */
export async function adminResetMfaAction(fd: FormData) {
  const { requirePermission } = await import("./auth");
  const admin = await requirePermission("team:edit");
  await assertStepUp(admin, fd, "/admin/settings");
  const target = await db.user.findUnique({
    where: { id: str(fd, "id") }, select: { id: true, email: true, role: true },
  });
  if (!target || target.id === admin.id || ["OWNER", "ADMIN", "CLIENT"].includes(target.role))
    redirect(backErr("/admin/settings", "That account's two-factor setup cannot be reset from here."));
  await db.$transaction([
    db.user.update({
      where: { id: target!.id },
      data: {
        mfaSecretEnc: null, mfaPendingSecretEnc: null, mfaPendingShownAt: null, mfaEnabledAt: null,
        mfaRecoveryHashes: "[]", mfaLastCounter: -1, mfaGraceUntil: null,
      },
    }),
    db.session.deleteMany({ where: { userId: target!.id } }),
  ]);
  await audit(admin.email, "mfa-reset-by-admin", target!.email, admin.id);
  revalidatePath("/admin/settings");
  redirect(`/admin/settings?notice=${encodeURIComponent(`Two-factor reset for ${target!.email}. They were signed out and will set it up again at next sign-in.`)}#security`);
}

export async function clearRecoveryCodesAction() {
  const jar = await cookies();
  jar.delete({ name: RECOVERY_COOKIE, path: "/admin" });
  redirect("/admin/settings#security");
}

/** Recovery drill: prove a saved recovery code still works WITHOUT
 *  consuming it, and stamp the drill date (doc59 Owner lockout risk).
 *  Step-up + rate-limited; the code is checked against stored hashes only. */
export async function mfaRecoveryDrillAction(fd: FormData) {
  const user = await currentUser();
  if (!user) redirect("/login");
  await assertStepUp(user!, fd, "/admin/settings");
  const { reserveCap } = await import("./ratelimit");
  if (!(await reserveCap(`mfa-drill:${user!.id}`, 10, 900000, true)))
    redirect(backErr("/admin/settings", "Too many drill attempts. Please try again in 15 minutes."));
  const row = await db.user.findUnique({
    where: { id: user!.id }, select: { mfaEnabledAt: true, mfaRecoveryHashes: true },
  });
  if (!row?.mfaEnabledAt)
    redirect(backErr("/admin/settings", "Two-factor authentication is not on yet, so there is no recovery code to drill."));
  const { consumeRecoveryCode, parseRecoveryHashes } = await import("./mfa");
  const remaining = consumeRecoveryCode(parseRecoveryHashes(row!.mfaRecoveryHashes), str(fd, "code"));
  if (!remaining) {
    await audit(user!.email, "mfa-recovery-drill-failed", "", user!.id);
    redirect(backErr("/admin/settings", "That recovery code did not match. Check the saved codes — if they are lost, issue new recovery codes now while you are still signed in."));
  }
  // Drill only: hashes are NOT updated, the code stays usable for real.
  await db.user.update({ where: { id: user!.id }, data: { mfaRecoveryDrillAt: new Date() } });
  await audit(user!.email, "mfa-recovery-drill-ok", `${remaining!.length + 1} codes remain`, user!.id);
  revalidatePath("/admin/settings");
  redirect(`/admin/settings?notice=${encodeURIComponent(`Recovery drill passed — that code works and was not used up. ${remaining!.length + 1} recovery code(s) remain. Repeat this drill every few months.`)}#security`);
}
