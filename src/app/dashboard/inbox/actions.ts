"use server";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db, audit } from "@/lib/db";

/* Enquiry status from the client's own inbox. Tenant rule: the lead
   must belong to this client and come from their published website —
   updateMany with all three conditions, so another client's enquiry
   (or an admin CRM lead) can never be touched from here. */
const ALLOWED = new Set(["NEW", "CONTACTED", "QUALIFIED", "LOST"]);
const NOTICE: Record<string, string> = {
  NEW: "Enquiry reopened as new.",
  CONTACTED: "Marked as contacted.",
  QUALIFIED: "Marked as a good enquiry.",
  LOST: "Closed as not interested.",
};

export async function setEnquiryStatusAction(fd: FormData) {
  const user = await requireUser();
  const id = String(fd.get("id") ?? "").slice(0, 80);
  const status = String(fd.get("status") ?? "");
  const back = String(fd.get("back") ?? "");
  const target = back.startsWith("/dashboard/inbox") ? back : "/dashboard/inbox";
  if (!id || !ALLOWED.has(status)) redirect(`${target}${target.includes("?") ? "&" : "?"}error=${encodeURIComponent("That enquiry could not be updated.")}`);
  const res = await db.lead.updateMany({
    where: { id, userId: user.id, source: "Published website" },
    data: { status },
  });
  if (res.count === 0) redirect(`${target}${target.includes("?") ? "&" : "?"}error=${encodeURIComponent("That enquiry could not be found in your inbox.")}`);
  await audit(user.email, "enquiry-status", `${id} -> ${status}`, user.id);
  redirect(`${target}${target.includes("?") ? "&" : "?"}notice=${encodeURIComponent(NOTICE[status])}`);
}
