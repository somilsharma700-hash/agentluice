"use server";
import { redirect } from "next/navigation";
import { randomBytes } from "crypto";
import { db, audit } from "./db";
import { requireUser, verifyPassword, hashPassword, destroySession } from "./auth";
import { isStaff } from "./rbac";

// Account deletion (client self-serve): personal data is erased and the
// login is destroyed. Orders/invoices stay as anonymised records because
// tax/accounting law requires keeping them — the UI says this plainly
// before the client confirms. Staff accounts can never self-delete here.
export async function deleteMyAccountAction(fd: FormData) {
  const user = await requireUser();
  const back = "/dashboard/security";
  if (isStaff(user.role)) redirect(`${back}?error=${encodeURIComponent("Staff accounts are removed by the Owner from Team & roles, not here.")}`);
  const confirm = String(fd.get("confirm") ?? "").trim();
  const password = String(fd.get("password") ?? "");
  if (confirm !== "DELETE") redirect(`${back}?error=${encodeURIComponent("Type DELETE to confirm account deletion.")}`);
  const me = await db.user.findUnique({ where: { id: user.id }, select: { passwordHash: true, email: true } });
  if (!me || !(await verifyPassword(password, me.passwordHash)))
    redirect(`${back}?error=${encodeURIComponent("Password did not match — account not deleted.")}`);
  const anonEmail = `deleted-${user.id}@deleted.agentluice.in`;
  await db.$transaction(async (tx) => {
    await tx.session.deleteMany({ where: { userId: user.id } });
    await tx.passkey.deleteMany({ where: { userId: user.id } });
    await tx.passwordReset.deleteMany({ where: { userId: user.id } });
    await tx.notification.deleteMany({ where: { userId: user.id } });
    await tx.site.updateMany({ where: { userId: user.id }, data: { publishedContent: "", phone: "", whatsapp: "" } });
    await tx.subscription.updateMany({ where: { userId: user.id, status: "ACTIVE" }, data: { status: "CANCELLED", cancelAtPeriodEnd: false } });
    await tx.user.update({ where: { id: user.id }, data: {
      name: "Deleted account", email: anonEmail, phone: null, disabled: true,
      passwordHash: await hashPassword(randomBytes(32).toString("hex")),
      googleSub: null, mfaSecretEnc: null, mfaPendingSecretEnc: null, mfaEnabledAt: null,
    } });
  });
  await audit(me.email, "account-deleted-self-serve", "personal data erased; anonymised order/invoice records retained", user.id);
  await destroySession();
  redirect("/?notice=" + encodeURIComponent("Your account has been deleted."));
}
