import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/rbac";
import { AdminNav } from "@/components/admin-nav";
import { Suspense } from "react";
import { NoticeToast } from "@/components/library-bits";
import { CommandPalette } from "@/components/command-palette";

export const metadata = { title: "Admin — AgentLuice", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const role = user.role;
  // Nav doors follow the docs/48 permission matrix for this staff role.
  const allowed = [
    "/admin",
    ...(can(role, "analytics:view") ? ["/admin/analytics"] : []),
    ...(can(role, "leads:view") ? ["/admin/crm#leads"] : []),
    ...(can(role, "orders:view") ? ["/admin/crm#orders"] : []),
    ...(can(role, "invoices:view") ? ["/admin/crm#orders"] : []),
    ...(can(role, "domains:view") ? ["/admin/crm#domains"] : []),
    ...(can(role, "clients:view") ? ["/admin/clients"] : []),
    ...(can(role, "delivery:view") ? ["/admin/delivery"] : []),
    ...(can(role, "catalog:view") ? ["/admin/catalog"] : []),
    ...(can(role, "team:view") || can(role, "clients:view") ? ["/admin/users"] : []),
    ...(can(role, "support:view") ? ["/admin/support"] : []),
    ...(can(role, "audit:view") ? ["/admin/audit"] : []),
    ...(can(role, "settings:view") || can(role, "team:view") ? ["/admin/settings"] : []),
  ];
  // ONE counting rule (also in admin/page.tsx + admin-nav.tsx): the
  // mobile nav badge total = sum of exactly the Today queue counts —
  // new leads, unpaid orders, open tickets, domains pending,
  // follow-ups due, failed jobs, expiring soon, delivery open — each
  // 0 when the role lacks that queue's view permission (same RBAC
  // scrubbing as the Today page). Change both places together.
  const now = new Date();
  const in7 = new Date(now.getTime() + 7 * 86400000);
  const [newLeads, openTickets, deliveryOpen, pendingOrders, domainsPending, followUpsDue, deadJobs, expiringSoon] = await Promise.all([
    can(role, "leads:view") ? db.lead.count({ where: { status: "NEW" } }) : Promise.resolve(0),
    can(role, "support:view") ? db.supportTicket.count({ where: { status: { not: "RESOLVED" } } }) : Promise.resolve(0),
    can(role, "delivery:view")
      ? db.serviceDeliverable.count({ where: { status: { in: ["QUEUED", "IN_PROGRESS", "CHANGES_REQUESTED"] } } })
      : Promise.resolve(0),
    can(role, "orders:view")
      ? db.order.count({ where: { status: "PENDING_PAYMENT" } })
      : Promise.resolve(0),
    can(role, "domains:view")
      ? db.domain.count({ where: { status: { in: ["PENDING_DNS", "PENDING_REGISTRATION"] } } })
      : Promise.resolve(0),
    can(role, "leads:view")
      ? db.lead.count({ where: { followUpAt: { lte: now }, status: { notIn: ["CONVERTED", "LOST"] } } })
      : Promise.resolve(0),
    can(role, "audit:view") ? db.job.count({ where: { status: "DEAD" } }) : Promise.resolve(0),
    // Mirrors Today exactly: isActive(sub, now) (src/lib/status.ts —
    // ACTIVE and period not ended, or in non-cancelling grace) with
    // currentPeriodEnd <= in7. No approximation.
    can(role, "clients:view")
      ? db.subscription.count({
          where: {
            status: "ACTIVE",
            currentPeriodEnd: { lte: in7 },
            OR: [
              { currentPeriodEnd: { gt: now } },
              { cancelAtPeriodEnd: false, graceUntil: { gt: now } },
            ],
          },
        })
      : Promise.resolve(0),
  ]);
  return (
    <div className="admin-shell py-3 sm:py-4 lg:grid lg:grid-cols-[248px_minmax(0,1fr)] lg:items-start lg:gap-5">
      <AdminNav
        counts={{ newLeads, openTickets, deliveryOpen, pendingOrders, domainsPending, followUpsDue, deadJobs, expiringSoon }}
        allowed={allowed}
        userName={user.name}
        role={role}
      />
      <div className="min-w-0 pb-10 lg:pb-6">
        <CommandPalette items={[
          { href: "/admin", label: "Overview — today's queues" },
          ...(can(role, "analytics:view") ? [{ href: "/admin/analytics", label: "Analytics — revenue, leads, plans" }] : []),
          ...(can(role, "leads:view") ? [{ href: "/admin/crm#leads", label: "CRM — leads" }] : []),
          ...(can(role, "orders:view") ? [{ href: "/admin/crm#orders", label: "Orders & invoices" }] : []),
          ...(can(role, "domains:view") ? [{ href: "/admin/crm#domains", label: "Domains" }] : []),
          ...(can(role, "clients:view") ? [{ href: "/admin/clients", label: "Clients" }] : []),
          ...(can(role, "delivery:view") ? [{ href: "/admin/delivery", label: "Delivery" }] : []),
          ...(can(role, "catalog:view") ? [{ href: "/admin/catalog", label: "Catalog — plans & templates" }] : []),
          ...(can(role, "support:view") ? [{ href: "/admin/support", label: "Support tickets" }] : []),
          ...(can(role, "audit:view") ? [{ href: "/admin/audit", label: "Audit log" }] : []),
          ...(can(role, "team:view") || can(role, "clients:view") ? [{ href: "/admin/users", label: "Users & roles" }] : []),
          ...(can(role, "settings:view") || can(role, "team:view") ? [{ href: "/admin/settings", label: "Settings" }] : []),
          { href: "/site/demo", label: "Demo website", hint: "public" },
        ]} />
        <Suspense fallback={null}><NoticeToast /></Suspense>
        {children}
      </div>
    </div>
  );
}
