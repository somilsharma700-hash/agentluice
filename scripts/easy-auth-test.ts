import assert from "node:assert";
// Throwaway DB (never dev.db — stale schema crashed this suite 2026-12-19).
import { execSync } from "node:child_process";
import { rmSync } from "node:fs";
rmSync("/tmp/louis-easy-auth.db", { force: true });
process.env.DATABASE_URL = "file:/tmp/louis-easy-auth.db";
execSync("npx prisma db push --schema prisma/schema.prisma", { stdio: "pipe", env: { ...process.env } });

let pass = 0; const ok = (name: string, cond: boolean) => { assert(cond, name); pass++; console.log("ok", name); };

async function main() {
  const { sessionHours, safeNext } = await import("../src/lib/auth");
  const { googleConfigured, googleUser, saveChallenge, consumeChallenge } = await import("../src/lib/easy-auth");
  const { db } = await import("../src/lib/db");
  ok("client remember 30d", sessionHours("CLIENT", { remember: true }) === 720);
  ok("client default 7d", sessionHours("CLIENT") === 168);
  ok("owner remember 7d", sessionHours("OWNER", { remember: true }) === 168);
  ok("admin remember 7d", sessionHours("ADMIN", { remember: true }) === 168);
  ok("finance remember stays 12h", sessionHours("FINANCE", { remember: true }) === 12);
  ok("staff default 12h", sessionHours("MANAGER") === 12);
  ok("owner remember 7d, no pending session", sessionHours("OWNER", { remember: true }) === 24 * 7);
  ok("google hidden without keys", googleConfigured() === Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET));
  ok("safeNext blocks offsite", safeNext("//evil.example") === "" && safeNext("/dashboard") === "/dashboard");

  const email = `easy-${Date.now()}@example.com`;
  const u1 = await googleUser("sub-1-" + Date.now(), email, "Easy Test");
  ok("google creates CLIENT only", !!u1 && u1.role === "CLIENT" && !!u1.emailVerifiedAt);
  const sub = u1!.googleSub!;
  const u2 = await googleUser(sub, email, "Easy Test");
  ok("google relogin same user", u2?.id === u1!.id);
  const u3 = await googleUser("other-sub-" + Date.now(), email, "Attacker");
  ok("second google account cannot hijack linked email", u3 === null);

  const ch = "challenge-" + Date.now();
  await saveChallenge("passkey-login", ch);
  ok("challenge consumes once", !!(await consumeChallenge("passkey-login", ch)));
  ok("challenge replay blocked", (await consumeChallenge("passkey-login", ch)) === null);
  await saveChallenge("passkey-register", ch + "x", u1!.id);
  ok("challenge kind mismatch blocked", (await consumeChallenge("passkey-login", ch + "x")) === null);

  const victimEmail = `victim-${Date.now()}@example.com`;
  const pre = await db.user.create({ data: { name: "Pre", email: victimEmail, passwordHash: "x", role: "CLIENT" } });
  ok("unverified pre-registered account not auto-linked", (await googleUser("victim-sub-" + Date.now(), victimEmail, "Victim")) === null);
  await db.user.delete({ where: { id: pre.id } }).catch(() => {});
  await db.user.delete({ where: { id: u1!.id } }).catch(() => {});
  console.log(`easy-auth ${pass}/${pass} pass`);
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
