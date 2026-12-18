#!/usr/bin/env node
const BASE = (process.env.BASE_URL || "http://localhost:3100").replace(/\/+$/, "");
let p = 0, f = 0;
for (const [path, marker] of [["/", "Louis Agent"], ["/login", "Demo login"], ["/signup", "idea"], ["/privacy", "Privacy"], ["/terms", "Terms"]]) {
  const r = await fetch(BASE + path); const t = await r.text();
  const okk = r.status === 200 && t.includes(marker);
  console.log(`${okk ? "PASS" : "FAIL"} ${path}`); okk ? p++ : f++;
}
const loginHtml = await (await fetch(BASE + "/login")).text();
const noAdmin = !loginHtml.includes("admin@louisagent.in") && !/Admin@/.test(loginHtml);
console.log(`${noAdmin ? "PASS" : "FAIL"} /login has no admin credentials`); noAdmin ? p++ : f++;
const dash = await fetch(BASE + "/dashboard", { redirect: "manual" });
const okk = (dash.headers.get("location") || "").includes("/login");
console.log(`${okk ? "PASS" : "FAIL"} /dashboard unauth redirect`); okk ? p++ : f++;
console.log(`${p} passed, ${f} failed`); process.exit(f ? 1 : 0);
