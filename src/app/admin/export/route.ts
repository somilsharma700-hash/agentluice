import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { db, audit } from "@/lib/db";

/* CSV export for agency operations (clients / leads / orders).
   Permission-gated per dataset, capped, formula-injection safe,
   every export written to the audit log. */
const esc = (v: unknown) => {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // spreadsheet formula guard
  return `"${s.replaceAll('"', '""')}"`;
};
const csv = (head: string[], rows: unknown[][]) =>
  [head, ...rows].map((r) => r.map(esc).join(",")).join("\r\n") + "\r\n";

export async function GET(req: Request) {
  // Bulk CSV is its own permission (Owner/Manager/Finance only): viewing a
  // list on screen never implies downloading the whole dataset.
  await requirePermission("export:view");
  const type = new URL(req.url).searchParams.get("type") ?? "clients";
  let body = "", name = "";
  if (type === "leads") {
    const admin = await requirePermission("leads:view");
    const leads = await db.lead.findMany({ orderBy: { createdAt: "desc" }, take: 5000 });
    body = csv(["Name", "Business", "Email", "Phone", "Interest", "Status", "Assignee", "Created"],
      leads.map((l) => [l.name, l.business, l.email, l.phone, l.interest, l.status, l.assignee, l.createdAt.toISOString()]));
    name = "agentluice-leads.csv";
    await audit(admin.email, "export-csv", `leads:${leads.length}`, admin.id);
  } else if (type === "orders") {
    const admin = await requirePermission("orders:view");
    const orders = await db.order.findMany({
      orderBy: { createdAt: "desc" }, take: 5000,
      include: { user: { select: { name: true, email: true } }, invoice: { select: { number: true, status: true } } },
    });
    body = csv(["Item", "Client", "Email", "Amount (₹)", "Status", "Invoice", "Invoice status", "Created"],
      orders.map((o) => [o.itemName, o.user.name, o.user.email, can(admin.role, "invoices:view") ? o.amountPaise / 100 : "", o.status,
        can(admin.role, "invoices:view") ? (o.invoice?.number ?? "") : "", can(admin.role, "invoices:view") ? (o.invoice?.status ?? "") : "", o.createdAt.toISOString()]));
    name = "agentluice-orders.csv";
    await audit(admin.email, "export-csv", `orders:${orders.length}`, admin.id);
  } else {
    const admin = await requirePermission("clients:view");
    const clients = await db.user.findMany({
      where: { role: "CLIENT" }, orderBy: { createdAt: "desc" }, take: 5000,
      select: { name: true, email: true, phone: true, disabled: true, createdAt: true,
        subscriptions: { select: { status: true, currentPeriodEnd: true, plan: { select: { name: true } } } } },
    });
    body = csv(["Name", "Email", "Phone", "Disabled", "Plans", "Joined"],
      clients.map((c) => [c.name, c.email, c.phone ?? "", c.disabled ? "yes" : "no",
        c.subscriptions.map((s) => `${s.plan.name}:${s.status}:until ${s.currentPeriodEnd.toISOString().slice(0, 10)}`).join("; "),
        c.createdAt.toISOString()]));
    name = "agentluice-clients.csv";
    await audit(admin.email, "export-csv", `clients:${clients.length}`, admin.id);
  }
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
    },
  });
}
