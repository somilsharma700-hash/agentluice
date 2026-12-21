"use server";

/* Client reopen (B-07). The admin reopenTicketAction in lib/actions is
   gated to support:edit staff, so a client needs their own path. This
   one is ownership-scoped: the update only matches a ticket that
   belongs to the signed-in user and is currently RESOLVED, so posting
   someone else's ticket id changes nothing. The thread (subject, body,
   replies) is untouched — reopening only flips the status back to
   OPEN, and the reply form then reappears on the same conversation. */

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db, audit } from "@/lib/db";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

export async function reopenOwnTicketAction(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "id");
  const reopened = await db.supportTicket.updateMany({
    where: { id, userId: user.id, status: "RESOLVED" },
    data: { status: "OPEN" },
  });
  if (reopened.count === 0)
    redirect(`/dashboard/support?error=${encodeURIComponent("That ticket could not be reopened. It may already be open.")}`);
  await audit(user.email, "support-reopen-client", id, user.id);
  redirect(`/dashboard/support?notice=${encodeURIComponent("Ticket reopened — reply below and our team will pick it up in the same conversation.")}`);
}
