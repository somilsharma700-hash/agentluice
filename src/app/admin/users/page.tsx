import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { toggleUserDisabledAction } from "@/lib/actions";
import { PAGE_SIZE, parsePage, userRows, rupees } from "@/lib/admin-metrics";
import { AdminSearch, AdminPagination } from "@/components/admin-controls";
import { btnGhost, Card, Badge, Table, Th, Td } from "@/components/ui";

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
      select: { id: true, name: true, email: true, role: true, disabled: true, createdAt: true },
    }),
  ]);
  const rows = await userRows(users);
  return (
    <div>
      <h1 className="mt-6 font-display text-3xl font-medium tracking-tight">Users</h1>
      <p className="mt-1.5 max-w-2xl leading-relaxed text-ink-soft">
        Workspaces, briefs, AI usage, and last activity per user — computed from their records.
        Disabling a user blocks their sign-in. Admin accounts cannot be disabled here.
      </p>
      <div className="mt-5">
        <AdminSearch action="/admin/users" q={q} placeholder="Name or email…" />
      </div>
      <Card className="mt-4 p-5">
        <Table>
          <thead>
            <tr>
              <Th>User</Th><Th>Role</Th><Th>Workspaces</Th><Th>Briefs</Th><Th>AI calls</Th>
              <Th>Tokens</Th><Th>Est. cost</Th><Th>Last active</Th><Th>Joined</Th>
              <Th><span className="sr-only">Action</span></Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id}>
                <Td>
                  <p className="font-semibold">{u.name}</p>
                  <p className="text-xs text-ink-soft">{u.email}</p>
                </Td>
                <Td>
                  <span className="flex flex-wrap gap-1.5">
                    <Badge tone={u.role === "ADMIN" ? "ink" : "neutral"}>{u.role}</Badge>
                    {u.disabled && <Badge tone="unknown">Disabled</Badge>}
                  </span>
                </Td>
                <Td className="font-mono text-xs">{u.workspaces}</Td>
                <Td className="font-mono text-xs">{u.briefs}</Td>
                <Td className="font-mono text-xs">{u.aiCalls}</Td>
                <Td className="font-mono text-xs">{u.tokens}</Td>
                <Td className="font-mono text-xs">{rupees(u.costMicroPaise)}</Td>
                <Td className="whitespace-nowrap">{u.lastActive.toLocaleDateString("en-IN")}</Td>
                <Td className="whitespace-nowrap">{u.createdAt.toLocaleDateString("en-IN")}</Td>
                <Td className="text-right">
                  {u.role !== "ADMIN" && (
                    <form action={toggleUserDisabledAction}><input type="hidden" name="id" value={u.id} />
                      <button className={btnGhost}>{u.disabled ? "Enable" : "Disable"}</button></form>
                  )}
                </Td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><Td colSpan={10} className="text-ink-soft">No users match{q ? ` “${q}”` : ""}.</Td></tr>
            )}
          </tbody>
        </Table>
        <AdminPagination base="/admin/users" q={q} page={page} total={total} pageSize={PAGE_SIZE} />
      </Card>
    </div>
  );
}
