import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { fmtDate } from "@/lib/status";
import { Badge, Eyebrow } from "@/components/ui";
import { MarkAllRead } from "./mark-read";
export const dynamic = "force-dynamic";

// In-app notifications: order, service and approval updates. This list is
// the durable record even when email is not connected yet.
export default async function Page() {
  const user = await requireUser();
  const [items, total] = await Promise.all([
    db.notification.findMany({
      where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100,
    }),
    db.notification.count({ where: { userId: user.id } }),
  ]);
  const unread = items.filter((n) => !n.readAt).length;
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Eyebrow>Updates</Eyebrow>
          <h1 className="display-md mt-2">Notifications</h1>
          <p className="mt-2 text-sm text-ink-soft">
            Order, service and approval updates for your account.
            {unread > 0 ? ` ${unread} unread${total > items.length ? " in the list below" : ""}.` : ""}
          </p>
          {total > items.length && (
            <p className="mt-1 text-sm text-ink-soft">Showing latest {items.length} of {total} notifications.</p>
          )}
        </div>
        {unread > 0 && <MarkAllRead />}
      </div>
      <div className="panel mt-8 divide-y divide-line">
        {items.length === 0 && (
          <p className="p-6 text-sm text-ink-soft">
            All quiet — nothing needs your attention. When an order, service or approval update happens, it will appear here.
          </p>
        )}
        {items.map((n) => (
          <div key={n.id} className="flex flex-wrap items-start gap-3 p-5">
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 font-semibold">
                {n.title}
                {!n.readAt && <Badge tone="active">New</Badge>}
              </p>
              {n.body && <p className="mt-1 text-sm leading-relaxed text-ink-soft">{n.body}</p>}
              <p className="mt-1 text-xs text-ink-soft">{fmtDate(n.createdAt)}</p>
            </div>
            {n.href && (
              <Link href={n.href} className="text-sm font-semibold text-accent-deep underline tap-inline underline-offset-4">
                Open
              </Link>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
