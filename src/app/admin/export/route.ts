import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { db, audit } from "@/lib/db";
import { istRangeStart } from "@/lib/report-period";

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
  const sp = new URL(req.url).searchParams;
  const type = sp.get("type") ?? "clients";
  // Optional current-filter export from the CRM screen (validated
  // allow-lists only; absent params = full export, as before).
  const q = (sp.get("q") ?? "").trim().slice(0, 120);
  const range = ["today", "7d", "30d"].includes(sp.get("range") ?? "") ? sp.get("range")! : "";
  const rangeStart = istRangeStart(range);
  const rangeWhere = rangeStart ? { createdAt: { gte: rangeStart } } : {};
  const ci = (v: string) => ({ contains: v, mode: "insensitive" as const });
  let body = "", name = "";
  if (type === "leads") {
    const admin = await requirePermission("leads:view");
    const ls = ["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL", "CONVERTED", "LOST"].includes(sp.get("ls") ?? "") ? sp.get("ls")! : "";
    // Saved-view filter, same definitions as the CRM screen, so a
    // filtered export contains exactly the rows on screen. Status
    // (ls) wins over the view's status, matching CRM leadWhere order.
    const view = ["overdue", "unassigned", "new"].includes(sp.get("view") ?? "") ? sp.get("view")! : "";
    const viewWhere = view === "overdue"
      ? { followUpAt: { lt: new Date() }, status: { notIn: ["CONVERTED", "LOST"] } }
      : view === "unassigned" ? { assignee: "", status: { notIn: ["CONVERTED", "LOST"] } }
      : view === "new" ? { status: "NEW" } : {};
    const leads = await db.lead.findMany({
      where: { ...rangeWhere, ...viewWhere, ...(ls ? { status: ls } : {}),
        ...(q ? { OR: [{ name: ci(q) }, { email: ci(q) }, { business: ci(q) }, { phone: ci(q) }] } : {}) },
      orderBy: { createdAt: "desc" }, take: 5000 });
    body = csv(["Name", "Business", "Email", "Phone", "Interest", "Status", "Assignee", "Created"],
      leads.map((l) => [l.name, l.business, l.email, l.phone, l.interest, l.status, l.assignee, l.createdAt.toISOString()]));
    const leadFilters = [q && `q=${q}`, ls && `status=${ls}`, view && `view=${view}`, range && `range=${range}`].filter(Boolean);
    name = leadFilters.length ? "agentluice-leads-filtered.csv" : "agentluice-leads.csv";
    await audit(admin.email, "export-csv", `leads:${leads.length}${leadFilters.length ? ` (${leadFilters.join(", ")})` : ""}`, admin.id);
  } else if (type === "orders") {
    const admin = await requirePermission("orders:view");
    const os = ["PENDING_PAYMENT", "PAID", "CANCELLED", "REFUNDED"].includes(sp.get("os") ?? "") ? sp.get("os")! : "";
    const orders = await db.order.findMany({
      where: { ...rangeWhere, ...(os ? { status: os } : {}),
        ...(q ? { OR: [{ itemName: ci(q) }, { user: { email: ci(q) } }, { user: { name: ci(q) } }] } : {}) },
      orderBy: { createdAt: "desc" }, take: 5000,
      include: { user: { select: { name: true, email: true } }, invoice: { select: { number: true, status: true } } },
    });
    body = csv(["Item", "Client", "Email", "Amount (₹)", "Status", "Invoice", "Invoice status", "Created"],
      orders.map((o) => [o.itemName, o.user.name, o.user.email, can(admin.role, "invoices:view") ? o.amountPaise / 100 : "", o.status,
        can(admin.role, "invoices:view") ? (o.invoice?.number ?? "") : "", can(admin.role, "invoices:view") ? (o.invoice?.status ?? "") : "", o.createdAt.toISOString()]));
    const orderFilters = [q && `q=${q}`, os && `status=${os}`, range && `range=${range}`].filter(Boolean);
    name = orderFilters.length ? "agentluice-orders-filtered.csv" : "agentluice-orders.csv";
    await audit(admin.email, "export-csv", `orders:${orders.length}${orderFilters.length ? ` (${orderFilters.join(", ")})` : ""}`, admin.id);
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
