import { requireUser } from "@/lib/auth";
import { getClientReport } from "@/lib/client-report";
import { fmtIstDateTime, type ReportRange } from "@/lib/report-period";

export const dynamic = "force-dynamic";

// CSV of the client's own report rows (leads, orders, work) for the
// chosen period. Same own-records source as the report page; test
// payments are labelled, never counted as money received.
const cell = (v: string | number) => {
  const s = String(v);
  // Neutralise spreadsheet formula injection from visitor text.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replaceAll('"', '""')}"`;
};

export async function GET(req: Request) {
  const user = await requireUser();
  const rangeParam = new URL(req.url).searchParams.get("range");
  const range: ReportRange =
    rangeParam === "weekly" ? "weekly" : rangeParam === "monthly" ? "monthly" : "daily";
  const r = await getClientReport(user.id, range);

  const rows: string[][] = [["Type", "Date (IST)", "Name / item", "Detail", "Status", "Amount (INR)"]];
  for (const l of r.leads)
    rows.push(["Lead", fmtIstDateTime(l.createdAt), l.name, `${l.phone}${l.message ? ` · ${l.message}` : ""}`, l.status, ""]);
  for (const o of r.orders)
    rows.push([
      "Order", fmtIstDateTime(o.createdAt), o.itemName,
      o.invoice ? `Invoice ${o.invoice.number}` : "",
      o.testMode && o.status === "PAID" ? "PAID (test payment — not money received)" : o.status,
      String(o.amountPaise / 100),
    ]);
  for (const d of r.deliverables)
    rows.push(["Work", fmtIstDateTime(d.createdAt), d.title, d.service, d.status, ""]);

  const csv = rows.map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n";
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="agentluice-report-${range}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
