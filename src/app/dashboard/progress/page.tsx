import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { serviceName } from "@/lib/core";
export const dynamic = "force-dynamic";
const LABEL: Record<string, string> = { TODO: "Shuru hona hai", IN_PROGRESS: "Chal raha hai", WAITING_ON_CLIENT: "Tumhare jawab ka intezaar", DONE: "Ho gaya" };
export default async function Progress() {
  const user = await requireUser();
  const tasks = await db.deliveryTask.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
  return (
    <div className="mt-6">
      <h1 className="font-display text-3xl font-black">Kaam ki progress</h1>
      <p className="mt-2 text-ink-soft">WhatsApp, Social aur Ads ka kaam yahan dikhega — andhere me nahi rakhenge.</p>
      {tasks.length === 0 && <p className="mt-4 text-ink-soft">Abhi koi kaam nahi. Service chalu karte hi kaam yahan ban jayega.</p>}
      <div className="mt-4 space-y-3">
        {tasks.map((t) => (
          <article key={t.id} className="receipt flex flex-wrap items-center justify-between gap-3 rounded-xl p-4">
            <div>
              <b>{t.title}</b>
              <p className="text-sm text-ink-soft">{serviceName(t.service)} · {t.detail}</p>
            </div>
            <span className={`stamp ${t.status === "DONE" ? "text-teal-deep" : t.status === "WAITING_ON_CLIENT" ? "text-marigold" : "text-ink-soft"}`}>
              {LABEL[t.status] ?? t.status}
            </span>
          </article>
        ))}
      </div>
    </div>
  );
}
