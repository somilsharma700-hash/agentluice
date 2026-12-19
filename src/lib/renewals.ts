// Renewal reminders + grace expiry (doc59 P0: "site achanak band").
// Run from /api/jobs/run (cron). Stages: 7d / 3d / 1d before period end,
// grace-start at period end, grace-last-day, then EXPIRED after grace.
// Every stage is claimed by a conditional update on
// lastRenewalReminderKey BEFORE notifying, so overlapping cron runs can
// never double-send; the email job carries the same idempotency key.
// In-app notification is the durable record; email layers on top.
import { db } from "./db";
import { notifyUser } from "./notify";
import { enqueueJob } from "./jobs";
import { cancelPendingOrder } from "./orders";
import { fmtDate } from "./status";

const DAY = 86400000;
export const PENDING_ORDER_TTL_MS = 48 * 3600000;

type Stage = "7d" | "3d" | "1d" | "grace" | "grace-last" | "expired";

/** Which reminder stage applies right now, or null. Pure for tests. */
export function renewalStage(
  sub: { currentPeriodEnd: Date; graceUntil: Date | null; cancelAtPeriodEnd: boolean },
  now = new Date(),
): Stage | null {
  const end = sub.currentPeriodEnd.getTime(), t = now.getTime();
  const graceEnd = sub.cancelAtPeriodEnd ? end : (sub.graceUntil?.getTime() ?? end);
  if (t >= graceEnd) return "expired";
  if (t >= end) return graceEnd - t <= DAY ? "grace-last" : "grace";
  if (sub.cancelAtPeriodEnd) return null; // they chose to end; no nagging
  const left = end - t;
  if (left <= DAY) return "1d";
  if (left <= 3 * DAY) return "3d";
  if (left <= 7 * DAY) return "7d";
  return null;
}

const COPY: Record<Stage, (plan: string, end: string, graceEnd: string) => [string, string]> = {
  "7d": (p, e) => [`${p} renews soon`, `Your ${p} plan period ends on ${e}. Renew from your dashboard to keep everything running without a break.`],
  "3d": (p, e) => [`${p} ends in 3 days`, `Your ${p} plan period ends on ${e}. Renew now from your dashboard — it takes a minute.`],
  "1d": (p, e) => [`${p} ends tomorrow`, `Your ${p} plan period ends on ${e}. Renew today to avoid any interruption.`],
  "grace": (p, e, g) => [`${p} is in its grace period`, `Your ${p} period ended on ${e}, but your service stays on until ${g} while you renew. Renew from your dashboard before ${g}.`],
  "grace-last": (p, _e, g) => [`Last day of grace for ${p}`, `Your ${p} service stays on only until ${g}. Renew today from your dashboard to keep it live.`],
  "expired": (p, _e, g) => [`${p} has ended`, `Your ${p} grace period ended on ${g}, so the service is now paused. Renew any time from your dashboard to switch it back on — your data is kept.`],
};

export async function runRenewalSweep(now = new Date()) {
  let reminded = 0, expired = 0;
  const subs = await db.subscription.findMany({
    where: { status: "ACTIVE", currentPeriodEnd: { lte: new Date(now.getTime() + 7 * DAY) } },
    include: { plan: { select: { name: true, slug: true } }, user: { select: { email: true } } },
    take: 500,
  }).catch(() => []);
  for (const sub of subs) {
    const stage = renewalStage(sub, now);
    if (!stage) continue;
    const key = `${sub.currentPeriodEnd.toISOString()}:${stage}`;
    if (sub.lastRenewalReminderKey === key) continue;
    // Claim first (conditional on the key we read): only one runner sends.
    const claimed = await db.subscription.updateMany({
      where: { id: sub.id, status: "ACTIVE", lastRenewalReminderKey: sub.lastRenewalReminderKey },
      data: {
        lastRenewalReminderKey: key,
        ...(stage === "expired" ? { status: "EXPIRED", graceUntil: null } : {}),
      },
    }).catch(() => ({ count: 0 }));
    if (claimed.count !== 1) continue;
    if (stage === "expired") expired++;
    const end = fmtDate(sub.currentPeriodEnd);
    const graceEnd = fmtDate(sub.graceUntil ?? sub.currentPeriodEnd);
    const [title, body] = COPY[stage](sub.plan.name, end, graceEnd);
    await notifyUser(sub.userId, `renewal-${stage}`, title, body, "/dashboard/orders");
    await enqueueJob("USER_EMAIL",
      { to: sub.user.email, subject: `Louis Agent: ${title}`, text: `${body}\n\nOpen your dashboard to renew.` },
      `renewal:${sub.id}:${key}`);
    reminded++;
  }
  // Stale pending orders (>48h) expire through the same cancel path the
  // client uses, so invoice/subscription state can never drift.
  const stale = await db.order.findMany({
    where: { status: "PENDING_PAYMENT", createdAt: { lt: new Date(now.getTime() - PENDING_ORDER_TTL_MS) } },
    select: { id: true }, take: 200,
  }).catch(() => []);
  let cancelledStale = 0;
  for (const o of stale) {
    const r = await cancelPendingOrder(o.id, "renewal-sweep").catch(() => null);
    if (r?.ok && !r.already) cancelledStale++;
  }
  return { reminded, expired, cancelledStale };
}
