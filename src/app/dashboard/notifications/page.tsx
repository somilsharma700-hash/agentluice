import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { fmtDate } from "@/lib/status";
import { Badge } from "@/components/ui";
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
          <h1 className="display-md">Notifications</h1>
          <p className="mt-1 text-sm text-ink-soft">
            Order, service and approval updates.
            {unread > 0 ? ` ${unread} unread${total > items.length ? " in the list below" : ""}.` : ""}
          </p>
          {total > items.length && (
            <p className="mt-1 text-sm text-ink-soft">Showing latest {items.length} of {total} notifications.</p>
          )}
        </div>
        {unread > 0 && <MarkAllRead />}
      </div>
      <div className="panel mt-4 divide-y divide-line">
        {items.length === 0 && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
            <p className="min-w-0 flex-1 text-sm text-ink-soft">
              <span className="font-semibold text-ink">All quiet.</span> Order, service and approval updates will appear here.
            </p>
            <Link href="/dashboard" className="inline-flex min-h-11 items-center rounded-lg border border-line-strong px-3 text-note font-semibold text-accent-deep">Go to overview</Link>
          </div>
        )}
        {items.map((n) => (
          <div key={n.id} className="flex flex-wrap items-start gap-3 px-4 py-3.5">
            <span aria-hidden className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${!n.readAt ? "bg-accent" : "bg-line"}`} />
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
