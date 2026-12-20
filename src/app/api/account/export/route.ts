import { NextResponse } from "next/server";
import { currentUser, mustChangePasswordBlocked } from "@/lib/auth";
import { db } from "@/lib/db";
export const dynamic = "force-dynamic";
// Self-serve data export: everything we hold about the signed-in client,
// as one JSON download. Secrets (password hash, MFA, tokens) never leave.
export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (mustChangePasswordBlocked(user)) return NextResponse.json({ error: "Change your temporary password first" }, { status: 403 });
  const [profile, orders, subscriptions, sites, domains, tickets, deliverables, notifications] = await Promise.all([
    db.user.findUnique({ where: { id: user.id }, select: { name: true, email: true, phone: true, role: true, createdAt: true, emailVerifiedAt: true } }),
    db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, include: { invoice: true } }),
    db.subscription.findMany({ where: { userId: user.id }, include: { plan: { select: { name: true, slug: true } } } }),
    db.site.findMany({ where: { userId: user.id } }),
    db.domain.findMany({ where: { userId: user.id } }),
    db.supportTicket.findMany({ where: { userId: user.id }, include: { replies: true } }),
    db.serviceDeliverable.findMany({ where: { userId: user.id } }),
    db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 200 }),
  ]);
  const body = JSON.stringify({ exportedAt: new Date().toISOString(), profile, orders, subscriptions, sites, domains, tickets, deliverables, notifications }, null, 2);
  return new NextResponse(body, { headers: {
    "content-type": "application/json",
    "content-disposition": `attachment; filename="agentluice-my-data.json"`,
    "cache-control": "no-store",
  } });
}
