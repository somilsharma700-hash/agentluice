"use server";

/* Admin-only actions added for the hi-fi admin (client profile, delivery
   kanban, settings/team). Additive file: existing backend actions in
   pdf-actions.ts / actions.ts keep owning order/lead/task/catalog logic;
   the wrappers below only re-target their redirect back to the screen the
   admin was working on (returnTo), so no business logic is duplicated.
   Every action is permission-gated server-side (docs/48 RBAC) and audited. */

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { db, audit } from "./db";
import { requirePermission, hashPassword, assertStepUp, cookieSecure } from "./auth";
import { can, STAFF_ROLES, type Role } from "./rbac";
import { isProfilePurpose, PROFILE_PURPOSE_COOKIE } from "./client-profile";
import { notifyUser } from "./notify";
import {
  adminLeadStatusAction, adminTaskStatusAction, adminOrderAction,
  adminInvoiceAction, adminDomainAction, adminDeliverableAction,
} from "./pdf-actions";
import {
  toggleUserDisabledAction, adminResetUserPasswordAction, adminSendPasswordResetLinkAction,
  resolveTicketAction, reopenTicketAction, savePromptConfigAction, rollbackPromptConfigAction,
} from "./actions";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

/** Only same-site admin paths may be a return target (no open redirect). */
function returnTo(fd: FormData, fallback = "/admin/crm"): string {
  const v = str(fd, "returnTo");
  // Allow the profile purpose query so actions land back on the opened
  // (already purpose-stated, audit-logged) profile, not the picker.
  return /^\/admin(\/[A-Za-z0-9/_-]*)?(\?purpose=(support|delivery|billing|sales|account-review))?$/.test(v) && v.length <= 160 ? v : fallback;
}

/** Run an existing action; translate its redirect notice/error to returnTo. */
async function retarget(fd: FormData, fallback: string, fn: (fd: FormData) => Promise<void>): Promise<never> {
  const to = returnTo(fd, fallback);
  let location = "";
  try {
    await fn(fd);
  } catch (e) {
    const digest = (e as { digest?: string })?.digest ?? "";
    if (!digest.startsWith("NEXT_REDIRECT")) throw e;
    location = digest.split(";")[2] ?? "";
  }
  const q = location.includes("?") ? location.slice(location.indexOf("?")) : "";
  const params = new URLSearchParams(q);
  const keep = new URLSearchParams();
  for (const k of ["notice", "error"]) if (params.get(k)) keep.set(k, params.get(k)!);
  revalidatePath(to);
  redirect(keep.toString() ? `${to}${to.includes("?") ? "&" : "?"}${keep}` : to);
}

export async function adminLeadAction(fd: FormData) { return retarget(fd, "/admin/crm", adminLeadStatusAction); }
export async function adminTaskAction(fd: FormData) { return retarget(fd, "/admin/delivery", adminTaskStatusAction); }
export async function adminOrderWrapAction(fd: FormData) { return retarget(fd, "/admin/crm", adminOrderAction); }
export async function adminInvoiceWrapAction(fd: FormData) { return retarget(fd, "/admin/crm", adminInvoiceAction); }
export async function adminDomainWrapAction(fd: FormData) { return retarget(fd, "/admin/crm", adminDomainAction); }
export async function adminDeliverableWrapAction(fd: FormData) { return retarget(fd, "/admin/delivery", adminDeliverableAction); }
export async function adminToggleUserAction(fd: FormData) { return retarget(fd, "/admin/users", toggleUserDisabledAction); }
export async function adminResetPasswordWrapAction(fd: FormData) { return retarget(fd, "/admin/users", adminResetUserPasswordAction); }
export async function adminSendResetLinkWrapAction(fd: FormData) { return retarget(fd, "/admin/users", adminSendPasswordResetLinkAction); }
export async function adminResolveTicketWrapAction(fd: FormData) { return retarget(fd, "/admin/support", resolveTicketAction); }
export async function adminReopenTicketWrapAction(fd: FormData) { return retarget(fd, "/admin/support", reopenTicketAction); }
export async function adminSavePromptAction(fd: FormData) {
  // Existing action redirects to the retired /admin/config; land on Settings.
  const to = "/admin/settings";
  try { await savePromptConfigAction(fd); } catch (e) {
    const d = (e as { digest?: string })?.digest ?? "";
    if (!d.startsWith("NEXT_REDIRECT")) throw e;
  }
  revalidatePath(to); redirect(`${to}?notice=${encodeURIComponent("AI consultant settings saved as a new version.")}`);
}
export async function adminRollbackPromptAction(fd: FormData) {
  try { await rollbackPromptConfigAction(fd); } catch (e) {
    const d = (e as { digest?: string })?.digest ?? "";
    if (!d.startsWith("NEXT_REDIRECT")) throw e;
  }
  revalidatePath("/admin/settings");
  redirect(`/admin/settings?notice=${encodeURIComponent("AI consultant settings rolled back to the selected version.")}`);
}

/** Staff support reply. (replyTicketAction only lets legacy ADMIN reply to
    other people's tickets; scoped SUPPORT/MANAGER roles need this path.)
    authorRole stays "ADMIN" so the client dashboard labels it Support team. */
export async function adminSupportReplyAction(fd: FormData) {
  const admin = await requirePermission("support:edit");
  const to = returnTo(fd, "/admin/support");
  const ticket = await db.supportTicket.findUnique({ where: { id: str(fd, "id") }, select: { id: true, userId: true, subject: true } });
  if (!ticket) redirect(`${to}?error=${encodeURIComponent("Ticket not found.")}`);
  const body = str(fd, "body").slice(0, 4000);
  if (body.length < 2) redirect(`${to}?error=${encodeURIComponent("Write a reply first.")}`);
  await db.$transaction([
    db.supportReply.create({ data: { ticketId: ticket!.id, authorId: admin.id, authorRole: "ADMIN", body } }),
    db.supportTicket.update({ where: { id: ticket!.id }, data: { status: "REPLIED" } }),
  ]);
  await audit(admin.email, "support-reply", ticket!.id, admin.id);
  await notifyUser(ticket!.userId, "support-reply", `Support replied: ${ticket!.subject}`, body.slice(0, 300), "/dashboard/support");
  revalidatePath(to);
  redirect(`${to}?notice=${encodeURIComponent("Reply sent. The client sees it in their dashboard.")}`);
}

/** Support triage: set ticket priority + assignee (staff email or ""). */
export async function adminTicketTriageAction(fd: FormData) {
  const admin = await requirePermission("support:edit");
  const to = returnTo(fd, "/admin/support");
  const priority = ["HIGH", "MEDIUM", "LOW"].includes(str(fd, "priority")) ? str(fd, "priority") : "MEDIUM";
  const assignee = str(fd, "assignee").slice(0, 120);
  if (assignee) {
    const staff = await db.user.findUnique({ where: { email: assignee }, select: { role: true, disabled: true } });
    if (!staff || staff.disabled || !can(staff.role, "support:edit")) {
      const current = await db.supportTicket.findUnique({ where: { id: str(fd, "id") }, select: { assignee: true } });
      if (current?.assignee !== assignee)
        redirect(`${to}?error=${encodeURIComponent("Assignee must be an active staff member with support access.")}`);
    }
  }
  const t = await db.supportTicket.updateMany({
    where: { id: str(fd, "id") },
    data: { priority, assignee },
  });
  if (!t.count) redirect(`${to}?error=${encodeURIComponent("Ticket not found.")}`);
  await audit(admin.email, "support-triage", `${str(fd, "id")} ${priority} ${assignee || "unassigned"}`, admin.id);
  revalidatePath(to);
  redirect(`${to}?notice=${encodeURIComponent("Ticket updated.")}`);
}

/** Remember the stated client-profile purpose on this device so staff are
    not asked on every click. Cookie is bound to the admin's id (another
    admin on the same browser is asked again) and account-review — the
    broadest view — is never remembered. Every open is still audit-logged
    by the profile page before any client data is shown. */
export async function chooseClientProfilePurposeAction(fd: FormData) {
  const admin = await requirePermission("clients:view");
  const id = str(fd, "id");
  const purpose = str(fd, "purpose");
  if (!/^[A-Za-z0-9_-]+$/.test(id) || !isProfilePurpose(purpose)) redirect("/admin/clients");
  if (purpose !== "account-review") {
    const jar = await cookies();
    jar.set(PROFILE_PURPOSE_COOKIE, `${admin.id}:${purpose}`, {
      httpOnly: true, sameSite: "lax", path: "/admin/clients",
      maxAge: 7 * 24 * 3600, secure: cookieSecure(),
    });
  }
  redirect(`/admin/clients/${id}?purpose=${purpose}`);
}

/** Internal client note. No notes table exists and schema is owned by the
    production team, so notes are stored as audited client-note rows
    (detail = "<clientId>: <text>") and read back on the profile timeline.
    Append-only by design: notes are never edited or deleted from the UI. */
export async function adminClientNoteAction(fd: FormData) {
  const admin = await requirePermission("clients:edit");
  const clientId = str(fd, "clientId");
  const to = returnTo(fd, `/admin/clients/${clientId}`);
  const text = str(fd, "note").slice(0, 480);
  const client = await db.user.findFirst({ where: { id: clientId, role: "CLIENT" }, select: { id: true } });
  if (!client) redirect(`/admin/clients?error=${encodeURIComponent("Client not found.")}`);
  if (text.length < 2) redirect(`${to}?error=${encodeURIComponent("Write the note first.")}`);
  await db.auditLog.create({
    data: { actor: admin.email, actorId: admin.id, action: "client-note", detail: `${clientId}: ${text}` },
  });
  revalidatePath(to);
  redirect(`${to}?notice=${encodeURIComponent("Note added to this client's timeline.")}`);
}

/** Manually add a lead (phone/walk-in enquiry) — leads:create. */
export async function adminCreateLeadAction(fd: FormData) {
  const admin = await requirePermission("leads:create");
  const name = str(fd, "name").slice(0, 80);
  const email = str(fd, "email").toLowerCase().slice(0, 120);
  if (name.length < 2 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
    redirect(`/admin/crm?error=${encodeURIComponent("Add the lead's name and a valid email.")}#leads`);
  const linked = await db.user.findUnique({ where: { email }, select: { id: true } });
  const lead = await db.lead.create({
    data: {
      name, email, userId: linked?.id ?? null,
      phone: str(fd, "phone").slice(0, 20), business: str(fd, "business").slice(0, 80),
      interest: str(fd, "interest").slice(0, 60) || "General",
      message: str(fd, "message").slice(0, 1000), status: "NEW",
      assignee: str(fd, "assignee").slice(0, 60), source: str(fd, "source").slice(0, 60) || "Manual",
    },
  });
  await audit(admin.email, "lead-create-manual", lead.id, admin.id);
  revalidatePath("/admin/crm");
  redirect(`/admin/crm?notice=${encodeURIComponent(`Lead added for ${name}.`)}#leads`);
}

/* ---------- Team / RBAC (settings) ---------- */

const ASSIGNABLE: Role[] = ["MANAGER", "DELIVERY", "SUPPORT", "SALES", "FINANCE"];

/** Change a staff member's role. Owner/Admin only (team:edit); the Owner
    and legacy ADMIN accounts and your own account can never be re-roled
    from here, so nobody can lock the business out of its own admin. */
export async function adminSetRoleAction(fd: FormData) {
  const admin = await requirePermission("team:edit");
  await assertStepUp(admin, fd, "/admin/settings"); // role change = step-up
  const target = await db.user.findUnique({
    where: { id: str(fd, "id") },
    select: { id: true, email: true, role: true, mfaEnabledAt: true },
  });
  const role = str(fd, "role") as Role;
  if (!target || target.id === admin.id || ["OWNER", "ADMIN", "CLIENT"].includes(target.role) || !ASSIGNABLE.includes(role))
    redirect(`/admin/settings?error=${encodeURIComponent("That role change is not allowed. Owner/Admin and client accounts keep their role.")}`);
  const { mfaRequiredForRole } = await import("./mfa");
  // Promotion into an MFA-required role without enrollment: grace ends now,
  // so the next sign-in goes through enrollment before any admin access
  // (currentUser also rechecks this on every request).
  const mfaNowRequired = mfaRequiredForRole(role) && !target!.mfaEnabledAt;
  await db.$transaction([
    db.user.update({
      where: { id: target!.id },
      data: { role, ...(mfaNowRequired ? { mfaGraceUntil: new Date() } : {}) },
    }),
    // Role change revokes every existing session: old permissions (and any
    // step-up window) must never survive into the new role.
    db.session.deleteMany({ where: { userId: target!.id } }),
  ]);
  await audit(admin.email, "team-role-change", `${target!.email}: ${target!.role} -> ${role} (sessions revoked)`, admin.id);
  revalidatePath("/admin/settings");
  redirect(`/admin/settings?notice=${encodeURIComponent(`${target!.email} is now ${role}. They were signed out everywhere and must sign in again${mfaNowRequired ? "; two-factor setup is required before admin access" : ""}.`)}`);
}

/** Create a staff account with a temporary password the owner shares
    through a safe channel; mustChangePassword forces a change at first
    sign-in. Scoped roles only — never OWNER/ADMIN from the UI. */
export async function adminCreateStaffAction(fd: FormData) {
  const admin = await requirePermission("team:create");
  await assertStepUp(admin, fd, "/admin/settings"); // creating staff = step-up
  const name = str(fd, "name").slice(0, 80);
  const email = str(fd, "email").toLowerCase().slice(0, 120);
  const role = str(fd, "role") as Role;
  const password = String(fd.get("password") ?? "");
  if (name.length < 2 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !ASSIGNABLE.includes(role))
    redirect(`/admin/settings?error=${encodeURIComponent("Add a name, a valid email and a staff role.")}`);
  if (password.length < 10 || password.length > 128)
    redirect(`/admin/settings?error=${encodeURIComponent("The temporary password must be at least 10 characters.")}`);
  const existing = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) redirect(`/admin/settings?error=${encodeURIComponent("An account with that email already exists.")}`);
  const user = await db.user.create({
    data: { name, email, role, passwordHash: await hashPassword(password), mustChangePassword: true },
  });
  await audit(admin.email, "team-create", `${email}: ${role}`, admin.id);
  void user;
  revalidatePath("/admin/settings");
  redirect(`/admin/settings?notice=${encodeURIComponent(`Staff account created for ${email} (${role}). Share the temporary password through a safe channel; they must change it at first sign-in.`)}`);
}

/** Disable/enable a staff account (clients use the Users screen action).
    Never yourself, never the Owner/Admin. Sessions end on disable. */
export async function adminToggleStaffAction(fd: FormData) {
  const admin = await requirePermission("team:edit");
  await assertStepUp(admin, fd, "/admin/settings"); // disable/enable = step-up
  const target = await db.user.findUnique({ where: { id: str(fd, "id") }, select: { id: true, email: true, role: true, disabled: true } });
  if (!target || target.id === admin.id || !STAFF_ROLES.includes(target.role as Role) || ["OWNER", "ADMIN"].includes(target.role))
    redirect(`/admin/settings?error=${encodeURIComponent("That account cannot be disabled from here.")}`);
  await db.user.update({ where: { id: target!.id }, data: { disabled: !target!.disabled } });
  if (!target!.disabled) await db.session.deleteMany({ where: { userId: target!.id } });
  await audit(admin.email, "team-disable-toggle", target!.email, admin.id);
  revalidatePath("/admin/settings");
  redirect(`/admin/settings?notice=${encodeURIComponent(`${target!.email} ${target!.disabled ? "enabled" : "disabled"}.`)}`);
}

export { can };

/* ---------- Business settings: legal identity, GST, contact, grace ---------- */

/** Save legal/tax/contact/renewal settings (doc59). Step-up required:
 *  these values appear on invoices and the public site. Validation refuses
 *  a fake-format GSTIN and refuses enabling GST without real seller
 *  identity, so a tax invoice can never be minted from placeholders. */
export async function adminSaveBusinessSettingsAction(fd: FormData) {
  const admin = await requirePermission("settings:edit");
  await assertStepUp(admin, fd, "/admin/settings");
  const { SETTING_KEYS, validateSettings } = await import("./settings");
  const input: Record<string, string> = {};
  for (const k of SETTING_KEYS)
    input[k] = k === "tax.enabled" || k === "tax.inclusive"
      ? (fd.get(k) === "on" ? "1" : "0")
      : str(fd, k);
  const checked = validateSettings(input);
  if (!checked.ok)
    redirect(`/admin/settings?error=${encodeURIComponent(checked.error)}#business`);
  await db.$transaction(
    SETTING_KEYS.map((k) => db.appSetting.upsert({
      where: { key: k },
      update: { value: checked.values[k], updatedBy: admin.email },
      create: { key: k, value: checked.values[k], updatedBy: admin.email },
    })),
  );
  await audit(admin.email, "business-settings-save",
    `tax=${checked.values["tax.enabled"]} gstin=${checked.values["legal.gstin"] ? "set" : "unset"} contact=${checked.values["contact.phone"] ? "set" : "unset"}`,
    admin.id);
  revalidatePath("/", "layout"); revalidatePath("/contact"); revalidatePath("/admin/settings");
  redirect(`/admin/settings?notice=${encodeURIComponent("Business, tax and contact settings saved. New invoices and the public contact details use these values; already-issued invoices keep their original snapshot.")}#business`);
}

/** Operate a client's subscription from the profile: extend the period
 *  (goodwill / offline payment), pause at period end, or resume.
 *  orders:edit + step-up (free time is money-adjacent), audited, client
 *  notified. Never creates revenue — MRR still counts real payments only. */
export async function adminSubscriptionAction(fd: FormData) {
  const admin = await requirePermission("orders:edit");
  const to = returnTo(fd, "/admin/clients");
  await assertStepUp(admin, fd, to);
  const sub = await db.subscription.findUnique({
    where: { id: str(fd, "id") },
    include: { plan: { select: { name: true } } },
  });
  if (!sub) redirect(`${to}${to.includes("?") ? "&" : "?"}error=${encodeURIComponent("Subscription not found.")}`);
  const action = str(fd, "action");
  const now = new Date();
  let notice = "";
  if (action === "EXTEND") {
    const days = Math.min(365, Math.max(1, Number(fd.get("days")) || 0));
    if (!days) redirect(`${to}${to.includes("?") ? "&" : "?"}error=${encodeURIComponent("Enter extension days between 1 and 365.")}`);
    const base = sub!.currentPeriodEnd > now ? sub!.currentPeriodEnd : now;
    const end = new Date(base.getTime() + days * 86400000);
    await db.subscription.update({
      where: { id: sub!.id },
      data: { status: "ACTIVE", cancelAtPeriodEnd: false, currentPeriodEnd: end, graceUntil: null },
    });
    notice = `${sub!.plan.name} extended by ${days} day${days === 1 ? "" : "s"} — now active until ${end.toISOString().slice(0, 10)}.`;
  } else if (action === "PAUSE") {
    await db.subscription.update({ where: { id: sub!.id }, data: { cancelAtPeriodEnd: true } });
    notice = `${sub!.plan.name} will pause at period end (${sub!.currentPeriodEnd.toISOString().slice(0, 10)}). The client keeps access until then.`;
  } else if (action === "RESUME") {
    if (sub!.currentPeriodEnd <= now)
      redirect(`${to}${to.includes("?") ? "&" : "?"}error=${encodeURIComponent("This period has already ended — use Extend to switch the service back on.")}`);
    await db.subscription.update({
      where: { id: sub!.id }, data: { status: "ACTIVE", cancelAtPeriodEnd: false },
    });
    notice = `${sub!.plan.name} resumed — it will no longer pause at period end.`;
  } else {
    redirect(`${to}${to.includes("?") ? "&" : "?"}error=${encodeURIComponent("Unknown subscription action.")}`);
  }
  await audit(admin.email, `subscription-${action.toLowerCase()}`, `${sub!.id}:${sub!.plan.name}`, admin.id);
  await notifyUser(sub!.userId, "service-status", notice, "", "/dashboard").catch(() => {});
  revalidatePath(to);
  redirect(`${to}${to.includes("?") ? "&" : "?"}notice=${encodeURIComponent(notice)}`);
}
