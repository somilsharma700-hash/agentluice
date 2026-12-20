"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db, audit } from "./db";
import { requirePermission } from "./auth";

/**
 * Delete one CRM lead/enquiry. Gated on the existing "leads:delete"
 * permission (RBAC matrix: OWNER/ADMIN only — MANAGER/SALES can view,
 * create and edit leads but cannot erase them). The audit row keeps
 * the lead id + name after the record itself is gone.
 */
export async function adminDeleteLeadAction(fd: FormData) {
  const admin = await requirePermission("leads:delete");
  const id = String(fd.get("id") ?? "").trim();
  const lead = id ? await db.lead.findUnique({ where: { id } }) : null;
  if (!lead)
    redirect(`/admin/crm?tab=leads&error=${encodeURIComponent("Lead not found — it may already have been deleted.")}#leads`);
  const { count } = await db.lead.deleteMany({ where: { id: lead!.id } });
  if (count !== 1)
    redirect(`/admin/crm?tab=leads&error=${encodeURIComponent("Lead not found — it may already have been deleted.")}#leads`);
  await audit(admin.email, "lead-delete", `${lead!.id} ${lead!.name}`, admin.id);
  revalidatePath("/admin/crm");
  redirect(
    `/admin/crm?tab=leads&notice=${encodeURIComponent(`Enquiry from ${lead!.name} deleted.`)}#leads`
  );
}
