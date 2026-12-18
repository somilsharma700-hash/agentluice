"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomBytes } from "crypto";
import { promises as dns } from "dns";
import { db, audit, emitEvent, safeJson } from "./db";
import { requireUser, requireAdmin, clientIp } from "./auth";
import { isActive } from "./status";
import { activateOrder } from "./orders";
import {
  appUrl, notifyTeam, aiDraftCopy, razorpayVerifyPayment, registrarRegister, razorpayConfigured,
} from "./integrations";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const err = (p: string, m: string) => `${p}?error=${encodeURIComponent(m)}`;
const note = (p: string, m: string) => `${p}${p.includes("?") ? "&" : "?"}notice=${encodeURIComponent(m)}`;
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
const RESERVED = new Set(["admin", "www", "api", "app", "support", "louis", "louisagent", "mail", "login", "signup", "dashboard", "plans", "templates", "checkout", "site", "geo", "builder", "contact", "faq", "terms", "privacy", "trust", "ads", "whatsapp", "social-media", "how-it-works"]);
const idem = (fd: FormData) => {
  const v = str(fd, "idem");
  return /^[A-Za-z0-9-]{8,80}$/.test(v) ? v : null;
};
const HOST_RE = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/;
const cleanHost = (raw: string) =>
  raw.toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/\.$/, "");

/* ---------- Orders: transactional, idempotent, pending until paid ---------- */

type Tx = Parameters<Parameters<typeof db.$transaction>[0]>[0];

async function nextInvoiceNumber(tx: Tx) {
  const c = await tx.counter.upsert({
    where: { id: "invoice" }, update: { value: { increment: 1 } },
    create: { id: "invoice", value: 1 },
  });
  return `LA-${new Date().getFullYear()}-${String(c.value).padStart(4, "0")}`;
}

async function makeOrder(
  tx: Tx, userId: string, kind: string, itemSlug: string, itemName: string,
  billing: string, amountPaise: number, idemKey: string | null
) {
  const order = await tx.order.create({
    data: { userId, kind, itemSlug, itemName, billing, amountPaise, status: "PENDING_PAYMENT", testMode: false, idemKey },
  });
  await tx.invoice.create({
    data: { orderId: order.id, number: await nextInvoiceNumber(tx), amountPaise, status: "ISSUED" },
  });
  return order;
}

/* ---------- Inquiry ---------- */

export async function inquiryAction(fd: FormData) {
  if (str(fd, "website")) redirect("/contact?sent=1"); // honeypot: silently drop bots
  const name = str(fd, "name").slice(0, 80), email = str(fd, "email").toLowerCase().slice(0, 160);
  if (fd.get("consent") !== "on")
    redirect(err("/contact", "Please tick the consent box so we may contact you about this inquiry."));
  if (name.length < 2 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
    redirect(err("/contact", "Please enter your name and a valid email."));
  const key = idem(fd);
  if (key && (await db.lead.findUnique({ where: { idemKey: key } }))) redirect("/contact?sent=1");
  const since = new Date(Date.now() - 3600000);
  const ip = await clientIp();
  const [byEmail, recent] = await Promise.all([
    db.lead.count({ where: { email, createdAt: { gte: since } } }),
    db.event.count({ where: { type: "inquiry-ip", detail: ip, createdAt: { gte: since } } }),
  ]);
  if (byEmail >= 5 || (ip && recent >= 20))
    redirect(err("/contact", "Too many inquiries in the last hour. Please wait a little."));
  const interest = ["Website", "WhatsApp", "Social Media", "Ads", "GEO / AI", "General"].includes(str(fd, "interest"))
    ? str(fd, "interest") : "General";
  // Link to the account if this email already has one.
  const account = await db.user.findUnique({ where: { email }, select: { id: true } });
  const lead = await db.lead.create({
    data: {
      name, email, userId: account?.id, idemKey: key,
      phone: str(fd, "phone").slice(0, 20), business: str(fd, "business").slice(0, 120),
      interest, message: str(fd, "message").slice(0, 1000),
    },
  }).catch(async () => key ? db.lead.findUnique({ where: { idemKey: key } }) : null);
  if (!lead) redirect(err("/contact", "We could not save your inquiry. Please try again."));
  await audit("inquiry", "lead-create", lead!.id, account?.id);
  await emitEvent("inquiry", account?.id, interest);
  if (ip) await emitEvent("inquiry-ip", undefined, ip);
  await notifyTeam(`New inquiry: ${interest}`, `${name} (${email}) — ${str(fd, "business")}\n${str(fd, "message").slice(0, 500)}`);
  redirect("/contact?sent=1");
}

/* ---------- Checkout (plan / template) ---------- */

export async function checkoutPlanAction(fd: FormData) {
  const user = await requireUser();
  const plan = await db.plan.findUnique({ where: { slug: str(fd, "plan") } });
  if (!plan || !plan.active) redirect(err("/plans", "That plan is not available."));
  const billing = str(fd, "billing") === "YEARLY" ? "YEARLY" : "MONTHLY";
  const amount = billing === "YEARLY" ? plan!.yearlyPaise : plan!.monthlyPaise;
  const key = idem(fd);
  if (key && (await db.order.findUnique({ where: { idemKey: key } })))
    redirect(note("/dashboard/orders", "Your order is already received."));
  const pending = await db.order.findFirst({
    where: { userId: user.id, kind: "PLAN", itemSlug: plan!.slug, status: "PENDING_PAYMENT" },
  });
  if (pending)
    redirect(note("/dashboard/orders", `You already have a ${plan!.name} order awaiting payment.`));
  const existing = await db.subscription.findUnique({
    where: { userId_planId: { userId: user.id, planId: plan!.id } },
  });
  const renewing = isActive(existing);
  const order = await db.$transaction(async (tx) => {
    const o = await makeOrder(tx, user.id, "PLAN", plan!.slug, `${plan!.name} plan`, billing, amount, key);
    if (!existing)
      await tx.subscription.create({
        data: { userId: user.id, planId: plan!.id, orderId: o.id, billing, status: "PENDING_PAYMENT", currentPeriodEnd: new Date() },
      });
    else if (!renewing)
      await tx.subscription.update({
        where: { id: existing.id },
        data: { status: "PENDING_PAYMENT", billing, orderId: o.id, cancelAtPeriodEnd: false },
      });
    return o;
  }).catch(async () => (key ? db.order.findUnique({ where: { idemKey: key } }) : null));
  if (!order) redirect(err("/plans", "We could not place the order. Please try again."));
  await audit(user.email, "order-plan", order!.id, user.id);
  await emitEvent("order", user.id, `PLAN:${plan!.slug}`);
  if (razorpayConfigured()) {
    await notifyTeam(`New order: ${plan!.name} ${billing.toLowerCase()}`, `${user.name} (${user.email}) started a ${plan!.name} checkout.`);
    redirect(`/checkout/pay?order=${order!.id}`);
  }
  // Payment gateway not connected yet: one-click test payment completes the
  // order end to end (paid -> Active -> invoice), exactly as the real
  // gateway will once connected. The checkout page carries the honest line.
  await activateOrder(order!.id, user.email, "test-payment");
  await notifyTeam(`New order paid: ${plan!.name} ${billing.toLowerCase()}`, `${user.name} (${user.email}) bought ${plan!.name}. Service is active.`);
  redirect(note("/dashboard",
    renewing
      ? `Payment complete. ${plan!.name} is extended from its current end date. Invoice is in Orders & invoices.`
      : `Payment complete. ${plan!.name} is now Active on your dashboard. Invoice is in Orders & invoices.`));
}

export async function buyTemplateAction(fd: FormData) {
  const user = await requireUser();
  const t = await db.template.findUnique({ where: { slug: str(fd, "template") } });
  if (!t || !t.active) redirect(err("/templates", "That template is not available."));
  const backRaw = str(fd, "back");
  const back = backRaw.startsWith("/dashboard/") && !backRaw.startsWith("//") ? backRaw : "/dashboard/builder";
  if (t!.tier !== "PAID") redirect(note(back, `${t!.name} is included with the Website plan.`));
  const owned = await db.templatePurchase.findUnique({
    where: { userId_templateId: { userId: user.id, templateId: t!.id } },
  });
  if (owned) redirect(note(back, `${t!.name} is already unlocked for your account.`));
  const key = idem(fd);
  if (key && (await db.order.findUnique({ where: { idemKey: key } })))
    redirect(note(back, "Your template order is already received."));
  const pending = await db.order.findFirst({
    where: { userId: user.id, kind: "TEMPLATE", itemSlug: t!.slug, status: "PENDING_PAYMENT" },
  });
  if (pending) redirect(note(back, `Your ${t!.name} order is awaiting payment.`));
  const order = await db.$transaction((tx) =>
    makeOrder(tx, user.id, "TEMPLATE", t!.slug, `${t!.name} template`, "ONE_TIME", t!.pricePaise, key)
  ).catch(async () => (key ? db.order.findUnique({ where: { idemKey: key } }) : null));
  if (!order) redirect(err(back, "We could not place the order. Please try again."));
  await audit(user.email, "order-template", order!.id, user.id);
  await emitEvent("order", user.id, `TEMPLATE:${t!.slug}`);
  if (razorpayConfigured()) redirect(`/checkout/pay?order=${order!.id}&back=${encodeURIComponent(back)}`);
  await activateOrder(order!.id, user.email, "test-payment");
  await notifyTeam(`Template bought: ${t!.name}`, `${user.name} (${user.email}) bought ${t!.name}.`);
  redirect(note(back, `Payment complete. ${t!.name} is unlocked — you can publish with it now.`));
}

/** Razorpay checkout callback verification (active once keys are connected). */
export async function verifyRazorpayPaymentAction(fd: FormData) {
  const user = await requireUser();
  const order = await db.order.findFirst({ where: { id: str(fd, "orderId"), userId: user.id } });
  if (!order) redirect(err("/dashboard/orders", "Order not found."));
  const ok = razorpayVerifyPayment(
    str(fd, "razorpay_order_id"), str(fd, "razorpay_payment_id"), str(fd, "razorpay_signature")
  );
  if (!ok) redirect(err("/dashboard/orders", "Payment could not be verified. If money was deducted, contact support."));
  await activateOrder(order!.id, user.email, str(fd, "razorpay_payment_id"));
  redirect(note("/dashboard", "Payment received. Your service is now active."));
}

export async function cancelSubscriptionAction(fd: FormData) {
  const user = await requireUser();
  const plan = await db.plan.findUnique({ where: { slug: str(fd, "plan") } });
  if (!plan) redirect(err("/dashboard", "Plan not found."));
  const sub = await db.subscription.findUnique({
    where: { userId_planId: { userId: user.id, planId: plan!.id } },
  });
  if (!sub) redirect(err("/dashboard", "You do not have this plan."));
  if (isActive(sub)) {
    await db.subscription.update({ where: { id: sub!.id }, data: { cancelAtPeriodEnd: true } });
    await audit(user.email, "subscription-cancel-scheduled", plan!.slug, user.id);
    redirect(note("/dashboard", `${plan!.name} will stay active until ${sub!.currentPeriodEnd.toLocaleDateString("en-IN")} and will not renew after that.`));
  }
  await db.$transaction([
    db.subscription.update({ where: { id: sub!.id }, data: { status: "CANCELLED", cancelAtPeriodEnd: false } }),
    db.order.updateMany({
      where: { userId: user.id, kind: "PLAN", itemSlug: plan!.slug, status: "PENDING_PAYMENT" },
      data: { status: "CANCELLED" },
    }),
  ]);
  await audit(user.email, "subscription-cancelled", plan!.slug, user.id);
  redirect(note("/dashboard", `${plan!.name} order cancelled. You can choose it again any time.`));
}

export async function resumeSubscriptionAction(fd: FormData) {
  const user = await requireUser();
  const plan = await db.plan.findUnique({ where: { slug: str(fd, "plan") } });
  if (!plan) redirect(err("/dashboard", "Plan not found."));
  await db.subscription.updateMany({
    where: { userId: user.id, planId: plan!.id, status: "ACTIVE" },
    data: { cancelAtPeriodEnd: false },
  });
  await audit(user.email, "subscription-resumed", plan!.slug, user.id);
  redirect(note("/dashboard", `${plan!.name} will continue as before.`));
}

/* ---------- Domains ---------- */

async function claimDomain(
  userId: string, host: string, kind: string,
  data: { status: string; provider?: string; siteId?: string }
) {
  const existing = await db.domain.findUnique({ where: { host } });
  if (existing && existing.userId !== userId) return { ok: false as const };
  const token = existing?.verificationToken || randomBytes(12).toString("hex");
  if (existing) {
    // Ownership-constrained update: a race can never mutate another account.
    const r = await db.domain.updateMany({
      where: { host, userId },
      data: { kind, status: data.status, provider: data.provider ?? existing.provider, siteId: data.siteId ?? existing.siteId, verificationToken: token },
    });
    if (r.count === 0) return { ok: false as const };
    return { ok: true as const, domain: await db.domain.findUnique({ where: { host } }) };
  }
  try {
    const domain = await db.domain.create({
      data: { userId, host, kind, status: data.status, provider: data.provider ?? "", siteId: data.siteId, verificationToken: token },
    });
    return { ok: true as const, domain };
  } catch {
    const now = await db.domain.findUnique({ where: { host } });
    return now && now.userId === userId ? { ok: true as const, domain: now } : { ok: false as const };
  }
}

export async function domainAction(fd: FormData) {
  const user = await requireUser();
  const kindRaw = str(fd, "kind");
  const kind = kindRaw === "BUY_TEST" ? "BUY" : kindRaw;
  if (!["SUBDOMAIN", "BUY", "OWN"].includes(kind))
    redirect(err("/dashboard/domain", "Choose one of the three domain options."));
  const recent = await db.domain.count({
    where: { userId: user.id, createdAt: { gte: new Date(Date.now() - 3600000) } },
  });
  if (recent >= 10) redirect(err("/dashboard/domain", "Too many domain changes in the last hour. Please wait a little."));
  const siteIdRaw = str(fd, "siteId");
  const site = siteIdRaw
    ? await db.site.findFirst({ where: { id: siteIdRaw, userId: user.id }, select: { id: true } })
    : null;

  if (kind === "SUBDOMAIN") {
    const sub = slugify(str(fd, "subdomain"));
    if (sub.length < 3 || RESERVED.has(sub))
      redirect(err("/dashboard/domain", "Choose a name of at least 3 letters or numbers. Some names are reserved."));
    const host = `${sub}.louisagent.site`;
    const siteTaken = await db.site.findUnique({ where: { subdomain: sub } });
    if (siteTaken && siteTaken.userId !== user.id)
      redirect(err("/dashboard/domain", "That name is already taken. Try another name."));
    const claim = await claimDomain(user.id, host, kind, { status: "ACTIVE", siteId: site?.id });
    if (!claim.ok) redirect(err("/dashboard/domain", "That name is already taken. Try another name."));
    await audit(user.email, "domain-subdomain", host, user.id);
    await emitEvent("domain", user.id, "SUBDOMAIN");
    redirect(note("/dashboard/domain",
      `Reserved ${host} for your account. Publish your website from the builder and it will be live at ${appUrl()}/site/${sub}.`));
  }

  const host = cleanHost(str(fd, "domain"));
  if (!HOST_RE.test(host) || host.length > 253 || host.endsWith(".louisagent.site") || host === "louisagent.site")
    redirect(err("/dashboard/domain", "Enter a domain like yourbusiness.com or yourbusiness.co.in."));

  if (kind === "BUY") {
    const key = idem(fd);
    if (key && (await db.order.findUnique({ where: { idemKey: key } })))
      redirect(note("/dashboard/domain", "Your domain choice is already saved. Our team will register it in your name."));
    const existingOrder = await db.order.findFirst({
      where: { userId: user.id, kind: "DOMAIN", itemSlug: host, status: "PENDING_PAYMENT" },
    });
    const claim = await claimDomain(user.id, host, kind, { status: "PENDING_REGISTRATION", siteId: site?.id });
    if (!claim.ok) redirect(err("/dashboard/domain", "That domain is already connected to another account."));
    if (!existingOrder) {
      await db.$transaction((tx) =>
        makeOrder(tx, user.id, "DOMAIN", host, `Domain ${host}`, "ONE_TIME", 0, key)
      ).catch(() => null);
    }
    await registrarRegister(host, user.email); // no-op until registrar connected
    await audit(user.email, "domain-buy-request", host, user.id);
    await emitEvent("domain", user.id, "BUY");
    await notifyTeam(`Domain registration requested: ${host}`, `${user.name} (${user.email}) asked us to register ${host} in their name.`);
    redirect(note("/dashboard/domain",
      `Domain choice saved. Our team will confirm availability and price, register ${host} in your name, and update you here.`));
  }

  // OWN domain
  const provider = ["Manual DNS", "Namecheap", "Cloudflare", "GoDaddy", "Other"].includes(str(fd, "provider"))
    ? str(fd, "provider") : "Manual DNS";
  const claim = await claimDomain(user.id, host, kind, { status: "PENDING_DNS", provider, siteId: site?.id });
  if (!claim.ok) redirect(err("/dashboard/domain", "That domain is already connected to another account."));
  await audit(user.email, "domain-connect-start", host, user.id);
  await emitEvent("domain", user.id, "OWN");
  redirect(note("/dashboard/domain",
    `Add the DNS records shown below for ${host}, then press Check connection.`));
}

export async function checkDomainAction(fd: FormData) {
  const user = await requireUser();
  const d = await db.domain.findFirst({ where: { id: str(fd, "id"), userId: user.id } });
  if (!d) redirect(err("/dashboard/domain", "Domain not found."));
  if (d!.lastCheckedAt && Date.now() - d!.lastCheckedAt.getTime() < 60000)
    redirect(note("/dashboard/domain", "We checked just now. DNS changes can take a few hours to appear — please wait a little before checking again."));
  const host = d!.host;
  const token = d!.verificationToken;
  let verified = false;
  let found = "";
  try {
    const txt = await dns.resolveTxt(host).catch(() => [] as string[][]);
    const txtSub = await dns.resolveTxt(`_louisagent.${host}`).catch(() => [] as string[][]);
    const allTxt = [...txt, ...txtSub].map((r) => r.join(""));
    if (token && allTxt.some((v) => v.includes(`louisagent-verify=${token}`))) verified = true;
    const cname = await dns.resolveCname(`www.${host}`).catch(() => [] as string[]);
    if (cname.some((v) => v.replace(/\.$/, "") === "sites.louisagent.site")) verified = true;
    found = allTxt.length || cname.length ? "Some DNS records were found, but not the verification record yet." : "No verification record was found yet.";
  } catch {
    found = "We could not read DNS for this domain yet.";
  }
  await db.domain.update({
    where: { id: d!.id },
    data: {
      lastCheckedAt: new Date(),
      status: verified ? "ACTIVE" : d!.status === "ACTIVE" ? "ACTIVE" : "PENDING_DNS",
      checkNote: verified ? "DNS verified." : found,
    },
  });
  await audit(user.email, verified ? "domain-verified" : "domain-check", host, user.id);
  redirect(note("/dashboard/domain", verified
    ? `${host} is verified and active.`
    : `Verification requested for ${host}. ${found} Add the records below, wait for DNS to spread, and check again — or ask our team to verify it for you.`));
}

export async function deleteDomainAction(fd: FormData) {
  const user = await requireUser();
  const d = await db.domain.findFirst({ where: { id: str(fd, "id"), userId: user.id } });
  if (!d) redirect(err("/dashboard/domain", "Domain not found."));
  const sub = d!.host.replace(/\.louisagent\.site$/, "");
  const liveSite = d!.kind === "SUBDOMAIN"
    ? await db.site.findFirst({ where: { subdomain: sub, userId: user.id, status: "PUBLISHED" } })
    : null;
  if (liveSite)
    redirect(err("/dashboard/domain", "This name is used by your published website. Unpublish the website first, then remove the name."));
  await db.domain.delete({ where: { id: d!.id } });
  await audit(user.email, "domain-removed", d!.host, user.id);
  redirect(note("/dashboard/domain", `${d!.host} removed from your account.`));
}

/* ---------- Builder ---------- */

export type SiteContent = {
  headline: string; about: string; servicesIntro: string; offers: string;
  faq: { q: string; a: string }[]; cta: string;
  blocks: Record<string, string>; manual: string[]; priceList?: boolean;
};
const EXTRA_SECTIONS = ["Memberships", "Packages", "Gallery", "Collections", "New arrivals", "Batches", "Trainers", "Plans", "Courses", "Treatments", "Menu highlights", "Bridal", "Timings & location", "Meet your doctor", "Demo class", "Free trial", "Service area"];

function generateContent(
  site: { name: string; category: string; city: string; services: string },
  effects: string[], templateSections: string[]
): SiteContent {
  const premium = effects.includes("premium"), friendly = effects.includes("friendly"), short = effects.includes("short");
  const place = site.city ? ` in ${site.city}` : "";
  const headline = premium
    ? `${site.name} — considered ${site.category.toLowerCase()}${place}`
    : friendly
      ? `Welcome to ${site.name}! Your neighbourhood ${site.category.toLowerCase()}${place}`
      : `${site.name} — ${site.category}${place}`;
  const about = short
    ? `${site.name} serves customers${place}. Call or message us on WhatsApp to book or ask a question.`
    : premium
      ? `${site.name} is a ${site.category.toLowerCase()}${place} built on careful work and honest advice. Tell us what you need, and we will guide you to the right option — no pressure, no invented promises.`
      : `${site.name} is a ${site.category.toLowerCase()}${place}. We keep things simple: clear services, honest guidance, and easy booking on call or WhatsApp.`;
  const blocks: Record<string, string> = {};
  for (const s of templateSections)
    if (EXTRA_SECTIONS.includes(s)) blocks[s] = "";
  for (const e of effects)
    if (e.startsWith("block:")) blocks[e.slice(6)] = blocks[e.slice(6)] ?? "";
  return {
    headline, about,
    servicesIntro: site.services ? "Our services" : "Ask us about our services",
    offers: "", // never placeholder text: empty until the owner writes an offer
    faq: effects.includes("faq") ? [
      { q: "How do I book?", a: "Call us or message us on WhatsApp. We will confirm your time." },
      { q: "Where are you located?", a: site.city ? `We are in ${site.city}. Call us for directions.` : "Call us for our address and directions." },
      { q: "What are your timings?", a: "Message us on WhatsApp for today's timings." },
    ] : [],
    cta: effects.includes("whatsapp") ? "Book on WhatsApp" : "Call to book",
    blocks, manual: [], priceList: effects.includes("pricelist"),
  };
}


/** AI draft copy with a per-user daily cap and a call log for cost control. */
async function draftCopy(userId: string, input: Parameters<typeof aiDraftCopy>[0]) {
  const today = await db.aiCallLog.count({
    where: { userId, kind: "BUILDER", createdAt: { gte: new Date(Date.now() - 86400000) } },
  }).catch(() => 0);
  if (today >= 50) return null;
  const started = Date.now();
  const ai = await aiDraftCopy(input).catch(() => null);
  if (ai) {
    await db.aiCallLog.create({
      data: {
        userId, provider: "openai-compatible", model: process.env.AI_MODEL || "default",
        kind: "BUILDER", latencyMs: Date.now() - started, status: "SUCCESS",
      },
    }).catch(() => {});
  }
  return ai;
}

export async function createSiteAction(fd: FormData) {
  const user = await requireUser();
  const t = await db.template.findUnique({ where: { slug: str(fd, "template") } });
  if (!t || !t.active) redirect(err("/dashboard/builder", "Choose a template first."));
  const name = str(fd, "name").slice(0, 80);
  if (name.length < 2) redirect(err("/dashboard/builder", "Enter your business name."));
  const key = idem(fd);
  if (key) {
    const dup = await db.site.findUnique({ where: { idemKey: key } });
    if (dup && dup.userId === user.id) redirect(`/dashboard/builder/${dup.id}`);
  }
  const recent = await db.site.count({
    where: { userId: user.id, createdAt: { gte: new Date(Date.now() - 3600000) } },
  });
  if (recent >= 10) redirect(err("/dashboard/builder", "You have created several websites in the last hour. Please wait a little."));
  const basics = {
    name, category: str(fd, "category").slice(0, 60) || t!.category,
    city: str(fd, "city").slice(0, 60), services: str(fd, "services").slice(0, 1200),
  };
  const content = generateContent(basics, [], safeJson<string[]>(t!.sections, []));
  const ai = await draftCopy(user.id, { ...basics, tone: "clear and warm" });
  if (ai) { content.headline = ai.headline; content.about = ai.about; }
  const site = await db.site.create({
    data: {
      userId: user.id, templateId: t!.id, name, category: basics.category, city: basics.city,
      phone: str(fd, "phone").slice(0, 20), whatsapp: str(fd, "whatsapp").slice(0, 20),
      services: basics.services, content: JSON.stringify(content), idemKey: key,
    },
  }).catch(async () => (key ? db.site.findUnique({ where: { idemKey: key } }) : null));
  if (!site) redirect(err("/dashboard/builder", "We could not create the website. Please try again."));
  await audit(user.email, "site-create", site!.id, user.id);
  await emitEvent("site-create", user.id, t!.slug);
  redirect(note(`/dashboard/builder/${site!.id}`, "Your draft website is ready. Pick the suggestion cards you like, review every line, then publish."));
}

export async function applySuggestionsAction(fd: FormData) {
  const user = await requireUser();
  const site = await db.site.findFirst({ where: { id: str(fd, "siteId"), userId: user.id }, include: { template: true } });
  if (!site) redirect(err("/dashboard/builder", "Website not found."));
  const picked = fd.getAll("suggestion").map(String);
  const all = safeJson<{ id: string; effect: string }[]>(site!.template.suggestions, []);
  const known = new Set(all.map((s) => s.id));
  if (picked.some((p) => !known.has(p)))
    redirect(err(`/dashboard/builder/${site!.id}`, "One of those suggestion cards is not part of this template. Please choose from the cards shown."));
  const effects = all.filter((s) => picked.includes(s.id)).map((s) => s.effect);
  const current = safeJson<SiteContent>(site!.content, generateContent(site!, [], []));
  const fresh = generateContent(site!, effects, safeJson<string[]>(site!.template.sections, []));
  // Manual edits are never wiped by regenerating.
  const manual = current.manual ?? [];
  const merged: SiteContent = { ...fresh, manual, blocks: { ...fresh.blocks, ...(current.blocks ?? {}) } };
  for (const field of ["headline", "about", "offers"] as const)
    if (manual.includes(field)) merged[field] = current[field];
  if (!effects.includes("faq") && current.faq?.length && manual.includes("faq")) merged.faq = current.faq;
  const ai = await draftCopy(user.id, {
    name: site!.name, category: site!.category, city: site!.city, services: site!.services,
    tone: effects.includes("premium") ? "premium and calm" : effects.includes("friendly") ? "friendly and local" : "clear and warm",
  });
  if (ai) {
    if (!manual.includes("headline")) merged.headline = ai.headline;
    if (!manual.includes("about")) merged.about = ai.about;
  }
  await db.site.update({
    where: { id: site!.id },
    data: { content: JSON.stringify(merged), appliedSuggestions: JSON.stringify(picked) },
  });
  await audit(user.email, "site-suggestions", site!.id, user.id);
  redirect(note(`/dashboard/builder/${site!.id}`,
    manual.length
      ? "Suggestions applied. Your own edits were kept exactly as you wrote them."
      : "Suggestions applied. Review the preview below."));
}

export async function saveSiteTextAction(fd: FormData) {
  const user = await requireUser();
  const site = await db.site.findFirst({ where: { id: str(fd, "siteId"), userId: user.id } });
  if (!site) redirect(err("/dashboard/builder", "Website not found."));
  const content = safeJson<SiteContent>(site!.content, generateContent(site!, [], []));
  const headline = str(fd, "headline").slice(0, 160);
  const about = str(fd, "about").slice(0, 1200);
  if (!headline || !about)
    redirect(err(`/dashboard/builder/${site!.id}`, "Headline and about text cannot be empty."));
  content.headline = headline;
  content.about = about;
  content.offers = str(fd, "offers").slice(0, 400);
  content.blocks = content.blocks ?? {};
  for (const [k, v] of fd.entries())
    if (k.startsWith("block__")) content.blocks[k.slice(7)] = String(v).trim().slice(0, 800);
  content.manual = [...new Set([...(content.manual ?? []), "headline", "about", "offers"])];
  await db.site.update({ where: { id: site!.id }, data: { content: JSON.stringify(content) } });
  await audit(user.email, "site-edit", site!.id, user.id);
  redirect(note(`/dashboard/builder/${site!.id}`,
    site!.status === "PUBLISHED"
      ? "Draft saved. Your live website still shows the published version — press Republish to update it."
      : "Your edits are saved."));
}

export async function saveSiteBasicsAction(fd: FormData) {
  const user = await requireUser();
  const site = await db.site.findFirst({ where: { id: str(fd, "siteId"), userId: user.id } });
  if (!site) redirect(err("/dashboard/builder", "Website not found."));
  const name = str(fd, "name").slice(0, 80);
  if (name.length < 2) redirect(err(`/dashboard/builder/${site!.id}`, "Enter your business name."));
  await db.site.update({
    where: { id: site!.id },
    data: {
      name, category: str(fd, "category").slice(0, 60) || site!.category,
      city: str(fd, "city").slice(0, 60), phone: str(fd, "phone").slice(0, 20),
      whatsapp: str(fd, "whatsapp").slice(0, 20), services: str(fd, "services").slice(0, 1200),
    },
  });
  await audit(user.email, "site-basics-edit", site!.id, user.id);
  redirect(note(`/dashboard/builder/${site!.id}`, "Business details saved. Republish to update your live website."));
}

const PLACEHOLDER_RE = /add your current offer|edit this text|service one|your business details will appear|lorem ipsum|placeholder/i;

export async function publishSiteAction(fd: FormData) {
  const user = await requireUser();
  const site = await db.site.findFirst({ where: { id: str(fd, "siteId"), userId: user.id }, include: { template: true } });
  if (!site) redirect(err("/dashboard/builder", "Website not found."));
  const back = `/dashboard/builder/${site!.id}`;
  if (!site!.template.active)
    redirect(err(back, "This template is no longer available. Choose another template to publish — your draft stays saved."));
  if (site!.template.tier === "PAID") {
    const owned = await db.templatePurchase.findUnique({
      where: { userId_templateId: { userId: user.id, templateId: site!.templateId } },
    });
    if (!owned)
      redirect(err(back, `This is a premium template. Purchase ${site!.template.name} to publish — your preview and edits stay saved.`));
  }
  const sub = await db.subscription.findFirst({
    where: { userId: user.id, plan: { slug: "website" } },
  });
  if (!isActive(sub))
    redirect(err(back, "Publishing needs an active Website plan. Choose it on the Plans page."));
  const content = safeJson<SiteContent>(site!.content, generateContent(site!, [], []));
  const phoneDigits = (site!.phone || site!.whatsapp).replace(/[^0-9]/g, "");
  if (phoneDigits.length < 10)
    redirect(err(back, "Add a valid phone or WhatsApp number in Business details before publishing, so customers can reach you."));
  if (!site!.services.trim())
    redirect(err(back, "Add at least one service in Business details before publishing."));
  const allText = [content.headline, content.about, content.offers, ...Object.values(content.blocks ?? {})].join("\n");
  if (!content.headline?.trim() || !content.about?.trim() || PLACEHOLDER_RE.test(allText) || PLACEHOLDER_RE.test(site!.services))
    redirect(err(back, "Some draft text is still unfinished. Review the headline, about, offers and sections, replace any placeholder wording, then publish."));

  let sub_ = site!.subdomain;
  const nameAvailable = async (candidate: string) => {
    if (RESERVED.has(candidate) || candidate.length < 3) return false;
    const [s, d] = await Promise.all([
      db.site.findUnique({ where: { subdomain: candidate } }),
      db.domain.findUnique({ where: { host: `${candidate}.louisagent.site` } }),
    ]);
    return (!s || s.userId === user.id) && (!d || d.userId === user.id);
  };
  if (sub_ && !(await nameAvailable(sub_))) sub_ = null;
  if (!sub_) {
    const reserved = await db.domain.findFirst({
      where: { userId: user.id, kind: "SUBDOMAIN", status: "ACTIVE" }, orderBy: { createdAt: "desc" },
    });
    const reservedSlug = reserved?.host.replace(/\.louisagent\.site$/, "");
    if (reservedSlug && (await nameAvailable(reservedSlug))) sub_ = reservedSlug;
  }
  if (!sub_) {
    const base = slugify(site!.name).length >= 3 ? slugify(site!.name) : "my-business";
    sub_ = base;
    for (let i = 2; !(await nameAvailable(sub_)); i++) sub_ = `${base}-${i}`;
  }
  const claim = await claimDomain(user.id, `${sub_}.louisagent.site`, "SUBDOMAIN", { status: "ACTIVE", siteId: site!.id });
  if (!claim.ok) redirect(err(back, "That website address was just taken. Press Publish again to get another address."));
  await db.site.update({
    where: { id: site!.id },
    data: {
      status: "PUBLISHED", subdomain: sub_,
      publishedContent: JSON.stringify(content), publishedServices: site!.services,
    },
  }).catch(() => redirect(err(back, "That website address was just taken. Press Publish again.")));
  await audit(user.email, "site-publish", site!.id, user.id);
  await emitEvent("publish", user.id, sub_!);
  redirect(note(back, `Published. Your website is live at ${appUrl()}/site/${sub_}.`));
}

export async function unpublishSiteAction(fd: FormData) {
  const user = await requireUser();
  const site = await db.site.findFirst({ where: { id: str(fd, "siteId"), userId: user.id } });
  if (!site) redirect(err("/dashboard/builder", "Website not found."));
  await db.site.update({ where: { id: site!.id }, data: { status: "DRAFT" } });
  await audit(user.email, "site-unpublish", site!.id, user.id);
  redirect(note(`/dashboard/builder/${site!.id}`, "Website unpublished. Your draft and address stay reserved for you."));
}

/* ---------- Support + deliverable approvals ---------- */

export async function supportAction(fd: FormData) {
  const user = await requireUser();
  const subject = str(fd, "subject").slice(0, 120), body = str(fd, "body").slice(0, 2000);
  if (subject.length < 3 || body.length < 5)
    redirect(err("/dashboard/support", "Write a subject and a short message."));
  const key = idem(fd);
  if (key && (await db.supportTicket.findUnique({ where: { idemKey: key } })))
    redirect(note("/dashboard/support", "Your message is already with our team."));
  const recent = await db.supportTicket.count({
    where: { userId: user.id, createdAt: { gte: new Date(Date.now() - 3600000) } },
  });
  if (recent >= 10) redirect(err("/dashboard/support", "You have sent several messages in the last hour. Please wait a little."));
  const ticket = await db.supportTicket.create({
    data: { userId: user.id, subject, body, idemKey: key },
  }).catch(async () => (key ? db.supportTicket.findUnique({ where: { idemKey: key } }) : null));
  if (!ticket) redirect(err("/dashboard/support", "We could not send your message. Please try again."));
  await audit(user.email, "support-create", ticket!.id, user.id);
  await emitEvent("support", user.id, subject.slice(0, 60));
  await notifyTeam(`Support: ${subject}`, `${user.name} (${user.email})\n${body.slice(0, 500)}`);
  redirect(note("/dashboard/support", "Your message reached our team. Replies appear here."));
}

export async function supportReplyAction(fd: FormData) {
  const user = await requireUser();
  const ticket = await db.supportTicket.findFirst({ where: { id: str(fd, "id"), userId: user.id } });
  if (!ticket) redirect(err("/dashboard/support", "Ticket not found."));
  const body = str(fd, "body").slice(0, 2000);
  if (body.length < 2) redirect(err("/dashboard/support", "Write a reply first."));
  await db.$transaction([
    db.supportReply.create({ data: { ticketId: ticket!.id, authorId: user.id, authorRole: "CLIENT", body } }),
    db.supportTicket.update({ where: { id: ticket!.id }, data: { status: "OPEN" } }),
  ]);
  await audit(user.email, "support-reply", ticket!.id, user.id);
  redirect(note("/dashboard/support", "Reply sent to our team."));
}

export async function approveDeliverableAction(fd: FormData) {
  const user = await requireUser();
  const d = await db.serviceDeliverable.findFirst({ where: { id: str(fd, "id"), userId: user.id } });
  if (!d) redirect(err("/dashboard", "Deliverable not found."));
  const decision = str(fd, "decision") === "CHANGES" ? "CHANGES_REQUESTED" : "APPROVED";
  await db.serviceDeliverable.update({
    where: { id: d!.id },
    data: { status: decision, note: str(fd, "note").slice(0, 500) || d!.note },
  });
  await audit(user.email, "deliverable-decision", `${d!.id}:${decision}`, user.id);
  redirect(note(`/dashboard/service/${d!.service}`,
    decision === "APPROVED" ? "Approved. Our team will publish it." : "Changes requested. Our team will update it and send it back for approval."));
}

/* ---------- Admin ---------- */

const allow = (v: string, list: string[], fallback: string) => (list.includes(v) ? v : fallback);

export async function adminLeadStatusAction(fd: FormData) {
  const admin = await requireAdmin();
  const lead = await db.lead.findUnique({ where: { id: str(fd, "id") } });
  if (!lead) redirect(err("/admin/crm", "Lead not found."));
  await db.lead.update({
    where: { id: lead!.id },
    data: {
      status: allow(str(fd, "status"), ["NEW", "CONTACTED", "CONVERTED", "LOST"], lead!.status),
      assignee: str(fd, "assignee").slice(0, 60), notes: str(fd, "notes").slice(0, 500),
    },
  });
  await audit(admin.email, "lead-update", lead!.id, admin.id);
  revalidatePath("/admin/crm"); redirect(note("/admin/crm", "Lead updated."));
}

export async function adminTaskStatusAction(fd: FormData) {
  const admin = await requireAdmin();
  const task = await db.serviceTask.findUnique({ where: { id: str(fd, "id") } });
  if (!task) redirect(err("/admin/crm", "Service task not found."));
  await db.serviceTask.update({
    where: { id: task!.id },
    data: {
      status: allow(str(fd, "status"), ["SETUP", "IN_PROGRESS", "WAITING_CLIENT", "LIVE"], task!.status),
      assignee: str(fd, "assignee").slice(0, 60),
      deliveryMode: allow(str(fd, "deliveryMode"), ["TEAM", "OWNER", "PARTNER", "SELF_SERVE"], task!.deliveryMode),
      note: str(fd, "note").slice(0, 500),
    },
  });
  await audit(admin.email, "service-task-update", task!.id, admin.id);
  redirect(note("/admin/crm", "Service status updated. The client sees this in their dashboard."));
}

export async function adminOrderAction(fd: FormData) {
  const admin = await requireAdmin();
  const order = await db.order.findUnique({ where: { id: str(fd, "orderId") }, include: { invoice: true } });
  if (!order) redirect(err("/admin/crm", "Order not found."));
  const action = str(fd, "action");
  if (action === "MARK_PAID") {
    const r = await activateOrder(order!.id, admin.email, "manual");
    if (!r.ok) redirect(err("/admin/crm", `This order is ${r.reason} and cannot be marked paid.`));
    redirect(note("/admin/crm", "Payment confirmed. The service is now active for the client."));
  }
  if (action === "CANCEL" || action === "REFUND") {
    const status = action === "CANCEL" ? "CANCELLED" : "REFUNDED";
    await db.$transaction(async (tx) => {
      await tx.order.update({ where: { id: order!.id }, data: { status } });
      if (order!.invoice)
        await tx.invoice.update({ where: { id: order!.invoice.id }, data: { status: "VOID" } });
      if (order!.kind === "PLAN") {
        const plan = await tx.plan.findUnique({ where: { slug: order!.itemSlug } });
        if (plan)
          await tx.subscription.updateMany({
            where: { userId: order!.userId, planId: plan.id, orderId: order!.id },
            data: { status: "CANCELLED", cancelAtPeriodEnd: false },
          });
      }
      await tx.auditLog.create({ data: { actor: admin.email, action: `order-${status.toLowerCase()}`, detail: order!.id, actorId: admin.id } }).catch(() => {});
    });
    redirect(note("/admin/crm", `Order ${status.toLowerCase()}. The client sees the updated status.`));
  }
  redirect(err("/admin/crm", "Unknown order action."));
}

export async function adminInvoiceAction(fd: FormData) {
  const admin = await requireAdmin();
  const order = await db.order.findUnique({ where: { id: str(fd, "orderId") }, include: { invoice: true } });
  if (!order) redirect(err("/admin/crm", "Order not found."));
  if (!order!.invoice) {
    await db.$transaction(async (tx) => {
      await tx.invoice.create({
        data: { orderId: order!.id, number: await nextInvoiceNumber(tx), amountPaise: order!.amountPaise, status: "ISSUED" },
      });
    });
  } else {
    await db.invoice.update({
      where: { id: order!.invoice.id },
      data: { status: allow(str(fd, "status"), ["ISSUED", "PAID", "VOID"], order!.invoice.status) },
    });
  }
  await audit(admin.email, "invoice-update", order!.id, admin.id);
  redirect(note("/admin/crm", "Invoice updated."));
}

export async function adminDomainAction(fd: FormData) {
  const admin = await requireAdmin();
  const d = await db.domain.findUnique({ where: { id: str(fd, "id") } });
  if (!d) redirect(err("/admin/crm", "Domain not found."));
  const action = str(fd, "action");
  if (action === "DELETE") {
    await db.domain.delete({ where: { id: d!.id } });
    await audit(admin.email, "domain-deleted", d!.host, admin.id);
    redirect(note("/admin/crm", `${d!.host} released.`));
  }
  const status = allow(action, ["ACTIVE", "PENDING_DNS", "PENDING_REGISTRATION", "FAILED"], d!.status);
  await db.domain.update({ where: { id: d!.id }, data: { status, checkNote: str(fd, "note").slice(0, 300) || d!.checkNote } });
  await audit(admin.email, "domain-status", `${d!.host}:${status}`, admin.id);
  redirect(note("/admin/crm", `${d!.host} is now ${status.replaceAll("_", " ").toLowerCase()}.`));
}

export async function adminDeliverableAction(fd: FormData) {
  const admin = await requireAdmin();
  const id = str(fd, "id");
  if (id) {
    const d = await db.serviceDeliverable.findUnique({ where: { id } });
    if (!d) redirect(err("/admin/crm", "Deliverable not found."));
    await db.serviceDeliverable.update({
      where: { id },
      data: {
        status: allow(str(fd, "status"),
          ["QUEUED", "IN_PROGRESS", "WAITING_APPROVAL", "APPROVED", "CHANGES_REQUESTED", "DELIVERED"], d!.status),
        title: str(fd, "title").slice(0, 160) || d!.title,
        note: str(fd, "note").slice(0, 500),
      },
    });
    await audit(admin.email, "deliverable-update", id, admin.id);
    redirect(note("/admin/crm", "Deliverable updated. The client sees it on their service page."));
  }
  const userId = str(fd, "userId");
  const service = allow(str(fd, "service"), ["website", "whatsapp", "social", "ads", "geo"], "");
  const title = str(fd, "title").slice(0, 160);
  const client = userId ? await db.user.findUnique({ where: { id: userId }, select: { id: true } }) : null;
  if (!client || !service || title.length < 3)
    redirect(err("/admin/crm", "Choose a client, a service, and a deliverable title."));
  const d = await db.serviceDeliverable.create({
    data: {
      userId, service, title, note: str(fd, "note").slice(0, 500),
      status: allow(str(fd, "status"), ["QUEUED", "IN_PROGRESS", "WAITING_APPROVAL"], "QUEUED"),
    },
  });
  await audit(admin.email, "deliverable-create", d.id, admin.id);
  redirect(note("/admin/crm", "Deliverable added to the client's service page."));
}

const priceRupees = (fd: FormData, k: string) => {
  const n = Number(fd.get(k));
  return Number.isFinite(n) ? Math.round(n) : NaN;
};

export async function adminPlanPriceAction(fd: FormData) {
  const admin = await requireAdmin();
  const plan = await db.plan.findUnique({ where: { slug: str(fd, "slug") } });
  if (!plan) redirect(err("/admin/catalog", "Plan not found."));
  const monthly = priceRupees(fd, "monthly"), yearly = priceRupees(fd, "yearly");
  if (!(monthly >= 1 && monthly <= 100000) || !(yearly >= 1 && yearly <= 1000000))
    redirect(err("/admin/catalog", "Prices must be between ₹1 and ₹1,00,000 a month. Nothing was changed."));
  await db.plan.update({
    where: { slug: plan!.slug },
    data: {
      monthlyPaise: monthly * 100, yearlyPaise: yearly * 100,
      active: fd.get("active") === "on",
      tagline: str(fd, "tagline").slice(0, 160) || plan!.tagline,
      description: str(fd, "description").slice(0, 600) || plan!.description,
      deliverables: str(fd, "deliverables").slice(0, 2000),
    },
  });
  await audit(admin.email, "plan-edit", plan!.slug, admin.id);
  redirect(note("/admin/catalog", "Plan updated. The website shows the new price and deliverables immediately."));
}

export async function adminTemplateAction(fd: FormData) {
  const admin = await requireAdmin();
  const t = await db.template.findUnique({ where: { slug: str(fd, "slug") } });
  if (!t) redirect(err("/admin/catalog", "Template not found."));
  const price = priceRupees(fd, "price");
  const tier = str(fd, "tier") === "PAID" ? "PAID" : "BASIC";
  if (!(price >= 0 && price <= 100000) || (tier === "PAID" && price < 1))
    redirect(err("/admin/catalog", "A premium template needs a price of at least ₹1 (maximum ₹1,00,000). Nothing was changed."));
  await db.template.update({
    where: { slug: t!.slug },
    data: {
      pricePaise: tier === "PAID" ? price * 100 : 0, tier,
      active: fd.get("active") === "on",
      description: str(fd, "description").slice(0, 400) || t!.description,
    },
  });
  await audit(admin.email, "template-edit", t!.slug, admin.id);
  redirect(note("/admin/catalog", "Template updated."));
}
