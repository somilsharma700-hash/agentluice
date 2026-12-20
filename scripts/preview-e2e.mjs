#!/usr/bin/env node
// Preview-before-approve E2E (test mode, local server): admin adds a
// deliverable with a real preview link -> client sees "Preview the work"
// before approving -> approves. Invalid (http) preview is refused.
import { jar, req, act, formId, ok, summary, dec, signup } from "./test-helpers.mjs";

const stamp = Date.now();
const clientEmail = `preview-e2e-${stamp}@example.com`;
const client = jar();
let r = await signup(client, clientEmail);
let html = "";
ok("client signup", [302, 303].includes(r.status), String(r.status));

// Test-buy Social so the service page is Active (test payments, local).
html = await (await req(client, "/checkout?plan=social&billing=MONTHLY")).text();
r = await act(client, "/checkout?plan=social&billing=MONTHLY", formId(html, 'name="plan"'),
  { plan: "social", billing: "MONTHLY", idem: `preview-${stamp}` });
ok("social test-buy active", dec(r).includes("Active"), dec(r));
html = await (await req(client, "/dashboard")).text();
ok("renewal-value section on dashboard", html.includes("What your renewal keeps running") && html.includes("Renews"));

const admin = jar();
html = await (await req(admin, "/login")).text();
r = await act(admin, "/login", formId(html, 'name="password"'), {
  email: process.env.FLOW_ADMIN_EMAIL || "admin@agentluice.in",
  password: process.env.FLOW_ADMIN_PASSWORD || "",
  next: "/admin/delivery",
});
ok("admin login", dec(r).includes("/admin"), dec(r));

html = await (await req(admin, "/admin/delivery")).text();
const opt = html.split("<option ").find((c) => c.startsWith('value="') && c.includes(clientEmail))?.match(/^value="([^"]+)"/);
ok("client listed in delivery form", !!opt);
const userId = opt?.[1] ?? "";
const addId = formId(html, 'name="previewUrl"');
ok("add-deliverable form found", !!addId);

const title = `Preview E2E ${stamp}`;
r = await act(admin, "/admin/delivery", addId, {
  returnTo: "/admin/delivery", userId, service: "social", title,
  assignee: "", dueAt: "", status: "WAITING_APPROVAL",
  previewUrl: "https://example.com/preview-e2e",
});
ok("admin adds deliverable with preview", !dec(r).includes("error="), dec(r));

// Invalid preview (http) must be refused, nothing stored.
r = await act(admin, "/admin/delivery", addId, {
  returnTo: "/admin/delivery", userId, service: "social", title: `${title} bad`,
  assignee: "", dueAt: "", status: "WAITING_APPROVAL",
  previewUrl: "http://example.com/insecure",
});
ok("http preview refused", dec(r).includes("error="), dec(r));

html = await (await req(client, "/dashboard/service/social")).text();
ok("client sees deliverable", html.includes(title));
ok("client sees Preview the work before approve", html.includes("Preview the work") && html.includes("https://example.com/preview-e2e"));
ok("refused deliverable not shown", !html.includes(`${title} bad`));

const approveId = formId(html, 'name="decision"');
const idMatch = html.match(/name="id" value="([^"]+)"/);
ok("approve form found", !!approveId && !!idMatch);
r = await act(client, "/dashboard/service/social", approveId, { id: idMatch?.[1] ?? "", note: "", decision: "APPROVE" });
html = await (await req(client, "/dashboard/service/social")).text();
ok("approved after preview", /Approved/.test(html) && !html.includes("waiting for your approval</span>") || /Approved/.test(html));

// Renewal-value + invoices redirect guards ride along.
r = await req(admin, "/admin/invoices");
const invBody = await r.text();
ok("/admin/invoices no longer 404, goes to orders screen", r.status !== 404 && (dec(r).includes("/admin/crm") || invBody.includes("/admin/crm#orders")), `${r.status} ${dec(r)}`);
// Support triage: client opens ticket, admin sets HIGH + assignee.
html = await (await req(client, "/dashboard/support")).text();
r = await act(client, "/dashboard/support", formId(html, 'name="subject"'),
  { subject: `Triage E2E ${stamp}`, body: "Please check my preview." });
html = await (await req(admin, "/admin/support")).text();
ok("support triage UI present", html.includes("Save triage") && html.includes(`Triage E2E ${stamp}`));
const triageChunk = html.split("<form").find((c) => c.includes('name="priority"') && c.includes(`Triage E2E ${stamp}`)) || html.split("<article").find((c) => c.includes(`Triage E2E ${stamp}`)) || "";
const ticketId = triageChunk.match(/name="id" value="([^"]+)"/)?.[1] ?? "";
const triageId = formId(html, 'name="priority"');
r = await act(admin, "/admin/support", triageId,
  { id: ticketId, returnTo: "/admin/support", priority: "HIGH", assignee: process.env.FLOW_ADMIN_EMAIL || "admin@agentluice.in" });
ok("triage save accepted", !dec(r).includes("error="), dec(r));
html = await (await req(admin, "/admin/support?p=HIGH")).text();
ok("HIGH filter shows ticket + assignee", html.includes(`Triage E2E ${stamp}`) && html.includes("Assigned:"));

summary();
