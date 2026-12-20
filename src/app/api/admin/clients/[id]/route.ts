import { NextResponse } from "next/server";
import { currentUser, mustChangePasswordBlocked } from "@/lib/auth";
import { db } from "@/lib/db";
import { can, permissionsFor } from "@/lib/rbac";
import { isActive } from "@/lib/status";
import { PROFILE_PURPOSES, isProfilePurpose, recordClientProfileView, groupsForPurpose } from "@/lib/client-profile";

export const dynamic = "force-dynamic";

// Client profile data API for the admin panel (docs/48).
// Rules: staff only + clients:view; purpose is mandatory and audit-logged
// BEFORE data is returned (fail-closed — if the audit write fails, no data);
// field groups are filtered by role; passwordHash/sessions never leave here;
// no impersonation — staff act as themselves, every action is attributable.
const PURPOSES = PROFILE_PURPOSES;

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const noStore = { headers: { "cache-control": "no-store" } };
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401, ...noStore });
  if (mustChangePasswordBlocked(user)) return NextResponse.json({ error: "Change your temporary password first." }, { status: 403, ...noStore });
  if (!can(user.role, "clients:view"))
    return NextResponse.json({ error: "You do not have permission to view client profiles." }, { status: 403, ...noStore });

  const purpose = new URL(req.url).searchParams.get("purpose") ?? "";
  if (!isProfilePurpose(purpose))
    return NextResponse.json(
      { error: `State a purpose first: ?purpose=${PURPOSES.join("|")}. Access is recorded in the audit log.` },
      { status: 400, ...noStore },
    );

  const { id } = await ctx.params;
  const client = await db.user.findFirst({
    where: { id, role: "CLIENT" },
    select: {
      id: true, name: true, email: true, phone: true, disabled: true,
      emailVerifiedAt: true, createdAt: true,
    },
  });
  if (!client) return NextResponse.json({ error: "Client not found." }, { status: 404, ...noStore });

  // Fail-closed audit: no log row, no profile. Same gate as the page.
  if (!(await recordClientProfileView(user, client.id, purpose)))
    return NextResponse.json({ error: "Access could not be recorded, so the profile was not opened." }, { status: 503, ...noStore });

  const groups = groupsForPurpose(user.role, purpose); // role ∩ purpose minimisation
  const out: Record<string, unknown> = { viewerRole: user.role, purpose };

  if (groups.has("identity")) out.identity = client;

  if (groups.has("services")) {
    const [plans, subs] = await Promise.all([
      db.plan.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, slug: true, name: true, active: true } }),
      db.subscription.findMany({ where: { userId: id }, select: { planId: true, status: true, billing: true, currentPeriodEnd: true, cancelAtPeriodEnd: true } }),
    ]);
    out.services = plans.map((p) => {
      const sub = subs.find((s) => s.planId === p.id);
      return { slug: p.slug, name: p.name, state: isActive(sub) ? "ACTIVE" : "UPGRADE",
        subscription: sub ? { status: sub.status, billing: sub.billing, currentPeriodEnd: sub.currentPeriodEnd, cancelAtPeriodEnd: sub.cancelAtPeriodEnd } : null };
    });
  }

  if (groups.has("website")) {
    const [sites, domains] = await Promise.all([
      db.site.findMany({ where: { userId: id }, orderBy: { updatedAt: "desc" }, take: 10,
        select: { id: true, name: true, category: true, city: true, status: true, subdomain: true, updatedAt: true } }),
      db.domain.findMany({ where: { userId: id }, take: 20,
        select: { id: true, host: true, kind: true, status: true, lastCheckedAt: true } }),
    ]);
    out.website = { sites, domains };
  }

  if (groups.has("orders")) {
    out.orders = await db.order.findMany({
      where: { userId: id }, orderBy: { createdAt: "desc" }, take: 50,
      select: { id: true, kind: true, itemName: true, billing: true, amountPaise: true, status: true, testMode: true, refundedPaise: true, createdAt: true,
        invoice: { select: { number: true, status: true, amountPaise: true } } },
    });
  }

  if (groups.has("delivery")) {
    const [tasks, deliverables] = await Promise.all([
      db.serviceTask.findMany({ where: { userId: id }, orderBy: { createdAt: "desc" }, take: 30,
        select: { id: true, service: true, status: true, assignee: true, deliveryMode: true, note: true, dueAt: true, updatedAt: true } }),
      db.serviceDeliverable.findMany({ where: { userId: id }, orderBy: { createdAt: "desc" }, take: 30,
        select: { id: true, service: true, title: true, status: true, assignee: true, dueAt: true, updatedAt: true } }),
    ]);
    out.delivery = { tasks, deliverables };
  }

  if (groups.has("support")) {
    out.support = await db.supportTicket.findMany({
      where: { userId: id }, orderBy: { updatedAt: "desc" }, take: 20,
      select: { id: true, subject: true, status: true, createdAt: true, updatedAt: true,
        _count: { select: { replies: true } } },
    });
  }

  if (groups.has("notes")) {
    const leads = await db.lead.findMany({
      where: { userId: id }, orderBy: { createdAt: "desc" }, take: 20,
      select: { id: true, interest: true, status: true, assignee: true, notes: true, createdAt: true },
    });
    const events = await db.event.findMany({
      where: { userId: id }, orderBy: { createdAt: "desc" }, take: 30,
      select: { type: true, detail: true, createdAt: true },
    });
    out.notes = { leads, activity: events };
  }

  if (groups.has("aiUsage")) {
    const agg = await db.aiCallLog.aggregate({
      where: { userId: id }, _count: true,
      _sum: { tokensIn: true, tokensOut: true, costMicroPaise: true },
    });
    out.aiUsage = { calls: agg._count, tokensIn: agg._sum.tokensIn ?? 0,
      tokensOut: agg._sum.tokensOut ?? 0, costMicroPaise: agg._sum.costMicroPaise ?? 0 };
  }

  if (groups.has("actions")) out.actions = permissionsFor(user.role);

  return NextResponse.json(out, noStore);
}
