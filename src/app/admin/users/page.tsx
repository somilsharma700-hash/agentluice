import { db } from "@/lib/db";
import { toggleUserDisabledAction } from "@/lib/actions";
import { btnGhost } from "@/components/ui";

export default async function AdminUsers() {
  const users = await db.user.findMany({ orderBy: { createdAt: "desc" }, include: { _count: { select: { workspaces: true, aiCalls: true } } } });
  return (
    <div>
      <h1 className="mt-6 font-display text-3xl font-black">Users</h1>
      <div className="mt-4 space-y-3">
        {users.map((u) => (
          <div key={u.id} className="receipt flex flex-wrap items-center justify-between gap-2 rounded-xl p-4">
            <div>
              <p className="font-black">{u.name} <span className="text-xs text-ink-soft">{u.role}{u.disabled ? " · DISABLED" : ""}</span></p>
              <p className="text-sm text-ink-soft">{u.email} · {u._count.workspaces} workspaces · {u._count.aiCalls} AI calls · {u.createdAt.toLocaleDateString("en-IN")}</p>
            </div>
            {u.role !== "ADMIN" && (
              <form action={toggleUserDisabledAction}><input type="hidden" name="id" value={u.id} />
                <button className={btnGhost}>{u.disabled ? "Chalu karo" : "Band karo"}</button></form>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
