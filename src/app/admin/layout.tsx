import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/rbac";
import { AdminNav } from "@/components/admin-nav";
import { Suspense } from "react";
import { NoticeToast } from "@/components/library-bits";
import { MetaLabel } from "@/components/ui";

export const metadata = { title: "Admin — Agent Louis", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const role = user.role;
  // Nav doors follow the docs/48 permission matrix for this staff role.
  const allowed = [
    "/admin",
    ...(can(role, "leads:view") || can(role, "orders:view") ? ["/admin/crm"] : []),
    ...(can(role, "clients:view") ? ["/admin/clients"] : []),
    ...(can(role, "delivery:view") ? ["/admin/delivery"] : []),
    ...(can(role, "catalog:view") ? ["/admin/catalog"] : []),
    ...(can(role, "team:view") || can(role, "clients:view") ? ["/admin/users"] : []),
    ...(can(role, "support:view") ? ["/admin/support"] : []),
    ...(can(role, "audit:view") ? ["/admin/audit"] : []),
    ...(can(role, "settings:view") || can(role, "team:view") ? ["/admin/settings"] : []),
  ];
  const [newLeads, openTickets, deliveryOpen] = await Promise.all([
    can(role, "leads:view") ? db.lead.count({ where: { status: "NEW" } }) : Promise.resolve(0),
    can(role, "support:view") ? db.supportTicket.count({ where: { status: { not: "RESOLVED" } } }) : Promise.resolve(0),
    can(role, "delivery:view")
      ? db.serviceDeliverable.count({ where: { status: { in: ["QUEUED", "IN_PROGRESS", "CHANGES_REQUESTED"] } } })
      : Promise.resolve(0),
  ]);
  return (
    <div className="py-4 sm:py-6">
      <div className="panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-2/60 px-4 py-3 sm:px-5">
          <p className="flex items-baseline gap-2.5">
            <span className="sr-only">Agent Louis · Admin</span>
            <span className="font-display text-lg font-semibold tracking-tight">
              Agent Louis
            </span>
            <span className="rounded-full bg-ink px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wide text-paper uppercase">
              Admin
            </span>
          </p>
          <MetaLabel as="p" className="text-ink-faint">
            {user.name} · {role} <span className="hidden sm:inline">· Leads · Orders · Delivery</span>
          </MetaLabel>
        </div>
        <AdminNav counts={{ newLeads, openTickets, deliveryOpen }} allowed={allowed} />
      </div>
      <Suspense fallback={null}><NoticeToast /></Suspense>
      {children}
    </div>
  );
}
