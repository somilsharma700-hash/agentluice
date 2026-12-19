import { requirePermission } from "@/lib/auth";
import { db, audit } from "@/lib/db";
import { invoicePdf } from "@/lib/invoice-pdf";

// Admin invoice PDF (shared renderer with the client copy).
// Permission-gated (invoices:view) and every view is audit-logged; no-store.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requirePermission("invoices:view");
  const { id } = await params;
  const invoice = await db.invoice.findUnique({
    where: { id },
    include: { order: { include: { user: { select: { name: true, email: true, phone: true } } } } },
  });
  if (!invoice) return new Response("Invoice not found", { status: 404 });
  await audit(admin.email, "invoice-view", invoice.number, admin.id);
  const body = invoicePdf(invoice, invoice.order, invoice.order.user, { admin: true });
  return new Response(body, {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `inline; filename="${invoice.number}.pdf"`,
      "cache-control": "private, no-store",
    },
  });
}
