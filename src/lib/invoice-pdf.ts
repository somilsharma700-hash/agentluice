// Shared invoice PDF (client + admin copies must never drift).
// GST honesty: the document is titled "Tax Invoice" only when a real
// seller GSTIN snapshot exists; otherwise it says plainly that it is not
// a GST tax invoice. Tax lines come from the invoice snapshot, so later
// settings changes never rewrite issued invoices.
import { label, INVOICE_LABEL, ORDER_LABEL, fmtDate } from "./status";

type InvoiceLike = {
  number: string; amountPaise: number; subtotalPaise: number; taxPaise: number;
  taxRateBps: number; taxLabel: string; sacCode: string; status: string;
  sellerName: string; sellerAddress: string; sellerGstin: string;
  placeOfSupply: string; buyerName: string; buyerEmail: string; buyerGstin: string;
  refundedPaise: number; creditNoteNumber: string | null; creditedAt: Date | null;
  createdAt: Date;
};
type OrderLike = {
  itemName: string; billing: string; status: string; testMode: boolean;
  paymentRef: string | null; refundedPaise: number;
};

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

/** Exact paise display: tax lines must reconcile to the paisa. */
const rupees = (paise: number) =>
  "Rs. " + (paise / 100).toLocaleString("en-IN", { minimumFractionDigits: paise % 100 ? 2 : 0, maximumFractionDigits: 2 });

const wrap = (s: string, n = 88) => {
  const words = s.split(/\s+/).filter(Boolean); const out: string[] = [];
  let line = "";
  for (const w of words) {
    if ((line + " " + w).trim().length > n && line) { out.push(line); line = w; }
    else line = (line + " " + w).trim();
  }
  if (line) out.push(line);
  return out.slice(0, 3);
};

export function invoicePdf(
  invoice: InvoiceLike, order: OrderLike,
  buyerFallback: { name: string; email: string; phone?: string | null },
  opts: { admin?: boolean } = {},
) {
  const isTaxInvoice = Boolean(invoice.sellerGstin);
  const lines: { text: string; size: number; bold?: boolean; y: number }[] = [];
  let y = 780;
  const add = (text: string, size = 11, bold = false, gap = 18) => {
    lines.push({ text, size, bold, y }); y -= gap;
  };
  add(invoice.sellerName || "Agent Louis", 22, true, 30);
  for (const l of wrap(invoice.sellerAddress)) add(l, 10, false, 14);
  if (invoice.sellerGstin) add(`GSTIN: ${invoice.sellerGstin}`, 10, false, 14);
  y -= 8;
  add(`${isTaxInvoice ? "Tax Invoice" : "Invoice"} ${invoice.number}`, 14, true, 22);
  add(order.testMode
    ? "Status: TEST PAYMENT - no money was charged"
    : `Status: ${label(INVOICE_LABEL, invoice.status)}`, 11, order.testMode);
  add(`Date: ${fmtDate(invoice.createdAt)}`);
  if (invoice.placeOfSupply) add(`Place of supply: ${invoice.placeOfSupply}`);
  const buyerName = invoice.buyerName || buyerFallback.name;
  const buyerEmail = invoice.buyerEmail || buyerFallback.email;
  add(`Billed to: ${buyerName} (${buyerEmail})`);
  if (buyerFallback.phone) add(`Phone: ${buyerFallback.phone}`);
  if (invoice.buyerGstin) add(`Buyer GSTIN: ${invoice.buyerGstin}`);
  y -= 16;
  add("Item", 11, true);
  add(order.itemName);
  add(`Billing: ${order.billing === "ONE_TIME" ? "One-time" : order.billing === "YEARLY" ? "Yearly" : "Monthly"}`);
  if (invoice.sacCode) add(`SAC: ${invoice.sacCode}`);
  if (opts.admin) {
    add(`Order status: ${label(ORDER_LABEL, order.status)}${order.testMode ? " (test payment)" : ""}`);
    if (order.paymentRef) add(`Payment reference: ${order.paymentRef}`);
  }
  y -= 16;
  const subtotal = invoice.subtotalPaise || invoice.amountPaise - invoice.taxPaise;
  add(`Subtotal: ${rupees(subtotal)}`);
  if (invoice.taxPaise > 0)
    add(`${invoice.taxLabel || "GST"} @ ${(invoice.taxRateBps / 100).toString().replace(/\.0$/, "")}%: ${rupees(invoice.taxPaise)}`);
  else
    add(isTaxInvoice ? "Tax charged: Rs. 0" : "No GST was charged on this invoice.");
  add(`Total: ${rupees(invoice.amountPaise)}`, 13, true, 26);
  const refunded = invoice.refundedPaise || order.refundedPaise;
  if (refunded > 0) add(`Refunded: ${rupees(refunded)}`);
  if (invoice.creditNoteNumber)
    add(`Credit note: ${invoice.creditNoteNumber}${invoice.creditedAt ? ` dated ${fmtDate(invoice.creditedAt)}` : ""}`);
  y -= 10;
  if (!isTaxInvoice)
    for (const l of wrap("Seller GSTIN is not recorded for this invoice, so this is not a GST tax invoice and no input tax credit can be claimed on it."))
      add(l, 9, false, 13);
  for (const l of wrap("Ad spend and message charges, where they apply, are billed separately by those providers."))
    add(l, 9, false, 13);
  add("Questions about this invoice? Message us from your dashboard Support page.", 9, false, 13);
  return pdf(lines);
}
