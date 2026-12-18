// One-time production cleanup for an existing database (dev.db or the
// shipped preview-seed.db): removes the old shared demo account and its
// data, normalises legacy test-mode statuses, backfills published-site
// snapshots, and initialises the invoice counter. Idempotent.
// Usage: DATABASE_URL=file:./prisma/preview-seed.db npx tsx scripts/production-cleanup.ts
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

const adapter = new PrismaBetterSqlite3({ url: process.env.DATABASE_URL ?? "file:./dev.db" });
const db = new PrismaClient({ adapter });

async function main() {
  // 1. Remove the old shared demo account and everything it owns.
  const demo = await db.user.findUnique({ where: { email: "demo@louisagent.in" } });
  if (demo) {
    await db.site.deleteMany({ where: { userId: demo.id } });
    await db.domain.deleteMany({ where: { userId: demo.id } });
    await db.subscription.deleteMany({ where: { userId: demo.id } });
    await db.templatePurchase.deleteMany({ where: { userId: demo.id } });
    await db.serviceTask.deleteMany({ where: { userId: demo.id } });
    await db.order.deleteMany({ where: { userId: demo.id } }); // invoices cascade
    await db.workspace.deleteMany({ where: { ownerId: demo.id } });
    await db.supportTicket.deleteMany({ where: { userId: demo.id } });
    await db.lead.deleteMany({ where: { OR: [{ userId: demo.id }, { email: "demo-inquiry@example.com" }] } });
    await db.session.deleteMany({ where: { userId: demo.id } });
    await db.user.delete({ where: { id: demo.id } });
    console.log("Removed demo account and its data.");
  } else {
    console.log("No demo account found.");
  }
  await db.lead.deleteMany({ where: { email: "demo-inquiry@example.com" } });

  // 2. Legacy statuses -> production statuses. Old test checkouts completed
  //    as paid in the product, so PAID_TEST orders become PAID.
  const o = await db.order.updateMany({ where: { status: "PAID_TEST" }, data: { status: "PAID", testMode: false } });
  await db.order.updateMany({ where: { testMode: true }, data: { testMode: false } });
  const i1 = await db.invoice.updateMany({ where: { status: "ISSUED_TEST" }, data: { status: "ISSUED" } });
  const i2 = await db.invoice.updateMany({ where: { status: "PAID_TEST" }, data: { status: "PAID" } });
  const d = await db.domain.updateMany({ where: { kind: "BUY_TEST" }, data: { kind: "BUY", status: "PENDING_REGISTRATION" } });
  console.log(`Normalised: ${o.count} orders, ${i1.count + i2.count} invoices, ${d.count} domains.`);

  // 3. Backfill published snapshots + strip generatedNote from content.
  const sites = await db.site.findMany();
  for (const s of sites) {
    let content: Record<string, unknown> = {};
    try { content = JSON.parse(s.content || "{}"); } catch { content = {}; }
    delete content.generatedNote;
    if (!content.blocks) content.blocks = {};
    if (!content.manual) content.manual = [];
    await db.site.update({
      where: { id: s.id },
      data: {
        content: JSON.stringify(content),
        publishedContent: s.publishedContent || (s.status === "PUBLISHED" ? JSON.stringify(content) : ""),
        publishedServices: s.publishedServices || (s.status === "PUBLISHED" ? s.services : ""),
      },
    });
  }
  console.log(`Backfilled ${sites.length} sites.`);

  // 4. Invoice counter starts above existing invoice count.
  const invoiceCount = await db.invoice.count();
  const counter = await db.counter.findUnique({ where: { id: "invoice" } });
  if (!counter || counter.value < invoiceCount) {
    await db.counter.upsert({
      where: { id: "invoice" },
      update: { value: invoiceCount },
      create: { id: "invoice", value: invoiceCount },
    });
  }
  console.log("Invoice counter ready at", Math.max(counter?.value ?? 0, invoiceCount));
}
main().finally(() => db.$disconnect());
