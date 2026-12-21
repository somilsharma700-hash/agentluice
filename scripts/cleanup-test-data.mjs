// Cleanup old TEST / QA / (Demo) / example.com rows, then optionally
// insert the realistic starter seed. Founder order 2026-12-21.
//
// Usage:
//   node scripts/cleanup-test-data.mjs                  # DRY-RUN (default): list only
//   node scripts/cleanup-test-data.mjs --seed           # dry-run + show seed plan
//   node scripts/cleanup-test-data.mjs --confirm        # delete matched rows (transaction)
//   node scripts/cleanup-test-data.mjs --confirm --seed # delete, then seed realistic records
//   DATABASE_URL=postgres://... node scripts/cleanup-test-data.mjs
//   DATABASE_URL=file:./prisma/preview-seed.db node scripts/cleanup-test-data.mjs
//
// Safety:
// - Dry-run is the default; deletion needs the explicit --confirm flag.
// - NEVER deletes OWNER/ADMIN/MANAGER/SALES/FINANCE/DELIVERY/SUPPORT
//   staff accounts, plans or templates. Only CLIENT users can match.
// - Deletion runs in ONE transaction; any error rolls everything back.
// - Take a database backup before --confirm on production.
// - --seed runs prisma/seed.ts with SEED_DEMO=1 (catalogue + admin
//   upserts + realistic starter records, idempotent).
import { spawnSync } from "node:child_process";

const args = new Set(process.argv.slice(2));
const CONFIRM = args.has("--confirm") && (!/^postgres/.test(process.env.DATABASE_URL ?? "") || args.has("--i-have-a-backup"));
const SEED = args.has("--seed");
const url = process.env.DATABASE_URL ?? "file:./dev.db";
const isPg = /^postgres(ql)?:\/\//.test(url);

function maskedTarget() {
  if (isPg) { try { return `postgres://${new URL(url).host}${new URL(url).pathname}`; } catch { return "postgres://(unparseable)"; } }
  return url;
}

// Match rules (case-insensitive). A row matches when ANY rule hits.
const EMAIL_RE = /@(example\.(com|org|net)|test\.in)$|\.(test|local)$|@deleted\.agentluice\.in$/i;
const NAME_RE = /\(demo\)|\btest\b|\bqa\b|\bTEST (Lane|Duplicate)|\bLane[A-Z]\b/i;
const MARKER_RE = /^(demo-seed-|seedv2-)/; // old demo seed + current starter seed (for a full reset)
const userMatches = (u) =>
  u.role === "CLIENT" && (EMAIL_RE.test(u.email ?? "") || NAME_RE.test(u.name ?? "") || NAME_RE.test(u.email ?? ""));
const leadMatches = (l) =>
  EMAIL_RE.test(l.email ?? "") || NAME_RE.test(l.name ?? "") || NAME_RE.test(l.business ?? "") ||
  NAME_RE.test(l.email ?? "") || MARKER_RE.test(l.idemKey ?? "");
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
      begin: () => client.query("BEGIN"), commit: () => client.query("COMMIT"),
      rollback: () => client.query("ROLLBACK"), close: () => client.end(),
    };
  }
  const { default: Database } = await import("better-sqlite3");
  const path = url.replace(/^file:/, "");
  const db = new Database(path);
  db.pragma("foreign_keys = ON");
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
  console.log(CONFIRM ? "Mode: --confirm (rows WILL be deleted in one transaction)" : "Mode: DRY-RUN (nothing will be deleted; add --confirm to delete)");
  const db = await openDb();
  try {
    const users = await db.all(`SELECT id, name, email, role FROM "User"`);
    const matchedUsers = users.filter(userMatches);
    const userIds = new Set(matchedUsers.map((u) => u.id));
    const leads = await db.all(`SELECT id, name, email, business, status, idemKey, userId FROM "Lead"`);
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
    console.log("\nRelated rows owned by matched users (sites, domains, subscriptions,");
    console.log("tasks, deliverables, tickets, notifications, sessions) are removed with them.");
    console.log("Staff accounts (OWNER/ADMIN/…), plans and templates are never touched.");

    if (!CONFIRM) {
      console.log("\nDry-run only. Re-run with --confirm to delete" + (SEED ? ", then realistic starter records will be seeded (SEED_DEMO=1)." : "."));
      if (SEED) console.log("Seed plan: 8 Jaipur clients (salon/café/dental/gym/boutique/coaching/kirana/spa), 12 leads, paid+pending orders with invoices, websites, delivery items, support tickets, notifications.");
      return;
    }

    const log = [];
    await db.begin();
    try {
      const uids = [...userIds];
      const leadIds = matchedLeads.map((l) => l.id);
      // Children first, parents last. Invoice/subscription/task rows
      // pointing at matched orders go before the orders themselves.
      await deleteWhere(db, "Invoice", "orderId", orderIds, log);
      await deleteWhere(db, "Subscription", "orderId", orderIds, log);
      await deleteWhere(db, "ServiceTask", "orderId", orderIds, log);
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
          "PasswordReset", "EmailVerification", "MediaAsset", "Feedback"]) {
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
      stdio: "inherit",
      env: { ...process.env, DATABASE_URL: url, SEED_DEMO: "1", DEMO_DATA_SEED: "1" },
    });
    if (r.status !== 0) { console.error("Seed failed with exit code", r.status); process.exit(r.status ?? 1); }
  }
}

main().catch((err) => { console.error("cleanup-test-data failed:", err.message); process.exit(1); });
