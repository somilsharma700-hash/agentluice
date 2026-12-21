#!/usr/bin/env node
// Account export + deletion E2E (local server, test data only).
import { jar, req, act, formId, ok, summary, dec, signup, QA_TEST_PASSWORD, QA_WRONG_PASSWORD } from "./test-helpers.mjs";
const stamp = Date.now();
const email = process.env.E2E_EMAIL || `account-e2e-${stamp}@example.com`;
const c = jar();
let r;
if (process.env.E2E_EMAIL) {
  const html0 = await (await req(c, "/login")).text();
  r = await act(c, "/login", formId(html0, 'name="password"'), { email, password: QA_TEST_PASSWORD, next: "/dashboard" });
  ok("login (pre-made test user, signup IP cap)", dec(r).includes("/dashboard"), dec(r));
} else {
  r = await signup(c, email);
  ok("signup", [302,303].includes(r.status) && !dec(r).includes("error="), dec(r));
}
r = await req(c, "/api/account/export");
const data = await r.json().catch(() => ({}));
ok("export 200 + own email", r.status === 200 && data.profile?.email === email, String(r.status));
ok("export has no password hash", !JSON.stringify(data).includes("passwordHash"));
const anon = jar();
r = await req(anon, "/api/account/export");
ok("export blocked when signed out", r.status === 401, String(r.status));
let html = await (await req(c, "/dashboard/settings?tab=security")).text();
ok("security page shows export + delete", html.includes("Download my data") && html.includes("Delete my account"));
const delId = formId(html, 'name="confirm"');
r = await act(c, "/dashboard/settings?tab=security", delId, { password: QA_WRONG_PASSWORD, confirm: "DELETE" });
ok("wrong password refused", dec(r).includes("did not match"), dec(r));
r = await act(c, "/dashboard/settings?tab=security", delId, { password: QA_TEST_PASSWORD, confirm: "DELETE" });
ok("deletion redirects home", dec(r).includes("account has been deleted"), dec(r));
r = await req(c, "/api/account/export");
ok("session dead after deletion", r.status === 401, String(r.status));
const c2 = jar();
html = await (await req(c2, "/login")).text();
r = await act(c2, "/login", formId(html, 'name="password"'), { email, password: QA_TEST_PASSWORD, next: "/dashboard" });
ok("old login no longer works", dec(r).includes("incorrect"), dec(r));
summary();
