// MFA TOTP + step-up behavioural tests (docs/51 gap).
// Run: npx tsx scripts/mfa-test.ts
// Uses a throwaway DB; test users are deleted afterwards. Schema setup
// mirrors tenant/acceptance: copy schema DDL from an existing local DB
// (no network/engine download -- prisma db push alone fails offline);
// fall back to prisma db push when no local DB exists.
import { existsSync, readFileSync, rmSync } from "fs";
import { execSync } from "node:child_process";
import { randomBytes } from "crypto";

process.env.MFA_ENCRYPTION_KEY = randomBytes(32).toString("hex");
const TEST_DB = "/tmp/louis-mfa-test.db";
rmSync(TEST_DB, { force: true });
process.env.DATABASE_URL = `file:${TEST_DB}`;
const seedDb = ["prisma/preview-seed.db", "dev.db"].find((f) => existsSync(f));
if (seedDb) {
  execSync(`sqlite3 ${seedDb} .schema | sqlite3 ${TEST_DB}`, { stdio: "pipe" });
} else {
  execSync("npx prisma db push --schema prisma/schema.prisma", {
    stdio: "pipe", env: { ...process.env },
  });
}

let pass = 0, fail = 0;
const t = (name: string, cond: boolean) => {
  cond ? pass++ : fail++;
  console.log(`${cond ? "PASS" : "FAIL"} ${name}`);
};

async function main() {
  const mfa = await import("../src/lib/mfa");
  const { db } = await import("../src/lib/db");
  const auth = await import("../src/lib/auth");

  // RFC 4226 Appendix D vectors (secret ASCII "12345678901234567890")
  const rfcSecret = mfa.base32Encode(Buffer.from("12345678901234567890"));
  t("base32 of RFC secret", rfcSecret === "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
  t("HOTP counter 0 = 755224", mfa.hotpCode(rfcSecret, 0) === "755224");
  t("HOTP counter 1 = 287082", mfa.hotpCode(rfcSecret, 1) === "287082");
  t("HOTP counter 9 = 520489", mfa.hotpCode(rfcSecret, 9) === "520489");
  t("base32 roundtrip", mfa.base32Decode(rfcSecret).toString() === "12345678901234567890");

  // Role scope: Owner/Finance/Manager (+ legacy ADMIN) required, others not
  for (const r of ["OWNER", "ADMIN", "FINANCE", "MANAGER"])
    t(`${r} requires MFA`, mfa.mfaRequiredForRole(r));
  for (const r of ["DELIVERY", "SUPPORT", "SALES", "CLIENT", "", null])
    t(`${r === null ? "null" : r || "empty"} not forced into MFA`, !mfa.mfaRequiredForRole(r));

  // Encryption at rest
  const secret = mfa.generateTotpSecret();
  const enc = mfa.encryptSecret(secret);
  t("stored secret is not plaintext", !enc.includes(secret) && enc.startsWith("v1."));
  t("decrypt roundtrip", mfa.decryptSecret(enc) === secret);
  let tamperThrew = false;
  try { mfa.decryptSecret(enc.slice(0, -2) + "AA"); } catch { tamperThrew = true; }
  t("tampered ciphertext rejected (GCM)", tamperThrew);
  t("no key = not configured (fail closed)", mfa.mfaEncryptionKey({} as NodeJS.ProcessEnv) === null);

  // Enroll a FINANCE user exactly as confirmMfaEnrollmentAction stores it
  const email = `mfa-test-${Date.now()}@example.invalid`;
  const { plain, hashes } = mfa.generateRecoveryCodes();
  const user = await db.user.create({
    data: {
      name: "MFA Test", email, role: "FINANCE",
      passwordHash: await auth.hashPassword("correct horse battery"),
      mfaSecretEnc: enc, mfaEnabledAt: new Date(),
      mfaRecoveryHashes: JSON.stringify(hashes),
    },
  });
  const stored = await db.user.findUnique({ where: { id: user.id } });
  t("DB holds encrypted secret + hashed recovery codes only",
    stored!.mfaSecretEnc === enc && !stored!.mfaRecoveryHashes.includes(plain[0]));

  // Wrong code blocked, right code passes, replay blocked
  const nowCode = mfa.totpCode(secret);
  const wrongCode = nowCode === "000000" ? "000001" : "000000";
  t("wrong TOTP blocked", !(await auth.verifyMfaCode(user.id, wrongCode)));
  t("right TOTP accepted", await auth.verifyMfaCode(user.id, nowCode));
  t("same TOTP replay blocked", !(await auth.verifyMfaCode(user.id, nowCode)));

  // Recovery code: works once, then burned
  t("recovery code accepted", await auth.verifyMfaCode(user.id, plain[0]));
  t("recovery code reuse blocked", !(await auth.verifyMfaCode(user.id, plain[0])));
  t("unknown recovery code blocked", !(await auth.verifyMfaCode(user.id, "AAAA-BBBB-CCCC")));

  // Step-up: expiry window + password/TOTP re-entry
  t("stepUpValid future", mfa.stepUpValid(new Date(Date.now() + 60000)));
  t("stepUpValid past = expired", !mfa.stepUpValid(new Date(Date.now() - 1000)));
  t("stepUpValid null = not confirmed", !mfa.stepUpValid(null));
  const session = await db.session.create({
    data: { userId: user.id, tokenHash: auth.hashToken(randomBytes(16).toString("hex")), expiresAt: new Date(Date.now() + 3600000) },
  });
  const actor = { id: user.id, sessionId: session.id, stepUpUntil: null as Date | null };
  const fd = (v?: string) => { const f = new FormData(); if (v !== undefined) f.set("stepUp", v); return f; };
  const blocked = async (f: FormData) => {
    try { await auth.assertStepUp(actor, f, "/admin/settings"); return false; }
    catch (e) { return String((e as { digest?: string }).digest ?? "").startsWith("NEXT_REDIRECT"); }
  };
  t("step-up: no credential blocked", await blocked(fd()));
  t("step-up: wrong password blocked", await blocked(fd("wrong password")));
  await auth.assertStepUp(actor, fd("correct horse battery"), "/admin/settings");
  const after = await db.session.findUnique({ where: { id: session.id } });
  t("step-up: password opens 5-minute window",
    mfa.stepUpValid(after!.stepUpUntil) && after!.stepUpUntil!.getTime() <= Date.now() + mfa.STEP_UP_MINUTES * 60000 + 1000);
  actor.stepUpUntil = after!.stepUpUntil;
  t("step-up: inside window needs no credential", !(await blocked(fd())));
  // Expire the window: blocked again until fresh re-entry (TOTP this time;
  // next period's code is inside the ±1 window and not yet burned)
  actor.stepUpUntil = new Date(Date.now() - 1000);
  t("step-up: expired window blocked", await blocked(fd()));
  const nextCode = mfa.totpCode(secret, Date.now() + 30000);
  await auth.assertStepUp(actor, fd(nextCode), "/admin/settings");
  t("step-up: TOTP re-entry reopens window", true);

  // Wiring: login challenge, refund + team gates actually call the checks
  const actions = readFileSync("src/lib/actions.ts", "utf8");
  const pdf = readFileSync("src/lib/pdf-actions.ts", "utf8");
  const adminActions = readFileSync("src/lib/admin-actions.ts", "utf8");
  t("login: enrolled required-role gets MFA-pending session",
    actions.includes("mfaRequiredForRole") && actions.includes("mfaPending: true"));
  t("refund + mark-paid gated by step-up", pdf.includes('["REFUND", "MARK_PAID"].includes(str(fd, "action"))'));
  t("team role-change + disable gated by step-up",
    (adminActions.match(/await assertStepUp\(admin, fd, "\/admin\/settings"\)/g) ?? []).length >= 2);
  const schema = readFileSync("prisma/schema.prisma", "utf8");
  t("schema carries MFA + step-up columns",
    ["mfaSecretEnc", "mfaRecoveryHashes", "mfaPending", "stepUpUntil"].every((c) => schema.includes(c)));

  // Step-up failures are audited + rate-limited
  const authSrc = readFileSync("src/lib/auth.ts", "utf8");
  t("step-up rate limit + failure audit wired",
    authSrc.includes("stepup:${user.id}") && authSrc.includes('"step-up-failed"') && authSrc.includes('"step-up-locked"'));
  const failures = await db.auditLog.count({ where: { actorId: user.id, action: "step-up-failed" } });
  t("step-up wrong password wrote audit row", failures >= 1);
  // Confirm-enrollment step-up + pending secret shown once
  const mfaActions = readFileSync("src/lib/mfa-actions.ts", "utf8");
  t("confirm enrollment requires step-up",
    /confirmMfaEnrollmentAction[\s\S]{0,600}await assertStepUp\(a!\.user, fd, a!\.back\)/.test(mfaActions));
  const pending = await import("../src/lib/mfa-pending");
  const pendUser = await db.user.create({
    data: { name: "Pend", email: `pend-${Date.now()}@example.invalid`, role: "FINANCE",
      passwordHash: "x", mfaPendingSecretEnc: mfa.encryptSecret(mfa.generateTotpSecret()) },
  });
  const first = await pending.claimPendingSecret(pendUser.id);
  const second = await pending.claimPendingSecret(pendUser.id);
  t("pending secret shown once, then hidden", !!first.secret && second.secret === null && second.hidden);
  await db.user.delete({ where: { id: pendUser.id } });
  // currentUser MFA recheck for promoted/expired-grace required roles
  t("currentUser rechecks MFA requirement", authSrc.includes("mfaRequiredForRole(session.user.role)"));

  await db.session.deleteMany({ where: { userId: user.id } });
  await db.user.delete({ where: { id: user.id } });
  await db.$disconnect();
  rmSync(TEST_DB, { force: true });
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
