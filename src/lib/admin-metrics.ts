import { db } from "./db";
import { sufficiency } from "./consultant";

// Admin metrics computed only from existing records — no estimates beyond the
// AiCallLog cost estimate already stored per call (fallback calls cost ₹0).

export const PAGE_SIZE = 20;

export function parsePage(sp: Record<string, string>): number {
  const n = Number(sp.page);
  return Number.isInteger(n) && n > 0 ? n : 1;
}

export const rupees = (microPaise: number) => `₹${(microPaise / 100000).toFixed(2)}`;

export type UserRow = {
  id: string; name: string; email: string; role: string; disabled: boolean;
  createdAt: Date;
  workspaces: number; briefs: number; aiCalls: number;
  tokens: number; costMicroPaise: number; lastActive: Date;
};

/** Per-user aggregates for the given user ids (workspaces, briefs, AI usage, last activity). */
export async function userRows(users: {
  id: string; name: string; email: string; role: string; disabled: boolean;
  createdAt: Date;
}[]): Promise<UserRow[]> {
  const ids = users.map((u) => u.id);
  if (!ids.length) return [];
  const [wsByOwner, briefWs, aiByUser, lastMsgs] = await Promise.all([
    db.workspace.groupBy({ by: ["ownerId"], where: { ownerId: { in: ids } }, _count: true, _max: { updatedAt: true } }),
    db.workspace.findMany({ where: { ownerId: { in: ids }, brief: { isNot: null } }, select: { ownerId: true } }),
    db.aiCallLog.groupBy({
      by: ["userId"], where: { userId: { in: ids } }, _count: true,
      _sum: { tokensIn: true, tokensOut: true, costMicroPaise: true }, _max: { createdAt: true },
    }),
    db.message.findMany({
      where: { workspace: { ownerId: { in: ids } } },
      select: { createdAt: true, workspace: { select: { ownerId: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  const wsMap = new Map(wsByOwner.map((w) => [w.ownerId, w]));
  const briefMap = new Map<string, number>();
  for (const b of briefWs) briefMap.set(b.ownerId, (briefMap.get(b.ownerId) ?? 0) + 1);
  const aiMap = new Map(aiByUser.map((a) => [a.userId, a]));
  const msgMap = new Map<string, Date>();
  for (const m of lastMsgs) if (!msgMap.has(m.workspace.ownerId)) msgMap.set(m.workspace.ownerId, m.createdAt);

  return users.map((u) => {
    const ai = aiMap.get(u.id);
    const candidates = [u.createdAt, wsMap.get(u.id)?._max.updatedAt, ai?._max.createdAt, msgMap.get(u.id)]
      .filter((d): d is Date => Boolean(d));
    return {
      ...u,
      workspaces: wsMap.get(u.id)?._count ?? 0,
      briefs: briefMap.get(u.id) ?? 0,
      aiCalls: ai?._count ?? 0,
      tokens: (ai?._sum.tokensIn ?? 0) + (ai?._sum.tokensOut ?? 0),
      costMicroPaise: ai?._sum.costMicroPaise ?? 0,
      lastActive: new Date(Math.max(...candidates.map((d) => d.getTime()))),
    };
  });
}

export async function overviewMetrics() {
  const weekAgo = new Date(Date.now() - 7 * 24 * 3600000);
  const [
    users, signups7d, workspaces, briefs, briefVersions, messages, ticketsOpen, ticketsTotal,
    feedbackTotal, feedbackHelpful, auditEntries, aiAgg, aiByKindStatus, failedCount,
    wsOwners, briefOwners, briefWorkspaces, msgDays,
  ] = await Promise.all([
    db.user.count(),
    db.user.count({ where: { createdAt: { gte: weekAgo } } }),
    db.workspace.count(),
    db.brief.count(),
    db.briefVersion.count(),
    db.message.count(),
    db.supportTicket.count({ where: { status: { not: "RESOLVED" } } }),
    db.supportTicket.count(),
    db.feedback.count(),
    db.feedback.count({ where: { rating: "helpful" } }),
    db.auditLog.count(),
    db.aiCallLog.aggregate({ _count: true, _sum: { tokensIn: true, tokensOut: true, costMicroPaise: true } }),
    db.aiCallLog.groupBy({ by: ["kind", "status"], _count: true }),
    db.aiCallLog.count({ where: { status: { in: ["FAILED", "BLOCKED_CAP"] } } }),
    db.workspace.groupBy({ by: ["ownerId"] }),
    db.workspace.findMany({ where: { brief: { isNot: null } }, select: { ownerId: true } }),
    db.workspace.findMany({
      where: { brief: { isNot: null } },
      select: { facts: { select: { key: true, label: true, value: true, evidence: true } } },
    }),
    db.message.findMany({ select: { createdAt: true, workspace: { select: { ownerId: true } } } }),
  ]);

  const activated = wsOwners.length;
  const withBrief = new Set(briefOwners.map((w) => w.ownerId)).size;
  const avgInformation = briefWorkspaces.length
    ? Math.round((briefWorkspaces.reduce((a, w) => a + sufficiency(w.facts), 0) / briefWorkspaces.length) * 100)
    : null;

  // Returning = conversation messages on more than one calendar day (UTC).
  // Owning several workspaces in one sitting does NOT count as returning.
  const daysByUser = new Map<string, Set<string>>();
  for (const m of msgDays) {
    const set = daysByUser.get(m.workspace.ownerId) ?? new Set<string>();
    set.add(m.createdAt.toISOString().slice(0, 10));
    daysByUser.set(m.workspace.ownerId, set);
  }
  const returning = new Set<string>();
  for (const [uid, days] of daysByUser) if (days.size > 1) returning.add(uid);

  const costMicroPaise = aiAgg._sum.costMicroPaise ?? 0;
  return {
    users, signups7d, workspaces, briefs, briefVersions, messages,
    ticketsOpen, ticketsTotal, feedbackTotal, feedbackHelpful, auditEntries,
    activated, withBrief, avgInformation, returning: returning.size,
    aiCalls: aiAgg._count,
    tokensIn: aiAgg._sum.tokensIn ?? 0,
    tokensOut: aiAgg._sum.tokensOut ?? 0,
    costMicroPaise,
    costPerBriefMicroPaise: briefs > 0 ? Math.round(costMicroPaise / briefs) : null,
    failedCount,
    byKindStatus: aiByKindStatus.map((g) => ({ label: `${g.kind}/${g.status}`, count: g._count })),
  };
}
