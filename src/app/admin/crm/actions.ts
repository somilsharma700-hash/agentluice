"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth";
import { db, audit } from "@/lib/db";

/**
 * Bulk: mark selected NEW leads as CONTACTED. Only NEW leads move — a
 * converted/lost lead is never silently downgraded by a bulk click.
 * Mirrors adminLeadStatusAction's audit + notice-redirect pattern.
 */
export async function adminBulkLeadContactedAction(fd: FormData) {
  const admin = await requirePermission("leads:edit");
  const ids = [...new Set(fd.getAll("ids").map((v) => String(v).trim()).filter(Boolean))].slice(0, 100);
  if (!ids.length)
    redirect(`/admin/crm?error=${encodeURIComponent("Select at least one lead first.")}#leads`);
  const { count } = await db.lead.updateMany({
    where: { id: { in: ids }, status: "NEW" },
    data: { status: "CONTACTED" },
  });
  await audit(admin.email, "lead-bulk-contacted", `${count} of ${ids.length} selected`, admin.id);
  revalidatePath("/admin/crm");
  redirect(
    `/admin/crm?notice=${encodeURIComponent(
      count
        ? `${count} lead${count === 1 ? "" : "s"} marked as contacted.`
        : "No new leads were changed — the selected leads were already contacted, converted or lost."
    )}#leads`
  );
}
