import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { label, INVOICE_LABEL, fmtDate } from "@/lib/status";

// Minimal, dependency-free PDF invoice. Ownership-checked; no-store.
function pdf(lines: { text: string; size: number; bold?: boolean; y: number }[]) {
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)")
    .replace(/[^\x20-\x7E]/g, (c) => (c === "₹" ? "Rs. " : ""));
  const content = lines.map((l) =>
    `BT /${l.bold ? "F2" : "F1"} ${l.size} Tf 56 ${l.y} Td (${esc(l.text)}) Tj ET`
  ).join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
  ];
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((obj, i) => {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${obj}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const o of offsets) out += `${String(o).padStart(10, "0")} 00000 n \n`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return out;
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const invoice = await db.invoice.findFirst({
    where: { id, order: { userId: user.id } },
    include: { order: true },
  });
  if (!invoice) return new Response("Invoice not found", { status: 404 });
  const o = invoice.order;
  const body = pdf([
    { text: "Louis Agent", size: 22, bold: true, y: 780 },
    { text: `Invoice ${invoice.number}`, size: 14, bold: true, y: 748 },
    { text: `Status: ${label(INVOICE_LABEL, invoice.status)}`, size: 11, y: 726 },
    { text: `Date: ${fmtDate(invoice.createdAt)}`, size: 11, y: 708 },
    { text: `Billed to: ${user.name} (${user.email})`, size: 11, y: 690 },
    { text: "Item", size: 11, bold: true, y: 650 },
    { text: o.itemName, size: 11, y: 632 },
    { text: `Billing: ${o.billing === "ONE_TIME" ? "One-time" : o.billing === "YEARLY" ? "Yearly" : "Monthly"}`, size: 11, y: 614 },
    { text: `Amount: ${rupees(invoice.amountPaise)}`, size: 13, bold: true, y: 580 },
    { text: "Taxes, ad spend and message charges, where they apply, are shown separately.", size: 9, y: 540 },
    { text: "Questions about this invoice? Message us from your dashboard Support page.", size: 9, y: 524 },
  ]);
  return new Response(body, {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${invoice.number}.pdf"`,
      "cache-control": "private, no-store",
    },
  });
}
