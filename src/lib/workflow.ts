// Workflow logic: lead score, client health score, stale-lead and
// support-escalation rules, delivery auto-assignment and the renewal
// warning window. Pure functions only — every score is derived from
// records the team already sees, never stored, so it can never drift
// from the underlying data. Reasons are short and shown next to the
// score so staff can see *why*, not just a number.
import { isActive, inGrace, type SubLike } from "./status";

export const DAY_MS = 86400000;
/** Open lead with no follow-up recorded or scheduled for this long. */
export const LEAD_STALE_DAYS = 3;
/** Client support message waiting this long with no team reply. */
export const SUPPORT_ESCALATE_DAYS = 1;
/** Renewal warning window shown to the client (matches renewals.ts 7d). */
export const RENEWAL_WARNING_DAYS = 7;
/** Delivery task due this many days after payment. */
export const DELIVERY_DUE_DAYS = 2;

const clampScore = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
const daysBetween = (from: Date, to: Date) => (to.getTime() - from.getTime()) / DAY_MS;

/* ---------------- Lead score ---------------- */

export type LeadLike = {
  status: string;
  phone?: string | null;
  email?: string | null;
  business?: string | null;
  interest?: string | null;
  message?: string | null;
  assignee?: string | null;
  followUpAt?: Date | null;
  createdAt: Date;
};

export type Score = { score: number; band: string; reasons: string[] };

const LEAD_STAGE: Record<string, number> = {
  NEW: 5, CONTACTED: 18, QUALIFIED: 32, PROPOSAL: 45,
};

/** 0–100 from stage, contactability, specificity and freshness.
 *  Converted is 100 (paid), Lost is 0 — both are facts, not estimates. */
export function leadScore(lead: LeadLike, now = new Date(), lastActivityAt?: Date | null): Score {
  if (lead.status === "CONVERTED") return { score: 100, band: "Converted", reasons: ["Paid order"] };
  if (lead.status === "LOST") return { score: 0, band: "Lost", reasons: ["Marked lost"] };
  const reasons: string[] = [];
  let score = LEAD_STAGE[lead.status] ?? 10;
  if (lead.status === "PROPOSAL") reasons.push("Proposal sent");
  else if (lead.status === "QUALIFIED") reasons.push("Qualified");
  if (lead.phone?.trim()) { score += 10; reasons.push("Phone given"); }
  if (lead.email?.trim()) score += 5;
  if (lead.business?.trim()) { score += 5; reasons.push("Business named"); }
  const interest = (lead.interest ?? "").trim();
  if (interest && interest.toLowerCase() !== "general") { score += 5; reasons.push("Specific service"); }
  const msg = (lead.message ?? "").trim();
  if (msg.length >= 20) { score += 5; reasons.push("Clear requirement"); }
  else if (msg) score += 2;
  if (lead.assignee?.trim()) score += 3;
  if (lead.followUpAt && lead.followUpAt > now) { score += 3; reasons.push("Follow-up scheduled"); }
  const age = daysBetween(lead.createdAt, now);
  if (age <= 1) { score += 5; reasons.push("Fresh enquiry"); }
  else if (age <= 3) score += 3;
  else if (age <= 7) score += 1;
  if (leadStaleDays(lead, now, lastActivityAt) !== null) { score -= 10; reasons.push("No follow-up for 3+ days"); }
  const final = clampScore(score);
  return {
    score: final,
    band: final >= 70 ? "Hot" : final >= 45 ? "Warm" : "Cold",
    reasons: reasons.slice(0, 3),
  };
}

/** Days since the last recorded follow-up activity when the lead is
 *  stale (>= LEAD_STALE_DAYS, nothing scheduled), else null.
 *  `lastActivityAt` is the latest lead-update audit row when known;
 *  a future followUpAt means work is scheduled, never stale. */
export function leadStaleDays(
  lead: Pick<LeadLike, "status" | "createdAt" | "followUpAt">,
  now = new Date(),
  lastActivityAt?: Date | null,
): number | null {
  if (lead.status === "CONVERTED" || lead.status === "LOST") return null;
  if (lead.followUpAt && lead.followUpAt > now) return null;
  const last = Math.max(
    lead.createdAt.getTime(),
    lastActivityAt?.getTime() ?? 0,
    // A past follow-up date was the last planned touch.
    lead.followUpAt && lead.followUpAt <= now ? lead.followUpAt.getTime() : 0,
  );
  const days = (now.getTime() - last) / DAY_MS;
  return days >= LEAD_STALE_DAYS ? Math.floor(days) : null;
}

/* ---------------- Client health score ---------------- */

export type ClientHealthInput = {
  disabled?: boolean;
  subscriptions: (NonNullable<SubLike> & { billing?: string })[];
  /** Delivery tasks for this client (any status). */
  tasks: { status: string }[];
  /** Support tickets still open, and how many await a team reply. */
  openTickets: number;
  unansweredTickets: number;
  publishedSites: number;
  draftSites: number;
  /** Real (non-test) paid orders. */
  paidOrders: number;
  pendingOrders: number;
};

/** 0–100 from subscription runway, delivery state, support state,
 *  website presence and payment history. No active plan caps the
 *  score in "At risk" — health means retained, paying, served. */
export function clientHealthScore(input: ClientHealthInput, now = new Date()): Score {
  if (input.disabled) return { score: 0, band: "At risk", reasons: ["Account disabled"] };
  const reasons: string[] = [];
  const active = input.subscriptions.filter((s) => isActive(s, now));
  const grace = active.some((s) => inGrace(s, now));
  const soonestEnd = active.length
    ? Math.min(...active.map((s) => s.currentPeriodEnd.getTime())) : null;
  const daysLeft = soonestEnd === null ? null : (soonestEnd - now.getTime()) / DAY_MS;

  let score = 0;
  // Subscription runway (35).
  if (active.length && grace) { score += 12; reasons.push("In renewal grace period"); }
  else if (active.length && daysLeft !== null && daysLeft <= RENEWAL_WARNING_DAYS) {
    score += 20; reasons.push("Renewal due within 7 days");
  } else if (active.length) { score += 35; reasons.push("Plan active"); }
  else if (input.subscriptions.some((s) => s.status === "PENDING_PAYMENT")) {
    score += 8; reasons.push("Payment pending");
  } else reasons.push("No active plan");
  // Service breadth (10): up to three active services.
  score += Math.min(active.length, 3) / 3 * 10;
  // Delivery (15): live work, or nothing outstanding.
  const openTasks = input.tasks.filter((t) => t.status !== "LIVE");
  if (input.tasks.length && openTasks.length === 0) { score += 15; reasons.push("Delivery live"); }
  else if (openTasks.some((t) => t.status === "WAITING_CLIENT")) { score += 7; reasons.push("Waiting on client input"); }
  else if (openTasks.length) score += 9;
  else score += active.length ? 7 : 0;
  // Support (15).
  if (input.unansweredTickets > 0) reasons.push("Support awaiting reply");
  else if (input.openTickets > 0) { score += 8; reasons.push("Open support ticket"); }
  else score += 15;
  // Website presence (10).
  if (input.publishedSites > 0) { score += 10; reasons.push("Website published"); }
  else if (input.draftSites > 0) score += 5;
  // Payment history (15).
  if (input.paidOrders > 0) { score += 15; reasons.push("Paying client"); }
  else if (input.pendingOrders > 0) score += 5;

  const final = clampScore(active.length ? score : Math.min(score, 49));
  return {
    score: final,
    band: final >= 75 ? "Healthy" : final >= 50 ? "Watch" : "At risk",
    reasons: reasons.slice(0, 3),
  };
}

/* ---------------- Support escalation ---------------- */

export type TicketLike = {
  status: string;
  createdAt: Date;
  replies: { authorRole: string; createdAt: Date }[];
};

/** When the client's latest message landed, if the team has not
 *  replied after it; null when answered or resolved. */
export function supportWaitingSince(ticket: TicketLike): Date | null {
  if (ticket.status === "RESOLVED") return null;
  const lastClient = Math.max(
    ticket.createdAt.getTime(),
    ...ticket.replies.filter((r) => r.authorRole === "CLIENT").map((r) => r.createdAt.getTime()),
  );
  const lastTeam = Math.max(
    0,
    ...ticket.replies.filter((r) => r.authorRole === "ADMIN").map((r) => r.createdAt.getTime()),
  );
  return lastTeam >= lastClient && lastTeam > 0 ? null : new Date(lastClient);
}

/** True once a client message has waited >= 1 day for a team reply. */
export function supportNeedsEscalation(ticket: TicketLike, now = new Date()): boolean {
  const since = supportWaitingSince(ticket);
  return since !== null && daysBetween(since, now) >= SUPPORT_ESCALATE_DAYS;
}

/* ---------------- Delivery auto-assignment ---------------- */

/** Least-loaded eligible staff member (fewest open delivery tasks;
 *  name breaks ties so the choice is deterministic). "" = nobody
 *  eligible yet — the task stays visibly Unassigned, never faked. */
export function pickAssignee(
  staff: { email: string; name: string }[],
  openTaskCounts: Record<string, number>,
): string {
  if (!staff.length) return "";
  return [...staff].sort((a, b) =>
    (openTaskCounts[a.email] ?? 0) - (openTaskCounts[b.email] ?? 0)
    || a.name.localeCompare(b.name)
    || a.email.localeCompare(b.email))[0].email;
}

export const deliveryDueAt = (from = new Date()) =>
  new Date(from.getTime() + DELIVERY_DUE_DAYS * DAY_MS);

/* ---------------- Renewal warning ---------------- */

export type RenewalWarning = {
  /** Whole days until period end; 0 in grace / ends today. */
  daysLeft: number;
  inGrace: boolean;
};

/** Warning state for an active subscription inside the 7-day window
 *  (or grace). Null when there is nothing to warn about, including
 *  cancel-at-period-end — that client already decided. */
export function renewalWarning(sub: SubLike, now = new Date()): RenewalWarning | null {
  if (!sub || !isActive(sub, now) || sub.cancelAtPeriodEnd) return null;
  if (inGrace(sub, now)) return { daysLeft: 0, inGrace: true };
  const days = daysBetween(now, sub.currentPeriodEnd);
  if (days > RENEWAL_WARNING_DAYS) return null;
  return { daysLeft: Math.max(0, Math.ceil(days)), inGrace: false };
}
