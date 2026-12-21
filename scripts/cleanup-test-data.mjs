// Cleanup old TEST / QA / (Demo) / example.com rows, then optionally
// insert the realistic starter seed. Founder order 2026-12-21.
//
// Usage:
//   node scripts/cleanup-test-data.mjs                  # DRY-RUN (default): list only, DB opened read-only
//   node scripts/cleanup-test-data.mjs --seed           # dry-run + show seed plan (seed NOT run)
//   node scripts/cleanup-test-data.mjs --confirm --confirm-target=dev.db
//   node scripts/cleanup-test-data.mjs --confirm --confirm-target=dev.db --seed
//   DATABASE_URL=postgres://... node scripts/cleanup-test-data.mjs
//   DATABASE_URL=postgres://... node scripts/cleanup-test-data.mjs --confirm --i-have-a-backup --confirm-target=<dbname> --seed
//   DATABASE_URL=file:./prisma/preview-seed.db node scripts/cleanup-test-data.mjs
//
// Safety (hardened 2026-12-21, premium-feel round):
// - Dry-run is the default and opens the DB read-only (SQLite
//   readonly+fileMustExist; Postgres BEGIN READ ONLY). Deletion
//   needs --confirm AND --confirm-target naming the exact database
//   (SQLite file basename / Postgres dbname) so a stray DATABASE_URL
//   cannot silently aim the delete at the wrong database. Postgres
//   additionally needs --i-have-a-backup. Unknown flags abort.
// - Blast-radius caps: >100 users / >500 leads / >500 orders matched
//   refuses --confirm unless --allow-large is also given.
// - NEVER deletes OWNER/ADMIN/MANAGER/SALES/FINANCE/DELIVERY/SUPPORT
//   staff accounts, plans or templates. Only CLIENT users can match.
// - Matching + deletion run in ONE transaction; any error rolls back.
// - --seed runs prisma/seed.ts with SEED_DEMO=1 (catalogue + admin
//   upserts + realistic starter records, idempotent), only after a
//   confirmed delete. It never runs in dry-run.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const KNOWN = new Set(["--confirm", "--seed", "--i-have-a-backup", "--allow-large", "--help"]);
const targetArg = argv.find((a) => a.startsWith("--confirm-target="));
const unknown = argv.filter((a) => !KNOWN.has(a) && !a.startsWith("--confirm-target="));
if (argv.includes("--help") || unknown.length) {
  if (unknown.length) console.error("Unknown flag(s):", unknown.join(" "));
  console.error("Usage: node scripts/cleanup-test-data.mjs [--seed] [--confirm --confirm-target=<dbname-or-file> [--i-have-a-backup] [--allow-large]]");
  process.exit(unknown.length ? 2 : 0);
}
const args = new Set(argv);
const SEED = args.has("--seed");
const url = process.env.DATABASE_URL ?? "file:./dev.db";
const isPg = /^postgres(ql)?:\/\//.test(url);
// SQLite paths resolve against the repo root, not the caller's cwd,
// so running from another directory cannot create/open a stray DB.
const sqlitePath = isPg ? null : path.resolve(repoRoot, url.replace(/^file:/, "").split("?")[0]);
const targetName = isPg
  ? (() => { try { return new URL(url).pathname.replace(/^\//, ""); } catch { return ""; } })()
  : path.basename(sqlitePath);
const CONFIRM = args.has("--confirm");
if (CONFIRM && targetArg?.split("=")[1] !== targetName) {
  console.error(`Refusing: --confirm needs --confirm-target=${targetName} (the exact database this DATABASE_URL points at). Nothing deleted.`);
  process.exit(2);
}
if (CONFIRM && isPg && !args.has("--i-have-a-backup")) {
  console.error("Refusing: Postgres --confirm needs --i-have-a-backup (take/verify a backup first). Nothing deleted.");
  process.exit(2);
}
if (!isPg && !existsSync(sqlitePath)) {
  console.error(`Refusing: SQLite file not found: ${sqlitePath} (not creating a new empty DB).`);
  process.exit(2);
}

function maskedTarget() {
  if (isPg) { try { return `postgres://${new URL(url).host}${new URL(url).pathname}`; } catch { return "postgres://(unparseable)"; } }
  return sqlitePath;
}

// Match rules (case-insensitive). A row matches when ANY rule hits.
const EMAIL_RE = /@(example\.(com|org|net)|test\.in)$|\.(test|local)$|@deleted\.agentluice\.in$/i;
const NAME_RE = /\(demo\)|\btest\b|\bqa\b|\bTEST (Lane|Duplicate)|\bLane[A-Z]\b/i;
const MARKER_RE = /^(demo-seed-|seedv2-)/; // old demo seed + current starter seed (for a full reset)
// Starter-seed clients carry realistic emails, so test/demo patterns
// alone never matched them and a "full reset" left the 8 client
// users (and their sites/domains/tickets) behind. Match them by
// their exact seed emails (rows seeded before the phone change) and
// by the +91 500xx non-contactable phone series (current seed; the
// UI's 6-9 validation means no real client can register that
// prefix). Dry-run lists every match for a human check first.
const SEED_CLIENT_EMAILS = new Set([
  "priya@glowstudiosalon.in", "rohit@spiceroutecafe.in", "neha@smiledentaljaipur.in",
  "vikram@ironhousegym.in", "anjali@threadandlace.in", "sanjay@brightfuturecoaching.in",
  "mohan@shreekirana.in", "kavita@lotusspajaipur.in",
]);
const SEED_PHONE_RE = /^\+91 500\d{2} \d{5}$/;
const userMatches = (u) =>
  u.role === "CLIENT" && (EMAIL_RE.test(u.email ?? "") || NAME_RE.test(u.name ?? "") || NAME_RE.test(u.email ?? "") ||
    SEED_CLIENT_EMAILS.has((u.email ?? "").toLowerCase()) || SEED_PHONE_RE.test(u.phone ?? ""));
const leadMatches = (l) =>
  EMAIL_RE.test(l.email ?? "") || NAME_RE.test(l.name ?? "") || NAME_RE.test(l.business ?? "") ||
  NAME_RE.test(l.email ?? "") || MARKER_RE.test(l.idemKey ?? "") || SEED_PHONE_RE.test(l.phone ?? "");
// Guardian 2026-12-21: testMode alone NEVER matches (test payments ON in
// production; real clients' orders are testMode). Only seed markers or
// orders belonging to matched test users are removed.
const orderMatches = (o, userIds) =>
  MARKER_RE.test(o.idemKey ?? "") ||
  MARKER_RE.test(o.paymentRef ?? "") || userIds.has(o.userId);

async function openDb() {
  if (isPg) {
    const { default: pg } = await import("pg");
    const clean = url.replace(/([?&])channel_binding=[^&]*&?/g, "$1").replace(/[?&]$/, "");
    const client = new pg.Client({ connectionString: clean });
    await client.connect();
    return {
      all: async (sql, params = []) => (await client.query(sql.replace(/\?/g, (_, i, s) => `$${s.slice(0, i).split("?").length}`), params)).rows,
      run: async (sql, params = []) => (await client.query(sql.replace(/\?/g, (_, i, s) => `$${s.slice(0, i).split("?").length}`), params)).rowCount,
      begin: () => client.query(CONFIRM ? "BEGIN" : "BEGIN READ ONLY"), commit: () => client.query("COMMIT"),
      rollback: () => client.query("ROLLBACK"), close: () => client.end(),
    };
  }
  const { default: Database } = await import("better-sqlite3");
  const db = new Database(sqlitePath, CONFIRM
    ? { fileMustExist: true }
    : { readonly: true, fileMustExist: true });
  if (CONFIRM) db.pragma("foreign_keys = ON");
  return {
    all: async (sql, params = []) => db.prepare(sql).all(...params),
    run: async (sql, params = []) => db.prepare(sql).run(...params).changes,
    begin: async () => db.exec("BEGIN"), commit: async () => db.exec("COMMIT"),
    rollback: async () => db.exec("ROLLBACK"), close: async () => db.close(),
  };
}

const q = (ids) => ids.map(() => "?").join(",");
async function deleteWhere(db, table, col, ids, log) {
  if (!ids.length) return;
  const n = await db.run(`DELETE FROM "${table}" WHERE "${col}" IN (${q(ids)})`, ids);
  if (n) log.push(`${table}: ${n}`);
}

async function main() {
  console.log(`Target: ${maskedTarget()}`);
  console.log(CONFIRM ? "Mode: --confirm (rows WILL be deleted in one transaction)" : "Mode: DRY-RUN, read-only (nothing will be deleted or seeded)");
  const db = await openDb();
  try {
    await db.begin(); // read-only in dry-run; match+delete atomic when confirming
    const users = await db.all(`SELECT id, name, email, role, phone FROM "User"`);
    const matchedUsers = users.filter(userMatches);
    const userIds = new Set(matchedUsers.map((u) => u.id));
    const leads = await db.all(`SELECT id, name, email, business, status, idemKey, userId, phone FROM "Lead"`);
    const matchedLeads = leads.filter((l) => leadMatches(l) || userIds.has(l.userId));
    const orders = await db.all(`SELECT id, userId, itemName, status, amountPaise, testMode, paymentRef, idemKey FROM "Order"`);
    const matchedOrders = orders.filter((o) => orderMatches(o, userIds));
    const orderIds = matchedOrders.map((o) => o.id);
    const events = await db.all(`SELECT id, type, detail FROM "Event"`);
    const matchedEvents = events.filter((e) => /^(demo-seed:|seedv2:)/.test(e.detail ?? ""));

    const show = (label, rows, fmt) => {
      console.log(`\n${label}: ${rows.length}`);
      for (const r of rows.slice(0, 50)) console.log("  -", fmt(r));
      if (rows.length > 50) console.log(`  … and ${rows.length - 50} more`);
    };
    show("Client users to remove", matchedUsers, (u) => `${u.name} <${u.email}>`);
    show("Leads to remove", matchedLeads, (l) => `${l.name} / ${l.business || "-"} <${l.email}> [${l.status}]`);
    show("Orders to remove", matchedOrders, (o) => `${o.itemName} [${o.status}] ₹${Math.round(o.amountPaise / 100)}${o.testMode ? " (no-payment checkout)" : ""}`);
    show("Analytics events to remove", matchedEvents, (e) => `${e.type} ${e.detail}`);
    // Full blast radius: child rows that would go with the matches.
    const childTables = ["Site", "Domain", "Subscription", "ServiceTask", "ServiceDeliverable",
      "SupportTicket", "Notification", "TemplatePurchase", "Session", "MediaAsset", "Feedback", "AiCallLog"];
    if (userIds.size) {
      const counts = [];
      for (const t of childTables) {
        const rows = await db.all(`SELECT COUNT(*) AS n FROM "${t}" WHERE "userId" IN (${q([...userIds])})`, [...userIds]);
        if (Number(rows[0].n)) counts.push(`${t}: ${rows[0].n}`);
      }
      console.log("\nRelated rows owned by matched users:", counts.join(", ") || "none");
    }
    console.log("Staff accounts (OWNER/ADMIN/…), plans and templates are never touched.");

    if (!CONFIRM) {
      await db.rollback();
      console.log(`\nDry-run only. To delete: --confirm --confirm-target=${targetName}` +
        (isPg ? " --i-have-a-backup" : "") + (SEED ? " --seed (then realistic starter records will be seeded, SEED_DEMO=1)" : ""));
      if (SEED) console.log("Seed plan: 8 Jaipur clients (salon/café/dental/gym/boutique/coaching/kirana/spa), 12 leads, paid+pending orders with invoices, websites, delivery items, support tickets, notifications. Seed is NOT run in dry-run.");
      return;
    }
    if (!args.has("--allow-large") &&
        (matchedUsers.length > 100 || matchedLeads.length > 500 || matchedOrders.length > 500)) {
      await db.rollback();
      console.error(`\nRefusing: match is unusually large (users ${matchedUsers.length}, leads ${matchedLeads.length}, orders ${matchedOrders.length}). Re-check the dry-run list; add --allow-large only if every row is really test/seed data. Nothing deleted.`);
      process.exit(2);
    }

    const log = [];
    try {
      const uids = [...userIds];
      const leadIds = matchedLeads.map((l) => l.id);
      // Children first, parents last. Invoice/subscription/task rows
      // pointing at matched orders go before the orders themselves.
      await deleteWhere(db, "Invoice", "orderId", orderIds, log);
      await deleteWhere(db, "Subscription", "orderId", orderIds, log);
      await deleteWhere(db, "ServiceTask", "orderId", orderIds, log);
      await deleteWhere(db, "TemplatePurchase", "orderId", orderIds, log); // no cascade on order
      await deleteWhere(db, "Order", "id", orderIds, log);
      await deleteWhere(db, "Lead", "id", leadIds, log);
      await deleteWhere(db, "Event", "id", matchedEvents.map((e) => e.id), log);
      if (uids.length) {
        const tickets = await db.all(`SELECT id FROM "SupportTicket" WHERE "userId" IN (${q(uids)})`, uids);
        await deleteWhere(db, "SupportReply", "ticketId", tickets.map((t) => t.id), log);
        const sites = await db.all(`SELECT id FROM "Site" WHERE "userId" IN (${q(uids)})`, uids);
        await deleteWhere(db, "SiteVersion", "siteId", sites.map((s) => s.id), log);
        await deleteWhere(db, "MediaAsset", "siteId", sites.map((s) => s.id), log);
        for (const table of ["SupportTicket", "Notification", "Site", "Domain", "Subscription",
          "TemplatePurchase", "ServiceTask", "ServiceDeliverable", "Session", "Passkey",
          "PasswordReset", "EmailVerification", "MediaAsset", "Feedback",
          "AiCallLog", "AuthChallenge"]) { // AiCallLog has no user cascade
          await deleteWhere(db, table, "userId", uids, log);
        }
        const workspaces = await db.all(`SELECT id FROM "Workspace" WHERE "ownerId" IN (${q(uids)})`, uids);
        await deleteWhere(db, "Workspace", "id", workspaces.map((w) => w.id), log); // children cascade
        await deleteWhere(db, "User", "id", uids, log);
      }
      await db.commit();
    } catch (err) {
      await db.rollback();
      throw err;
    }
    console.log("\nDeleted (one transaction):", log.join(", ") || "nothing matched");
  } finally {
    await db.close();
  }

  if (SEED) {
    console.log("\nSeeding realistic starter records (SEED_DEMO=1)…");
    const r = spawnSync("npx", ["tsx", "prisma/seed.ts"], {
      cwd: repoRoot, stdio: "inherit",
      env: { ...process.env, DATABASE_URL: url, SEED_DEMO: "1", DEMO_DATA_SEED: "1" },
    });
    if (r.status !== 0) { console.error("Seed failed with exit code", r.status); process.exit(r.status ?? 1); }
  }
}

main().catch((err) => { console.error("cleanup-test-data failed:", err.message); process.exit(1); });
