"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db, audit } from "./db";
import { requireUser, requireAdmin } from "./auth";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const err = (p: string, m: string) => `${p}?error=${encodeURIComponent(m)}`;
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
const RESERVED = new Set(["admin", "www", "api", "app", "support", "louis", "louisagent", "mail"]);

async function makeOrder(userId: string, kind: string, itemSlug: string, itemName: string, billing: string, amountPaise: number) {
  const order = await db.order.create({ data: { userId, kind, itemSlug, itemName, billing, amountPaise, status: "PAID_TEST", testMode: true } });
  const count = await db.invoice.count();
  await db.invoice.create({ data: { orderId: order.id, number: `LA-TEST-${String(count + 1).padStart(4, "0")}`, amountPaise, status: "ISSUED_TEST" } });
  return order;
}

export async function inquiryAction(fd: FormData) {
  const name = str(fd, "name").slice(0, 80), email = str(fd, "email").toLowerCase().slice(0, 160);
  if (name.length < 2 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) redirect(err("/contact", "Please enter your name and a valid email."));
  const recent = await db.lead.count({ where: { email, createdAt: { gte: new Date(Date.now() - 3600000) } } });
  if (recent >= 5) redirect(err("/contact", "Too many inquiries from this email in the last hour. Please wait a little."));
  const lead = await db.lead.create({ data: { name, email, phone: str(fd, "phone").slice(0, 20), business: str(fd, "business").slice(0, 120), interest: str(fd, "interest").slice(0, 60) || "General", message: str(fd, "message").slice(0, 1000) } });
  await audit(email, "lead-create", lead.id);
  redirect("/contact?sent=1");
}

export async function checkoutPlanAction(fd: FormData) {
  const user = await requireUser();
  const plan = await db.plan.findUnique({ where: { slug: str(fd, "plan") } });
  if (!plan || !plan.active) redirect(err("/plans", "That plan is not available."));
  const billing = str(fd, "billing") === "YEARLY" ? "YEARLY" : "MONTHLY";
  const amount = billing === "YEARLY" ? plan!.yearlyPaise : plan!.monthlyPaise;
  const existing = await db.subscription.findUnique({ where: { userId_planId: { userId: user.id, planId: plan!.id } } });
  if (existing?.status === "ACTIVE" && existing.currentPeriodEnd > new Date()) redirect("/dashboard?notice=" + encodeURIComponent(`${plan!.name} is already Active on your dashboard.`));
  const order = await makeOrder(user.id, "PLAN", plan!.slug, `${plan!.name} plan`, billing, amount);
  const end = new Date(); end.setMonth(end.getMonth() + (billing === "YEARLY" ? 12 : 1));
  await db.subscription.upsert({
    where: { userId_planId: { userId: user.id, planId: plan!.id } },
    update: { billing, status: "ACTIVE", currentPeriodEnd: end, orderId: order.id },
    create: { userId: user.id, planId: plan!.id, orderId: order.id, billing, status: "ACTIVE", currentPeriodEnd: end },
  });
  await db.serviceTask.create({ data: { userId: user.id, orderId: order.id, service: plan!.slug } });
  await db.lead.create({ data: { userId: user.id, name: user.name, email: user.email, interest: plan!.name, message: `Order placed (test mode): ${plan!.name} ${billing.toLowerCase()}.`, status: "CONVERTED" } });
  await audit(user.email, "order-plan-test", order.id, user.id);
  redirect("/dashboard?notice=" + encodeURIComponent(`${plan!.name} is now Active. This was a test-mode checkout — no real payment was taken.`));
}

export async function buyTemplateAction(fd: FormData) {
  const user = await requireUser();
  const t = await db.template.findUnique({ where: { slug: str(fd, "template") } });
  if (!t || !t.active) redirect(err("/templates", "That template is not available."));
  const backRaw = str(fd, "back");
  const back = backRaw.startsWith("/dashboard/") && !backRaw.startsWith("//") ? backRaw : "/dashboard/builder";
  if (t!.tier === "PAID") {
    const owned = await db.templatePurchase.findUnique({ where: { userId_templateId: { userId: user.id, templateId: t!.id } } });
    if (!owned) {
      const order = await makeOrder(user.id, "TEMPLATE", t!.slug, `${t!.name} template`, "ONE_TIME", t!.pricePaise);
      await db.templatePurchase.create({ data: { userId: user.id, templateId: t!.id, orderId: order.id } });
      await audit(user.email, "order-template-test", order.id, user.id);
    }
  }
  redirect(back + (back.includes("?") ? "&" : "?") + "notice=" + encodeURIComponent(`${t!.name} is unlocked. Test-mode checkout — no real payment was taken.`));
}

export async function domainAction(fd: FormData) {
  const user = await requireUser();
  const kind = str(fd, "kind");
  if (kind === "SUBDOMAIN") {
    const sub = slugify(str(fd, "subdomain"));
    if (sub.length < 3 || RESERVED.has(sub)) redirect(err("/dashboard/domain", "Choose a subdomain of at least 3 letters or numbers."));
    const host = `${sub}.louisagent.site`;
    const taken = await db.domain.findUnique({ where: { host } });
    const siteTaken = await db.site.findUnique({ where: { subdomain: sub } });
    if ((taken && taken.userId !== user.id) || (siteTaken && siteTaken.userId !== user.id))
      redirect(err("/dashboard/domain", "That subdomain is already taken. Try another name."));
    await db.domain.upsert({ where: { host }, update: { status: "ACTIVE", kind }, create: { userId: user.id, host, kind, status: "ACTIVE" } });
    await audit(user.email, "domain-subdomain", host, user.id);
    redirect("/dashboard/domain?notice=" + encodeURIComponent(`Your subdomain ${host} is ready. Publish your website from the builder.`));
  }
  if (kind === "BUY_TEST") {
    const host = str(fd, "domain").toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
    if (!/^[a-z0-9-]+\.[a-z]{2,}$/.test(host)) redirect(err("/dashboard/domain", "Enter a domain like yourbusiness.com."));
    const existingBuy = await db.domain.findUnique({ where: { host } });
    if (existingBuy && existingBuy.userId !== user.id) redirect(err("/dashboard/domain", "That domain is already connected to another account."));
    const order = await makeOrder(user.id, "DOMAIN", host, `Domain ${host} (test mode)`, "ONE_TIME", 0);
    await db.domain.upsert({ where: { host }, update: { status: "PENDING_DNS", kind }, create: { userId: user.id, host, kind, status: "PENDING_DNS" } });
    await audit(user.email, "domain-buy-test", order.id, user.id);
    redirect("/dashboard/domain?notice=" + encodeURIComponent(`Test mode: no real domain was registered and no payment was taken. ${host} is saved as pending so you can see the flow.`));
  }
  // OWN domain
  const host = str(fd, "domain").toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  const provider = str(fd, "provider") || "Manual DNS";
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host)) redirect(err("/dashboard/domain", "Enter your domain, for example yourbusiness.com."));
  const existing = await db.domain.findUnique({ where: { host } });
  if (existing && existing.userId !== user.id) redirect(err("/dashboard/domain", "That domain is already connected to another account."));
  await db.domain.upsert({ where: { host }, update: { status: "PENDING_DNS", kind: "OWN", provider }, create: { userId: user.id, host, kind: "OWN", provider, status: "PENDING_DNS" } });
  await audit(user.email, "domain-connect-start", host, user.id);
  redirect("/dashboard/domain?notice=" + encodeURIComponent(`Follow the ${provider} steps below, then press Check connection.`));
}

export async function checkDomainAction(fd: FormData) {
  const user = await requireUser();
  const d = await db.domain.findFirst({ where: { id: str(fd, "id"), userId: user.id } });
  if (!d) redirect(err("/dashboard/domain", "Domain not found."));
  // Simple working model: real DNS verification needs the production domain
  // setup. In test mode we mark the check honestly instead of faking success.
  await audit(user.email, "domain-check-test", d!.host, user.id);
  redirect("/dashboard/domain?notice=" + encodeURIComponent(`Test mode: DNS for ${d!.host} was not really checked. In production this verifies your records and switches the domain to Active.`));
}

function generateContent(site: { name: string; category: string; city: string; services: string }, effects: string[]) {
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
  return {
    headline, about,
    servicesIntro: site.services ? "Our services" : "Ask us about our services",
    offers: effects.includes("offers") ? "Add your current offer here — edit this text with your own offer and dates." : "",
    faq: effects.includes("faq") ? [
      { q: "How do I book?", a: "Call us or message us on WhatsApp. We will confirm your time." },
      { q: "Where are you located?", a: site.city ? `We are in ${site.city}. Call us for directions.` : "Call us for our address and directions." },
      { q: "What are your timings?", a: "Message us on WhatsApp for today's timings." },
    ] : [],
    cta: effects.includes("whatsapp") ? "Book on WhatsApp" : "Call to book",
    generatedNote: "Template-based draft copy (test mode — no live AI connected). Every line is editable.",
  };
}

export async function createSiteAction(fd: FormData) {
  const user = await requireUser();
  const t = await db.template.findUnique({ where: { slug: str(fd, "template") } });
  if (!t || !t.active) redirect(err("/dashboard/builder", "Choose a template first."));
  const name = str(fd, "name").slice(0, 80);
  if (name.length < 2) redirect(err("/dashboard/builder", "Enter your business name."));
  const started = Date.now();
  const basics = { name, category: str(fd, "category").slice(0, 60) || t!.category, city: str(fd, "city").slice(0, 60), services: str(fd, "services").slice(0, 1200) };
  const site = await db.site.create({
    data: {
      userId: user.id, templateId: t!.id, name, category: basics.category, city: basics.city,
      phone: str(fd, "phone").slice(0, 20), whatsapp: str(fd, "whatsapp").slice(0, 20), services: basics.services,
      content: JSON.stringify(generateContent(basics, [])), generationMs: Date.now() - started,
    },
  });
  await audit(user.email, "site-create", site.id, user.id);
  redirect(`/dashboard/builder/${site.id}?notice=${encodeURIComponent("Your draft website is ready. Pick the suggestion cards you like, then publish.")}`);
}

export async function applySuggestionsAction(fd: FormData) {
  const user = await requireUser();
  const site = await db.site.findFirst({ where: { id: str(fd, "siteId"), userId: user.id }, include: { template: true } });
  if (!site) redirect(err("/dashboard/builder", "Website not found."));
  const picked = fd.getAll("suggestion").map(String);
  const all = JSON.parse(site!.template.suggestions) as { id: string; effect: string }[];
  const effects = all.filter((s) => picked.includes(s.id)).map((s) => s.effect);
  const started = Date.now();
  await db.site.update({
    where: { id: site!.id },
    data: { content: JSON.stringify(generateContent(site!, effects)), appliedSuggestions: JSON.stringify(picked), generationMs: Date.now() - started },
  });
  redirect(`/dashboard/builder/${site!.id}?notice=${encodeURIComponent("Suggestions applied. Review the preview below.")}`);
}

export async function saveSiteTextAction(fd: FormData) {
  const user = await requireUser();
  const site = await db.site.findFirst({ where: { id: str(fd, "siteId"), userId: user.id } });
  if (!site) redirect(err("/dashboard/builder", "Website not found."));
  const content = JSON.parse(site!.content || "{}");
  content.headline = str(fd, "headline").slice(0, 160) || content.headline;
  content.about = str(fd, "about").slice(0, 1200) || content.about;
  if (content.offers !== undefined) content.offers = str(fd, "offers").slice(0, 400);
  await db.site.update({ where: { id: site!.id }, data: { content: JSON.stringify(content) } });
  redirect(`/dashboard/builder/${site!.id}?notice=${encodeURIComponent("Your edits are saved.")}`);
}

export async function publishSiteAction(fd: FormData) {
  const user = await requireUser();
  const site = await db.site.findFirst({ where: { id: str(fd, "siteId"), userId: user.id }, include: { template: true } });
  if (!site) redirect(err("/dashboard/builder", "Website not found."));
  // Paid template gate: try-before-buy preview is free, publish needs purchase.
  if (site!.template.tier === "PAID") {
    const owned = await db.templatePurchase.findUnique({ where: { userId_templateId: { userId: user.id, templateId: site!.templateId } } });
    if (!owned) redirect(err(`/dashboard/builder/${site!.id}`, `This is a paid template. Buy ${site!.template.name} (test-mode checkout) to publish — your preview and edits stay saved.`));
  }
  // Website plan gate: publishing needs the Website plan Active.
  const sub = await db.subscription.findFirst({ where: { userId: user.id, status: "ACTIVE", currentPeriodEnd: { gt: new Date() }, plan: { slug: "website" } } });
  if (!sub) redirect(err(`/dashboard/builder/${site!.id}`, "Publishing needs the Website plan Active. Choose it on the Plans page — test-mode checkout, no real payment."));
  let sub_ = site!.subdomain;
  if (!sub_) {
    const reserved = await db.domain.findFirst({ where: { userId: user.id, kind: "SUBDOMAIN", status: "ACTIVE" }, orderBy: { createdAt: "desc" } });
    const reservedSlug = reserved?.host.replace(/\.louisagent\.site$/, "");
    if (reservedSlug && !(await db.site.findUnique({ where: { subdomain: reservedSlug } }))) sub_ = reservedSlug;
  }
  if (!sub_) {
    const base = slugify(site!.name) || "my-business";
    sub_ = base;
    for (let i = 2; await db.site.findUnique({ where: { subdomain: sub_ } }); i++) sub_ = `${base}-${i}`;
  }
  await db.site.update({ where: { id: site!.id }, data: { status: "PUBLISHED", subdomain: sub_ } });
  await db.domain.upsert({
    where: { host: `${sub_}.louisagent.site` },
    update: { status: "ACTIVE" },
    create: { userId: user.id, host: `${sub_}.louisagent.site`, kind: "SUBDOMAIN", status: "ACTIVE" },
  });
  await audit(user.email, "site-publish", site!.id, user.id);
  redirect(`/dashboard/builder/${site!.id}?notice=${encodeURIComponent(`Published. Your website is live at /site/${sub_} in this preview.`)}`);
}

export async function supportAction(fd: FormData) {
  const user = await requireUser();
  const subject = str(fd, "subject").slice(0, 120), body = str(fd, "body").slice(0, 2000);
  if (subject.length < 3 || body.length < 5) redirect(err("/dashboard/support", "Write a subject and a short message."));
  await db.supportTicket.create({ data: { userId: user.id, subject, body } });
  redirect("/dashboard/support?notice=" + encodeURIComponent("Your message reached our team. Replies appear here."));
}

// ---- Admin ----
export async function adminLeadStatusAction(fd: FormData) {
  const admin = await requireAdmin();
  await db.lead.update({ where: { id: str(fd, "id") }, data: { status: str(fd, "status"), assignee: str(fd, "assignee").slice(0, 60), notes: str(fd, "notes").slice(0, 500) } });
  await audit(admin.email, "lead-update", str(fd, "id"), admin.id);
  revalidatePath("/admin/crm"); redirect("/admin/crm?notice=Lead+updated");
}
export async function adminTaskStatusAction(fd: FormData) {
  const admin = await requireAdmin();
  await db.serviceTask.update({ where: { id: str(fd, "id") }, data: { status: str(fd, "status"), assignee: str(fd, "assignee").slice(0, 60), deliveryMode: str(fd, "deliveryMode") || "TEAM", note: str(fd, "note").slice(0, 500) } });
  await audit(admin.email, "service-task-update", str(fd, "id"), admin.id);
  redirect("/admin/crm?notice=Service+status+updated");
}
export async function adminInvoiceAction(fd: FormData) {
  const admin = await requireAdmin();
  const order = await db.order.findUnique({ where: { id: str(fd, "orderId") }, include: { invoice: true } });
  if (!order) redirect(err("/admin/crm", "Order not found."));
  if (!order!.invoice) {
    const count = await db.invoice.count();
    await db.invoice.create({ data: { orderId: order!.id, number: `LA-TEST-${String(count + 1).padStart(4, "0")}`, amountPaise: order!.amountPaise, status: "ISSUED_TEST" } });
  } else {
    await db.invoice.update({ where: { id: order!.invoice.id }, data: { status: str(fd, "status") || order!.invoice.status } });
  }
  await audit(admin.email, "invoice-update", order!.id, admin.id);
  redirect("/admin/crm?notice=Invoice+updated");
}
export async function adminPlanPriceAction(fd: FormData) {
  const admin = await requireAdmin();
  const monthly = Math.max(0, Math.round(Number(fd.get("monthly")) || 0)) * 100;
  const yearly = Math.max(0, Math.round(Number(fd.get("yearly")) || 0)) * 100;
  await db.plan.update({ where: { slug: str(fd, "slug") }, data: { monthlyPaise: monthly, yearlyPaise: yearly, active: fd.get("active") === "on" } });
  await audit(admin.email, "plan-price-edit", str(fd, "slug"), admin.id);
  redirect("/admin/catalog?notice=Plan+updated.+Prices+are+editable+assumptions+until+finalised.");
}
export async function adminTemplateAction(fd: FormData) {
  const admin = await requireAdmin();
  const price = Math.max(0, Math.round(Number(fd.get("price")) || 0)) * 100;
  await db.template.update({ where: { slug: str(fd, "slug") }, data: { pricePaise: price, tier: str(fd, "tier") === "PAID" ? "PAID" : "BASIC", active: fd.get("active") === "on" } });
  await audit(admin.email, "template-edit", str(fd, "slug"), admin.id);
  redirect("/admin/catalog?notice=Template+updated");
}
