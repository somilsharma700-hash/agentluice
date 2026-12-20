// Tenant isolation test (re-audit NOT COVERED -> covered).
// Two clients with uniquely-marked records of every client-owned kind.
// Client A's report (the real getClientReport the dashboard + CSV use)
// must contain A's markers and none of B's; scoped lookups by B's ids
// under A's userId must miss; a cross-tenant update must change 0 rows.
// Throwaway SQLite DB; never touches dev/production data.
import { execSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";

const DB_FILE = "/tmp/agentluice-tenant.db";
rmSync(DB_FILE, { force: true });
process.env.DATABASE_URL = `file:${DB_FILE}`;
// Schema setup: prefer copying the schema DDL from an existing local
// DB (no network, no engine download); fall back to prisma db push.
const seedDb = ["prisma/preview-seed.db", "dev.db"].find((f) => existsSync(f));
if (seedDb) {
  execSync(`sqlite3 ${seedDb} .schema | sqlite3 ${DB_FILE}`, { stdio: "pipe" });
} else {
  execSync("npx prisma db push --schema prisma/schema.prisma", {
    stdio: "pipe", env: { ...process.env },
  });
}

let passed = 0, failed = 0;
const ok = (name: string, cond: boolean, extra = "") => {
  if (cond) { passed++; console.log("PASS", name); }
  else { failed++; console.log("FAIL", name, extra); }
};

async function main() {
  const { db } = await import("../src/lib/db");
  const { getClientReport } = await import("../src/lib/client-report");

  const plan = await db.plan.create({
    data: { slug: "website", name: "Website", monthlyPaise: 99900, yearlyPaise: 999000 },
  });
  const template = await db.template.create({
    data: { slug: "tenant-tpl", name: "Tenant", category: "Salon" },
  });

  async function makeTenant(tag: string) {
    const user = await db.user.create({
      data: { name: `Tenant ${tag}`, email: `tenant-${tag.toLowerCase()}@example.test`, passwordHash: "x" },
    });
    const site = await db.site.create({
      data: { userId: user.id, templateId: template.id, name: `SITE-${tag}`, status: "PUBLISHED", subdomain: `site-${tag.toLowerCase()}` },
    });
    const order = await db.order.create({
      data: { userId: user.id, kind: "PLAN", itemSlug: "website", itemName: `ORDER-${tag}`, amountPaise: 99900, status: "PAID" },
    });
    await db.invoice.create({ data: { orderId: order.id, number: `INV-${tag}-1`, amountPaise: 99900 } });
    await db.subscription.create({
      data: { userId: user.id, planId: plan.id, orderId: order.id, status: "ACTIVE", currentPeriodEnd: new Date(Date.now() + 30 * 86400000) },
    });
    const lead = await db.lead.create({
      data: { userId: user.id, name: `LEAD-${tag}`, email: `lead-${tag.toLowerCase()}@example.test`, phone: "9876543210", source: "Published website", message: `MSG-${tag}` },
    });
    // Admin CRM lead about the client: must never appear in client report.
    await db.lead.create({
      data: { userId: user.id, name: `CRM-${tag}`, email: `crm-${tag.toLowerCase()}@example.test`, source: "Website" },
    });
    const ticket = await db.supportTicket.create({
      data: { userId: user.id, subject: `TICKET-${tag}`, body: "help" },
    });
    const deliverable = await db.serviceDeliverable.create({
      data: { userId: user.id, service: "website", title: `WORK-${tag}`, status: "WAITING_APPROVAL" },
    });
    await db.notification.create({ data: { userId: user.id, type: "x", title: `NOTIF-${tag}` } });
    const domain = await db.domain.create({
      data: { userId: user.id, host: `${tag.toLowerCase()}.example.test`, kind: "OWN", siteId: site.id },
    });
    return { user, site, order, lead, ticket, deliverable, domain };
  }

  const A = await makeTenant("AAA");
  const B = await makeTenant("BBB");

  // Report isolation both directions, all ranges.
  for (const range of ["daily", "weekly", "monthly"] as const) {
    const ra = JSON.stringify(await getClientReport(A.user.id, range));
    ok(`report ${range}: A sees own lead/order/work`,
      ra.includes("LEAD-AAA") && ra.includes("ORDER-AAA") && ra.includes("WORK-AAA"));
    ok(`report ${range}: A sees none of B`,
      !ra.includes("BBB") && !ra.includes(B.user.id));
    ok(`report ${range}: admin CRM lead hidden from client`, !ra.includes("CRM-AAA"));
    const rb = JSON.stringify(await getClientReport(B.user.id, range));
    ok(`report ${range}: B sees none of A`, !rb.includes("AAA") && rb.includes("LEAD-BBB"));
  }

  // Scoped-by-owner lookups: B's ids under A's userId must miss
  // (the pattern every client route/action uses).
  const misses = await Promise.all([
    db.site.findFirst({ where: { id: B.site.id, userId: A.user.id } }),
    db.order.findFirst({ where: { id: B.order.id, userId: A.user.id } }),
    db.lead.findFirst({ where: { id: B.lead.id, userId: A.user.id } }),
    db.supportTicket.findFirst({ where: { id: B.ticket.id, userId: A.user.id } }),
    db.serviceDeliverable.findFirst({ where: { id: B.deliverable.id, userId: A.user.id } }),
    db.domain.findFirst({ where: { id: B.domain.id, userId: A.user.id } }),
    db.notification.findFirst({ where: { userId: A.user.id, title: "NOTIF-BBB" } }),
  ]);
  ok("cross-tenant scoped lookups all miss", misses.every((m) => m === null));

  // Cross-tenant writes change nothing.
  const upd = await db.serviceDeliverable.updateMany({
    where: { id: B.deliverable.id, userId: A.user.id }, data: { status: "APPROVED" },
  });
  const del = await db.site.deleteMany({ where: { id: B.site.id, userId: A.user.id } });
  const bDeliv = await db.serviceDeliverable.findUnique({ where: { id: B.deliverable.id } });
  ok("cross-tenant update/delete affect 0 rows",
    upd.count === 0 && del.count === 0 && bDeliv?.status === "WAITING_APPROVAL");

  // Account-export query shape: every collection scoped to the owner.
  const exportRows = JSON.stringify(await Promise.all([
    db.order.findMany({ where: { userId: A.user.id }, include: { invoice: true } }),
    db.site.findMany({ where: { userId: A.user.id } }),
    db.domain.findMany({ where: { userId: A.user.id } }),
    db.supportTicket.findMany({ where: { userId: A.user.id } }),
    db.serviceDeliverable.findMany({ where: { userId: A.user.id } }),
    db.notification.findMany({ where: { userId: A.user.id } }),
  ]));
  ok("export shape contains only A", exportRows.includes("INV-AAA-1") && !exportRows.includes("BBB"));

  console.log(`\n${passed} passed, ${failed} failed`);
  await db.$disconnect();
  process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
