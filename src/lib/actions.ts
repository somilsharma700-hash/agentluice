"use server";

import { redirect } from "next/navigation";
import { randomBytes } from "crypto";
import { z } from "zod";
import { db, audit, emitEvent } from "./db";
import {
  createSession, destroySession, hashPassword, verifyPassword, requireUser,
  requirePermission, hashToken, rateLimited, recordAttempt, signupIpCapped, DUMMY_PASSWORD_HASH,
  safeNext, currentUser, assertStepUp,
} from "./auth";
import { appUrl, emailConfigured, sendEmail, notifyTeam } from "./integrations";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
// Passwords are never trimmed: the password set is the password checked.
const raw = (fd: FormData, k: string) => String(fd.get(k) ?? "");

const err = (path: string, message: string) => `${path}?error=${encodeURIComponent(message)}`;
const note = (path: string, message: string) => `${path}?notice=${encodeURIComponent(message)}`;

// Per-user hourly creation limits (abuse/cost control). Generous for real
// use; they exist so one free account cannot flood the database or queues.
const HOURLY_LIMITS = { feedback: 20 } as const;
async function hourlyCount(kind: keyof typeof HOURLY_LIMITS, userId: string): Promise<number> {
  const since = new Date(Date.now() - 3600000);
  return db.feedback.count({ where: { userId, createdAt: { gte: since } } });
}

/** Ownership check for the one remaining workspace-linked client action
 *  (feedback). The retired workspace/consultant/brief actions were deleted
 *  in the audit-B fix round — exported server actions are public endpoints,
 *  so dead exports are attack surface (Next.js server-actions guide). */
async function ownedWorkspace(userId: string, id: string) {
  const ws = await db.workspace.findFirst({ where: { id, ownerId: userId }, select: { id: true } });
  if (!ws) redirect(err("/dashboard", "That workspace was not found."));
  return ws!;
}

// ---------- Auth ----------
export async function signupAction(fd: FormData) {
  const parsed = z.object({
    name: z.string().min(2).max(80),
    email: z.string().email().max(160),
    password: z.string().min(8).max(128),
  }).safeParse({ name: str(fd, "name"), email: str(fd, "email").toLowerCase(), password: raw(fd, "password") });
  const next = safeNext(str(fd, "next"));
  const signupErr = (m: string) => err("/signup", m) + (next ? `&next=${encodeURIComponent(next)}` : "");
  if (!parsed.success) {
    // Field-level wording so the form can mark the exact field;
    // account-existence wording below stays generic on purpose.
    const bad = new Set(parsed.error.issues.map((i) => String(i.path[0] ?? "")));
    redirect(signupErr(
      bad.has("name") ? "Please enter your name (at least 2 characters)."
      : bad.has("email") ? "Please enter a valid email address."
      : "Please use a password of at least 8 characters."));
  }
  const { name, email, password } = parsed.data;
  if (await rateLimited(email, "SIGNUP", 5, 60)) redirect(signupErr("Too many attempts. Please try again in an hour."));
  if (await signupIpCapped()) redirect(signupErr("Too many accounts created from this connection today. Please try again tomorrow or contact support."));
  const exists = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (exists) {
    await hashPassword(password); // equalise timing: do not reveal the email exists
    await recordAttempt(email, "SIGNUP", false);
    // Generic wording: do not confirm whether the email is registered.
    redirect(signupErr("We could not create an account with those details. If you already have an account, log in instead."));
  }
  const user = await db.user.create({
    data: { name, email, passwordHash: await hashPassword(password), role: "CLIENT" }, // never ADMIN
  }).catch(() => null);
  if (!user) {
    await recordAttempt(email, "SIGNUP", false);
    redirect(signupErr("We could not create an account with those details. If you already have an account, log in instead."));
  }
  await recordAttempt(email, "SIGNUP", true);
  // Earlier enquiries are NOT auto-linked: email is unverified at signup,
  // so linking would let anyone inherit another person's leads.
  await audit(email, "signup", "", user!.id);
  await emitEvent("signup", user!.id);
  if (emailConfigured()) {
    const token = randomBytes(32).toString("hex");
    await db.emailVerification.create({
      data: { userId: user!.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + 86400000) },
    }).catch(() => {});
    await sendEmail(email, "Verify your AgentLuice email",
      `Confirm this email to activate checkout, publishing and domain setup:\n${appUrl()}/verify/${token}\n\nLink valid for 24 hours.`).catch(() => false);
  }
  await createSession(user!.id, user!.role);
  if (next) redirect(next);
  // Carry a chosen example starting point through to the dashboard prefill.
  const title = str(fd, "title").slice(0, 120);
  const idea = str(fd, "idea").slice(0, 1000);
  if (title || idea) {
    const q = new URLSearchParams({ ...(title ? { title } : {}), ...(idea ? { idea } : {}) });
    redirect(`/dashboard?${q}#create`);
  }
  redirect("/dashboard");
}

export async function loginAction(fd: FormData) {
  const next = safeNext(str(fd, "next"));
  const email = str(fd, "email").toLowerCase();
  const password = raw(fd, "password");
  const { reserveCap } = await import("./ratelimit");
  const { clientIp } = await import("./auth");
  const ip = await clientIp();
  // Atomic attempt reservation BEFORE bcrypt: parallel bursts cannot all
  // pass a count-then-act check. Per IP+email so a victim cannot be locked
  // out by a stranger on another connection.
  if (!(await reserveCap(`login:${ip}:${email}`, 30, 900000, true)))
    redirect(err("/login", "Too many attempts. Please try again in 15 minutes.") + (next ? `&next=${encodeURIComponent(next)}` : ""));
  if (await rateLimited(email, "LOGIN", 8, 15)) redirect(err("/login", "Too many failed attempts. Please try again in 15 minutes.") + (next ? `&next=${encodeURIComponent(next)}` : ""));
  const user = await db.user.findUnique({
    where: { email },
    select: { id: true, email: true, role: true, disabled: true, passwordHash: true, mfaEnabledAt: true, mfaGraceUntil: true },
  });
  // Always run a bcrypt comparison (dummy hash for unknown emails) so the
  // response time does not reveal whether the account exists.
  // Passwords are capped at 128 chars when set; anything longer can never
  // match, so skip bcrypt (CPU DoS guard) but keep the same error/timing shape.
  const passwordOk = password.length <= 128
    ? await verifyPassword(password, user?.passwordHash ?? DUMMY_PASSWORD_HASH)
    : (await verifyPassword(password.slice(0, 128), DUMMY_PASSWORD_HASH), false);
  if (!user || user.disabled || !passwordOk) {
    await recordAttempt(email, "LOGIN", false);
    redirect(err("/login", "Email or password is incorrect.") + (next ? `&next=${encodeURIComponent(next)}` : ""));
  }
  await recordAttempt(email, "LOGIN", true);
  await audit(email, "login", "", user!.id);
  // MFA for OWNER/ADMIN/FINANCE/MANAGER: enrolled accounts owe a second
  // factor before the session grants anything. Not-yet-enrolled accounts
  // get a grace window to enroll from Settings; after it, sign-in lands on
  // the enrollment screen only — never a hard lockout.
  const { mfaRequiredForRole, MFA_GRACE_DAYS, mfaConfigured } = await import("./mfa");
  if (mfaRequiredForRole(user!.role)) {
    if (user!.mfaEnabledAt) {
      await createSession(user!.id, user!.role, { mfaPending: true, remember: fd.get("remember")==="on" });
      redirect("/login/mfa");
    }
    if (!user!.mfaGraceUntil) {
      const graceUntil = new Date(Date.now() + MFA_GRACE_DAYS * 86400000);
      await db.user.update({ where: { id: user!.id }, data: { mfaGraceUntil: graceUntil } }).catch(() => {});
      user!.mfaGraceUntil = graceUntil;
    }
    // Only restrict once enrollment is actually possible (key set);
    // otherwise the grace login continues — never lock the owner out
    // because of a missing server setting.
    if (user!.mfaGraceUntil < new Date() && mfaConfigured()) {
      await createSession(user!.id, user!.role, { mfaPending: true, remember: fd.get("remember")==="on" });
      redirect("/login/mfa");
    }
    await createSession(user!.id, user!.role, { remember: fd.get("remember")==="on" });
    // Land on Overview like every other staff login; the MFA setup
    // reminder shows as a banner there (admin/page.tsx) instead of
    // hijacking the landing screen to Settings.
    redirect(next || "/admin");
  }
  await createSession(user!.id, user!.role, { remember: fd.get("remember")==="on" });
  redirect(next || (user!.role !== "CLIENT" ? "/admin" : "/dashboard"));
}

export async function logoutAction() {
  const user = await currentUser();
  if (user) await audit(user.email, "logout", "", user.id);
  await destroySession();
  redirect("/");
}

/**
 * The on-screen dev reset link is for local testing only. It is impossible
 * on a Vercel deployment (VERCEL / VERCEL_ENV are set there) regardless of
 * ALLOW_DEV_RESET_LINK, and off everywhere unless that flag is exactly "1".
 */
function devResetLinkAllowed(): boolean {
  if (process.env.VERCEL || process.env.VERCEL_ENV) return false;
  return process.env.ALLOW_DEV_RESET_LINK === "1";
}

export async function forgotAction(fd: FormData) {
  const email = str(fd, "email").toLowerCase();
  if (await rateLimited(email, "RESET", 5, 60)) redirect("/forgot?sent=1");
  await recordAttempt(email, "RESET", false);
  // Per-email mail cap regardless of source IP: rotating IPs must not be
  // able to bomb one inbox with reset mail. Response stays identical.
  const { reserveCap } = await import("./ratelimit");
  if (!(await reserveCap(`reset-mail:${email}`, 3, 3600000, true))) redirect("/forgot?sent=1");
  const user = await db.user.findUnique({ where: { email }, select: { id: true, disabled: true } });
  let devLink = "";
  if (user && !user.disabled) {
    const token = randomBytes(32).toString("hex");
    // Only one live reset link at a time.
    await db.passwordReset.updateMany({
      where: { userId: user.id, usedAt: null }, data: { usedAt: new Date() },
    }).catch(() => {});
    await db.passwordReset.create({
      data: { userId: user.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + 3600000) },
    });
    await audit(email, "password-reset-requested", "", user.id);
    if (emailConfigured()) {
      await sendEmail(email, "Reset your AgentLuice password",
        `Use this link within one hour to set a new password:\n${appUrl()}/reset/${token}\n\nIf you did not ask for this, ignore this email.`).catch(() => false);
    } else {
      // No email provider yet: alert the team so support can reset manually.
      await notifyTeam("Password reset requested", `${email} requested a password reset. Email delivery is not connected; reset it from Admin → Users.`).catch(() => false);
      // notifyTeam is a no-op without email, so leave an admin-visible
      // support ticket too — a reset request must never dead-end silently.
      const open = await db.supportTicket.findFirst({ where: { userId: user.id, subject: "Password reset help", status: "OPEN" } }).catch(() => null);
      if (!open) await db.supportTicket.create({ data: { userId: user.id, subject: "Password reset help", body: "Client requested a password reset but email delivery is not connected. Set a temporary password from Admin → Users and share it safely." } }).catch(() => {});
      if (devResetLinkAllowed()) {
      // Local development only; never on a deployed site.
        devLink = `/reset/${token}`;
      }
    }
  }
  redirect("/forgot?sent=1" + (devLink ? `&dev=${encodeURIComponent(devLink)}` : ""));
}

export async function resetAction(fd: FormData) {
  const token = str(fd, "token");
  const password = raw(fd, "password");
  if (password.length < 8 || password.length > 128)
    redirect(`/reset/${token}?error=` + encodeURIComponent("Password must be between 8 and 128 characters."));
  const reset = await db.passwordReset.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!reset || reset.usedAt || reset.expiresAt < new Date())
    redirect(err("/forgot", "That reset link is invalid or has expired. Please request a new one."));
  const newHash = await hashPassword(password);
  const claimed = await db.$transaction(async (tx) => {
    // Atomically claim this token: parallel submissions cannot both win.
    const claim = await tx.passwordReset.updateMany({
      where: { id: reset!.id, usedAt: null }, data: { usedAt: new Date() },
    });
    if (claim.count !== 1) return false;
    await tx.user.update({ where: { id: reset!.userId }, data: { passwordHash: newHash } });
    await tx.passwordReset.updateMany({ where: { userId: reset!.userId, usedAt: null }, data: { usedAt: new Date() } });
    await tx.session.deleteMany({ where: { userId: reset!.userId } });
    return true;
  });
  if (!claimed) redirect(err("/forgot", "That reset link is invalid or has expired. Please request a new one."));
  await audit(reset!.userId, "password-reset-done");
  redirect("/login?reset=1");
}

export async function resolveTicketAction(fd: FormData) {
  const admin = await requirePermission("support:edit");
  await db.supportTicket.updateMany({ where: { id: str(fd, "id") }, data: { status: "RESOLVED" } });
  await audit(admin.email, "support-resolve", str(fd, "id"), admin.id);
  redirect("/admin/support");
}

export async function reopenTicketAction(fd: FormData) {
  const admin = await requirePermission("support:edit");
  await db.supportTicket.updateMany({ where: { id: str(fd, "id"), status: "RESOLVED" }, data: { status: "OPEN" } });
  await audit(admin.email, "support-reopen", str(fd, "id"), admin.id);
  redirect("/admin/support");
}

// ---------- Admin ----------
export async function savePromptConfigAction(fd: FormData) {
  const admin = await requirePermission("settings:edit");
  const last = await db.promptConfig.findFirst({ orderBy: { version: "desc" } });
  const version = (last?.version ?? 0) + 1;
  await db.$transaction([
    db.promptConfig.updateMany({ data: { active: false } }),
    db.promptConfig.create({
      data: {
        version, active: true, createdBy: admin.email,
        systemPrompt: str(fd, "systemPrompt").slice(0, 8000) || last?.systemPrompt || "",
        model: ["fallback-deterministic", "gpt-4o-mini", "gpt-4o"].includes(str(fd, "model")) ? str(fd, "model") : "fallback-deterministic",
        temperature: Math.min(2, Math.max(0, Number(str(fd, "temperature")) || 0.4)),
        maxTokens: Math.min(4000, Math.max(100, Number(str(fd, "maxTokens")) || 700)),
        dailyUserCap: Math.min(10000, Math.max(1, Number(str(fd, "dailyUserCap")) || 50)),
        dailyWorkspaceCap: Math.min(10000, Math.max(1, Number(str(fd, "dailyWorkspaceCap")) || 30)),
      },
    }),
  ]);
  await audit(admin.email, "prompt-config-save", `v${version}`, admin.id);
  redirect("/admin/config?saved=1");
}

export async function rollbackPromptConfigAction(fd: FormData) {
  const admin = await requirePermission("settings:edit");
  const version = Number(str(fd, "version"));
  const target = await db.promptConfig.findUnique({ where: { version } });
  if (!target) redirect("/admin/config");
  await db.$transaction([
    db.promptConfig.updateMany({ data: { active: false } }),
    db.promptConfig.update({ where: { version }, data: { active: true } }),
  ]);
  await audit(admin.email, "prompt-config-rollback", `v${version}`, admin.id);
  redirect("/admin/config?rolled=1");
}

export async function toggleUserDisabledAction(fd: FormData) {
  const admin = await requirePermission("team:edit");
  await assertStepUp(admin, fd, "/admin/users"); // disable/enable = step-up
  const target = await db.user.findUnique({
    where: { id: str(fd, "id") },
    select: { id: true, email: true, role: true, disabled: true },
  });
  if (target && target.role === "CLIENT") {
    await db.user.update({ where: { id: target.id }, data: { disabled: !target.disabled } });
    if (!target.disabled) await db.session.deleteMany({ where: { userId: target.id } });
    await audit(admin.email, "user-disable-toggle", target.email, admin.id);
  }
  redirect("/admin/users");
}

// ---------- Feedback ----------
export async function submitFeedbackAction(fd: FormData) {
  const user = await requireUser();
  const workspaceId = str(fd, "workspaceId") || null;
  if (workspaceId) await ownedWorkspace(user.id, workspaceId);
  const targetType = str(fd, "targetType");
  const rating = str(fd, "rating");
  if (!["consultant", "brief"].includes(targetType) || !["helpful", "not"].includes(rating))
    redirect(workspaceId ? `/dashboard/w/${workspaceId}#feedback` : "/dashboard");
  if ((await hourlyCount("feedback", user.id)) >= HOURLY_LIMITS.feedback)
    redirect((workspaceId ? err(`/dashboard/w/${workspaceId}`, "You have sent several feedback notes in the last hour. Please wait a little before sending another.") + "#feedback"
      : err("/dashboard", "You have sent several feedback notes in the last hour. Please wait a little before sending another.")));
  await db.feedback.create({
    data: { userId: user.id, workspaceId, targetType, rating, note: str(fd, "note").slice(0, 1000) },
  });
  await audit(user.email, "feedback-submit", `${targetType}:${rating}`, user.id);
  redirect(workspaceId ? `/dashboard/w/${workspaceId}?feedback=1#feedback` : "/dashboard?feedback=1");
}

/** Owner/Admin ONLY sets a new password for a locked-out client.
 *  team:edit exists only on OWNER/ADMIN in the RBAC matrix — SUPPORT
 *  and MANAGER must use adminSendPasswordResetLinkAction instead, so
 *  no staff member ever knows a client's password (docs/48/49). */
export async function adminResetUserPasswordAction(fd: FormData) {
  const admin = await requirePermission("team:edit");
  await assertStepUp(admin, fd, "/admin/users"); // setting a known password = step-up
  const target = await db.user.findUnique({
    where: { id: str(fd, "id") },
    select: { id: true, email: true, role: true },
  });
  if (!target || target.role !== "CLIENT") redirect(err("/admin/users", "User not found."));
  const password = raw(fd, "password");
  if (password.length < 8 || password.length > 128)
    redirect(err("/admin/users", "The new password must be between 8 and 128 characters."));
  await db.$transaction([
    db.user.update({ where: { id: target!.id }, data: { passwordHash: await hashPassword(password), mustChangePassword: true } }),
    db.session.deleteMany({ where: { userId: target!.id } }),
    db.passwordReset.updateMany({ where: { userId: target!.id, usedAt: null }, data: { usedAt: new Date() } }),
  ]);
  await audit(admin.email, "admin-password-reset", target!.email, admin.id);
  redirect("/admin/users?notice=" + encodeURIComponent(`Password reset for ${target!.email}. Share it with the client through a safe channel and ask them to change it.`));
}

/** Support/manager flow: email the client a one-hour reset link.
 *  The link is never shown to staff. If email is not connected, say so
 *  honestly — the fallback is the Owner/Admin direct reset above. */
export async function adminSendPasswordResetLinkAction(fd: FormData) {
  const admin = await requirePermission("support:edit");
  const target = await db.user.findUnique({
    where: { id: str(fd, "id") },
    select: { id: true, email: true, role: true, disabled: true },
  });
  if (!target || target.role !== "CLIENT") redirect(err("/admin/users", "User not found."));
  if (target!.disabled) redirect(err("/admin/users", "That account is disabled. Enable it before sending a reset link."));
  if (!emailConfigured())
    redirect(err("/admin/users", "Email is not connected, so no reset link can be sent. Ask the Owner/Admin to set a temporary password, or connect email first."));
  const { reserveCap } = await import("./ratelimit");
  if (!(await reserveCap(`admin-reset-link:${target!.id}`, 3, 3600000, true)))
    redirect(err("/admin/users", "Too many reset links for this client in the last hour. Please wait."));
  const token = randomBytes(32).toString("hex");
  await db.passwordReset.updateMany({
    where: { userId: target!.id, usedAt: null }, data: { usedAt: new Date() },
  });
  await db.passwordReset.create({
    data: { userId: target!.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + 3600000) },
  });
  await audit(admin.email, "admin-password-reset-link", target!.email, admin.id);
  if (!emailConfigured())
    redirect(err("/admin/users",
      `Reset link created for ${target!.email}, but email is not connected so it could not be sent. Ask the Owner/Admin to set a temporary password, or connect email first.`));
  const sent = await sendEmail(target!.email, "Reset your AgentLuice password",
    `Our support team asked us to send you this link. Use it within one hour to set a new password:\n${appUrl()}/reset/${token}\n\nIf you did not ask for this, ignore this email — your password stays unchanged.`).catch(() => false);
  redirect(sent
    ? "/admin/users?notice=" + encodeURIComponent(`Password reset link emailed to ${target!.email}. It works for one hour; nobody on our team can see the new password.`)
    : err("/admin/users", `The reset email to ${target!.email} could not be sent. Please try again.`));
}

export async function verifyEmailAction(fd: FormData) {
  const token = str(fd, "token");
  const row = await db.emailVerification.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!row || row.usedAt || row.expiresAt < new Date())
    redirect(err("/login", "That verification link is invalid or has expired. Log in and request a new one from your dashboard."));
  const claimed = await db.emailVerification.updateMany({
    where: { id: row!.id, usedAt: null }, data: { usedAt: new Date() },
  });
  if (claimed.count !== 1) redirect(err("/login", "That verification link was already used."));
  await db.user.update({ where: { id: row!.userId }, data: { emailVerifiedAt: new Date() } });
  await audit(row!.userId, "email-verified");
  redirect(note("/dashboard", "Email verified. Checkout, publishing and domain setup are now unlocked."));
}

export async function resendVerificationAction() {
  const user = await requireUser();
  if (user.emailVerifiedAt) redirect(note("/dashboard", "Your email is already verified."));
  if (!emailConfigured())
    redirect(note("/dashboard", "Email delivery is being connected. Our team can verify your account from support."));
  const { reserveCap } = await import("./ratelimit");
  if (!(await reserveCap(`verify-resend:${user.id}`, 3, 3600000, true)))
    redirect(err("/dashboard", "Verification email already sent. Please wait a little."));
  const token = randomBytes(32).toString("hex");
  await db.emailVerification.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: new Date() } }).catch(() => {});
  await db.emailVerification.create({
    data: { userId: user.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + 86400000) },
  });
  await sendEmail(user.email, "Verify your AgentLuice email",
    `Confirm this email to activate checkout, publishing and domain setup:\n${appUrl()}/verify/${token}\n\nLink valid for 24 hours.`).catch(() => false);
  redirect(note("/dashboard", "Verification email sent. Check your inbox."));
}

export async function changePasswordAction(fd: FormData) {
  const user = await requireUser();
  const current = raw(fd, "current"), next = raw(fd, "next");
  if (next.length < 8 || next.length > 128)
    redirect(err("/dashboard/change-password", "New password must be between 8 and 128 characters."));
  const { reserveCap } = await import("./ratelimit");
  if (!(await reserveCap(`chpw:${user.id}`, 10, 3600000, true)))
    redirect(err("/dashboard/change-password", "Too many attempts. Please wait a little."));
  if (next === current)
    redirect(err("/dashboard/change-password", "New password must be different from the current one."));
  const row = await db.user.findUnique({ where: { id: user.id }, select: { passwordHash: true } });
  if (!row || !(await verifyPassword(current, row.passwordHash)))
    redirect(err("/dashboard/change-password", "Current password is incorrect."));
  await db.$transaction([
    db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(next), mustChangePassword: false } }),
    db.session.deleteMany({ where: { userId: user.id } }),
  ]);
  await audit(user.email, "password-changed", "", user.id);
  const { mfaRequiredForRole } = await import("./mfa");
  if (mfaRequiredForRole(user.role) && user.mfaEnabledAt) {
    await createSession(user.id, user.role, { mfaPending: true });
    redirect("/login/mfa");
  }
  await createSession(user.id, user.role);
  redirect(note("/dashboard", "Password changed. Other sessions were signed out."));
}
