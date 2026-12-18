"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomBytes } from "crypto";
import { z } from "zod";
import { db, audit } from "./db";
import {
  createSession, destroySession, hashPassword, verifyPassword, requireUser,
  requireAdmin, hashToken, rateLimited, recordAttempt,
} from "./auth";
import { SLOTS, extractFacts, isCorrection, sufficiency, buildBriefSections, buildRecommendations, BRIEF_SECTIONS } from "./consultant";
import { activeConfig, capBlocked, consultReply, logAiCall } from "./ai";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

// ---------- Auth ----------
export async function signupAction(fd: FormData) {
  const parsed = z.object({
    name: z.string().min(2).max(80),
    email: z.string().email().max(160),
    password: z.string().min(8).max(128),
  }).safeParse({ name: str(fd, "name"), email: str(fd, "email").toLowerCase(), password: str(fd, "password") });
  if (!parsed.success) redirect("/signup?error=" + encodeURIComponent("Naam, sahi email aur kam se kam 8 akshar ka password chahiye."));
  const { name, email, password } = parsed.data;
  if (await rateLimited(email, "SIGNUP", 5, 60)) redirect("/signup?error=" + encodeURIComponent("Bahut zyada koshish ho gayi. Ek ghante baad try karo."));
  const exists = await db.user.findUnique({ where: { email } });
  if (exists) { await recordAttempt(email, "SIGNUP", false); redirect("/signup?error=" + encodeURIComponent("Ye email pehle se hai. Login karo.")); }
  const user = await db.user.create({
    data: { name, email, passwordHash: await hashPassword(password), role: "CLIENT" }, // never ADMIN
  });
  await recordAttempt(email, "SIGNUP", true);
  await audit(email, "signup", "", user.id);
  await createSession(user.id, user.role);
  redirect("/dashboard");
}

export async function loginAction(fd: FormData) {
  const email = str(fd, "email").toLowerCase();
  const password = str(fd, "password");
  if (await rateLimited(email, "LOGIN", 8, 15)) redirect("/login?error=" + encodeURIComponent("Bahut galat koshish ho gayi. 15 minute baad try karo."));
  const user = await db.user.findUnique({ where: { email } });
  if (!user || user.disabled || !(await verifyPassword(password, user.passwordHash))) {
    await recordAttempt(email, "LOGIN", false);
    redirect("/login?error=" + encodeURIComponent("Email ya password galat hai."));
  }
  await recordAttempt(email, "LOGIN", true);
  await createSession(user!.id, user!.role);
  redirect(user!.role === "ADMIN" ? "/admin" : "/dashboard");
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}

export async function forgotAction(fd: FormData) {
  const email = str(fd, "email").toLowerCase();
  const user = await db.user.findUnique({ where: { email } });
  let devLink = "";
  if (user && !user.disabled) {
    const token = randomBytes(32).toString("hex");
    await db.passwordReset.create({
      data: { userId: user.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + 3600000) },
    });
    await audit(email, "password-reset-requested", "", user.id);
    // No email provider configured yet: in dev/preview show labelled link.
    if (process.env.NODE_ENV !== "production" || process.env.ALLOW_DEV_RESET_LINK === "1")
      devLink = `/reset/${token}`;
  }
  redirect("/forgot?sent=1" + (devLink ? `&dev=${encodeURIComponent(devLink)}` : ""));
}

export async function resetAction(fd: FormData) {
  const token = str(fd, "token");
  const password = str(fd, "password");
  if (password.length < 8) redirect(`/reset/${token}?error=` + encodeURIComponent("Password kam se kam 8 akshar ka ho."));
  const reset = await db.passwordReset.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!reset || reset.usedAt || reset.expiresAt < new Date())
    redirect("/forgot?error=" + encodeURIComponent("Reset link purana ya galat hai. Naya banao."));
  await db.$transaction([
    db.user.update({ where: { id: reset!.userId }, data: { passwordHash: await hashPassword(password) } }),
    db.passwordReset.update({ where: { id: reset!.id }, data: { usedAt: new Date() } }),
    db.session.deleteMany({ where: { userId: reset!.userId } }),
  ]);
  await audit(reset!.userId, "password-reset-done");
  redirect("/login?reset=1");
}

// ---------- Workspaces ----------
async function ownedWorkspace(userId: string, id: string) {
  const ws = await db.workspace.findFirst({ where: { id, ownerId: userId } });
  if (!ws) redirect("/dashboard?error=" + encodeURIComponent("Ye workspace nahi mila."));
  return ws!;
}

export async function createWorkspaceAction(fd: FormData) {
  const user = await requireUser();
  const title = str(fd, "title").slice(0, 120) || "Mera naya idea";
  const idea = str(fd, "idea").slice(0, 1000);
  const ws = await db.workspace.create({ data: { ownerId: user.id, title, ideaSummary: idea } });
  if (idea) {
    for (const f of extractFacts(idea, "idea", [])) {
      const label = SLOTS.find((x) => x.key === f.key)?.label ?? f.key;
      await db.memoryFact.create({ data: { workspaceId: ws.id, key: f.key, label, value: f.value, evidence: f.evidence, confidence: f.confidence } });
    }
    await db.message.create({ data: { workspaceId: ws.id, role: "USER", content: idea } });
    const facts = await db.memoryFact.findMany({ where: { workspaceId: ws.id } });
    const r = await consultReply({ userId: user.id, workspaceId: ws.id, facts, userText: idea, corrected: false });
    await db.message.create({ data: { workspaceId: ws.id, role: "ASSISTANT", content: r.reply, meta: JSON.stringify({ askedSlot: r.askedSlot, fallback: r.fallback }) } });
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
    const dup = await db.message.findUnique({ where: { idempotencyKey: idem } });
    if (dup) {
      const cfg = await activeConfig();
      await logAiCall({ userId: user.id, workspaceId: ws.id, provider: "fallback", model: "fallback-deterministic", promptVersion: cfg.version, kind: "CONSULT", status: "DUPLICATE" });
      redirect(`/dashboard/w/${ws.id}`);
    }
  }
  const cfg = await activeConfig();
  if (await capBlocked(user.id, ws.id, cfg.dailyUserCap, cfg.dailyWorkspaceCap)) {
    await logAiCall({ userId: user.id, workspaceId: ws.id, provider: "fallback", model: "fallback-deterministic", promptVersion: cfg.version, kind: "CONSULT", status: "BLOCKED_CAP" });
    await db.message.create({ data: { workspaceId: ws.id, role: "ASSISTANT", content: "Aaj ki AI seema poori ho gayi hai (kharcha control karne ke liye). Kal phir baat kar sakte ho, ya support se madad lo.", meta: JSON.stringify({ cap: true }) } });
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
      create: { workspaceId: ws.id, key: f.key, label, value: f.value, evidence: f.evidence, confidence: f.confidence, source: corrected ? "correction" : "conversation" },
      update: { value: f.value, evidence: f.evidence, confidence: f.confidence, source: corrected ? "correction" : "conversation" },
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
    create: { workspaceId: ws.id, key, label: slot!.label, value, evidence: "VERIFIED", confidence: 95, source: "user-edit" },
    update: { value, evidence: "VERIFIED", confidence: 95, source: "user-edit" },
  });
  await audit(user.email, "memory-edit", `${ws.id}:${key}`, user.id);
  revalidatePath(`/dashboard/w/${ws.id}`);
  redirect(`/dashboard/w/${ws.id}#memory`);
}

// ---------- Brief & recommendations ----------
export async function generateBriefAction(fd: FormData) {
  const user = await requireUser();
  const ws = await ownedWorkspace(user.id, str(fd, "workspaceId"));
  const facts = await db.memoryFact.findMany({ where: { workspaceId: ws.id } });
  const sections = buildBriefSections(facts);
  const existing = await db.brief.findUnique({ where: { workspaceId: ws.id } });
  const cfg = await activeConfig();
  await logAiCall({ userId: user.id, workspaceId: ws.id, provider: "fallback", model: "fallback-deterministic", promptVersion: cfg.version, kind: "BRIEF" });
  if (!existing) {
    const brief = await db.brief.create({ data: { workspaceId: ws.id, sections: JSON.stringify(sections), version: 1 } });
    await db.briefVersion.create({ data: { briefId: brief.id, version: 1, sections: JSON.stringify(sections), note: "Generated from memory" } });
  } else {
    const v = existing.version + 1;
    await db.$transaction([
      db.brief.update({ where: { id: existing.id }, data: { sections: JSON.stringify(sections), version: v } }),
      db.briefVersion.create({ data: { briefId: existing.id, version: v, sections: JSON.stringify(sections), note: "Regenerated from memory" } }),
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
  if (sufficiency(facts) < 0.67) redirect(`/dashboard/w/${ws.id}?error=` + encodeURIComponent("Abhi jaankari kam hai — pehle consultant ke sawalon ke jawab do, phir recommendations milengi."));
  const brief = await db.brief.findUnique({ where: { workspaceId: ws.id } });
  const cfg = await activeConfig();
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
  if (!["ACCEPTED", "DISMISSED", "PENDING"].includes(status)) redirect(`/dashboard/w/${ws.id}`);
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
        model: str(fd, "model").slice(0, 80) || "fallback-deterministic",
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
  const target = await db.user.findUnique({ where: { id: str(fd, "id") } });
  if (target && target.role !== "ADMIN") {
    await db.user.update({ where: { id: target.id }, data: { disabled: !target.disabled } });
    if (!target.disabled) await db.session.deleteMany({ where: { userId: target.id } });
    await audit(admin.email, "user-disable-toggle", target.email, admin.id);
  }
  redirect("/admin/users");
}

export async function adminViewWorkspaceAction(fd: FormData) {
  const admin = await requireAdmin();
  const id = str(fd, "id");
  const purpose = str(fd, "purpose").slice(0, 200);
  if (!purpose) redirect("/admin/workspaces?error=" + encodeURIComponent("Content dekhne ka kaaran (purpose) likhna zaroori hai."));
  await audit(admin.email, "admin-content-access", `${id} purpose:${purpose}`, admin.id);
  redirect(`/admin/workspaces/${id}?purpose=${encodeURIComponent(purpose)}`);
}
