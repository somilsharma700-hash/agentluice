import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { invoicePdf } from "@/lib/invoice-pdf";

// Client invoice PDF. Ownership-checked; no-store. Rendering (incl. GST
// tax lines + seller snapshot) lives in lib/invoice-pdf, shared with admin.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const invoice = await db.invoice.findFirst({
    where: { id, order: { userId: user.id } },
    include: { order: true },
  });
  if (!invoice) return new Response("Invoice not found", { status: 404 });
  const body = invoicePdf(invoice, invoice.order, { name: user.name, email: user.email });
  return new Response(body, {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${invoice.number}.pdf"`,
      "cache-control": "private, no-store",
    },
  });
}
