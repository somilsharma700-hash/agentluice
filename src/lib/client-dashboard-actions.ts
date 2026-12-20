"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db, audit, emitEvent } from "./db";
import { requireUser } from "./auth";
import { isActive } from "./status";
import { queueTeamEmail } from "./jobs";
import { SERVICE_INPUT, serviceInputSubject } from "./service-input-config";

// Client-dashboard actions (Settings profile + service-details forms).
// Kept out of pdf-actions.ts so dashboard work does not collide with
// admin/builder lanes editing that shared file.

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const err = (p: string, m: string) =>
  `${p}${p.includes("?") ? "&" : "?"}error=${encodeURIComponent(m)}`;
const note = (p: string, m: string) =>
  `${p}${p.includes("?") ? "&" : "?"}notice=${encodeURIComponent(m)}`;

/* ---------- Settings → Profile (name + phone; email is the login id) ----------
   Same validation as the legacy updateProfileAction, but returns to the
   Settings Profile tab instead of the old security page. Only fields the
   backend really stores are editable — no fake save. */
export async function updateClientProfileAction(fd: FormData) {
  const user = await requireUser();
  const back = "/dashboard/settings?tab=profile";
  const name = str(fd, "name").slice(0, 80);
  const phoneInput = str(fd, "phone").replace(/[\s()-]/g, "");
  // Masked placeholder (contains X) is never a real number: keep existing.
  const phoneRaw = /x/i.test(phoneInput)
    ? (await db.user.findUnique({ where: { id: user.id }, select: { phone: true } }))?.phone ?? ""
    : phoneInput;
  if (name.length < 2) redirect(err(back, "Please enter your name (at least 2 characters)."));
  if (phoneRaw && !/^\+?\d{10,15}$/.test(phoneRaw))
    redirect(err(back, "That phone number does not look right. Use 10–15 digits, with country code if outside India."));
  await db.user.update({ where: { id: user.id }, data: { name, phone: phoneRaw || null } });
  await audit(user.email, "profile-updated", name, user.id);
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/settings");
  redirect(note(back, "Profile saved."));
}

/* ---------- Service page → "Share your details" ----------
   Reuses the existing support mechanism: the submission becomes a
   SupportTicket the team sees in their inbox (with replies + email
   queue), and it shows on the service page timeline. No new schema.
   Only a client with that service Active may submit. */
export async function submitServiceDetailsAction(fd: FormData) {
  const user = await requireUser();
  const slug = str(fd, "service");
  const config = SERVICE_INPUT[slug];
  const back = `/dashboard/service/${slug}`;
  if (!config) redirect(err("/dashboard", "That service does not take details here."));
  const plan = await db.plan.findUnique({ where: { slug }, select: { id: true, name: true } });
  const sub = plan
    ? await db.subscription.findUnique({
        where: { userId_planId: { userId: user.id, planId: plan.id } },
      })
    : null;
  if (!plan || !isActive(sub))
    redirect(err(back, `${config.label} is not Active on your account, so details cannot be sent yet.`));

  // Validate against the same config that rendered the form.
  const lines: string[] = [];
  for (const field of config.fields) {
    const value = str(fd, field.name).slice(0, field.maxLength);
    if (field.required && !value)
      redirect(err(back, `Please fill in “${field.label}” — our team needs it to set up ${config.label}.`));
    if (!value) continue;
    if (field.type === "tel" && !/^\+?\d{10,15}$/.test(value.replace(/[\s()-]/g, "")))
      redirect(err(back, `“${field.label}” does not look like a valid phone number. Use 10–15 digits.`));
    if (field.type === "url" && !/^https?:\/\/[^\s]+$/i.test(value))
      redirect(err(back, `“${field.label}” must be a link starting with https://`));
    if (field.type === "number") {
      const n = Number(value.replace(/[,\s₹]/g, ""));
      if (!Number.isFinite(n) || n < 100 || n > 1000000)
        redirect(err(back, `“${field.label}” must be between ₹100 and ₹10,00,000.`));
      lines.push(`${field.label}: ₹${n.toLocaleString("en-IN")}`);
      continue;
    }
    if (field.type === "select" && field.options && !field.options.includes(value))
      redirect(err(back, `Please choose a valid “${field.label}”.`));
    lines.push(`${field.label}: ${value}`);
  }
  const extra = str(fd, "note").slice(0, 1000);
  if (extra) lines.push(`Anything else: ${extra}`);
  if (!lines.length) redirect(err(back, "Add at least one detail before sending."));

  const idemRaw = str(fd, "idem");
  const idemKey = /^[A-Za-z0-9-]{8,80}$/.test(idemRaw) ? idemRaw : null;
  if (idemKey && (await db.supportTicket.findFirst({ where: { idemKey, userId: user.id } })))
    redirect(note(back, "Your details are already with our team."));
  const recent = await db.supportTicket.count({
    where: { userId: user.id, createdAt: { gte: new Date(Date.now() - 3600000) } },
  });
  if (recent >= 10)
    redirect(err(back, "You have sent several messages in the last hour. Please wait a little."));

  const subject = serviceInputSubject(slug);
  const body = lines.join("\n");
  const ticket = await db.supportTicket
    .create({ data: { userId: user.id, subject, body, idemKey } })
    .catch(async () =>
      idemKey ? db.supportTicket.findFirst({ where: { idemKey, userId: user.id } }) : null
    );
  if (!ticket) redirect(err(back, "We could not save your details. Please try again."));

  // The client has answered — a task parked on "Waiting for you" is
  // truthfully back in progress. Other statuses are the team's to move.
  await db.serviceTask.updateMany({
    where: { userId: user.id, service: slug, status: "WAITING_CLIENT" },
    data: { status: "IN_PROGRESS" },
  }).catch(() => {});
  await audit(user.email, "service-details-submitted", `${slug}:${ticket!.id}`, user.id);
  await emitEvent("service-details", user.id, slug);
  await queueTeamEmail(
    `${subject} — ${user.name}`,
    `${user.name} (${user.email}) sent ${config.label} details:\n${body.slice(0, 800)}`
  );
  revalidatePath(back);
  redirect(note(back, "Details sent to our team. Their reply will appear in the timeline below and in Support."));
}
