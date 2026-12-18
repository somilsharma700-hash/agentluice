import { db } from "@/lib/db";
import { fmtDate, serviceName, subscriptionState } from "@/lib/core";
export const dynamic = "force-dynamic";
export default async function AdminClients() {
  const rows = await db.user.findMany({
    where: { role: "CLIENT" }, orderBy: { createdAt: "desc" },
    include: { subscriptions: true, projects: true },
  });
  return (
    <div className="mt-6"><h1 className="font-display text-3xl font-black">Clients</h1>
      <div className="mt-4 space-y-3">
        {rows.map((u) => (
          <article key={u.id} className="receipt rounded-xl p-4 text-sm">
            <b>{u.name}</b> · {u.businessName ?? "-"} · {u.email} · {u.phone ?? "-"} · {fmtDate(u.createdAt)}
            <p className="mt-1 text-ink-soft">
              {u.subscriptions.length === 0 ? "Koi service chalu nahi" :
                u.subscriptions.map((s) => `${serviceName(s.service)} (${subscriptionState(s)}, ${s.sourceLabel}, ${fmtDate(s.currentPeriodEnd)} tak)`).join(" · ")}
            </p>
            <p className="text-ink-soft">Websites: {u.projects.length}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
