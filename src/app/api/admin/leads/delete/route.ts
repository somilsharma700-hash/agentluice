import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { currentUser, mustChangePasswordBlocked } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { db, audit } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Commit endpoint for the CRM undo-toast lead delete. The client
 *  sends this with fetch keepalive when the undo window ends —
 *  including from pagehide — so the delete lands even when the
 *  page is being left. Same gate as the server action it replaces
 *  (leads:delete, OWNER/ADMIN), same audit row. Idempotent: an
 *  already-deleted lead is success, not an error, so a double
 *  commit (timer + pagehide) is harmless. */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  if (mustChangePasswordBlocked(user))
    return NextResponse.json({ ok: false, error: "Change your temporary password first." }, { status: 403 });
  if (!can(user.role, "leads:delete"))
    return NextResponse.json({ ok: false, error: "You do not have permission for that action." }, { status: 403 });
  const origin = req.headers.get("origin");
  let originHost = "";
  try { originHost = origin ? new URL(origin).host : ""; } catch { return NextResponse.json({ ok: false }, { status: 403 }); }
  if (origin && originHost !== req.headers.get("host"))
    return NextResponse.json({ ok: false }, { status: 403 });

  const body = await req.json().catch(() => ({})) as { id?: string };
  const id = String(body.id ?? "").trim().slice(0, 64);
  if (!id) return NextResponse.json({ ok: false, error: "Missing lead id." }, { status: 400 });

  const lead = await db.lead.findUnique({ where: { id }, select: { id: true, name: true } });
  if (!lead) return NextResponse.json({ ok: true, alreadyDeleted: true });
  const { count } = await db.lead.deleteMany({ where: { id: lead.id } });
  if (count === 1) {
    await audit(user.email, "lead-delete", `${lead.id} ${lead.name}`, user.id);
    revalidatePath("/admin/crm");
  }
  return NextResponse.json({ ok: true, deleted: count === 1 });
}
