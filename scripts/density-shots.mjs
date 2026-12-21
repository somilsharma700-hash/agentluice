import { chromium } from "playwright";
import fs from "node:fs";
const out = process.env.HOME + "/workspace/your_files/agentluice-shots-density-2026-12-21";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch();
async function login(p, email, pass) {
  await p.goto("http://localhost:3219/login", { waitUntil: "networkidle" });
  await p.fill('input[type=email]', email);
  await p.fill('input[type=password]', pass);
  await p.click('button[type=submit]');
  await p.waitForTimeout(2500);
}
async function shot(p, url, name, w, h) {
  await p.setViewportSize({ width: w, height: h });
  await p.goto(url, { waitUntil: "networkidle" });
  await p.waitForTimeout(600);
  const m = await p.evaluate(() => ({
    scrollH: document.documentElement.scrollHeight,
    innerH: window.innerHeight,
    overflowX: document.documentElement.scrollWidth - window.innerWidth,
  }));
  await p.screenshot({ path: `${out}/${name}-${w}.png`, fullPage: true });
  await p.screenshot({ path: `${out}/${name}-${w}-viewport.png` });
  console.log(name, w + "x" + h, JSON.stringify(m), p.url());
}
let p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await login(p, "admin@agentluice.in", "LocalQaPass12345");
console.log("admin login ->", p.url());
await shot(p, "http://localhost:3219/admin", "admin-overview", 1440, 900);
await shot(p, "http://localhost:3219/admin", "admin-overview", 390, 844);
// client: demo glow login if exists, else signup fresh
let c = await b.newPage({ viewport: { width: 1440, height: 900 } });
await login(c, "demo.glow-salon@example.com", "LocalQaPass12345").catch(() => {});
console.log("client login ->", c.url());
if (!c.url().includes("/dashboard")) {
  const email = `qa${Date.now()}@test.in`;
  await c.goto("http://localhost:3219/signup", { waitUntil: "networkidle" });
  await c.fill('input[name=name]', "Glow Studio").catch(() => {});
  await c.fill('input[type=email]', email);
  await c.fill('input[type=password]', "LocalQaPass12345");
  await c.click('button[type=submit]');
  await c.waitForTimeout(3000);
  console.log("client signup ->", c.url());
}
await shot(c, "http://localhost:3219/dashboard", "client-dashboard", 1440, 900);
await shot(c, "http://localhost:3219/dashboard", "client-dashboard", 390, 844);
await b.close();
console.log("done", out);
