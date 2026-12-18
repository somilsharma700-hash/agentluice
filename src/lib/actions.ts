"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { randomBytes } from "crypto";
import { z } from "zod";
import { db, audit, emitEvent } from "./db";
import {
  createSession, destroySession, hashPassword, verifyPassword, requireUser,
  requireAdmin, hashToken, rateLimited, recordAttempt, DUMMY_PASSWORD_HASH,
  cookieSecure, ADMIN_GRANT_COOKIE, ADMIN_GRANT_MINUTES, safeNext, currentUser,
} from "./auth";
import { SLOTS, extractFacts, isCorrection, sufficiency, buildBriefSections, buildRecommendations, BRIEF_SECTIONS } from "./consultant";
import { activeConfig, aiConfigured, capBlocked, consultReply, logAiCall } from "./ai";
import { appUrl, emailConfigured, sendEmail, notifyTeam } from "./integrations";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
// Passwords are never trimmed: the password set is the password checked.
const raw = (fd: FormData, k: string) => String(fd.get(k) ?? "");

const err = (path: string, message: string) => `${path}?error=${encodeURIComponent(message)}`;

// Per-user hourly creation limits (abuse/cost control). Generous for real
// use; they exist so one free account cannot flood the database or queues.
const HOURLY_LIMITS = { workspace: 10, ticket: 10, feedback: 20 } as const;
async function hourlyCount(kind: keyof typeof HOURLY_LIMITS, userId: string): Promise<number> {
  const since = new Date(Date.now() - 3600000);
  if (kind === "workspace") return db.workspace.count({ where: { ownerId: userId, createdAt: { gte: since } } });
  if (kind === "ticket") return db.supportTicket.count({ where: { userId, createdAt: { gte: since } } });
  return db.feedback.count({ where: { userId, createdAt: { gte: since } } });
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
  if (!parsed.success) redirect(signupErr("Please enter your name, a valid email, and a password of at least 8 characters."));
  const { name, email, password } = parsed.data;
  if (await rateLimited(email, "SIGNUP", 5, 60)) redirect(signupErr("Too many attempts. Please try again in an hour."));
  const exists = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (exists) {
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
  // Link any earlier inquiries from this email to the new account.
  await db.lead.updateMany({ where: { email, userId: null }, data: { userId: user!.id } }).catch(() => {});
  await audit(email, "signup", "", user!.id);
  await emitEvent("signup", user!.id);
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
  if (await rateLimited(email, "LOGIN", 8, 15)) redirect(err("/login", "Too many failed attempts. Please try again in 15 minutes.") + (next ? `&next=${encodeURIComponent(next)}` : ""));
  const user = await db.user.findUnique({
    where: { email },
    select: { id: true, email: true, role: true, disabled: true, passwordHash: true },
  });
  // Always run a bcrypt comparison (dummy hash for unknown emails) so the
  // response time does not reveal whether the account exists.
  const passwordOk = await verifyPassword(password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);
  if (!user || user.disabled || !passwordOk) {
    await recordAttempt(email, "LOGIN", false);
    redirect(err("/login", "Email or password is incorrect.") + (next ? `&next=${encodeURIComponent(next)}` : ""));
  }
  await recordAttempt(email, "LOGIN", true);
  await audit(email, "login", "", user!.id);
  await createSession(user!.id, user!.role);
  redirect(next || (user!.role === "ADMIN" ? "/admin" : "/dashboard"));
}

export async function logoutAction() {
  const user = await currentUser();
  if (user) await audit(user.email, "logout", "", user.id);
  const jar = await cookies();
  jar.delete(ADMIN_GRANT_COOKIE);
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
  const user = await db.user.findUnique({ where: { email }, select: { id: true, disabled: true } });
  let devLink = "";
  if (user && !user.disabled) {
    const token = randomBytes(32).toString("hex");
    await db.passwordReset.create({
      data: { userId: user.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + 3600000) },
    });
    await audit(email, "password-reset-requested", "", user.id);
    if (emailConfigured()) {
      await sendEmail(email, "Reset your Louis Agent password",
        `Use this link within one hour to set a new password:\n${appUrl()}/reset/${token}\n\nIf you did not ask for this, ignore this email.`).catch(() => false);
    } else {
      // No email provider yet: alert the team so support can reset manually.
      await notifyTeam("Password reset requested", `${email} requested a password reset. Email delivery is not connected; reset it from Admin → Users.`).catch(() => false);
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
  await db.$transaction([
    db.user.update({ where: { id: reset!.userId }, data: { passwordHash: await hashPassword(password) } }),
    // Invalidate every outstanding reset token for this user, not just this one.
    db.passwordReset.updateMany({ where: { userId: reset!.userId, usedAt: null }, data: { usedAt: new Date() } }),
    db.session.deleteMany({ where: { userId: reset!.userId } }),
  ]);
  await audit(reset!.userId, "password-reset-done");
  redirect("/login?reset=1");
}

// ---------- Workspaces ----------
async function ownedWorkspace(userId: string, id: string) {
  const ws = await db.workspace.findFirst({ where: { id, ownerId: userId } });
  if (!ws) redirect(err("/dashboard", "That workspace was not found."));
  return ws!;
}

export async function createWorkspaceAction(fd: FormData) {
  const user = await requireUser();
  if ((await hourlyCount("workspace", user.id)) >= HOURLY_LIMITS.workspace)
    redirect(err("/dashboard", "You have created several workspaces in the last hour. Please wait a little before creating another."));
  const title = str(fd, "title").slice(0, 120) || "My new idea";
  const idea = str(fd, "idea").slice(0, 1000);
  const ws = await db.workspace.create({ data: { ownerId: user.id, title, ideaSummary: idea } });
  if (idea) {
    for (const f of extractFacts(idea, "idea", [])) {
      const label = SLOTS.find((x) => x.key === f.key)?.label ?? f.key;
      await db.memoryFact.create({ data: { workspaceId: ws.id, key: f.key, label, value: f.value, evidence: f.evidence, confidence: 0 } });
    }
    await db.message.create({ data: { workspaceId: ws.id, role: "USER", content: idea } });
    const facts = await db.memoryFact.findMany({ where: { workspaceId: ws.id } });
    // The daily AI cap covers this greeting too — no uncapped AI path.
    const cfg = await activeConfig();
    if (await capBlocked(user.id, ws.id, cfg.dailyUserCap, cfg.dailyWorkspaceCap)) {
      await logAiCall({ userId: user.id, workspaceId: ws.id, provider: "fallback", model: "fallback-deterministic", promptVersion: cfg.version, kind: "CONSULT", status: "BLOCKED_CAP" });
      await db.message.create({
        data: {
          workspaceId: ws.id, role: "ASSISTANT",
          content: "Your workspace is created and your idea is recorded. Today's AI limit has been reached, so the consultant will reply tomorrow — or ask support if this looks wrong.",
          meta: JSON.stringify({ cap: true }),
        },
      });
    } else {
      const r = await consultReply({ userId: user.id, workspaceId: ws.id, facts, userText: idea, corrected: false });
      await db.message.create({ data: { workspaceId: ws.id, role: "ASSISTANT", content: r.reply, meta: JSON.stringify({ askedSlot: r.askedSlot, fallback: r.fallback }) } });
    }
  }
  await audit(user.email, "workspace-create", ws.id, user.id);
  redirect(`/dashboard/w/${ws.id}`);
}

export async function renameWorkspaceAction(fd: FormData) {
  const user = await requireUser();
  const ws = await ownedWorkspace(user.id, str(fd, "id"));
  await db.workspace.update({ where: { id: ws.id }, data: { title: str(fd, "title").slice(0, 120) || ws.title } });
  revalidatePath(`/dashboard/w/${ws.id}`);
}

export async function archiveWorkspaceAction(fd: FormData) {
  const user = await requireUser();
  const ws = await ownedWorkspace(user.id, str(fd, "id"));
  await db.workspace.update({ where: { id: ws.id }, data: { status: ws.status === "ARCHIVED" ? "ACTIVE" : "ARCHIVED" } });
  await audit(user.email, "workspace-archive-toggle", ws.id, user.id);
  redirect("/dashboard");
}

// ---------- Consultant chat ----------
export async function sendMessageAction(fd: FormData) {
  const user = await requireUser();
  const ws = await ownedWorkspace(user.id, str(fd, "workspaceId"));
  const text = str(fd, "text").slice(0, 4000);
  const idem = str(fd, "idempotencyKey") || null;
  if (!text) redirect(`/dashboard/w/${ws.id}`);
  if (idem) {
    // Idempotency is scoped to this workspace: another user's key, or the
    // same key in another workspace, must not drop this message.
    const dup = await db.message.findFirst({ where: { workspaceId: ws.id, idempotencyKey: idem }, select: { id: true } });
    if (dup) {
      const cfg = await activeConfig();
      await logAiCall({ userId: user.id, workspaceId: ws.id, provider: "fallback", model: "fallback-deterministic", promptVersion: cfg.version, kind: "CONSULT", status: "DUPLICATE" });
      redirect(`/dashboard/w/${ws.id}`);
    }
  }
  const cfg = await activeConfig();
  if (await capBlocked(user.id, ws.id, cfg.dailyUserCap, cfg.dailyWorkspaceCap)) {
    await logAiCall({ userId: user.id, workspaceId: ws.id, provider: "fallback", model: "fallback-deterministic", promptVersion: cfg.version, kind: "CONSULT", status: "BLOCKED_CAP" });
    await db.message.create({ data: { workspaceId: ws.id, role: "ASSISTANT", content: "Today's AI limit for this workspace has been reached (to control cost). Your conversation and brief are saved — try again tomorrow, or ask support.", meta: JSON.stringify({ cap: true }) } });
    redirect(`/dashboard/w/${ws.id}?cap=1`);
  }
  const lastAssistant = await db.message.findFirst({ where: { workspaceId: ws.id, role: "ASSISTANT" }, orderBy: { createdAt: "desc" } });
  let askedSlot: string | null = null;
  try { askedSlot = JSON.parse(lastAssistant?.meta ?? "{}").askedSlot ?? null; } catch {}
  await db.message.create({ data: { workspaceId: ws.id, role: "USER", content: text, idempotencyKey: idem } });

  const existing = await db.memoryFact.findMany({ where: { workspaceId: ws.id } });
  const corrected = isCorrection(text);
  for (const f of extractFacts(text, askedSlot, existing)) {
    const label = SLOTS.find((s) => s.key === f.key)?.label ?? f.key;
    await db.memoryFact.upsert({
      where: { workspaceId_key: { workspaceId: ws.id, key: f.key } },
      create: { workspaceId: ws.id, key: f.key, label, value: f.value, evidence: f.evidence, confidence: 0, source: corrected ? "correction" : "conversation" },
      update: { value: f.value, evidence: f.evidence, confidence: 0, source: corrected ? "correction" : "conversation" },
    });
  }
  const facts = await db.memoryFact.findMany({ where: { workspaceId: ws.id } });
  const r = await consultReply({ userId: user.id, workspaceId: ws.id, facts, userText: text, corrected });
  await db.message.create({
    data: { workspaceId: ws.id, role: "ASSISTANT", content: r.reply, meta: JSON.stringify({ askedSlot: r.askedSlot, fallback: r.fallback, sufficiency: sufficiency(facts) }) },
  });
  revalidatePath(`/dashboard/w/${ws.id}`);
  redirect(`/dashboard/w/${ws.id}`);
}

export async function editFactAction(fd: FormData) {
  const user = await requireUser();
  const ws = await ownedWorkspace(user.id, str(fd, "workspaceId"));
  const key = str(fd, "key");
  const value = str(fd, "value").slice(0, 500);
  const slot = SLOTS.find((s) => s.key === key);
  if (!slot) redirect(`/dashboard/w/${ws.id}`);
  if (!value) await db.memoryFact.deleteMany({ where: { workspaceId: ws.id, key } });
  else await db.memoryFact.upsert({
    where: { workspaceId_key: { workspaceId: ws.id, key } },
    // A user edit is "Stated by you" (VERIFIED enum), not externally verified.
    create: { workspaceId: ws.id, key, label: slot!.label, value, evidence: "VERIFIED", confidence: 0, source: "user-edit" },
    update: { value, evidence: "VERIFIED", confidence: 0, source: "user-edit" },
  });
  await audit(user.email, "memory-edit", `${ws.id}:${key}`, user.id);
  revalidatePath(`/dashboard/w/${ws.id}`);
  redirect(`/dashboard/w/${ws.id}#memory`);
}

// ---------- Brief & recommendations ----------
export async function generateBriefAction(fd: FormData) {
  const user = await requireUser();
  const ws = await ownedWorkspace(user.id, str(fd, "workspaceId"));
  const cfg = await activeConfig();
  if (await capBlocked(user.id, ws.id, cfg.dailyUserCap, cfg.dailyWorkspaceCap)) {
    await logAiCall({ userId: user.id, workspaceId: ws.id, provider: "fallback", model: "fallback-deterministic", promptVersion: cfg.version, kind: "BRIEF", status: "BLOCKED_CAP" });
    redirect(`/dashboard/w/${ws.id}?cap=1#brief`);
  }
  const facts = await db.memoryFact.findMany({ where: { workspaceId: ws.id } });
  const sections = buildBriefSections(facts);
  const existing = await db.brief.findUnique({ where: { workspaceId: ws.id } });
  await logAiCall({ userId: user.id, workspaceId: ws.id, provider: "fallback", model: "fallback-deterministic", promptVersion: cfg.version, kind: "BRIEF" });
  const note = "Built from your recorded facts.";
  if (!existing) {
    const brief = await db.brief.create({ data: { workspaceId: ws.id, sections: JSON.stringify(sections), version: 1 } });
    await db.briefVersion.create({ data: { briefId: brief.id, version: 1, sections: JSON.stringify(sections), note } });
  } else {
    // Regeneration creates a NEW version; earlier versions (including user
    // edits) stay in history and can be restored.
    const v = existing.version + 1;
    await db.$transaction([
      db.brief.update({ where: { id: existing.id }, data: { sections: JSON.stringify(sections), version: v } }),
      db.briefVersion.create({ data: { briefId: existing.id, version: v, sections: JSON.stringify(sections), note: `Regenerated — ${note}` } }),
    ]);
  }
  revalidatePath(`/dashboard/w/${ws.id}`);
  redirect(`/dashboard/w/${ws.id}#brief`);
}

export async function saveBriefAction(fd: FormData) {
  const user = await requireUser();
  const ws = await ownedWorkspace(user.id, str(fd, "workspaceId"));
  const brief = await db.brief.findUnique({ where: { workspaceId: ws.id } });
  if (!brief) redirect(`/dashboard/w/${ws.id}`);
  const sections: Record<string, string> = {};
  for (const s of BRIEF_SECTIONS) sections[s.key] = str(fd, `section_${s.key}`).slice(0, 4000);
  const v = brief!.version + 1;
  await db.$transaction([
    db.brief.update({ where: { id: brief!.id }, data: { sections: JSON.stringify(sections), version: v } }),
    db.briefVersion.create({ data: { briefId: brief!.id, version: v, sections: JSON.stringify(sections), note: "User edit" } }),
  ]);
  await audit(user.email, "brief-edit", `${ws.id}:v${v}`, user.id);
  revalidatePath(`/dashboard/w/${ws.id}`);
  redirect(`/dashboard/w/${ws.id}#brief`);
}

export async function restoreBriefAction(fd: FormData) {
  const user = await requireUser();
  const ws = await ownedWorkspace(user.id, str(fd, "workspaceId"));
  const brief = await db.brief.findUnique({ where: { workspaceId: ws.id } });
  const version = Number(str(fd, "version"));
  const old = brief && await db.briefVersion.findUnique({ where: { briefId_version: { briefId: brief.id, version } } });
  if (!brief || !old) redirect(`/dashboard/w/${ws.id}`);
  const v = brief!.version + 1;
  await db.$transaction([
    db.brief.update({ where: { id: brief!.id }, data: { sections: old!.sections, version: v } }),
    db.briefVersion.create({ data: { briefId: brief!.id, version: v, sections: old!.sections, note: `Restored from v${version}` } }),
  ]);
  await audit(user.email, "brief-restore", `${ws.id}:v${version}->v${v}`, user.id);
  revalidatePath(`/dashboard/w/${ws.id}`);
  redirect(`/dashboard/w/${ws.id}#brief`);
}

export async function generateRecommendationsAction(fd: FormData) {
  const user = await requireUser();
  const ws = await ownedWorkspace(user.id, str(fd, "workspaceId"));
  const facts = await db.memoryFact.findMany({ where: { workspaceId: ws.id } });
  if (sufficiency(facts) < 0.67)
    redirect(err(`/dashboard/w/${ws.id}`, "Not enough core information yet — answer the consultant's open core questions first, then recommendations can be generated.") + "#recommendations");
  const cfg = await activeConfig();
  if (await capBlocked(user.id, ws.id, cfg.dailyUserCap, cfg.dailyWorkspaceCap)) {
    await logAiCall({ userId: user.id, workspaceId: ws.id, provider: "fallback", model: "fallback-deterministic", promptVersion: cfg.version, kind: "RECOMMEND", status: "BLOCKED_CAP" });
    redirect(`/dashboard/w/${ws.id}?cap=1#recommendations`);
  }
  const brief = await db.brief.findUnique({ where: { workspaceId: ws.id } });
  await logAiCall({ userId: user.id, workspaceId: ws.id, provider: "fallback", model: "fallback-deterministic", promptVersion: cfg.version, kind: "RECOMMEND" });
  await db.recommendation.deleteMany({ where: { workspaceId: ws.id, status: "PENDING" } });
  for (const r of buildRecommendations(facts, brief?.version ?? null))
    await db.recommendation.create({ data: { workspaceId: ws.id, ...r } });
  revalidatePath(`/dashboard/w/${ws.id}`);
  redirect(`/dashboard/w/${ws.id}#recommendations`);
}

export async function recommendationStatusAction(fd: FormData) {
  const user = await requireUser();
  const ws = await ownedWorkspace(user.id, str(fd, "workspaceId"));
  const status = str(fd, "status");
  // ACCEPTED = accepted as a next test; DONE = test run; DISMISSED = dropped.
  if (!["ACCEPTED", "DONE", "DISMISSED", "PENDING"].includes(status)) redirect(`/dashboard/w/${ws.id}`);
  await db.recommendation.updateMany({ where: { id: str(fd, "id"), workspaceId: ws.id }, data: { status } });
  revalidatePath(`/dashboard/w/${ws.id}`);
  redirect(`/dashboard/w/${ws.id}#recommendations`);
}

// ---------- Support ----------
export async function createTicketAction(fd: FormData) {
  const user = await requireUser();
  const workspaceId = str(fd, "workspaceId") || null;
  if (workspaceId) await ownedWorkspace(user.id, workspaceId);
  const subject = str(fd, "subject").slice(0, 160);
  const body = str(fd, "body").slice(0, 4000);
  if (!subject || !body) redirect(workspaceId ? `/dashboard/w/${workspaceId}#support` : "/dashboard");
  if ((await hourlyCount("ticket", user.id)) >= HOURLY_LIMITS.ticket)
    redirect((workspaceId ? err(`/dashboard/w/${workspaceId}`, "You have opened several support tickets in the last hour. Please wait a little before opening another.") + "#support"
      : err("/dashboard", "You have opened several support tickets in the last hour. Please wait a little before opening another.")));
  const ticket = await db.supportTicket.create({ data: { userId: user.id, workspaceId, subject, body } });
  await audit(user.email, "support-create", ticket.id, user.id);
  redirect(workspaceId ? `/dashboard/w/${workspaceId}?ticket=1#support` : "/dashboard?ticket=1");
}

export async function replyTicketAction(fd: FormData) {
  const user = await requireUser();
  const ticket = await db.supportTicket.findFirst({
    where: user.role === "ADMIN" ? { id: str(fd, "id") } : { id: str(fd, "id"), userId: user.id },
  });
  if (!ticket) redirect(user.role === "ADMIN" ? "/admin/support" : "/dashboard");
  const body = str(fd, "body").slice(0, 4000);
  if (body) {
    await db.supportReply.create({ data: { ticketId: ticket!.id, authorId: user.id, authorRole: user.role, body } });
    await db.supportTicket.update({ where: { id: ticket!.id }, data: { status: user.role === "ADMIN" ? "REPLIED" : "OPEN" } });
  }
  await audit(user.email, "support-reply", ticket!.id, user.id);
  redirect(user.role === "ADMIN" ? "/admin/support" : (ticket!.workspaceId ? `/dashboard/w/${ticket!.workspaceId}#support` : "/dashboard"));
}

export async function resolveTicketAction(fd: FormData) {
  const admin = await requireAdmin();
  await db.supportTicket.updateMany({ where: { id: str(fd, "id") }, data: { status: "RESOLVED" } });
  await audit(admin.email, "support-resolve", str(fd, "id"), admin.id);
  redirect("/admin/support");
}

// ---------- Admin ----------
export async function savePromptConfigAction(fd: FormData) {
  const admin = await requireAdmin();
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
  const admin = await requireAdmin();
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
  const admin = await requireAdmin();
  const target = await db.user.findUnique({
    where: { id: str(fd, "id") },
    select: { id: true, email: true, role: true, disabled: true },
  });
  if (target && target.role !== "ADMIN") {
    await db.user.update({ where: { id: target.id }, data: { disabled: !target.disabled } });
    if (!target.disabled) await db.session.deleteMany({ where: { userId: target.id } });
    await audit(admin.email, "user-disable-toggle", target.email, admin.id);
  }
  redirect("/admin/users");
}

/**
 * Purpose-bound admin content access (fail-closed):
 * the access grant and its audit-log row are created in ONE transaction —
 * if the audit write fails, no grant exists and no content is shown.
 * The grant is bound server-side to this admin + this workspace + the
 * stated purpose, expires in 15 minutes, and the purpose never travels
 * in a URL (only an opaque token in an httpOnly cookie).
 */
export async function adminViewWorkspaceAction(fd: FormData) {
  const admin = await requireAdmin();
  const id = str(fd, "id");
  const purpose = str(fd, "purpose").slice(0, 200);
  if (purpose.length < 8) redirect(err("/admin/workspaces", "Please record a clear purpose (at least 8 characters) before viewing workspace content."));
  const ws = await db.workspace.findUnique({ where: { id }, select: { id: true } });
  if (!ws) redirect(err("/admin/workspaces", "That workspace was not found."));
  const token = randomBytes(32).toString("hex");
  try {
    await db.$transaction([
      db.adminAccessGrant.create({
        data: {
          adminId: admin.id, workspaceId: id, purpose,
          tokenHash: hashToken(token),
          expiresAt: new Date(Date.now() + ADMIN_GRANT_MINUTES * 60000),
        },
      }),
      db.auditLog.create({
        data: {
          actor: admin.email, actorId: admin.id, action: "admin-content-access",
          detail: `${id} purpose:${purpose}`.slice(0, 500),
        },
      }),
    ]);
  } catch {
    redirect(err("/admin/workspaces", "Access could not be recorded in the audit log, so content was not opened. Please try again."));
  }
  const jar = await cookies();
  jar.set(ADMIN_GRANT_COOKIE, token, {
    httpOnly: true, sameSite: "lax", path: "/admin",
    maxAge: ADMIN_GRANT_MINUTES * 60, secure: cookieSecure(),
  });
  redirect(`/admin/workspaces/${id}`);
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

/** Admin sets a new password for a client who is locked out (support flow). */
export async function adminResetUserPasswordAction(fd: FormData) {
  const admin = await requireAdmin();
  const target = await db.user.findUnique({
    where: { id: str(fd, "id") },
    select: { id: true, email: true, role: true },
  });
  if (!target || target.role === "ADMIN") redirect(err("/admin/users", "User not found."));
  const password = raw(fd, "password");
  if (password.length < 8 || password.length > 128)
    redirect(err("/admin/users", "The new password must be between 8 and 128 characters."));
  await db.$transaction([
    db.user.update({ where: { id: target!.id }, data: { passwordHash: await hashPassword(password) } }),
    db.session.deleteMany({ where: { userId: target!.id } }),
    db.passwordReset.updateMany({ where: { userId: target!.id, usedAt: null }, data: { usedAt: new Date() } }),
  ]);
  await audit(admin.email, "admin-password-reset", target!.email, admin.id);
  redirect("/admin/users?notice=" + encodeURIComponent(`Password reset for ${target!.email}. Share it with the client through a safe channel and ask them to change it.`));
}
