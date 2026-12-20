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
//
// Erasure must be complete, not cosmetic (audit 2026-12-20): the previous
// version left the person's name/email on invoices, full site content and
// version snapshots, media bytes, support conversations, CRM leads, job
// payloads and audit rows. Everything personal is now deleted or
// anonymised in one transaction; only amounts/statuses needed for tax
// records survive, with buyer identity scrubbed.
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
    const workspaceIds = (await tx.workspace.findMany({ where: { ownerId: user.id }, select: { id: true } })).map((w) => w.id);
    const orderIds = (await tx.order.findMany({ where: { userId: user.id }, select: { id: true } })).map((o) => o.id);
    // Credentials and sessions first: the login dies even if a later
    // best-effort scrub were to fail (transaction keeps it atomic anyway).
    await tx.session.deleteMany({ where: { userId: user.id } });
    await tx.passkey.deleteMany({ where: { userId: user.id } });
    await tx.passwordReset.deleteMany({ where: { userId: user.id } });
    await tx.emailVerification.deleteMany({ where: { userId: user.id } });
    await tx.authChallenge.deleteMany({ where: { userId: user.id } });
    await tx.authAttempt.deleteMany({ where: { email: me.email } });
    await tx.notification.deleteMany({ where: { userId: user.id } });
    await tx.feedback.deleteMany({ where: { userId: user.id } });
    await tx.aiCallLog.deleteMany({ where: { userId: user.id } });
    // Conversations and CRM: support replies cascade with their ticket.
    await tx.supportTicket.deleteMany({ where: { userId: user.id } });
    await tx.lead.deleteMany({ where: { OR: [{ userId: user.id }, { email: me.email }] } });
    // Websites: media bytes, version snapshots and domains go entirely;
    // a deleted client's site must not stay published or restorable.
    await tx.mediaAsset.deleteMany({ where: { userId: user.id } });
    await tx.domain.deleteMany({ where: { userId: user.id } });
    await tx.site.deleteMany({ where: { userId: user.id } }); // versions cascade
    // Legacy workspace content (messages/facts/briefs cascade).
    if (workspaceIds.length) {
      await tx.adminAccessGrant.deleteMany({ where: { workspaceId: { in: workspaceIds } } });
      await tx.workspace.deleteMany({ where: { ownerId: user.id } });
    }
    // Delivery records: keep service/status counts, scrub free text.
    await tx.serviceDeliverable.updateMany({
      where: { userId: user.id },
      data: { title: "Deleted account deliverable", note: "", clientNote: "", previewUrl: "" },
    });
    await tx.serviceTask.updateMany({ where: { userId: user.id }, data: { note: "" } });
    // Tax records survive anonymised: amounts/statuses stay, identity goes.
    if (orderIds.length)
      await tx.invoice.updateMany({
        where: { orderId: { in: orderIds } },
        data: { buyerName: "Deleted account", buyerEmail: anonEmail, buyerGstin: "", placeOfSupply: "" },
      });
    await tx.subscription.updateMany({
      where: { userId: user.id, status: { in: ["ACTIVE", "PENDING_PAYMENT"] } },
      data: { status: "CANCELLED", cancelAtPeriodEnd: false },
    });
    // Queued/sent job payloads and metrics/audit rows can embed the email.
    await tx.job.deleteMany({ where: { payload: { contains: me.email } } });
    await tx.event.updateMany({ where: { userId: user.id }, data: { detail: "" } });
    await tx.auditLog.updateMany({ where: { actor: me.email }, data: { actor: anonEmail, detail: "" } });
    await tx.user.update({ where: { id: user.id }, data: {
      name: "Deleted account", email: anonEmail, phone: null, disabled: true,
      passwordHash: await hashPassword(randomBytes(32).toString("hex")),
      googleSub: null, emailVerifiedAt: null, mustChangePassword: false,
      mfaSecretEnc: null, mfaPendingSecretEnc: null, mfaPendingShownAt: null,
      mfaEnabledAt: null, mfaGraceUntil: null, mfaRecoveryHashes: "[]",
      mfaLastCounter: -1, mfaRecoveryDrillAt: null,
    } });
  });
  // Audit under the anonymised identity — logging the real email here
  // would re-create the personal data the transaction just erased.
  await audit(anonEmail, "account-deleted-self-serve", "personal data erased; anonymised order/invoice records retained", user.id);
  await destroySession();
  redirect("/?notice=" + encodeURIComponent("Your account has been deleted."));
}
