import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { label, ORDER_LABEL } from "@/lib/status";

// CSV cell: quote, escape quotes, and neutralise spreadsheet formula
// injection (=, +, -, @, tab, carriage return prefixes).
const esc = (v: string) => {
  const safe = /^\s*[=+\-@|%\t\r]/.test(v) ? `'${v}` : v;
  return `"${safe.replaceAll('"', '""')}"`;
};

export async function GET() {
  const user = await requireUser();
  const orders = await db.order.findMany({
    where: { userId: user.id }, orderBy: { createdAt: "asc" }, include: { invoice: true }, take: 5000,
  });
  const rows = [["item", "billing", "amount_rupees", "status", "invoice", "date"],
    ...orders.map((o) => [o.itemName, o.billing, String(o.amountPaise / 100), label(ORDER_LABEL, o.status), o.invoice?.number ?? "", o.createdAt.toISOString()])];
  return new Response(rows.map((r) => r.map(esc).join(",")).join("\n"), {
    headers: {
      "content-type": "text/csv",
      "content-disposition": 'attachment; filename="louis-agent-orders.csv"',
      "cache-control": "private, no-store",
    },
  });
}
