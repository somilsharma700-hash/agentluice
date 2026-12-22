"use server";

/* Assign-from-Everyone (M5). Thin wrappers only: the existing actions
   keep owning every write, audit entry and notification. Each wrapper
   (1) gates to OWNER/ADMIN — Everyone is their view, and staff must
   not gain an assign path by posting here directly; the delegated
   action then re-checks its own edit permission as before;
   (2) re-reads the row and pins every non-assignee field to its
   current value, so an assign click can never revert a status, note,
   follow-up or priority edited elsewhere since the page rendered
   (the underlying forms would otherwise blank absent fields);
   (3) validates a new assignee is active staff who can work that
   module — the same rule Support triage already enforces, and the
   same set the assignee dropdowns offer. Keeping the current
   (possibly legacy) value is always allowed, so unassigning works.
   Orders have no assignee field, so there is deliberately no order
   wrapper — the page labels that instead of faking a control. */

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { can, normalizeRole, type Permission } from "@/lib/rbac";
import {
  adminLeadStatusAction, adminTaskStatusAction, adminDeliverableAction,
} from "@/lib/pdf-actions";
import { adminTicketTriageAction } from "@/lib/admin-actions";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

/** Back to Everyone with the same type/demo filter. Rebuilt from
 *  allowlisted values only — never a caller-supplied URL. */
function backUrl(fd: FormData): string {
  const kind = str(fd, "kind");
  const demo = str(fd, "demo");
  const params = new URLSearchParams({ scope: "all" });
  if (["leads", "delivery", "support", "orders"].includes(kind)) params.set("kind", kind);
  if (demo === "hide") params.set("demo", "hide");
  const block = str(fd, "block");
  if (["overdue", "today", "week", "later"].includes(block)) params.set("block", block);
  return `/admin/my-work?${params}`;
}

async function requireOwnerTier(): Promise<void> {
  const admin = await requireAdmin();
  if (!["OWNER", "ADMIN"].includes(normalizeRole(admin.role)))
    redirect(`/admin/my-work?error=${encodeURIComponent("Only the Owner or an Admin can assign work from the Everyone view.")}`);
}

async function checkAssignee(
  fd: FormData, permission: Permission, current: string, back: string,
): Promise<string> {
  const assignee = str(fd, "assignee").slice(0, 120);
  if (assignee && assignee !== current) {
    const staff = await db.user.findUnique({
      where: { email: assignee }, select: { role: true, disabled: true },
    });
    if (!staff || staff.disabled || !can(staff.role, permission))
      redirect(`${back}&error=${encodeURIComponent("Assignee must be an active staff member who can work this item.")}`);
  }
  return assignee;
}

/** Run a delegated action; carry its notice/error back to Everyone
 *  (task/deliverable actions redirect to CRM, ticket triage cannot
 *  return to ?scope=all — same retarget pattern as admin-actions). */
async function run(back: string, fn: () => Promise<void>): Promise<never> {
  let location = "";
  try {
    await fn();
  } catch (e) {
    const digest = (e as { digest?: string })?.digest ?? "";
    if (!digest.startsWith("NEXT_REDIRECT")) throw e;
    location = digest.split(";")[2] ?? "";
  }
  const q = location.includes("?") ? location.slice(location.indexOf("?")) : "";
  const params = new URLSearchParams(q);
  const keep = new URLSearchParams();
  for (const k of ["notice", "error"]) if (params.get(k)) keep.set(k, params.get(k)!);
  revalidatePath("/admin/my-work");
  redirect(keep.toString() ? `${back}&${keep}` : back);
}

export async function assignLeadAction(fd: FormData) {
  await requireOwnerTier();
  const back = backUrl(fd);
  const lead = await db.lead.findUnique({
    where: { id: str(fd, "id") },
    select: { status: true, source: true, followUpAt: true, notes: true, assignee: true },
  });
  if (!lead) redirect(`${back}&error=${encodeURIComponent("Lead not found.")}`);
  fd.set("assignee", await checkAssignee(fd, "leads:edit", lead!.assignee, back));
  fd.set("status", lead!.status);
  fd.set("source", lead!.source);
  fd.set("followUpAt", lead!.followUpAt ? lead!.followUpAt.toISOString() : "");
  fd.set("notes", lead!.notes);
  fd.set("back", back);
  return run(back, () => adminLeadStatusAction(fd));
}

export async function assignTaskAction(fd: FormData) {
  await requireOwnerTier();
  const back = backUrl(fd);
  const task = await db.serviceTask.findUnique({
    where: { id: str(fd, "id") },
    select: { status: true, note: true, deliveryMode: true, dueAt: true, assignee: true },
  });
  if (!task) redirect(`${back}&error=${encodeURIComponent("Service task not found.")}`);
  fd.set("assignee", await checkAssignee(fd, "delivery:edit", task!.assignee, back));
  fd.set("status", task!.status);
  fd.set("note", task!.note);
  fd.set("deliveryMode", task!.deliveryMode);
  fd.set("dueAt", task!.dueAt ? task!.dueAt.toISOString() : "");
  return run(back, () => adminTaskStatusAction(fd));
}

export async function assignDeliverableAction(fd: FormData) {
  await requireOwnerTier();
  const back = backUrl(fd);
  const d = await db.serviceDeliverable.findUnique({
    where: { id: str(fd, "id") },
    select: { status: true, title: true, note: true, assignee: true },
  });
  if (!d) redirect(`${back}&error=${encodeURIComponent("Deliverable not found.")}`);
  fd.set("assignee", await checkAssignee(fd, "delivery:edit", d!.assignee, back));
  fd.set("status", d!.status);
  fd.set("title", d!.title);
  fd.set("note", d!.note);
  return run(back, () => adminDeliverableAction(fd));
}

export async function assignTicketAction(fd: FormData) {
  await requireOwnerTier();
  const back = backUrl(fd);
  const ticket = await db.supportTicket.findUnique({
    where: { id: str(fd, "id") },
    select: { priority: true, assignee: true },
  });
  if (!ticket) redirect(`${back}&error=${encodeURIComponent("Ticket not found.")}`);
  fd.set("assignee", await checkAssignee(fd, "support:edit", ticket!.assignee, back));
  fd.set("priority", ticket!.priority);
  fd.set("returnTo", "/admin/my-work");
  return run(back, () => adminTicketTriageAction(fd));
}
