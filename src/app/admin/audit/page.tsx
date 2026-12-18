import { db } from "@/lib/db";

export default async function AdminAudit() {
  const logs = await db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  return (
    <div>
      <h1 className="mt-6 font-display text-3xl font-black">Audit log</h1>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b border-line"><th className="py-1 pr-3">Samay</th><th className="pr-3">Actor</th><th className="pr-3">Action</th><th>Detail</th></tr></thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id} className="border-b border-dashed border-line">
                <td className="py-1 pr-3 whitespace-nowrap">{l.createdAt.toLocaleString("en-IN")}</td>
                <td className="pr-3">{l.actor}</td><td className="pr-3 font-semibold">{l.action}</td><td>{l.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
