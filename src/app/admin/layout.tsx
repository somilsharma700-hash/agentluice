import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/rbac";
import { AdminNav } from "@/components/admin-nav";
import { Suspense } from "react";
import { NoticeToast } from "@/components/library-bits";
import { CommandPalette } from "@/components/command-palette";
import { NotificationCenter } from "@/components/notification-center";
import { fmtDate } from "@/lib/status";

export const metadata = { title: "Admin — AgentLuice", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const role = user.role;
  // Nav doors follow the docs/48 permission matrix for this staff role.
  const allowed = [
    "/admin",
    "/admin/my-work", // every staff role: own assigned work (sections RBAC-gated on the page)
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
  // ONE counting rule (pattern-round audit fix): queue counts count
  // exactly the records the destination screens show — every record
  // in that queue, RBAC-gated per queue. A bell/sidebar count that
  // silently excluded records visible on the board read as "All
  // caught up" above a full CRM, which is a false claim. Record
  // classification stays internal (revenue/test-payment honesty in
  // lib/revenue.ts); it never subtracts from a work queue and never
  // labels a record on screen. Overview Action Centre and the
  // Delivery header use this same visible-record rule.
  const now = new Date();
  const in7 = new Date(now.getTime() + 7 * 86400000);
  const [leadRows, ticketRows, deliverableRows, orderRows, domainRows, followUpRows, deadJobs, expiringRows] = await Promise.all([
    can(role, "leads:view")
      ? db.lead.findMany({ where: { status: "NEW" }, select: { email: true, idemKey: true, name: true, business: true } })
      : Promise.resolve([]),
    can(role, "support:view")
      ? db.supportTicket.findMany({ where: { status: { not: "RESOLVED" } }, select: { idemKey: true, user: { select: { email: true } } } })
      : Promise.resolve([]),
    can(role, "delivery:view")
      ? db.serviceDeliverable.findMany({ where: { status: { in: ["QUEUED", "IN_PROGRESS", "CHANGES_REQUESTED"] } }, select: { title: true, user: { select: { email: true } } } })
      : Promise.resolve([]),
    can(role, "orders:view")
      ? db.order.findMany({ where: { status: "PENDING_PAYMENT" }, select: { testMode: true, paymentRef: true, idemKey: true, user: { select: { email: true } } } })
      : Promise.resolve([]),
    can(role, "domains:view")
      ? db.domain.findMany({ where: { status: { in: ["PENDING_DNS", "PENDING_REGISTRATION"] } }, select: { host: true, user: { select: { email: true } } } })
      : Promise.resolve([]),
    can(role, "leads:view")
      ? db.lead.findMany({ where: { followUpAt: { lte: now }, status: { notIn: ["CONVERTED", "LOST"] } }, select: { email: true, idemKey: true, name: true, business: true } })
      : Promise.resolve([]),
    can(role, "audit:view") ? db.job.count({ where: { status: "DEAD" } }) : Promise.resolve(0),
    // Mirrors Overview exactly: distinct clients whose ACTIVE
    // period ends within 7 days and has not ended yet (grace-window
    // plans are already past period end and are not double-counted
    // here; Overview's "Expiring soon" queue is the same definition).
    can(role, "clients:view")
      ? db.subscription.findMany({
          where: { status: "ACTIVE", currentPeriodEnd: { gt: now, lte: in7 } },
          select: { userId: true, user: { select: { email: true } } },
        })
      : Promise.resolve([]),
  ]);
  const newLeads = leadRows.length;
  const openTickets = ticketRows.length;
  const deliveryOpen = deliverableRows.length;
  const pendingOrders = orderRows.length;
  const domainsPending = domainRows.length;
  const followUpsDue = followUpRows.length;
  const expiringSoon = new Set(expiringRows.map((s) => s.userId)).size;
  // Notification Center + fuzzy-search records (permission-gated:
  // a role only ever receives records it may already open).
  const [ownNotifications, unread, paletteLeads, paletteClients] = await Promise.all([
    db.notification.findMany({
      where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 8,
      select: { id: true, title: true, body: true, href: true, readAt: true, createdAt: true },
    }).catch(() => []),
    db.notification.count({ where: { userId: user.id, readAt: null } }).catch(() => 0),
    can(role, "leads:view")
      ? db.lead.findMany({ orderBy: { createdAt: "desc" }, take: 25, select: { id: true, name: true, business: true, status: true } })
      : Promise.resolve([]),
    can(role, "clients:view")
      ? db.user.findMany({ where: { role: "CLIENT" }, orderBy: { createdAt: "desc" }, take: 25, select: { id: true, name: true, email: true } })
      : Promise.resolve([]),
  ]);
  const queues = [
    ...(newLeads ? [{ label: "New leads to contact", count: newLeads, href: "/admin/crm?tab=leads&view=new#leads" }] : []),
    ...(followUpsDue ? [{ label: "Follow-ups due", count: followUpsDue, href: "/admin/crm?tab=leads&view=overdue#leads" }] : []),
    ...(pendingOrders ? [{ label: "Orders pending payment", count: pendingOrders, href: "/admin/crm?tab=orders&os=PENDING_PAYMENT#orders" }] : []),
    ...(deliveryOpen ? [{ label: "Delivery items open", count: deliveryOpen, href: "/admin/delivery" }] : []),
    ...(openTickets ? [{ label: "Support tickets open", count: openTickets, href: "/admin/support" }] : []),
    ...(domainsPending ? [{ label: "Domains pending setup", count: domainsPending, href: "/admin/crm?tab=domains&ds=pending#domains" }] : []),
    ...(expiringSoon ? [{ label: "Plans expiring in 7 days", count: expiringSoon, href: "/admin/clients" }] : []),
    ...(deadJobs ? [{ label: "Background jobs failed", count: deadJobs, href: "/admin/audit" }] : []),
  ];
  return (
    <div className="admin-shell py-3 sm:py-4 lg:grid lg:grid-cols-[232px_minmax(0,1fr)] lg:items-start lg:gap-4">
      <AdminNav
        counts={{ newLeads, openTickets, deliveryOpen, pendingOrders, domainsPending, followUpsDue, deadJobs, expiringSoon }}
        allowed={allowed}
        userName={user.name}
        role={role}
        bell={<NotificationCenter queues={queues} unread={unread}
          notifications={ownNotifications.map((n) => ({
            id: n.id, title: n.title, body: n.body, href: n.href,
            read: !!n.readAt, when: fmtDate(n.createdAt),
          }))} />}
      />
      <div className="min-w-0 pb-24 lg:pb-8">
        <div className="mb-3 flex items-start gap-2 lg:mb-4">
        <CommandPalette items={[
          { href: "/admin", label: "Overview — today's queues" },
          ...(can(role, "analytics:view") ? [{ href: "/admin/analytics", label: "Analytics — revenue, leads, plans" }] : []),
          ...(can(role, "leads:view") ? [{ href: "/admin/crm#leads", label: "CRM — leads" }] : []),
          ...(can(role, "orders:view") ? [{ href: "/admin/crm#orders", label: "Orders & invoices" }] : []),
          ...(can(role, "domains:view") ? [{ href: "/admin/crm#domains", label: "Domains" }] : []),
          ...(can(role, "clients:view") ? [{ href: "/admin/clients", label: "Clients" }] : []),
          ...(can(role, "delivery:view") ? [{ href: "/admin/delivery", label: "Delivery" }] : []),
          ...(can(role, "catalog:view") ? [{ href: "/admin/catalog", label: "Catalogue — plans & templates" }] : []),
          ...(can(role, "support:view") ? [{ href: "/admin/support", label: "Support tickets" }] : []),
          ...(can(role, "audit:view") ? [{ href: "/admin/audit", label: "Audit log" }] : []),
          ...(can(role, "team:view") || can(role, "clients:view") ? [{ href: "/admin/users", label: "Users & roles" }] : []),
          ...(can(role, "settings:view") || can(role, "team:view") ? [{ href: "/admin/settings", label: "Settings" }] : []),
          { href: "/site/demo", label: "Sample website", hint: "public" },
          ...paletteLeads.map((l) => ({ href: `/admin/crm/leads/${l.id}`, label: l.business ? `${l.name} · ${l.business}` : l.name, hint: `Lead · ${l.status.toLowerCase()}` })),
          ...paletteClients.map((c) => ({ href: `/admin/clients/${c.id}`, label: c.name, hint: `Client · ${c.email}` })),
        ]} />
        <span className="hidden lg:block">
          <NotificationCenter queues={queues} unread={unread}
            notifications={ownNotifications.map((n) => ({
              id: n.id, title: n.title, body: n.body, href: n.href,
              read: !!n.readAt, when: fmtDate(n.createdAt),
            }))} />
        </span>
        </div>
        <Suspense fallback={null}><NoticeToast /></Suspense>
        <div id="content" tabIndex={-1} className="min-w-0 outline-none">{children}</div>
      </div>
    </div>
  );
}
