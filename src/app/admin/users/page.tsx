import { db } from "@/lib/db";
import { ci } from "@/lib/search";
import { requireAdmin } from "@/lib/auth";
import { toggleUserDisabledAction, adminResetUserPasswordAction, adminSendPasswordResetLinkAction } from "@/lib/actions";
import { PAGE_SIZE, parsePage } from "@/lib/admin-metrics";
import { isActive, fmtDate } from "@/lib/status";
import { fmtIstDate, fmtIstDateTime } from "@/lib/report-period";
import { AdminSearch, AdminPagination } from "@/components/admin-controls";
import Link from "next/link";
import { can } from "@/lib/rbac";
import { Badge, Table, Th, Td, Notice, inputCls, } from "@/components/ui";
// Compact row action (tap target stays 40px); btnGhost is min-h-11 px-4
// and stacked long labels made rows ~170px tall.
const actBtn = "inline-flex min-h-10 max-w-full items-center justify-center gap-1 rounded-lg border border-line-strong bg-surface px-2.5 py-1 text-xs leading-tight font-semibold whitespace-nowrap text-ink hover:border-accent hover:text-accent-deep";
import { StepUpField } from "@/components/step-up-field";
import { ConfirmButton } from "@/components/admin-confirm";
export const metadata = { title: "Users — AgentLuice Admin" };

export default async function AdminUsers({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const admin = await requireAdmin();
  const { requirePermission } = await import("@/lib/auth");
  await requirePermission("clients:view");
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 120);
  const page = parsePage(sp);
  const search = q ? { OR: [{ name: ci(q) }, { email: ci(q) }] } : {};
  const where = can(admin.role, "team:view") ? search : { ...search, role: "CLIENT" };
  const [total, rawUsers] = await Promise.all([
    db.user.count({ where }),
    db.user.findMany({
      where, orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE,
      // passwordHash is never loaded for admin lists.
      select: {
        id: true, name: true, email: true, phone: true, role: true, disabled: true, createdAt: true,
        subscriptions: { select: { status: true, currentPeriodEnd: true, plan: { select: { name: true } } } },
        // Last login is derived from the newest completed sign-in session
        // (no schema change). mfaPending sessions never finished signing
        // in, so they do not count.
        sessions: { where: { mfaPending: false }, orderBy: { createdAt: "desc" }, take: 1, select: { createdAt: true } },
        _count: { select: { orders: true, sites: true, tickets: true } },
      },
    }),
  ]);
  // Purpose minimisation on the list: phone, services, order/site/ticket
  // counts are scrubbed unless the role has the matching permission.
  // (Full profile still needs a stated purpose + audit, /admin/clients.)
  const users = rawUsers.map((u) => ({
    ...u,
    phone: can(admin.role, "clients:edit") || can(admin.role, "support:edit") ? u.phone : null,
    subscriptions: can(admin.role, "orders:view") ? u.subscriptions : [],
    _count: {
      orders: can(admin.role, "orders:view") ? u._count.orders : 0,
      sites: can(admin.role, "clients:view") ? u._count.sites : 0,
      tickets: can(admin.role, "support:view") ? u._count.tickets : 0,
    },
  }));
  return (
    <div className="rise min-w-0 max-w-full">
      <div className="mt-1 border-b border-line pb-2">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <h1 className="display-md">Users &amp; Roles</h1>
          <p className="min-w-0 text-note text-ink-soft">Client and team accounts{can(admin.role, "team:view") && <> · team roles are managed in <Link href="/admin/settings#team" className="font-semibold text-accent-deep hover:underline">Settings → Team &amp; roles</Link></>}.</p>
          <details className="text-note text-ink-soft">
            <summary className="inline-flex min-h-10 cursor-pointer items-center font-medium text-accent-deep">Locked-out client?</summary>
            <p className="max-w-2xl pb-1">Email them a reset link — nobody on the team should know a client&apos;s password. Only the Owner/Admin can set a temporary password directly.</p>
          </details>
        </div>
      </div>
      {sp.error && <div className="mt-3"><Notice tone="err">{sp.error}</Notice></div>}
      <div className="mt-2.5">
        <AdminSearch action="/admin/users" q={q} placeholder="Name or email…" />
      </div>
      <section className="panel mt-2.5 min-w-0 overflow-hidden px-3 py-1">
        {/* Six columns only (founder laptop photo 2026-12-21: nine squeezed
            columns overlapped). Websites/tickets merge under Orders, joined
            under the email. min-width + the Table scroll wrapper means a
            narrow window scrolls sideways instead of crushing columns. */}
        <Table className="min-w-[880px] text-note [&_td]:py-2 [&_td]:pr-4 [&_th]:py-2 [&_th]:pr-4">
          <thead>
            <tr>
              <Th className="min-w-56">User</Th>
              <Th className="w-28 whitespace-nowrap">Role</Th>
              <Th className="min-w-40">Active services</Th>
              <Th className="w-32 whitespace-nowrap">Orders</Th>
              <Th className="w-44 whitespace-nowrap">Last login</Th>
              <Th className="w-64 min-w-64 pr-0">Actions</Th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="transition-colors hover:bg-surface-2">
                <Td className="min-w-56">
                  {u.role === "CLIENT"
                    ? <Link href={`/admin/clients/${u.id}`} className="font-semibold whitespace-nowrap text-accent-deep hover:underline">{u.name}</Link>
                    : can(admin.role, "team:view")
                      ? <Link href="/admin/settings#team" className="font-semibold whitespace-nowrap text-accent-deep hover:underline" title="Manage team roles in Settings">{u.id === admin.id ? `${u.name} (you)` : u.role === "ADMIN" ? "System admin" : u.name}</Link>
                      : <p className="font-semibold whitespace-nowrap">{u.id === admin.id ? `${u.name} (you)` : u.role === "ADMIN" ? "System admin" : u.name}</p>}
                  <p className="max-w-64 truncate text-xs text-ink-soft" title={u.email}>{u.email}{u.phone ? <span className="block truncate">{u.phone}</span> : null}</p>
                  <p className="text-xs whitespace-nowrap text-ink-faint tabular-nums">Joined {fmtDate(u.createdAt)}</p>
                </Td>
                <Td>
                  <span className="flex flex-wrap gap-1.5">
                    <Badge tone="neutral">{u.role}</Badge>
                    {u.disabled && <Badge tone="expired">Disabled</Badge>}
                  </span>
                </Td>
                <Td className="min-w-40"><span className="block max-w-52 truncate" title={u.subscriptions.filter((s) => isActive(s)).map((s) => s.plan.name).join(", ") || undefined}>{u.subscriptions.filter((s) => isActive(s)).map((s) => s.plan.name).join(", ") || "—"}</span></Td>
                <Td className="whitespace-nowrap">
                  <span className="font-mono text-xs tabular-nums">{u._count.orders}</span>
                  {(u._count.sites > 0 || u._count.tickets > 0) && (
                    <span className="block text-xs whitespace-nowrap text-ink-faint tabular-nums">{u._count.sites} website{u._count.sites === 1 ? "" : "s"} · {u._count.tickets} ticket{u._count.tickets === 1 ? "" : "s"}</span>
                  )}
                </Td>
                <Td className="whitespace-nowrap text-ink-soft tabular-nums">{u.sessions[0]
                  ? <span title={`${fmtIstDateTime(u.sessions[0].createdAt)} IST (${fmtIstDate(u.sessions[0].createdAt)})`}>{fmtIstDateTime(u.sessions[0].createdAt)} IST</span>
                  : <span className="text-ink-faint">No login recorded</span>}</Td>
                <Td className="min-w-64 pr-0">
                  {u.role !== "CLIENT" && can(admin.role, "team:view") && (
                    <Link href="/admin/settings#team" className="inline-flex min-h-10 items-center text-xs font-semibold whitespace-nowrap text-accent-deep hover:underline">Manage in Settings →</Link>
                  )}
                  {u.role === "CLIENT" && (can(admin.role, "team:edit") || can(admin.role, "support:edit")) && (
                    /* Two tidy buttons; the password step-up lives inside each
                       button's expand, never loose in the row. */
                    <div className="flex min-w-0 flex-wrap items-start gap-1.5">
                      {can(admin.role, "team:edit") && (
                      <details className="max-w-full">
                        <summary className={`${actBtn} cursor-pointer list-none`} aria-label={`${u.disabled ? "Enable" : "Disable"} ${u.name}`}>{u.disabled ? "Enable" : "Disable"}</summary>
                        <form action={toggleUserDisabledAction} className="mt-1.5 flex w-60 max-w-full flex-col items-start gap-1.5">
                          <input type="hidden" name="id" value={u.id} />
                          <StepUpField id={`stepup-toggle-${u.id}`} />
                          {u.disabled
                          ? <button className={actBtn} aria-label={`Confirm enable ${u.name}`}>Confirm enable</button>
                          : <ConfirmButton className={actBtn} message={`Disable ${u.name} (${u.email})? They will be signed out and cannot sign in until re-enabled.`}>Confirm disable</ConfirmButton>}
                        </form>
                      </details>)}
                      {can(admin.role, "support:edit") && !can(admin.role, "team:edit") && (
                      <form action={adminSendPasswordResetLinkAction}>
                        <input type="hidden" name="id" value={u.id} />
                        <button className={actBtn} aria-label={`Email reset link to ${u.name}`}>Reset link</button>
                      </form>)}
                      {can(admin.role, "team:edit") && (
                      <details className="max-w-full">
                        <summary className={`${actBtn} cursor-pointer list-none`}>Reset password</summary>
                        <form action={adminResetUserPasswordAction} className="mt-1.5 flex w-60 max-w-full flex-col items-start gap-1.5">
                          <input type="hidden" name="id" value={u.id} />
                          <input
                            name="password" type="password" required minLength={8} autoComplete="new-password"
                            placeholder="New password" aria-label={`New password for ${u.email}`}
                            className={`${inputCls} min-h-10 px-2.5 py-1 text-note`}
                          />
                          <StepUpField id={`stepup-reset-${u.id}`} />
                          <ConfirmButton className={actBtn} message={`Set a new password for ${u.name} (${u.email})? Their current password stops working.`}>Set password</ConfirmButton>
                        </form>
                      </details>)}
                    </div>
                  )}
                </Td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr><Td colSpan={6} className="py-6 text-center">
                <span className="block font-medium text-ink">No users match{q ? ` “${q}”` : ""}.</span>
                {q && <Link href="/admin/users" className="mt-1 inline-flex min-h-10 items-center font-semibold text-accent-deep hover:underline">Clear search</Link>}
              </Td></tr>
            )}
          </tbody>
        </Table>
        <AdminPagination base="/admin/users" q={q} page={page} total={total} pageSize={PAGE_SIZE} />
        <p className="px-1 pb-1.5 text-xs text-ink-faint">Last login comes from sign-in records — signing out clears it, so “No login recorded” can also mean the person has signed out.</p>
      </section>
    </div>
  );
}
