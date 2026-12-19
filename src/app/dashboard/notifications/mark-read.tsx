"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
export function MarkAllRead() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button type="button" disabled={busy}
      className="min-h-11 rounded-full border border-line-strong bg-surface px-4 py-2 text-sm font-semibold disabled:opacity-60"
      onClick={async () => {
        setBusy(true);
        await fetch("/api/notifications/read", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" }).catch(() => {});
        router.refresh();
      }}>
      {busy ? "Marking…" : "Mark all read"}
    </button>
  );
}
