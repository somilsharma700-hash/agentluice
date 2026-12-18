import { db } from "@/lib/db";
import { adminViewWorkspaceAction } from "@/lib/actions";
import { Notice, inputCls, btnGhost } from "@/components/ui";

export default async function AdminWorkspaces({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const workspaces = await db.workspace.findMany({
    orderBy: { updatedAt: "desc" }, take: 100,
    include: { owner: { select: { email: true } }, _count: { select: { messages: true, facts: true } } },
  });
  return (
    <div>
      <h1 className="mt-6 font-display text-3xl font-black">Workspaces (sirf metadata)</h1>
      <p className="mt-1 text-ink-soft">Customer ki baat-cheet dekhne ke liye kaaran likhna padega, aur access audit log me record hoga.</p>
      {sp.error && <div className="mt-4"><Notice tone="err">{sp.error}</Notice></div>}
      <div className="mt-4 space-y-3">
        {workspaces.map((ws) => (
          <div key={ws.id} className="receipt rounded-xl p-4">
            <p className="font-black">{ws.title} <span className="text-xs text-ink-soft">{ws.status}</span></p>
            <p className="text-sm text-ink-soft">{ws.owner.email} · {ws._count.messages} messages · {ws._count.facts} facts</p>
            <form action={adminViewWorkspaceAction} className="mt-3 flex gap-2">
              <input type="hidden" name="id" value={ws.id} />
              <input name="purpose" required className={inputCls} placeholder="Content dekhne ka kaaran (purpose)" />
              <button className={`${btnGhost} shrink-0`}>Content dekho</button>
            </form>
          </div>
        ))}
      </div>
    </div>
  );
}
