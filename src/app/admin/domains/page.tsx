import { db } from "@/lib/db";
import { adminDomainStatusAction } from "@/lib/actions";
export const dynamic = "force-dynamic";
export default async function AdminDomains() {
  const rows = await db.domain.findMany({ orderBy: { createdAt: "desc" }, include: { user: true } });
  return (
    <div className="mt-6"><h1 className="font-display text-3xl font-black">Domain queue</h1>
      <div className="mt-4 space-y-3">
        {rows.map((d) => (
          <article key={d.id} className="receipt rounded-xl p-4 text-sm">
            <b>{d.hostname}</b> · {d.type} · {d.status} · {d.user.email}
            {d.note && <p className="text-ink-soft">{d.note}</p>}
            <form action={adminDomainStatusAction} className="mt-2 flex flex-wrap gap-2">
              <input type="hidden" name="id" value={d.id} />
              {["PENDING","ACTIVE","VERIFIED","FAILED"].map((s) => (
                <button key={s} name="status" value={s} className="rounded-full border border-line bg-white px-3 py-1 font-bold">{s}</button>
              ))}
            </form>
          </article>
        ))}
      </div>
    </div>
  );
}
