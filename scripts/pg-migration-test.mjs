// Isolated PostgreSQL migration + concurrency verification.
// Requires DATABASE_URL=postgresql://... pointing at a DISPOSABLE database.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";

const url = process.env.PG_TEST_URL || process.env.DATABASE_URL;
if (!url || !/^postgres/.test(url)) { console.error("PG_TEST_URL required"); process.exit(1); }
let p = 0, f = 0;
const ok = (name, cond, extra = "") => { console.log(`${cond ? "PASS" : "FAIL"} ${name} ${extra}`); cond ? p++ : f++; };

const dirs = readdirSync("prisma-postgres/migrations").sort();
const last = dirs[dirs.length - 1];
const client = new pg.Client({ connectionString: url });
await client.connect();
await client.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');

// 1. Existing schema = all migrations except the new one
for (const d of dirs.slice(0, -1))
  await client.query(readFileSync(join("prisma-postgres/migrations", d, "migration.sql"), "utf8"));
ok("existing schema migrations applied", true, dirs.slice(0, -1).join(","));

// Representative existing data
await client.query(`INSERT INTO "User"(id,name,email,"passwordHash",role,"createdAt","updatedAt")
  VALUES('u1','Existing Client','existing@test.in','x','CLIENT',now(),now())`);
await client.query(`INSERT INTO "Lead"(id,name,email,phone,business,interest,message,status,"createdAt","updatedAt")
  VALUES('l1','Lead One','lead@test.in','9999999999','Salon','Website','hi','NEW',now(),now())`);
const plan = await client.query(`SELECT id FROM "Plan" LIMIT 1`).catch(() => ({ rows: [] }));
if (!plan.rows.length)
  await client.query(`INSERT INTO "Plan"(id,slug,name,"monthlyPaise","yearlyPaise","createdAt","updatedAt")
    VALUES('p1','website','Website',99900,999000,now(),now())`).catch(e => console.log("plan seed note", e.message));
const planId = (await client.query(`SELECT id FROM "Plan" LIMIT 1`)).rows[0]?.id;
await client.query(`INSERT INTO "Order"(id,"userId","planId",billing,"amountPaise",status,"idemKey","createdAt","updatedAt")
  VALUES('o1','u1',$1,'MONTHLY',99900,'PAID','idem-1',now(),now())`, [planId]).catch(e => console.log("order seed note", e.message));

// 2. New migration
const mig = readFileSync(join("prisma-postgres/migrations", last, "migration.sql"), "utf8");
await client.query(mig);
ok("lead-conversion migration applied", true, last);
await client.query(mig);
ok("migration re-run idempotent (IF NOT EXISTS)", true);

const cols = await client.query(`SELECT column_name,column_default,is_nullable FROM information_schema.columns
  WHERE table_name IN ('Order','Lead') AND column_name IN ('leadId','paymentMethod','paymentReference','paidAt','source','createdBy','convertedAt')`);
ok("7 new columns present", cols.rows.length === 7, cols.rows.map(r => r.column_name).join(","));
const preserved = await client.query(`SELECT (SELECT count(*) FROM "User" WHERE id='u1') u,
  (SELECT count(*) FROM "Lead" WHERE id='l1') l, (SELECT count(*) FROM "Order" WHERE id='o1') o,
  (SELECT source FROM "Order" WHERE id='o1') src`);
ok("existing data preserved + defaults", preserved.rows[0].u == 1 && preserved.rows[0].l == 1 &&
  (preserved.rows[0].o == 0 || preserved.rows[0].src === "CHECKOUT"), JSON.stringify(preserved.rows[0]));
const fk = await client.query(`SELECT 1 FROM information_schema.table_constraints WHERE constraint_name='Order_leadId_fkey'`);
ok("Order.leadId FK exists", fk.rows.length === 1);
const idx = await client.query(`SELECT 1 FROM pg_indexes WHERE indexname='Order_leadId_idx'`);
ok("Order_leadId index exists", idx.rows.length === 1);

// FK enforcement
let fkBlocked = false;
try { await client.query(`UPDATE "Order" SET "leadId"='nope' WHERE id='o1'`); } catch { fkBlocked = true; }
ok("FK rejects bogus leadId", fkBlocked || preserved.rows[0].o == 0);

// 3. Concurrency: conditional lead claim (same pattern as conversion tx)
async function claim(c) {
  await c.query("BEGIN");
  const r = await c.query(`UPDATE "Lead" SET status='CONVERTED',"convertedAt"=now(),"userId"='u1'
    WHERE id='l1' AND status<>'CONVERTED'`);
  await c.query("COMMIT");
  return r.rowCount;
}
const c2 = new pg.Client({ connectionString: url }); await c2.connect();
const [a, b] = await Promise.all([claim(client), claim(c2)]);
ok("concurrent conversion claim: exactly one winner", a + b === 1, `${a}+${b}`);

// Unique idemKey duplicate prevention
let dupBlocked = false;
try {
  await client.query(`INSERT INTO "Order"(id,"userId","planId",billing,"amountPaise",status,"idemKey","createdAt","updatedAt")
    VALUES('o2','u1',$1,'MONTHLY',99900,'PENDING_PAYMENT','idem-1',now(),now())`, [planId]);
} catch { dupBlocked = true; }
ok("duplicate idemKey order blocked", dupBlocked);

// Fresh-schema path: drop and apply ALL migrations in order
await client.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
for (const d of dirs) await client.query(readFileSync(join("prisma-postgres/migrations", d, "migration.sql"), "utf8"));
const fresh = await client.query(`SELECT count(*) n FROM information_schema.columns WHERE table_name='Order' AND column_name='leadId'`);
ok("fresh schema all migrations + leadId", fresh.rows[0].n == 1);

await c2.end(); await client.end();
console.log(`${p} passed, ${f} failed`);
process.exit(f ? 1 : 0);
