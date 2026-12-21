"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";

export type QueueItem = { label: string; count: number; href: string };
export type OwnNotification = {
  id: string; title: string; body: string; href: string;
  read: boolean; when: string;
};

/** Admin Notification Center: one bell for everything needing the
 *  signed-in staff member — live work queues (same RBAC-scrubbed,
 *  real-only counts as the sidebar badge) plus their own in-app
 *  notifications. Mark-all-read uses the existing notifications API. */
export function NotificationCenter({ queues, notifications, unread }: {
  queues: QueueItem[]; notifications: OwnNotification[]; unread: number;
}) {
  const [open, setOpen] = useState(false);
  const [readAll, setReadAll] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const queueTotal = queues.reduce((s, q) => s + q.count, 0);
  const badge = queueTotal + (readAll ? 0 : unread);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    const onClick = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open ]);

  const markAllRead = async () => {
    setReadAll(true);
    try {
      await fetch("/api/notifications/read", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: "{}",
      });
    } catch { /* badge returns on next load if this failed */ }
  };

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <button type="button" onClick={() => setOpen((v) => !v)}
        aria-haspopup="dialog" aria-expanded={open}
        aria-label={badge > 0 ? `Notifications, ${badge} items need attention` : "Notifications"}
        className="relative inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-line bg-surface text-ink-soft transition-colors hover:border-line-strong hover:text-ink">
        <Bell size={18} aria-hidden />
        {badge > 0 && (
          <span aria-hidden className="absolute -top-1.5 -right-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-accent px-1 py-0.5 text-micro leading-none font-semibold text-white tabular-nums">
            {badge > 99 ? "99+" : badge}
          </span>
        )}
      </button>
      {open && (
        <div role="dialog" aria-label="Notification center"
          className="absolute right-0 z-50 mt-2 w-[min(92vw,360px)] overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl">
          <div className="flex items-center justify-between gap-2 border-b border-line px-3.5 py-2.5">
            <p className="text-sm font-semibold">Notifications</p>
            {unread > 0 && !readAll && (
              <button type="button" onClick={markAllRead}
                className="inline-flex min-h-9 items-center text-note font-semibold text-accent-deep hover:underline">
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-[65dvh] overflow-y-auto overscroll-contain">
            {queues.length > 0 && (
              <ul className="divide-y divide-line" aria-label="Work needing attention">
                {queues.map((q) => (
                  <li key={q.href + q.label}>
                    <Link href={q.href} onClick={() => setOpen(false)}
                      className="flex min-h-11 items-center gap-2.5 px-3.5 py-2 text-sm transition-colors hover:bg-surface-2">
                      <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-accent-soft px-1.5 py-0.5 text-xs font-bold text-accent-deep tabular-nums">{q.count}</span>
                      <span className="font-medium">{q.label}</span>
                      <span aria-hidden className="ml-auto text-ink-faint">›</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {notifications.length > 0 && (
              <ul className="divide-y divide-line border-t border-line" aria-label="Your notifications">
                {notifications.map((n) => {
                  const inner = (<>
                    <span className="flex items-start gap-2">
                      {!n.read && !readAll && <span aria-hidden className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" />}
                      <span className="min-w-0">
                        <span className="block text-sm leading-snug font-medium">{n.title}</span>
                        {n.body && <span className="mt-0.5 block text-note leading-snug text-ink-soft">{n.body}</span>}
                        <span className="mt-0.5 block text-xs text-ink-faint">{n.when}</span>
                      </span>
                    </span>
                  </>);
                  return (
                    <li key={n.id}>
                      {n.href ? (
                        <Link href={n.href} onClick={() => setOpen(false)} className="block px-3.5 py-2.5 transition-colors hover:bg-surface-2">{inner}</Link>
                      ) : (
                        <div className="px-3.5 py-2.5">{inner}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            {queues.length === 0 && notifications.length === 0 && (
              <p className="px-3.5 py-6 text-center text-sm text-ink-soft">
                No work needs attention. New leads, payments and delivery work will appear here.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
