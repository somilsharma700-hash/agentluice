import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { toggleUserDisabledAction, adminResetUserPasswordAction } from "@/lib/actions";
import { PAGE_SIZE, parsePage } from "@/lib/admin-metrics";
import { isActive, fmtDate } from "@/lib/status";
import { AdminSearch, AdminPagination } from "@/components/admin-controls";
import { btnGhost, Card, Badge, Table, Th, Td, Notice, inputCls } from "@/components/ui";

export default async function AdminUsers({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 120);
  const page = parsePage(sp);
  const where = q ? { OR: [{ name: { contains: q } }, { email: { contains: q } }] } : {};
  const [total, users] = await Promise.all([
    db.user.count({ where }),
    db.user.findMany({
      where, orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE,
      // passwordHash is never loaded for admin lists.
      select: {
        id: true, name: true, email: true, phone: true, role: true, disabled: true, createdAt: true,
        subscriptions: { select: { status: true, currentPeriodEnd: true, plan: { select: { name: true } } } },
        _count: { select: { orders: true, sites: true, tickets: true } },
      },
    }),
  ]);
  return (
    <div>
      <h1 className="mt-6 font-display text-3xl font-medium tracking-tight">Users</h1>
      <p className="mt-1.5 max-w-2xl leading-relaxed text-ink-soft">
        Clients and team accounts. Disabling a user blocks their sign-in and ends their sessions.
        If a client is locked out, set a new password here and share it through a safe channel.
      </p>
      <div className="mt-4 space-y-3">
        {sp.error && <Notice tone="err">{sp.error}</Notice>}
        {sp.notice && <Notice>{sp.notice}</Notice>}
      </div>
      <div className="mt-5">
        <AdminSearch action="/admin/users" q={q} placeholder="Name or email…" />
      </div>
      <Card className="mt-4 p-5">
        <Table>
          <thead>
            <tr>
              <Th>User</Th><Th>Role</Th><Th>Active services</Th><Th>Orders</Th>
              <Th>Websites</Th><Th>Tickets</Th><Th>Joined</Th><Th>Actions</Th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <Td>
                  <p className="font-semibold">{u.name}</p>
                  <p className="text-xs text-ink-soft">{u.email}{u.phone ? ` · ${u.phone}` : ""}</p>
                </Td>
                <Td>
                  <span className="flex flex-wrap gap-1.5">
                    <Badge tone={u.role === "ADMIN" ? "ink" : "neutral"}>{u.role}</Badge>
                    {u.disabled && <Badge tone="unknown">Disabled</Badge>}
                  </span>
                </Td>
                <Td>{u.subscriptions.filter((s) => isActive(s)).map((s) => s.plan.name).join(", ") || "—"}</Td>
                <Td className="font-mono text-xs">{u._count.orders}</Td>
                <Td className="font-mono text-xs">{u._count.sites}</Td>
                <Td className="font-mono text-xs">{u._count.tickets}</Td>
                <Td className="whitespace-nowrap">{fmtDate(u.createdAt)}</Td>
                <Td>
                  {u.role !== "ADMIN" && (
                    <div className="flex flex-wrap items-center gap-2">
                      <form action={toggleUserDisabledAction}>
                        <input type="hidden" name="id" value={u.id} />
                        <button className={btnGhost}>{u.disabled ? "Enable" : "Disable"}</button>
                      </form>
                      <form action={adminResetUserPasswordAction} className="flex items-center gap-1.5">
                        <input type="hidden" name="id" value={u.id} />
                        <input
                          name="password" type="password" required minLength={8} autoComplete="new-password"
                          placeholder="New password" aria-label={`New password for ${u.email}`}
                          className={`${inputCls} w-36 py-1.5`}
                        />
                        <button className={btnGhost}>Reset password</button>
                      </form>
                    </div>
                  )}
                </Td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr><Td colSpan={8} className="text-ink-soft">No users match{q ? ` “${q}”` : ""}.</Td></tr>
            )}
          </tbody>
        </Table>
        <AdminPagination base="/admin/users" q={q} page={page} total={total} pageSize={PAGE_SIZE} />
      </Card>
    </div>
  );
}
