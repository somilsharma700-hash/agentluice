// Auto reminders + escalation sweep, run from /api/jobs/run (daily cron,
// same cadence as renewals — never promised faster).
//  - Lead with no follow-up recorded/scheduled for 3+ days: reminder to
//    the assignee (or Owner/Admins when unassigned) + team email.
//  - Support client message waiting 1+ day with no team reply: priority
//    escalated to HIGH, assignee/owners notified, audit-logged.
// Dedupe: the team-email job's unique idemKey is the claim (see
// enqueueJobOnce) — overlapping or repeated sweeps remind/escalate
// once per stale episode. A new follow-up / reply starts a new episode
// with a new key, so a lead that goes stale again is reminded again.
import { db } from "./db";
import { notifyUser } from "./notify";
import { enqueueJobOnce } from "./jobs";
import { can } from "./rbac";
import {
  DAY_MS, LEAD_STALE_DAYS, leadStaleDays, supportNeedsEscalation, supportWaitingSince,
} from "./workflow";

type StaffRow = { id: string; email: string; role: string };

async function staffWith(permission: "leads:edit" | "support:edit"): Promise<StaffRow[]> {
  const rows = await db.user.findMany({
    where: { role: { in: ["OWNER", "ADMIN", "MANAGER", "DELIVERY", "SUPPORT", "SALES", "FINANCE"] }, disabled: false },
    select: { id: true, email: true, role: true },
  }).catch(() => []);
  return rows.filter((u) => can(u.role, permission));
}

/** Assignee if they can still work it, else Owner/Admins. */
function recipients(staff: StaffRow[], assignee: string): StaffRow[] {
  const owner = staff.find((u) => u.email === assignee);
  if (owner) return [owner];
  return staff.filter((u) => u.role === "OWNER" || u.role === "ADMIN");
}

export async function runWorkflowSweep(now = new Date()) {
  let leadReminders = 0, supportEscalations = 0;

  /* ---- Leads: 3 days with no follow-up ---- */
  const staleBefore = new Date(now.getTime() - LEAD_STALE_DAYS * DAY_MS);
  const leads = await db.lead.findMany({
    where: {
      status: { notIn: ["CONVERTED", "LOST"] },
      createdAt: { lte: staleBefore },
      OR: [{ followUpAt: null }, { followUpAt: { lte: now } }],
    },
    orderBy: { createdAt: "asc" }, take: 200,
  }).catch(() => []);
  if (leads.length) {
    // Last recorded touch per lead (status/notes saves audit as
    // lead-update with detail = lead id).
    const touches = await db.auditLog.findMany({
      where: { action: "lead-update", detail: { in: leads.map((l) => l.id) } },
      orderBy: { createdAt: "desc" }, select: { detail: true, createdAt: true },
    }).catch(() => []);
    const lastTouch = new Map<string, Date>();
    for (const t of touches) if (!lastTouch.has(t.detail)) lastTouch.set(t.detail, t.createdAt);
    const staff = await staffWith("leads:edit");
    for (const lead of leads) {
      const staleDays = leadStaleDays(lead, now, lastTouch.get(lead.id));
      if (staleDays === null) continue;
      const episode = Math.max(
        lead.createdAt.getTime(),
        lastTouch.get(lead.id)?.getTime() ?? 0,
        lead.followUpAt && lead.followUpAt <= now ? lead.followUpAt.getTime() : 0,
      );
      const title = `Follow up: ${lead.name} — no follow-up for ${staleDays} days`;
      const body = `${lead.business ? `${lead.business} · ` : ""}${lead.interest} enquiry. Open the lead, contact them, and set the next follow-up date.`;
      const claim = await enqueueJobOnce("TEAM_EMAIL",
        { subject: `AgentLuice: ${title}`, text: `${body}\n\nLead: /admin/crm/leads/${lead.id}` },
        `workflow:lead-stale:${lead.id}:${episode}`);
      if (!claim.created) continue;
      for (const person of recipients(staff, lead.assignee))
        await notifyUser(person.id, "lead-stale", title, body, `/admin/crm/leads/${lead.id}`);
      await db.auditLog.create({
        data: { actor: "workflow-sweep", action: "lead-stale-reminder", detail: lead.id },
      }).catch(() => {});
      leadReminders++;
    }
  }

  /* ---- Support: 1 day with no team reply -> escalate ---- */
  const tickets = await db.supportTicket.findMany({
    where: { status: { not: "RESOLVED" }, createdAt: { lte: new Date(now.getTime() - DAY_MS) } },
    include: {
      replies: { orderBy: { createdAt: "asc" }, select: { authorRole: true, createdAt: true } },
      user: { select: { name: true } },
    },
    orderBy: { createdAt: "asc" }, take: 200,
  }).catch(() => []);
  // A ticket created recently can still be escalated when the client's
  // latest reply is old — impossible (reply >= createdAt), so the
  // createdAt filter above is a safe pre-filter, not the rule itself.
  const due = tickets.filter((t) => supportNeedsEscalation(t, now));
  if (due.length) {
    const staff = await staffWith("support:edit");
    for (const ticket of due) {
      const since = supportWaitingSince(ticket)!;
      const title = `Escalated: support waiting since ${since.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}`;
      const body = `"${ticket.subject}" from ${ticket.user.name} has no team reply for over a day. Priority is now High — reply today.`;
      const claim = await enqueueJobOnce("TEAM_EMAIL",
        { subject: `AgentLuice: ${title}`, text: `${body}\n\nTicket: /admin/support` },
        `workflow:support-escalated:${ticket.id}:${since.getTime()}`);
      if (!claim.created) continue;
      // Conditional update: only raise priority, never fight a manual
      // triage that already set HIGH, and never touch a ticket that
      // was resolved between the read and here.
      await db.supportTicket.updateMany({
        where: { id: ticket.id, status: { not: "RESOLVED" }, priority: { not: "HIGH" } },
        data: { priority: "HIGH" },
      }).catch(() => {});
      for (const person of recipients(staff, ticket.assignee))
        await notifyUser(person.id, "support-escalated", title, body, "/admin/support");
      await db.auditLog.create({
        data: { actor: "workflow-sweep", action: "support-escalated", detail: ticket.id },
      }).catch(() => {});
      supportEscalations++;
    }
  }

  return { leadReminders, supportEscalations };
}
