// Owner/Admin MFA break-glass recovery (doc59 lockout risk).
//
// The web UI deliberately cannot reset an Owner/Admin MFA (a hijacked
// staff session must never be able to). This script is the recovery path:
// it requires shell + DATABASE_URL access to the production database,
// which only the hosting-account owner has — that access is the proof.
//
// Usage (from the repo, with production DATABASE_URL in the environment):
//   CONFIRM_MFA_RESET=owner@example.com npx tsx scripts/mfa-owner-recovery.ts --email owner@example.com
//
// Effect: MFA secret + recovery codes cleared, ALL sessions revoked,
// audit row written. Next sign-in (password) forces fresh MFA enrollment.
// It never prints secrets or codes. Drill this on a staging copy first;
// day-to-day proof that recovery codes work is the in-app drill in
// Admin -> Settings -> Your account security.
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaPg } from "@prisma/adapter-pg";

async function main() {
  const email = (process.argv[process.argv.indexOf("--email") + 1] ?? "").toLowerCase().trim();
  if (!email || !email.includes("@")) {
    console.error("Usage: CONFIRM_MFA_RESET=<email> npx tsx scripts/mfa-owner-recovery.ts --email <email>");
    process.exit(2);
  }
  if (process.env.CONFIRM_MFA_RESET !== email) {
    console.error(`Refusing: set CONFIRM_MFA_RESET=${email} exactly to confirm this reset. Nothing changed.`);
    process.exit(2);
  }
  const url = process.env.DATABASE_URL ?? "file:./dev.db";
  const adapter = /^postgres(ql)?:\/\//.test(url)
    ? new PrismaPg({ connectionString: url })
    : new PrismaBetterSqlite3({ url });
  const db = new PrismaClient({ adapter });
  const user = await db.user.findUnique({
    where: { email }, select: { id: true, role: true, mfaEnabledAt: true },
  });
  if (!user) { console.error(`No account for ${email}. Nothing changed.`); process.exit(1); }
  if (!["OWNER", "ADMIN"].includes(user.role)) {
    console.error(`${email} is ${user.role}, not Owner/Admin. Use Admin -> Settings -> Reset 2FA instead. Nothing changed.`);
    process.exit(1);
  }
  await db.$transaction([
    db.user.update({
      where: { id: user.id },
      data: {
        mfaSecretEnc: null, mfaPendingSecretEnc: null, mfaPendingShownAt: null,
        mfaEnabledAt: null, mfaRecoveryHashes: "[]", mfaLastCounter: -1,
        mfaGraceUntil: null, mfaRecoveryDrillAt: null,
      },
    }),
    db.session.deleteMany({ where: { userId: user.id } }),
    db.auditLog.create({
      data: { actor: "cli-break-glass", action: "mfa-reset-owner-cli", detail: email, actorId: user.id },
    }),
  ]);
  console.log(`MFA reset for ${email} (${user.role}). All sessions revoked.`);
  console.log("Next: sign in with the password, enroll a new authenticator immediately, save the new recovery codes, then run the recovery drill in Admin -> Settings.");
  await db.$disconnect();
}
main().catch((e) => { console.error("Failed, nothing should be assumed changed:", e); process.exit(1); });
