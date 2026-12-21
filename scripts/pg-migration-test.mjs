// Isolated PostgreSQL migration + concurrency verification.
// DESTRUCTIVE: drops and recreates the public schema of the target DB.
// Fail-closed safety: explicit PG_TEST_URL only (never DATABASE_URL),
// explicit destructive confirmation, test-only host/database allowlist.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";

const url = process.env.PG_TEST_URL;
const failClosed = (msg) => { console.error("REFUSING TO RUN:", msg); process.exit(1); };
if (!url) failClosed("PG_TEST_URL is required (DATABASE_URL is never used)");
if (process.env.PG_TEST_DESTRUCTIVE_CONFIRM !== "yes-disposable-test-db")
  failClosed("set PG_TEST_DESTRUCTIVE_CONFIRM=yes-disposable-test-db to confirm a disposable target");
let target;
try { target = new URL(url); } catch { failClosed("PG_TEST_URL is not a valid URL"); }
const host = target.hostname, dbName = target.pathname.replace(/^\//, "");
const allowedHosts = new Set(["localhost", "127.0.0.1", "::1", "postgres"]);
if (!allowedHosts.has(host)) failClosed(`host "${host}" is not in the test-only allowlist (production/Neon refused)`);
if (!/(^|[_-])test($|[_-])/.test(dbName)) failClosed(`database "${dbName}" is not identified as a test database`);
console.log(`Target database identity: host=${host} port=${target.port || 5432} database=${dbName} (disposable test target, destructive)`);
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
await client.query(`INSERT INTO "User"(id,name,email,"passwordHash",role) VALUES('u1','Existing Client','existing@test.in','x','CLIENT')`);
await client.query(`INSERT INTO "Lead"(id,name,email,phone,business,interest,message,status)
  VALUES('l1','Lead One','lead@test.in','9999999999','Salon','Website','hi','NEW')`);
await client.query(`INSERT INTO "Plan"(id,slug,name,"monthlyPaise","yearlyPaise")
  VALUES('p1','website','Website',99900,999000)`);
await client.query(`INSERT INTO "Order"(id,"userId",kind,"itemSlug","itemName",billing,"amountPaise",status,"idemKey")
  VALUES('o1','u1','PLAN','website','Website','MONTHLY',99900,'PAID','idem-1')`);
const seeded = await client.query(`SELECT (SELECT count(*) FROM "Order" WHERE id='o1' AND status='PAID') o`);
if (seeded.rows[0].o != 1) { console.error("FAIL required existing paid order seed missing"); process.exit(1); }
ok("representative existing paid order seeded", true);

// 2. New migration
const mig = readFileSync(join("prisma-postgres/migrations", last, "migration.sql"), "utf8");
await client.query(mig);
ok("lead-conversion migration applied", true, last);
await client.query(mig);
ok("migration re-run idempotent (IF NOT EXISTS)", true);

const cols = await client.query(`SELECT table_name||'.'||column_name AS column_name FROM information_schema.columns
  WHERE (table_name='Order' AND column_name IN ('leadId','paymentMethod','paymentReference','paidAt','source','createdBy'))
     OR (table_name='Lead' AND column_name='convertedAt') ORDER BY 1`);
const expectedCols = ["Lead.convertedAt","Order.createdBy","Order.leadId","Order.paidAt","Order.paymentMethod","Order.paymentReference","Order.source"];
ok("exactly 7 expected new columns, correct tables", JSON.stringify(cols.rows.map(r => r.column_name)) === JSON.stringify(expectedCols), cols.rows.map(r => r.column_name).join(","));
const preserved = await client.query(`SELECT (SELECT count(*) FROM "User" WHERE id='u1') u,
  (SELECT count(*) FROM "Lead" WHERE id='l1') l, (SELECT count(*) FROM "Order" WHERE id='o1') o,
  (SELECT source FROM "Order" WHERE id='o1') src`);
ok("existing User/Lead/Order preserved, source default exactly CHECKOUT",
  preserved.rows[0].u == 1 && preserved.rows[0].l == 1 && preserved.rows[0].o == 1 && preserved.rows[0].src === "CHECKOUT",
  JSON.stringify(preserved.rows[0]));
const fk = await client.query(`SELECT 1 FROM information_schema.table_constraints WHERE constraint_name='Order_leadId_fkey'`);
ok("Order.leadId FK exists", fk.rows.length === 1);
const idx = await client.query(`SELECT 1 FROM pg_indexes WHERE indexname='Order_leadId_idx'`);
ok("Order_leadId index exists", idx.rows.length === 1);

// FK enforcement
let fkBlocked = false;
try { await client.query(`UPDATE "Order" SET "leadId"='nope' WHERE id='o1'`); } catch { fkBlocked = true; }
ok("FK rejects bogus leadId on seeded order", fkBlocked && preserved.rows[0].o == 1);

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
  await client.query(`INSERT INTO "Order"(id,"userId",kind,"itemSlug","itemName",billing,"amountPaise",status,"idemKey")
    VALUES('o2','u1','PLAN','website','Website','MONTHLY',99900,'PENDING_PAYMENT','idem-1')`);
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
