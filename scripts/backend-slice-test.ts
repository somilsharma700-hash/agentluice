// Backend slice evidence: jobs starvation guard + account-deletion erasure.
// Phase setup: creates a test client with personal rows in every table the
// erasure must scrub, plus parked jobs ahead of one runnable due job.
// Phase verify (after deleting that client via the real UI action):
// asserts no personal data survives anywhere except anonymised tax rows.
// Local/test DB only — refuses to run against a postgres DATABASE_URL.
import { db } from "../src/lib/db";
import { hashPassword } from "../src/lib/auth";
import { processJobs } from "../src/lib/jobs";

if (/^postgres/.test(process.env.DATABASE_URL ?? "")) {
  console.error("REFUSED: test DB only, never production postgres");
  process.exit(1);
}
const phase = process.argv[2];
const email = process.argv[3] ?? `backend-slice-${Date.now()}@example.com`;
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, e = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, e)); };

async function main() {
if (phase === "setup") {
  const user = await db.user.create({ data: {
    name: "Erasure Test Person", email, phone: "9999999999",
    passwordHash: await hashPassword("FlowTest@123"), role: "CLIENT",
    mfaRecoveryHashes: JSON.stringify(["deadbeef"]),
  } });
  const site = await db.site.create({ data: {
    userId: user.id, templateId: "salon-classic", name: "Erasure Test Salon",
    city: "Jaipur", phone: "9999999999", status: "PUBLISHED",
    content: JSON.stringify({ hero: "personal" }), publishedContent: JSON.stringify({ hero: "personal" }),
    subdomain: `erasure-${user.id.slice(-8)}`,
  } }).catch(async () => db.site.create({ data: {
    userId: user.id, templateId: (await db.template.findFirstOrThrow()).id,
    name: "Erasure Test Salon", city: "Jaipur", phone: "9999999999", status: "PUBLISHED",
    content: "{}", publishedContent: "{}", subdomain: `erasure-${user.id.slice(-8)}`,
  } }));
  await db.siteVersion.create({ data: { siteId: site.id, version: 1, kind: "PUBLISHED", content: "{}", basics: JSON.stringify({ name: "Erasure Test Salon", phone: "9999999999" }) } });
  await db.mediaAsset.create({ data: { userId: user.id, siteId: site.id, filename: "me.jpg", mime: "image/jpeg", size: 3, sha256: "x".repeat(64), data: Buffer.from([1, 2, 3]) } });
  await db.domain.create({ data: { userId: user.id, host: `erasure-${user.id.slice(-8)}.example.com`, kind: "OWN", status: "ACTIVE", verificationToken: "secret-token" } });
  await db.supportTicket.create({ data: { userId: user.id, subject: "personal subject", body: "personal body" } });
  await db.lead.create({ data: { userId: user.id, name: "Erasure Test Person", email, phone: "9999999999", business: "Erasure Test Salon", message: "personal" } });
  const order = await db.order.create({ data: { userId: user.id, kind: "PLAN", itemSlug: "website", itemName: "Website", amountPaise: 99900, status: "PAID" } });
  await db.invoice.create({ data: { orderId: order.id, number: `AL-TEST-${user.id.slice(-8)}`, amountPaise: 99900, buyerName: "Erasure Test Person", buyerEmail: email, buyerGstin: "08ABCDE1234F1Z5" } });
  await db.job.create({ data: { kind: "USER_EMAIL", payload: JSON.stringify({ to: email, subject: "hi", text: "personal" }), result: "park:not-configured", runAfter: new Date(Date.now() - 3600000) } });
  await db.auditLog.create({ data: { actor: email, action: "test-action", detail: `detail with ${email}` } });

  // Starvation: 30 parked jobs older than one runnable due job; a batch
  // of 5 must still reach the runnable job, not chew parked rows.
  const parkedIds: string[] = [];
  for (let i = 0; i < 30; i++) {
    const j = await db.job.create({ data: { kind: "USER_EMAIL", payload: JSON.stringify({ to: `parked-${i}@example.com` }), result: "park:not-configured", runAfter: new Date(Date.now() - 6*86400000) } });
    parkedIds.push(j.id);
  }
  const due = await db.job.create({ data: { kind: "AI_DRAFT", payload: JSON.stringify({ name: "Due Job Biz" }), runAfter: new Date(Date.now() - 7*86400000) } });
  const r = await processJobs(5);
  const dueAfter = await db.job.findUnique({ where: { id: due.id } });
  const parkedTouched = await db.job.count({ where: { id: { in: parkedIds }, attempts: { gt: 0 } } });
  ok("runnable due job reached despite 30 parked ahead", dueAfter?.result === "park:not-configured", JSON.stringify(dueAfter));
  ok("parked jobs consumed no worker slots", parkedTouched === 0, String(parkedTouched));
  ok("skippedParked reported", (r.skippedParked ?? 0) >= 30, JSON.stringify(r));
  await db.job.deleteMany({ where: { id: { in: [...parkedIds, due.id] } } });
  console.log(`SETUP_EMAIL=${email}`);
} else if (phase === "verify") {
  const user = await db.user.findFirst({ where: { email: { startsWith: "deleted-" } }, orderBy: { createdAt: "desc" } });
  ok("user anonymised + disabled", !!user && user.name === "Deleted account" && user.disabled && !user.phone && user.mfaRecoveryHashes === "[]");
  const uid = user?.id ?? "none";
  ok("sites gone", (await db.site.count({ where: { userId: uid } })) === 0);
  ok("media gone", (await db.mediaAsset.count({ where: { userId: uid } })) === 0);
  ok("domains gone", (await db.domain.count({ where: { userId: uid } })) === 0);
  ok("support tickets gone", (await db.supportTicket.count({ where: { userId: uid } })) === 0);
  ok("leads gone", (await db.lead.count({ where: { OR: [{ userId: uid }, { email }] } })) === 0);
  ok("job payloads with email gone", (await db.job.count({ where: { payload: { contains: email } } })) === 0);
  ok("audit actor scrubbed", (await db.auditLog.count({ where: { actor: email } })) === 0);
  const inv = await db.invoice.findFirst({ where: { order: { userId: uid } } });
  ok("invoice retained anonymised", !!inv && inv.buyerName === "Deleted account" && inv.buyerGstin === "" && inv.amountPaise === 99900, JSON.stringify(inv));
  const order = await db.order.findFirst({ where: { userId: uid } });
  ok("order retained for tax record", !!order && order.amountPaise === 99900);
} else {
  console.error("Usage: backend-slice-test.ts setup|verify [email]");
  process.exit(1);
}
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
}
main().catch((e)=>{console.error(e);process.exit(1);});
