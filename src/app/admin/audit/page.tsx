import { db } from "@/lib/db";
import { fmtDate } from "@/lib/core";
export const dynamic = "force-dynamic";
export default async function AdminAudit() {
  const rows = await db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <div className="mt-6"><h1 className="font-display text-3xl font-black">Audit log</h1>
      <div className="mt-4 space-y-2 text-sm">
        {rows.map((r) => (
          <div key={r.id} className="receipt rounded-xl p-3">
            {fmtDate(r.createdAt)} · <b>{r.actor}</b> · {r.action} {r.detail ? `· ${r.detail}` : ""}
          </div>
        ))}
      </div>
    </div>
  );
}
