// Lead conversion journey: lead -> client -> order -> invoice, offline
// paid + pending paths, double-submit, existing-email link, staff-email
// block, MANAGER/SALES cannot convert, manual CONVERTED refused, refund
// regression. HTTP against the running server (pdf-flow style); when
// DATABASE_URL is a SQLite file the same throwaway DB is also asserted
// directly (order counts, convertedAt, payment fields) and the
// MANAGER/SALES staff fixtures are inserted there.
import { existsSync } from "node:fs";
import {
  ok, summary, jar, req, formId, act, loc, dec, adminCreds, signup,
  QA_TEST_PASSWORD,
} from "./test-helpers.mjs";

const stamp = Date.now();
const idem = () => `test-${stamp}-${Math.random().toString(36).slice(2, 10)}`;

let db = null;
const dbUrl = process.env.DATABASE_URL || "";
if (dbUrl.startsWith("file:")) {
  const path = dbUrl.slice("file:".length);
  if (existsSync(path)) {
    const { default: Database } = await import("better-sqlite3");
    db = new Database(path);
  }
}
const one = (sql, ...args) => (db ? db.prepare(sql).get(...args) : null);
const dbOk = (name, cond, extra = "") => {
  if (db) ok(name, !!cond, extra);
  else console.log("SKIP (no SQLite DATABASE_URL)", name);
};

function formChunk(html, marker) {
  for (const chunk of html.split("<form").slice(1)) {
    const form = chunk.split("</form>")[0];
    if (form.includes(marker)) return form;
  }
  return "";
}
const hidden = (html, marker, field) =>
  formChunk(html, marker).match(new RegExp(`name="${field}" value="([^"]+)"`))?.[1] ?? "";

async function adminLogin() {
  const adm = jar(); const creds = adminCreds();
  const html = await (await req(adm, "/login")).text();
  const r = await act(adm, "/login", formId(html, 'name="password"'),
    { email: creds.email, password: creds.password, next: "/admin" });
  ok("admin login", loc(r).includes("/admin"), loc(r));
  return { adm, creds };
}

async function makeLead(adm, { name, email, business }) {
  const html = await (await req(adm, "/admin/crm?tab=leads")).text();
  const r = await act(adm, "/admin/crm?tab=leads", formId(html, "Add lead"), {
    name, email, phone: "9999999999", business,
    interest: "Website", source: "Manual", assignee: "", message: "Needs a website",
  });
  ok(`lead created ${business}`, dec(r).includes("Lead added"), loc(r));
  const list = await (await req(adm, `/admin/crm?tab=leads&q=${encodeURIComponent(email)}`)).text();
  const id = list.match(/\/admin\/crm\/leads\/([a-z0-9]+)/)?.[1];
  ok(`CRM row links to lead detail ${business}`, !!id && list.includes(`/admin/crm/leads/${id}`));
  return id;
}

async function convertForm(adm, leadId) {
  const html = await (await req(adm, `/admin/crm/leads/${leadId}`)).text();
  return {
    html,
    actionId: formId(html, 'name="paymentMode"'),
    idemKey: hidden(html, 'name="paymentMode"', "idem"),
  };
}

async function main() {
  const { adm, creds } = await adminLogin();
  const today = new Date().toISOString().slice(0, 10);

  // Staff fixtures for role tests (throwaway DB only).
  const managerEmail = `manager-${stamp}@test.in`;
  const salesEmail = `sales-${stamp}@test.in`;
  if (db) {
    const bcrypt = (await import("bcryptjs")).default;
    const hash = await bcrypt.hash(QA_TEST_PASSWORD, 10);
    const insert = db.prepare(
      `INSERT INTO "User" (id, name, email, passwordHash, role, mustChangePassword)
       VALUES (?, ?, ?, ?, ?, 0)`);
    insert.run(`testmgr${stamp}`, "Test Manager", managerEmail, hash, "MANAGER");
    insert.run(`testsales${stamp}`, "Test Sales", salesEmail, hash, "SALES");
  }

  /* ---- 1. Offline-paid conversion, new client ---- */
  const lead1Email = `convert-paid-${stamp}@test.in`;
  const lead1 = await makeLead(adm, { name: "Paid Owner", email: lead1Email, business: "Paid Salon" });
  let { html, actionId, idemKey } = await convertForm(adm, lead1);
  ok("lead detail shows contact pills + catalogue price",
    html.includes("WhatsApp") && html.includes("Call") && html.includes("₹999")
    && html.includes("Convert to client") && html.includes("Next action"));
  const paidFields = {
    id: lead1, idem: idemKey, plan: "website", billing: "MONTHLY",
    paymentMode: "PAID_OFFLINE", paymentMethod: "UPI",
    paymentReference: `UTR${stamp}`, paidAt: today, stepUp: creds.password,
  };
  let r = await act(adm, `/admin/crm/leads/${lead1}`, actionId, paidFields);
  ok("offline-paid conversion converts + activates",
    dec(r).includes("Converted") && dec(r).includes("active"), loc(r));
  ok("claim-link honesty in notice (emailed or email-not-connected)",
    /claim link|Forgot password/.test(dec(r)), dec(r));
  html = await (await req(adm, `/admin/crm/leads/${lead1}`)).text();
  ok("detail shows converted state + invoice + UPI reference",
    html.includes("Converted (paid order)") && /AL-\d{4}-\d{4}/.test(html)
    && html.includes(`UTR${stamp}`) && html.includes("Client profile"));
  let row = one(`SELECT l.status, l.convertedAt, l.userId, o.status AS ostatus,
      o.amountPaise, o.paymentMethod, o.paymentReference, o.paidAt, o.source,
      o.createdBy, o.leadId, i.status AS istatus, u.role, u.mustChangePassword
    FROM "Lead" l JOIN "Order" o ON o.leadId = l.id
    JOIN "Invoice" i ON i.orderId = o.id JOIN "User" u ON u.id = l.userId
    WHERE l.id = ?`, lead1);
  dbOk("DB: lead CONVERTED with convertedAt, order PAID at catalogue price",
    row && row.status === "CONVERTED" && row.convertedAt && row.ostatus === "PAID"
    && row.amountPaise === 99900 && row.istatus === "PAID");
  dbOk("DB: offline payment fields + source + createdBy recorded",
    row && row.paymentMethod === "UPI" && row.paymentReference === `UTR${stamp}`
    && row.paidAt && row.source === "LEAD_CONVERSION" && row.createdBy === creds.email);
  dbOk("DB: new user is CLIENT who must claim/change password",
    row && row.role === "CLIENT" && row.mustChangePassword === 1);
  const claim = one(`SELECT COUNT(*) AS n FROM "PasswordReset" WHERE userId = ? AND usedAt IS NULL`,
    row?.userId ?? "");
  dbOk("DB: single-use claim token issued (hashed)", claim && claim.n === 1);
  const sub = one(`SELECT s.status FROM "Subscription" s JOIN "Plan" p ON p.id = s.planId
    WHERE s.userId = ? AND p.slug = 'website'`, row?.userId ?? "");
  dbOk("DB: subscription ACTIVE after offline payment", sub && sub.status === "ACTIVE");

  // Double-submit: same form key again.
  r = await act(adm, `/admin/crm/leads/${lead1}`, actionId, paidFields);
  ok("conversion double-submit safe", dec(r).includes("Already converted"), loc(r));
  const orderCount = one(`SELECT COUNT(*) AS n FROM "Order" WHERE leadId = ?`, lead1);
  dbOk("DB: double-submit created exactly one order", orderCount && orderCount.n === 1);

  /* ---- 2. Pending conversion, then mark paid ---- */
  const lead2Email = `convert-pending-${stamp}@test.in`;
  const lead2 = await makeLead(adm, { name: "Pending Owner", email: lead2Email, business: "Pending Cafe" });

  // Manual CONVERTED pick is refused before any order exists.
  html = await (await req(adm, `/admin/crm/leads/${lead2}`)).text();
  r = await act(adm, `/admin/crm/leads/${lead2}`, formId(html, 'name="followUpAt"'), {
    id: lead2, back: `/admin/crm/leads/${lead2}`, status: "CONVERTED",
    followUpAt: "", assignee: "", source: "Manual", notes: "",
  });
  ok("manual CONVERTED status refused", dec(r).includes("only when its order is paid"), loc(r));
  row = one(`SELECT status FROM "Lead" WHERE id = ?`, lead2);
  dbOk("DB: lead not converted by status pick", row && row.status !== "CONVERTED");

  // MANAGER / SALES cannot convert (UI explains, server refuses).
  if (db) {
    const { actionId: convertActionId } = await convertForm(adm, lead2);
    for (const [labelText, email] of [["MANAGER", managerEmail], ["SALES", salesEmail]]) {
      const staffJar = jar();
      const loginHtml = await (await req(staffJar, "/login")).text();
      await act(staffJar, "/login", formId(loginHtml, 'name="password"'),
        { email, password: QA_TEST_PASSWORD });
      const detail = await (await req(staffJar, `/admin/crm/leads/${lead2}`)).text();
      ok(`${labelText} sees why conversion is Owner/Admin only, no convert form`,
        detail.includes("only the Owner or an Admin") && !detail.includes('name="paymentMode"'));
      const attempt = await act(staffJar, `/admin/crm/leads/${lead2}`, convertActionId, {
        id: lead2, idem: idem(), plan: "website", billing: "MONTHLY",
        paymentMode: "PENDING", paymentMethod: "UPI", paymentReference: "", paidAt: "",
      });
      ok(`${labelText} direct conversion POST refused`,
        dec(attempt).includes("Only the Owner or an Admin"), loc(attempt));
    }
    const n = one(`SELECT COUNT(*) AS n FROM "Order" WHERE leadId = ?`, lead2);
    dbOk("DB: staff attempts created no order", n && n.n === 0);
  } else {
    console.log("SKIP (no SQLite DATABASE_URL) MANAGER/SALES conversion block");
  }

  ({ html, actionId, idemKey } = await convertForm(adm, lead2));
  const pendingFields = {
    id: lead2, idem: idemKey, plan: "whatsapp", billing: "MONTHLY",
    paymentMode: "PENDING", paymentMethod: "UPI", paymentReference: "", paidAt: "",
  };
  r = await act(adm, `/admin/crm/leads/${lead2}`, actionId, pendingFields);
  ok("pending conversion raises invoice, lead stays Proposal",
    dec(r).includes("stays at Proposal"), loc(r));
  r = await act(adm, `/admin/crm/leads/${lead2}`, actionId, pendingFields);
  ok("pending conversion double-submit safe", dec(r).includes("already created"), loc(r));
  row = one(`SELECT l.status, l.convertedAt, o.status AS ostatus, o.id AS oid, i.status AS istatus
    FROM "Lead" l JOIN "Order" o ON o.leadId = l.id JOIN "Invoice" i ON i.orderId = o.id
    WHERE l.id = ?`, lead2);
  dbOk("DB: pending lead is PROPOSAL, not converted, invoice ISSUED",
    row && row.status === "PROPOSAL" && !row.convertedAt
    && row.ostatus === "PENDING_PAYMENT" && row.istatus === "ISSUED");
  html = await (await req(adm, `/admin/crm/leads/${lead2}`)).text();
  ok("pending detail shows mark-paid panel", html.includes("Mark paid") && html.includes("becomes Converted only"));
  const pendingOrderId = hidden(html, 'value="MARK_PAID"', "orderId");
  r = await act(adm, `/admin/crm/leads/${lead2}`, formId(html, 'value="MARK_PAID"'), {
    orderId: pendingOrderId, back: `/admin/crm/leads/${lead2}`, action: "MARK_PAID",
    paymentMethod: "BANK_TRANSFER", paymentReference: `NEFT${stamp}`,
    paidAt: today, stepUp: creds.password,
  });
  ok("mark paid converts the pending lead",
    dec(r).includes("lead is converted"), loc(r));
  row = one(`SELECT l.status, l.convertedAt, o.status AS ostatus, o.paymentMethod
    FROM "Lead" l JOIN "Order" o ON o.leadId = l.id WHERE l.id = ?`, lead2);
  dbOk("DB: convertedAt set only after payment confirmed",
    row && row.status === "CONVERTED" && row.convertedAt
    && row.ostatus === "PAID" && row.paymentMethod === "BANK_TRANSFER");

  /* ---- 3. Existing client email links, never duplicates ---- */
  const existingEmail = `existing-${stamp}@test.in`;
  const clientJar = jar();
  await signup(clientJar, existingEmail);
  const lead3 = await makeLead(adm, { name: "Existing Owner", email: existingEmail, business: "Existing Gym" });
  ({ actionId, idemKey } = await convertForm(adm, lead3));
  r = await act(adm, `/admin/crm/leads/${lead3}`, actionId, {
    id: lead3, idem: idemKey, plan: "website", billing: "YEARLY",
    paymentMode: "PAID_OFFLINE", paymentMethod: "CASH",
    paymentReference: "", paidAt: today, stepUp: creds.password,
  });
  ok("existing-email conversion succeeds (cash, yearly)", dec(r).includes("Converted"), loc(r));
  const users = one(`SELECT COUNT(*) AS n FROM "User" WHERE email = ?`, existingEmail);
  dbOk("DB: existing account linked, not duplicated", users && users.n === 1);
  row = one(`SELECT o.amountPaise, o.billing FROM "Order" o WHERE o.leadId = ?`, lead3);
  dbOk("DB: yearly catalogue price charged (10x monthly)",
    row && row.amountPaise === 999000 && row.billing === "YEARLY");
  html = await (await req(clientJar, "/dashboard")).text();
  ok("existing client sees service Active", html.includes("Active") && html.includes("Active until"));

  /* ---- 4. Staff email hard-blocked ---- */
  if (db) {
    const lead4 = await makeLead(adm, { name: "Staff Lead", email: managerEmail, business: "Staff Biz" });
    ({ actionId, idemKey } = await convertForm(adm, lead4));
    r = await act(adm, `/admin/crm/leads/${lead4}`, actionId, {
      id: lead4, idem: idemKey, plan: "website", billing: "MONTHLY",
      paymentMode: "PAID_OFFLINE", paymentMethod: "CASH",
      paymentReference: "", paidAt: today, stepUp: creds.password,
    });
    ok("staff-email lead conversion blocked", dec(r).includes("staff account"), loc(r));
    const n = one(`SELECT COUNT(*) AS n FROM "Order" WHERE leadId = ?`, lead4);
    dbOk("DB: staff-email block created no order", n && n.n === 0);
  } else {
    console.log("SKIP (no SQLite DATABASE_URL) staff-email block");
  }

  /* ---- 5. Refund regression on the offline-paid order ---- */
  html = await (await req(adm, `/admin/crm/leads/${lead1}`)).text();
  const refundOrderId = hidden(html, 'value="REFUND"', "orderId");
  r = await act(adm, `/admin/crm/leads/${lead1}`, formId(html, 'value="REFUND"'), {
    orderId: refundOrderId, back: `/admin/crm/leads/${lead1}`, action: "REFUND",
    stepUp: creds.password,
  });
  ok("refund of offline order recorded", dec(r).includes("Refund recorded"), loc(r));
  row = one(`SELECT o.status AS ostatus, i.status AS istatus, i.creditNoteNumber,
      l.status AS lstatus FROM "Order" o JOIN "Invoice" i ON i.orderId = o.id
    JOIN "Lead" l ON l.id = o.leadId WHERE o.leadId = ?`, lead1);
  dbOk("DB: refund credits invoice, lead history stays converted",
    row && row.ostatus === "REFUNDED" && row.istatus === "CREDITED"
    && row.creditNoteNumber && row.lstatus === "CONVERTED");

  if (db) db.close();
  summary();
}
main().catch((e) => { console.error(e); process.exit(1); });
