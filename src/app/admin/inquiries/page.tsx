import { db } from "@/lib/db";
import { fmtDate } from "@/lib/core";
import { adminInquiryStatusAction } from "@/lib/actions";
export const dynamic = "force-dynamic";
export default async function AdminInquiries() {
  const rows = await db.inquiry.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <div className="mt-6"><h1 className="font-display text-3xl font-black">Poochtaachh</h1>
      <div className="mt-4 space-y-3">
        {rows.map((r) => (
          <article key={r.id} className="receipt rounded-xl p-4 text-sm">
            <div className="flex flex-wrap justify-between gap-2"><b>{r.name} · {r.phone}</b><span>{fmtDate(r.createdAt)} · {r.interest} · {r.status}</span></div>
            <p className="mt-1 text-ink-soft">{r.business ?? ""} {r.email ?? ""}</p>
            <p className="mt-1">{r.message}</p>
            <form action={adminInquiryStatusAction} className="mt-3 flex gap-2">
              <input type="hidden" name="id" value={r.id} />
              {["NEW","CONTACTED","DONE"].map((s) => (
                <button key={s} name="status" value={s} className="rounded-full border border-line bg-white px-3 py-1 font-bold">{s}</button>
              ))}
            </form>
          </article>
        ))}
      </div>
    </div>
  );
}
