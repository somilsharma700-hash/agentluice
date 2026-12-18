import { db } from "@/lib/db";
import { aiConfigured } from "@/lib/ai";

export default async function AdminHome() {
  const [users, workspaces, tickets, calls, failed] = await Promise.all([
    db.user.count(), db.workspace.count(),
    db.supportTicket.count({ where: { status: { not: "RESOLVED" } } }),
    db.aiCallLog.findMany({ orderBy: { createdAt: "desc" }, take: 500 }),
    db.aiCallLog.findMany({ where: { status: { in: ["FAILED", "BLOCKED_CAP"] } }, orderBy: { createdAt: "desc" }, take: 20 }),
  ]);
  const totals = calls.reduce((a, c) => ({
    n: a.n + 1, tin: a.tin + c.tokensIn, tout: a.tout + c.tokensOut, cost: a.cost + c.costMicroPaise,
  }), { n: 0, tin: 0, tout: 0, cost: 0 });
  const byKind = new Map<string, number>();
  for (const c of calls) byKind.set(`${c.kind}/${c.status}`, (byKind.get(`${c.kind}/${c.status}`) ?? 0) + 1);
  return (
    <div>
      <h1 className="mt-6 font-display text-3xl font-black">Admin — Control Room</h1>
      <p className="mt-1 text-ink-soft">{aiConfigured() ? "Asli AI juda hai." : "Asli AI nahi juda — labelled fallback chal raha hai, kharcha ₹0."}</p>
      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        {[["Users", users], ["Workspaces", workspaces], ["Khule support ticket", tickets], ["AI calls (aakhri 500)", totals.n]].map(([t, v]) => (
          <div key={String(t)} className="receipt rounded-xl p-4"><p className="font-display text-3xl font-black">{v}</p><p className="text-sm text-ink-soft">{t}</p></div>
        ))}
      </div>
      <section className="receipt mt-6 rounded-xl p-5">
        <h2 className="font-display text-xl font-black">AI usage aur kharcha (andaaz)</h2>
        <p className="mt-2 text-sm">Tokens in: <strong>{totals.tin}</strong> · Tokens out: <strong>{totals.tout}</strong> · Andaaz kharcha: <strong>₹{(totals.cost / 100000).toFixed(2)}</strong></p>
        <ul className="mt-2 text-sm text-ink-soft">
          {[...byKind.entries()].map(([k, v]) => <li key={k}>{k}: {v}</li>)}
        </ul>
        <p className="mt-2 text-xs text-ink-soft">Ye total neeche wale AiCallLog records se hi banta hai — log aur total hamesha milte hain.</p>
      </section>
      <section className="receipt mt-6 rounded-xl p-5">
        <h2 className="font-display text-xl font-black">Failed / blocked AI calls</h2>
        {failed.length === 0 ? <p className="mt-2 text-sm text-ink-soft">Koi failed call nahi.</p> : (
          <ul className="mt-2 space-y-1 text-sm">
            {failed.map((c) => <li key={c.id}>{c.createdAt.toLocaleString("en-IN")} · {c.kind} · {c.status} · {c.error ?? ""}</li>)}
          </ul>
        )}
      </section>
      <section className="receipt mt-6 rounded-xl p-5">
        <h2 className="font-display text-xl font-black">Aakhri AI calls</h2>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b border-line"><th className="py-1 pr-3">Samay</th><th className="pr-3">Kind</th><th className="pr-3">Model</th><th className="pr-3">Tokens</th><th className="pr-3">Kharcha ₹</th><th>Status</th></tr></thead>
            <tbody>
              {calls.slice(0, 20).map((c) => (
                <tr key={c.id} className="border-b border-dashed border-line">
                  <td className="py-1 pr-3">{c.createdAt.toLocaleString("en-IN")}</td><td className="pr-3">{c.kind}</td>
                  <td className="pr-3">{c.model} (prompt v{c.promptVersion})</td><td className="pr-3">{c.tokensIn}+{c.tokensOut}</td>
                  <td className="pr-3">{(c.costMicroPaise / 100000).toFixed(3)}</td><td>{c.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
