import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
export async function GET() {
  const user = await requireUser();
  const orders = await db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" }, include: { invoice: true } });
  const esc = (v: string) => `"${v.replaceAll('"', '""')}"`;
  const rows = [["item","billing","amount_rupees","status","invoice","date"],
    ...orders.map(o=>[o.itemName,o.billing,String(o.amountPaise/100),o.testMode?"PAID_TEST":o.status,o.invoice?.number??"",o.createdAt.toISOString()])];
  return new Response(rows.map(r=>r.map(esc).join(",")).join("\n"), {
    headers: { "content-type": "text/csv", "content-disposition": 'attachment; filename="louis-agent-orders.csv"' },
  });
}
