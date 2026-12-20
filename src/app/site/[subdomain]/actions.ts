"use server";
/* Visitor enquiry from a published customer site -> admin CRM lead,
   linked to the site owner. Same anti-spam shape as /contact enquiry:
   honeypot, consent, idempotency, per-phone + per-IP hourly caps. */
import { redirect } from "next/navigation";
import { db, safeJson, audit, emitEvent } from "@/lib/db";
import { clientIp } from "@/lib/auth";
import { isActive } from "@/lib/status";
import { indianMobile, INDIAN_MOBILE_ERROR } from "@/lib/phone";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

export async function siteEnquiryAction(fd: FormData) {
  const subdomain = str(fd, "subdomain").toLowerCase().slice(0, 80);
  const back = (q: string) => redirect(`/site/${encodeURIComponent(subdomain)}${q}#enquiry`);
  if (!subdomain) redirect("/");
  if (str(fd, "website")) back("?enquiry=sent"); // honeypot: silently drop bots
  const site = await db.site.findFirst({
    where: { subdomain, status: "PUBLISHED" },
    include: { user: { select: { id: true, disabled: true } } },
  });
  if (!site || site.user.disabled) back("?enquiry=error&msg=" + encodeURIComponent("This website is not accepting enquiries right now."));
  const sub = await db.subscription.findFirst({
    where: { userId: site!.user.id, plan: { slug: "website" } },
  });
  if (!isActive(sub)) back("?enquiry=error&msg=" + encodeURIComponent("This website is not accepting enquiries right now."));
  const basics = safeJson<Record<string, string>>(site!.publishedBasics || "{}", {});
  const business = (basics.name || site!.name).slice(0, 120);

  const name = str(fd, "name").slice(0, 80);
  const phoneRaw = str(fd, "phone").slice(0, 20);
  const phone = indianMobile(phoneRaw) ?? "";
  const emailRaw = str(fd, "email").toLowerCase().slice(0, 160);
  const service = str(fd, "service").slice(0, 120);
  const message = str(fd, "message").slice(0, 1000);
  if (fd.get("consent") !== "on")
    back("?enquiry=error&msg=" + encodeURIComponent("Please tick the box so the business may contact you."));
  if (name.length < 2)
    back("?enquiry=error&msg=" + encodeURIComponent("Please enter your name."));
  if (!phone)
    back("?enquiry=error&msg=" + encodeURIComponent(INDIAN_MOBILE_ERROR));
  if (emailRaw && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(emailRaw))
    back("?enquiry=error&msg=" + encodeURIComponent("That email does not look valid — fix it or leave it blank."));
  // Lead.email is required by schema; visitors often have no email.
  // Store a clearly internal placeholder (never mailed) and say so in
  // notes, instead of forcing a fake-looking address from the visitor.
  const digits = phone.replace(/[^0-9]/g, "");
  const email = emailRaw || `no-email-${digits}@enquiry.agentluice.local`;

  const key = str(fd, "idem").slice(0, 80) || null;
  if (key && (await db.lead.findFirst({ where: { idemKey: key, email } }))) back("?enquiry=sent");
  const since = new Date(Date.now() - 3600000);
  const ip = await clientIp();
  const [byPhone, recentIp] = await Promise.all([
    db.lead.count({ where: { phone, createdAt: { gte: since } } }),
    db.event.count({ where: { type: "site-enquiry-ip", detail: ip, createdAt: { gte: since } } }),
  ]);
  if (byPhone >= 5 || (ip && recentIp >= 20))
    back("?enquiry=error&msg=" + encodeURIComponent("Too many enquiries in the last hour. Please wait a little, or call the business."));

  const lead = await db.lead.create({
    data: {
      name, email, phone, userId: site!.user.id, idemKey: key,
      business, interest: "Website enquiry", source: "Published website",
      message: [service ? `Interested in: ${service}` : "", message].filter(Boolean).join("\n") || "Enquiry from the published website.",
      notes: emailRaw ? `From published site /site/${subdomain}` : `From published site /site/${subdomain} — no email shared, contact by phone/WhatsApp.`,
    },
  }).catch(async () => key ? db.lead.findFirst({ where: { idemKey: key, email } }) : null);
  if (!lead) back("?enquiry=error&msg=" + encodeURIComponent("We could not save your enquiry. Please try again or call the business."));
  await audit("site-enquiry", "lead-create", lead!.id);
  await emitEvent("site-enquiry", site!.user.id, subdomain);
  if (ip) await emitEvent("site-enquiry-ip", undefined, ip);
  back("?enquiry=sent");
}
