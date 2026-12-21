import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/rbac";
import { AdminNav } from "@/components/admin-nav";
import { Suspense } from "react";
import { NoticeToast } from "@/components/library-bits";
import { CommandPalette } from "@/components/command-palette";
import {
  partitionByClass, classifyLead, classifyOrder, classifyTicket,
  classifyDomain, classifyDeliverable, classifyEmail,
} from "@/lib/revenue";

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
  // ONE counting rule (doc 152, also admin/page.tsx + admin-nav.tsx):
  // the nav badge total = sum of exactly the Overview Action Centre
  // queue counts, REAL records only. Demo (seeded demo.*@example.com /
  // demo-seed-*) and test/QA records are partitioned out with the one
  // classifier in lib/revenue.ts — the same partition Overview uses —
  // so the badge can never show a higher all-records total than the
  // "need attention (real records only)" figure on Overview. Each
  // queue is 0 when the role lacks that queue's view permission (same
  // RBAC scrubbing as Overview). Failed jobs are system records with
  // no demo/test class, counted as-is in both places. Change both
  // places together.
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
    // Mirrors Overview exactly: distinct REAL clients whose ACTIVE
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
  const newLeads = partitionByClass(leadRows, classifyLead).real.length;
  const openTickets = partitionByClass(ticketRows, classifyTicket).real.length;
  const deliveryOpen = partitionByClass(deliverableRows, classifyDeliverable).real.length;
  const pendingOrders = partitionByClass(orderRows, classifyOrder).real.length;
  const domainsPending = partitionByClass(domainRows, classifyDomain).real.length;
  const followUpsDue = partitionByClass(followUpRows, classifyLead).real.length;
  const expiringSoon = new Set(
    expiringRows.filter((s) => classifyEmail(s.user.email) === "real").map((s) => s.userId),
  ).size;
  return (
    <div className="admin-shell py-3 sm:py-4 lg:grid lg:grid-cols-[232px_minmax(0,1fr)] lg:items-start lg:gap-4">
      <AdminNav
        counts={{ newLeads, openTickets, deliveryOpen, pendingOrders, domainsPending, followUpsDue, deadJobs, expiringSoon }}
        allowed={allowed}
        userName={user.name}
        role={role}
      />
      <div className="min-w-0 pb-24 lg:pb-8">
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
        ]} />
        <Suspense fallback={null}><NoticeToast /></Suspense>
        <div id="content" tabIndex={-1} className="min-w-0 outline-none">{children}</div>
      </div>
    </div>
  );
}
