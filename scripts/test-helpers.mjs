import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
// Synthetic QA account password: created by the tests themselves, generated
// per run (or supplied via QA_TEST_PASSWORD). Never a real credential.
export const QA_TEST_PASSWORD = process.env.QA_TEST_PASSWORD || `Qa-${randomBytes(9).toString("base64url")}!1`;
export const QA_WRONG_PASSWORD = process.env.QA_WRONG_PASSWORD || `Wrong-${randomBytes(9).toString("base64url")}!1`;
export const BASE = (process.env.BASE_URL || "http://localhost:3100").replace(/\/+$/, "");
export let passed = 0, failed = 0;
export const ok = (n, c, e = "") => { c ? (passed++, console.log("PASS", n)) : (failed++, console.log("FAIL", n, e)); };
export const summary = () => { console.log(`${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0); };
export const jar = () => ({ cookie: "" });
export async function req(j, path, opts = {}) {
  const r = await fetch(BASE + path, {
    redirect: "manual", ...opts,
    headers: { ...(j?.cookie ? { cookie: j.cookie } : {}), ...(opts.headers || {}) },
  });
  const set = r.headers.getSetCookie?.() ?? [];
  if (j && set.length) {
    const m = new Map(j.cookie.split("; ").filter(Boolean).map((c) => [c.split("=")[0], c]));
    for (const c of set) { const pair = c.split(";")[0]; m.set(pair.split("=")[0], pair); }
    j.cookie = [...m.values()].join("; ");
  }
  return r;
}
export const ids = (h) => [...new Set([...h.matchAll(/\$ACTION_ID_([a-f0-9]+)/g)].map((m) => m[1]))];
/** Find the server-action id of the form containing `marker` (field name/value). */
export function formId(html, marker) {
  for (const chunk of html.split("<form").slice(1)) {
    const form = chunk.split("</form>")[0];
    if (form.includes(marker)) {
      const m = form.match(/\$ACTION_ID_([a-f0-9]+)/);
      if (m) return m[1];
    }
  }
  return null;
}
export async function act(j, path, id, fields) {
  const fd = new FormData();
  fd.set(`$ACTION_ID_${id}`, "");
  for (const [k, v] of Object.entries(fields)) {
    if (Array.isArray(v)) v.forEach((x) => fd.append(k, x)); else fd.set(k, v);
  }
  return req(j, path, { method: "POST", body: fd });
}
export const loc = (r) => r.headers.get("location") || "";
export const dec = (r) => decodeURIComponent(loc(r));
export function adminCreds() {
  if (process.env.FLOW_ADMIN_PASSWORD)
    return { email: process.env.FLOW_ADMIN_EMAIL || "admin@louisagent.in", password: process.env.FLOW_ADMIN_PASSWORD };
  const t = readFileSync(new URL("../../your_files/agentluice-admin-credentials.txt", import.meta.url), "utf8");
  return {
    email: t.match(/Admin email:\s*(\S+)/)[1],
    password: t.match(/Admin password:\s*(\S+)/)[1],
  };
}
export async function signup(j, email, next = "") {
  const html = await (await req(j, `/signup${next ? `?next=${encodeURIComponent(next)}` : ""}`)).text();
  return act(j, "/signup", formId(html, 'name="password"'), {
    name: "Flow Owner", email, password: QA_TEST_PASSWORD, next,
  });
}
