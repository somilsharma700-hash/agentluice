import { db } from "@/lib/db";
import { serviceName } from "@/lib/core";
import { adminTaskStatusAction } from "@/lib/actions";
export const dynamic = "force-dynamic";
export default async function AdminTasks() {
  const rows = await db.deliveryTask.findMany({ orderBy: { createdAt: "desc" }, include: { user: true } });
  return (
    <div className="mt-6"><h1 className="font-display text-3xl font-black">Delivery kaam</h1>
      <div className="mt-4 space-y-3">
        {rows.map((t) => (
          <article key={t.id} className="receipt rounded-xl p-4 text-sm">
            <b>{t.title}</b> · {serviceName(t.service)} · {t.user.businessName ?? t.user.name}
            <p className="text-ink-soft">{t.detail} · Status: {t.status}</p>
            <form action={adminTaskStatusAction} className="mt-2 flex flex-wrap gap-2">
              <input type="hidden" name="id" value={t.id} />
              {["TODO","IN_PROGRESS","WAITING_ON_CLIENT","DONE"].map((s) => (
                <button key={s} name="status" value={s} className="rounded-full border border-line bg-white px-3 py-1 font-bold">{s}</button>
              ))}
            </form>
          </article>
        ))}
      </div>
    </div>
  );
}
