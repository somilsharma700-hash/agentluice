// In-app notifications: the durable copy of every client-facing update.
// Email (when connected) is a job layered on top — never the only record,
// so a failed email can never lose an order/delivery update.
import { db } from "./db";
import { logEvent } from "./log";

type Tx = Parameters<Parameters<typeof db.$transaction>[0]>[0];

export async function notifyUser(
  userId: string, type: string, title: string, body = "", href = "", tx?: Tx
) {
  try {
    await (tx ?? db).notification.create({
      data: { userId, type, title: title.slice(0, 160), body: body.slice(0, 500), href: href.slice(0, 300) },
    });
    return true;
  } catch (e) {
    logEvent("warn", "notify_failed", { type });
    return false;
  }
}

export async function unreadCount(userId: string) {
  return db.notification.count({ where: { userId, readAt: null } }).catch(() => 0);
}
