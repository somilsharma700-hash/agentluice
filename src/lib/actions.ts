"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomBytes } from "crypto";
import { promises as dns } from "dns";
import { z } from "zod";
import { db, audit } from "./db";
import {
  createSession, destroySession, hashPassword, verifyPassword,
  currentUser, requireUser, requireAdmin,
} from "./auth";
import {
  addMonths, gstSplit, parseJson, subscriptionState,
  RESERVED_SUBDOMAINS, validSubdomain,
} from "./core";
import { generateSite, type BuilderAnswers } from "./generator";

/* ---------------- auth ---------------- */

const signupSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  phone: z.string().min(10).max(15),
  businessName: z.string().max(120).optional(),
  password: z.string().min(8).max(72),
});

export async function signupAction(formData: FormData) {
  const parsed = signupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect("/signup?error=details");
  const { name, email, phone, businessName, password } = parsed.data;
  const existing = await db.user.findUnique({ where: { email: email.toLowerCase() } });
  if (existing) redirect("/signup?error=exists");
  const user = await db.user.create({
    data: {
      name, email: email.toLowerCase(), phone, businessName: businessName || null,
      passwordHash: await hashPassword(password), role: "CLIENT",
    },
  });
  await audit(email, "signup");
  await createSession(user.id);
  redirect("/dashboard");
}

export async function loginAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").toLowerCase();
  const password = String(formData.get("password") ?? "");
  const user = await db.user.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    redirect("/login?error=1");
  }
  await createSession(user!.id);
  redirect(user!.role === "ADMIN" ? "/admin" : "/dashboard");
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}

/* ---------------- inquiry ---------------- */

export async function inquiryAction(formData: FormData) {
  if (String(formData.get("website") ?? "")) redirect("/contact?done=1"); // honeypot
  const parsed = z.object({
    name: z.string().min(2).max(80),
    phone: z.string().min(10).max(15),
    email: z.string().email().optional().or(z.literal("")),
    business: z.string().max(120).optional(),
    interest: z.string().max(30).default("general"),
    message: z.string().min(3).max(2000),
  }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect("/contact?error=1");
  const d = parsed.data;
  await db.inquiry.create({
    data: { ...d, email: d.email || null, business: d.business || null },
  });
  await audit(d.phone, "inquiry", d.interest);
  redirect("/contact?done=1");
}

/* ---------------- orders / checkout ---------------- */

const TASK_TEMPLATES: Record<string, { title: string; detail: string }[]> = {
  website: [{ title: "Website setup", detail: "Builder se website banakar live karne me madad" }],
  whatsapp: [
    { title: "WhatsApp number setup", detail: "Client ke naam par number verify karna" },
    { title: "Message templates banana", detail: "Offer, reminder aur dhanyavaad templates approval ke liye" },
  ],
  social: [
    { title: "Pehle mahine ke 8 post ka plan", detail: "Post calendar client approval ke liye bhejna" },
    { title: "Profile sudhaar", detail: "Bio, photo aur highlights theek karna" },
  ],
  ads: [
    { title: "Ad account jodna", detail: "Client ke naam wale ad account par partner access" },
    { title: "Pehla campaign banana", detail: "1 platform, budget client seedha Meta/Google ko dega" },
  ],
};

export async function createOrderAction(formData: FormData) {
  const user = await requireUser();
  const planSlug = String(formData.get("plan") ?? "");
  const templateSlug = String(formData.get("template") ?? "");
  const period = String(formData.get("period") ?? "monthly") === "yearly" ? "yearly" : "monthly";

  let order;
  if (templateSlug) {
    const template = await db.template.findUnique({ where: { slug: templateSlug } });
    if (!template || !template.active) redirect("/templates");
    const owned = await db.templatePurchase.findUnique({
      where: { userId_templateId: { userId: user.id, templateId: template!.id } },
    });
    if (owned || !template!.isPaid) redirect("/dashboard/builder");
    order = await db.order.create({
      data: {
        userId: user.id, kind: "TEMPLATE", templateId: template!.id,
        label: `Design: ${template!.name}`,
        planPaise: template!.pricePaise, setupPaise: 0,
        totalPaise: template!.pricePaise,
        idempotencyKey: randomBytes(16).toString("hex"),
      },
    });
  } else {
    const plan = await db.plan.findUnique({ where: { slug: planSlug } });
    if (!plan || !plan.active) redirect("/pricing");
    const planPaise = period === "yearly"
      ? plan!.monthlyPaise * plan!.yearlyMultiplier
      : plan!.monthlyPaise;
    const setupPaise = period === "yearly" ? 0 : plan!.setupFeePaise;
    order = await db.order.create({
      data: {
        userId: user.id,
        kind: plan!.kind === "BUNDLE" ? "BUNDLE" : "PLAN",
        planId: plan!.id, period,
        label: `${plan!.name} (${period === "yearly" ? "saal wala" : "mahina wala"})`,
        includedServices: plan!.includedServices,
        planPaise, setupPaise, totalPaise: planPaise + setupPaise,
        idempotencyKey: randomBytes(16).toString("hex"),
      },
    });
  }
  redirect(`/checkout/${order.id}`);
}

/** Test-mode payment confirm. Idempotent: paying a PAID order again is a no-op.
 *  Live Razorpay webhook will call the same fulfilment path. */
export async function payOrderAction(formData: FormData) {
  const user = await requireUser();
  const orderId = String(formData.get("orderId") ?? "");
  const result = String(formData.get("result") ?? "success");
  const order = await db.order.findFirst({
    where: { id: orderId, userId: user.id },
    include: { plan: true, template: true },
  });
  if (!order) redirect("/dashboard");
  if (order!.status === "PAID") redirect(`/checkout/${order!.id}?done=1`);
  if (result !== "success") {
    await db.order.update({ where: { id: order!.id }, data: { status: "FAILED" } });
    await audit(user.email, "payment.failed", order!.label);
    redirect(`/checkout/${order!.id}?failed=1`);
  }

  const now = new Date();
  await db.$transaction(async (tx) => {
    const fresh = await tx.order.findUnique({ where: { id: order!.id } });
    if (!fresh || fresh.status === "PAID") return;
    await tx.order.update({
      where: { id: order!.id },
      data: { status: "PAID", paidAt: now, paymentRef: `test_${randomBytes(6).toString("hex")}` },
    });
    // Invoice only after PAID, number allocated here (no GST gaps)
    const count = await tx.invoice.count();
    const split = gstSplit(order!.totalPaise);
    await tx.invoice.create({
      data: {
        number: `LA-${now.getFullYear()}-${String(count + 1).padStart(4, "0")}`,
        userId: user.id, orderId: order!.id, label: order!.label,
        includedServices: order!.includedServices,
        ...split, totalPaise: order!.totalPaise,
      },
    });
    if (order!.kind === "TEMPLATE" && order!.templateId) {
      await tx.templatePurchase.upsert({
        where: { userId_templateId: { userId: user.id, templateId: order!.templateId } },
        create: { userId: user.id, templateId: order!.templateId, orderId: order!.id },
        update: {},
      });
    } else {
      const services = parseJson<string[]>(order!.includedServices, []);
      const months = order!.period === "yearly" ? 12 : 1;
      for (const service of services) {
        const existing = await tx.subscription.findUnique({
          where: { userId_service: { userId: user.id, service } },
        });
        const base = existing && existing.currentPeriodEnd > now
          ? existing.currentPeriodEnd : now;
        await tx.subscription.upsert({
          where: { userId_service: { userId: user.id, service } },
          create: {
            userId: user.id, service,
            sourceLabel: order!.plan?.name ?? order!.label,
            sourceOrderId: order!.id, status: "ACTIVE",
            currentPeriodEnd: addMonths(base, months),
          },
          update: {
            sourceLabel: order!.plan?.name ?? order!.label,
            sourceOrderId: order!.id, status: "ACTIVE",
            cancelAtPeriodEnd: false,
            currentPeriodEnd: addMonths(base, months),
          },
        });
        for (const t of TASK_TEMPLATES[service] ?? []) {
          await tx.deliveryTask.create({
            data: { userId: user.id, service, title: t.title, detail: t.detail },
          });
        }
      }
    }
  });
  await audit(user.email, "payment.paid", order!.label);
  redirect(`/checkout/${order!.id}?done=1`);
}

export async function cancelSubscriptionAction(formData: FormData) {
  const user = await requireUser();
  const service = String(formData.get("service") ?? "");
  const bundle = String(formData.get("bundle") ?? "");
  if (bundle) {
    // Bundle-level cancel: all services that came from that bundle order
    await db.subscription.updateMany({
      where: { userId: user.id, sourceLabel: bundle },
      data: { cancelAtPeriodEnd: true },
    });
    await audit(user.email, "subscription.cancel.bundle", bundle);
  } else {
    await db.subscription.updateMany({
      where: { userId: user.id, service },
      data: { cancelAtPeriodEnd: true },
    });
    await audit(user.email, "subscription.cancel", service);
  }
  revalidatePath("/dashboard");
  redirect("/dashboard?cancelled=1");
}

export async function geoInterestAction() {
  const user = await currentUser();
  await db.inquiry.create({
    data: {
      name: user?.name ?? "Website visitor",
      phone: user?.phone ?? "-",
      email: user?.email ?? null,
      business: user?.businessName ?? null,
      interest: "geo",
      message: "GEO/AI service me interest hai, jab chalu ho to batana.",
    },
  });
  redirect("/dashboard?geo=1");
}

/* ---------------- builder ---------------- */

async function requireWebsite(userId: string) {
  const sub = await db.subscription.findUnique({
    where: { userId_service: { userId, service: "website" } },
  });
  const state = subscriptionState(sub);
  if (state !== "active" && state !== "grace") redirect("/pricing?need=website");
  return sub;
}

export async function startBuilderAction(formData: FormData) {
  const user = await requireUser();
  await requireWebsite(user.id);
  const templateSlug = String(formData.get("template") ?? "");
  const template = await db.template.findUnique({ where: { slug: templateSlug } });
  if (!template) redirect("/templates");
  if (template!.isPaid) {
    const owned = await db.templatePurchase.findUnique({
      where: { userId_templateId: { userId: user.id, templateId: template!.id } },
    });
    if (!owned) redirect(`/templates/${template!.slug}?locked=1`);
  }
  const project = await db.builderProject.create({
    data: {
      userId: user.id, templateId: template!.id,
      name: user.businessName ?? "Meri dukaan",
      answers: JSON.stringify({ businessType: template!.businessType }),
    },
  });
  redirect(`/dashboard/builder/${project.id}`);
}

export async function generateSiteAction(formData: FormData) {
  const user = await requireUser();
  await requireWebsite(user.id);
  const projectId = String(formData.get("projectId") ?? "");
  const project = await db.builderProject.findFirst({
    where: { id: projectId, userId: user.id }, include: { template: true },
  });
  if (!project) redirect("/dashboard/builder");
  const parsed = z.object({
    businessName: z.string().min(2).max(80),
    businessType: z.string().min(2).max(40),
    area: z.string().min(2).max(80),
    whatsapp: z.string().min(10).max(15),
    language: z.string().min(2).max(30),
    headline: z.string().max(140).optional(),
    about: z.string().max(600).optional(),
    timing: z.string().max(120).optional(),
  }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect(`/dashboard/builder/${projectId}?error=1`);
  const services = formData.getAll("services").map(String).filter(Boolean).slice(0, 12);
  const answers: BuilderAnswers = { ...parsed.data, services };
  const content = generateSite(answers, project!.template);
  await db.builderProject.update({
    where: { id: projectId },
    data: {
      name: answers.businessName,
      answers: JSON.stringify(answers),
      content: JSON.stringify(content),
      version: { increment: 1 },
    },
  });
  await audit(user.email, "builder.generate", answers.businessName);
  redirect(`/dashboard/builder/${projectId}?generated=1`);
}

export async function refineSiteAction(formData: FormData) {
  const user = await requireUser();
  const projectId = String(formData.get("projectId") ?? "");
  const project = await db.builderProject.findFirst({
    where: { id: projectId, userId: user.id },
  });
  if (!project) redirect("/dashboard/builder");
  const content = parseJson<Record<string, unknown>>(project!.content, {});
  content.headline = String(formData.get("headline") ?? content.headline ?? "");
  content.about = String(formData.get("about") ?? content.about ?? "");
  content.timing = String(formData.get("timing") ?? content.timing ?? "");
  content.whatsapp = String(formData.get("whatsapp") ?? content.whatsapp ?? "");
  await db.builderProject.update({
    where: { id: projectId },
    data: { content: JSON.stringify(content), version: { increment: 1 } },
  });
  redirect(`/dashboard/builder/${projectId}?refined=1`);
}

export async function publishSiteAction(formData: FormData) {
  const user = await requireUser();
  await requireWebsite(user.id);
  const projectId = String(formData.get("projectId") ?? "");
  const subdomain = String(formData.get("subdomain") ?? "").toLowerCase().trim();
  const project = await db.builderProject.findFirst({
    where: { id: projectId, userId: user.id },
  });
  if (!project) redirect("/dashboard/builder");
  if (!validSubdomain(subdomain) || RESERVED_SUBDOMAINS.has(subdomain)) {
    redirect(`/dashboard/builder/${projectId}?error=subdomain`);
  }
  const taken = await db.builderProject.findFirst({
    where: { subdomain, NOT: { id: projectId } },
  });
  const takenDomain = await db.domain.findUnique({ where: { hostname: subdomain } });
  if (taken || (takenDomain && takenDomain.userId !== user.id)) {
    redirect(`/dashboard/builder/${projectId}?error=taken`);
  }
  const updated = await db.builderProject.update({
    where: { id: projectId },
    data: { subdomain, status: "PUBLISHED", publishedAt: new Date() },
  });
  await db.projectVersion.create({
    data: { projectId, version: updated.version, content: updated.content },
  });
  await db.domain.upsert({
    where: { hostname: subdomain },
    create: { userId: user.id, hostname: subdomain, type: "SUBDOMAIN", status: "ACTIVE" },
    update: { status: "ACTIVE" },
  });
  await audit(user.email, "builder.publish", subdomain);
  redirect(`/dashboard/builder/${projectId}?published=1`);
}

/* ---------------- domains ---------------- */

export async function buyDomainAction(formData: FormData) {
  const user = await requireUser();
  const hostname = String(formData.get("hostname") ?? "").toLowerCase().trim();
  if (!/^[a-z0-9-]+(\.[a-z]{2,})+$/.test(hostname)) redirect("/dashboard/domains?error=1");
  const existing = await db.domain.findUnique({ where: { hostname } });
  if (existing) redirect("/dashboard/domains?error=taken");
  await db.domain.create({
    data: {
      userId: user.id, hostname, type: "PURCHASE", status: "PENDING",
      note: "Test mode: registrar account judne par team ye domain client ke naam par register karegi.",
    },
  });
  await audit(user.email, "domain.buy.request", hostname);
  redirect("/dashboard/domains?requested=1");
}

export async function connectDomainAction(formData: FormData) {
  const user = await requireUser();
  const hostname = String(formData.get("hostname") ?? "").toLowerCase().trim();
  if (!/^[a-z0-9-]+(\.[a-z]{2,})+$/.test(hostname)) redirect("/dashboard/domains?error=1");
  const existing = await db.domain.findUnique({ where: { hostname } });
  if (existing && existing.userId !== user.id) redirect("/dashboard/domains?error=taken");
  const token = `louis-agent-verify=${randomBytes(8).toString("hex")}`;
  await db.domain.upsert({
    where: { hostname },
    create: { userId: user.id, hostname, type: "OWN", status: "PENDING", verificationToken: token },
    update: { verificationToken: token, status: "PENDING" },
  });
  redirect("/dashboard/domains?connected=1");
}

export async function verifyDomainAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");
  const domain = await db.domain.findFirst({ where: { id, userId: user.id } });
  if (!domain || !domain.verificationToken) redirect("/dashboard/domains");
  let ok = false;
  for (const host of [`_louis-agent.${domain!.hostname}`, domain!.hostname]) {
    try {
      const records = await dns.resolveTxt(host);
      if (records.flat().join("").includes(domain!.verificationToken!)) ok = true;
    } catch {}
  }
  await db.domain.update({
    where: { id },
    data: { status: ok ? "VERIFIED" : "FAILED" },
  });
  await audit(user.email, ok ? "domain.verified" : "domain.verify.failed", domain!.hostname);
  redirect(`/dashboard/domains?verify=${ok ? "ok" : "fail"}`);
}

/* ---------------- settings ---------------- */

export async function settingsAction(formData: FormData) {
  const user = await requireUser();
  await db.user.update({
    where: { id: user.id },
    data: {
      name: String(formData.get("name") ?? user.name).slice(0, 80),
      phone: String(formData.get("phone") ?? user.phone ?? "").slice(0, 15),
      businessName: String(formData.get("businessName") ?? "").slice(0, 120) || null,
    },
  });
  redirect("/dashboard/settings?saved=1");
}

/* ---------------- admin ---------------- */

export async function adminInquiryStatusAction(formData: FormData) {
  const admin = await requireAdmin();
  await db.inquiry.update({
    where: { id: String(formData.get("id")) },
    data: { status: String(formData.get("status")) },
  });
  await audit(admin.email, "admin.inquiry.status");
  revalidatePath("/admin/inquiries");
}

export async function adminTaskStatusAction(formData: FormData) {
  const admin = await requireAdmin();
  await db.deliveryTask.update({
    where: { id: String(formData.get("id")) },
    data: { status: String(formData.get("status")) },
  });
  await audit(admin.email, "admin.task.status");
  revalidatePath("/admin/tasks");
}

export async function adminDomainStatusAction(formData: FormData) {
  const admin = await requireAdmin();
  await db.domain.update({
    where: { id: String(formData.get("id")) },
    data: { status: String(formData.get("status")) },
  });
  await audit(admin.email, "admin.domain.status");
  revalidatePath("/admin/domains");
}

export async function adminPlanPriceAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id"));
  const rupees = Number(formData.get("monthlyRupees"));
  if (rupees > 0) {
    await db.plan.update({ where: { id }, data: { monthlyPaise: Math.round(rupees * 100) } });
    await audit(admin.email, "admin.plan.price", `${id} -> ₹${rupees}`);
  }
  revalidatePath("/admin/plans");
  revalidatePath("/pricing");
}

export async function adminTemplatePriceAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id"));
  const rupees = Number(formData.get("priceRupees"));
  if (rupees >= 0) {
    await db.template.update({
      where: { id },
      data: { pricePaise: Math.round(rupees * 100), isPaid: rupees > 0 },
    });
    await audit(admin.email, "admin.template.price", `${id} -> ₹${rupees}`);
  }
  revalidatePath("/admin/templates");
  revalidatePath("/templates");
}
