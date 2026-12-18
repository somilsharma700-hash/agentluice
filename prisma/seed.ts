import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import bcrypt from "bcryptjs";
import templates from "./template-seed.json";

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL ?? "file:./dev.db",
});
const db = new PrismaClient({ adapter });

const PLANS = [
  // Bundles first (sortOrder 1-3), then single plans
  {
    slug: "shuruaat-bundle", name: "Shuruaat Bundle", kind: "BUNDLE",
    service: null, includedServices: ["website", "whatsapp"],
    tagline: "Website + WhatsApp — dukaan online laane ki shuruaat",
    monthlyPaise: 199900, yearlyMultiplier: 11, sortOrder: 1,
    features: ["AI website builder + free subdomain", "WhatsApp setup + message templates", "Domain aur number aapke naam par", "Kaam ki progress dashboard me"],
    exclusions: ["WhatsApp message kharcha wallet se alag", "Paid design alag se"],
  },
  {
    slug: "badhat-bundle", name: "Badhat Bundle", kind: "BUNDLE",
    service: null, includedServices: ["website", "whatsapp", "social"],
    tagline: "Website + WhatsApp + Social Media — graahak badhane wala pack",
    monthlyPaise: 699900, yearlyMultiplier: 11, sortOrder: 2,
    features: ["Shuruaat Bundle ki sab cheezein", "Mahine ke 8 social media post", "Post calendar approval ke saath", "Profile sudhaar (bio, photo, highlights)"],
    exclusions: ["WhatsApp message kharcha alag", "Reel shoot aur roz ke reply alag se"],
  },
  {
    slug: "poora-bundle", name: "Poora Bundle", kind: "BUNDLE",
    service: null, includedServices: ["website", "whatsapp", "social", "ads"],
    tagline: "Chaaron service ek saath — poori dukaan online",
    monthlyPaise: 1199900, yearlyMultiplier: 11, sortOrder: 3,
    features: ["Badhat Bundle ki sab cheezein", "1 platform par Ads campaign management", "Har service ki progress ek khate me", "Bundle renewal ek saath, ek bill"],
    exclusions: ["Ad ka paisa seedha Meta/Google ko aap denge", "WhatsApp message kharcha alag"],
  },
  {
    slug: "website", name: "Website", kind: "SINGLE", service: "website",
    includedServices: ["website"],
    tagline: "Taiyaar jawab do, website banao — kareeb 9 minute ka target",
    monthlyPaise: 99900, yearlyMultiplier: 10, sortOrder: 4,
    features: ["AI website builder (design + taiyaar jawab)", "Free subdomain (aapkidukaan.louisagent)", "Mahine me 2 assisted edit", "WhatsApp booking button"],
    exclusions: ["Apna .com domain alag se", "Paid design alag se"],
  },
  {
    slug: "whatsapp", name: "WhatsApp", kind: "SINGLE", service: "whatsapp",
    includedServices: ["whatsapp"],
    tagline: "Offer aur reminder WhatsApp par, number aapke naam par",
    monthlyPaise: 149900, yearlyMultiplier: 11, sortOrder: 5,
    features: ["WhatsApp Business setup", "Message templates banana + approval", "Prepaid wallet se message kharcha saaf dikhega"],
    exclusions: ["Message kharcha: marketing ~₹1.10, utility ~₹0.20 per message"],
  },
  {
    slug: "social-media", name: "Social Media", kind: "SINGLE", service: "social",
    includedServices: ["social"],
    tagline: "Mahine ke 8 post, calendar pehle approval ke liye",
    monthlyPaise: 499900, yearlyMultiplier: 11, sortOrder: 6,
    features: ["Mahine ke 8 post (design + likhai)", "Post calendar approval ke saath", "Profile sudhaar"],
    exclusions: ["Reel shoot alag se", "Roz comment/DM reply alag se"],
  },
  {
    slug: "ads", name: "Ads", kind: "SINGLE", service: "ads",
    includedServices: ["ads"],
    tagline: "1 platform par campaign hum sambhalenge, ad account aapka",
    monthlyPaise: 599900, yearlyMultiplier: 11, sortOrder: 7,
    features: ["1 platform (Meta ya Google) campaign management", "Ad design + likhai", "Mahine ki report aasan bhasha me"],
    exclusions: ["Ad ka paisa seedha Meta/Google ko aap denge (kam se kam ₹10,000/mahina salah)"],
  },
];

async function main() {
  for (const p of PLANS) {
    await db.plan.upsert({
      where: { slug: p.slug },
      create: {
        ...p,
        includedServices: JSON.stringify(p.includedServices),
        features: JSON.stringify(p.features),
        exclusions: JSON.stringify(p.exclusions),
      },
      update: {
        name: p.name, tagline: p.tagline, sortOrder: p.sortOrder,
        includedServices: JSON.stringify(p.includedServices),
        features: JSON.stringify(p.features),
        exclusions: JSON.stringify(p.exclusions),
      },
    });
  }

  for (const t of templates) {
    await db.template.upsert({
      where: { slug: t.slug },
      create: {
        slug: t.slug, name: t.name, businessType: t.businessType,
        description: t.description, pricePaise: t.priceRupees * 100,
        isPaid: t.isPaid, palette: JSON.stringify(t.palette),
        layout: t.layout, chips: JSON.stringify(t.chips),
        headline: t.headline, about: t.about,
      },
      update: {
        name: t.name, description: t.description,
        palette: JSON.stringify(t.palette), layout: t.layout,
        chips: JSON.stringify(t.chips), headline: t.headline, about: t.about,
      },
    });
  }

  const admin = await db.user.upsert({
    where: { email: "admin@louisagent.in" },
    create: {
      name: "Louis Agent Team (Demo Admin)", email: "admin@louisagent.in",
      phone: "9999999999", passwordHash: await bcrypt.hash("Admin@12345", 10),
      role: "ADMIN",
    },
    update: {},
  });

  const demo = await db.user.upsert({
    where: { email: "demo@louisagent.in" },
    create: {
      name: "Demo Dukaan-daar", email: "demo@louisagent.in",
      phone: "9876543210", businessName: "Demo Salon",
      passwordHash: await bcrypt.hash("Demo@12345", 10), role: "CLIENT",
    },
    update: {},
  });

  const websitePlan = await db.plan.findUnique({ where: { slug: "website" } });
  const existingOrder = await db.order.findFirst({ where: { userId: demo.id } });
  if (!existingOrder && websitePlan) {
    const now = new Date();
    const end = new Date(now); end.setMonth(end.getMonth() + 1);
    const order = await db.order.create({
      data: {
        userId: demo.id, kind: "PLAN", planId: websitePlan.id, period: "monthly",
        label: "Website (mahina wala)", includedServices: '["website"]',
        planPaise: 99900, setupPaise: 199900, totalPaise: 299800,
        status: "PAID", paidAt: now, paymentRef: "test_seed",
        idempotencyKey: "seed-demo-order-1",
      },
    });
    const base = Math.round(299800 / 1.18);
    const gst = 299800 - base;
    await db.invoice.create({
      data: {
        number: `LA-${now.getFullYear()}-0001`, userId: demo.id, orderId: order.id,
        label: order.label, includedServices: '["website"]',
        basePaise: base, cgstPaise: Math.floor(gst / 2),
        sgstPaise: gst - Math.floor(gst / 2), totalPaise: 299800,
      },
    });
    await db.subscription.create({
      data: {
        userId: demo.id, service: "website", sourceLabel: "Website",
        sourceOrderId: order.id, status: "ACTIVE", currentPeriodEnd: end,
      },
    });
    await db.deliveryTask.create({
      data: {
        userId: demo.id, service: "website", title: "Website setup",
        detail: "Builder se website banakar live karne me madad", status: "IN_PROGRESS",
      },
    });
    const salon = await db.template.findFirst({ where: { businessType: "salon" } });
    if (salon) {
      const answers = {
        businessName: "Demo Salon", businessType: "salon", area: "Malviya Nagar, Jaipur",
        whatsapp: "9876543210", language: "Hinglish",
        services: ["Haircut ₹299 se shuru", "Beard trim", "Facial"],
      };
      const content = {
        ...answers,
        headline: "Demo Salon — Malviya Nagar me baal katai ka bharosa",
        about: "Demo Salon Jaipur ke Malviya Nagar me hai. Saaf-suthri jagah, sahi keemat, WhatsApp par booking.",
        timing: "Roz subah 10 baje se raat 9 baje tak",
        services: answers.services.map((s) => ({
          title: s, detail: "WhatsApp par booking karein.",
        })),
        palette: JSON.parse(salon.palette), layout: salon.layout,
        generatedBy: "template-generator (test mode)",
      };
      await db.builderProject.create({
        data: {
          userId: demo.id, templateId: salon.id, name: "Demo Salon",
          answers: JSON.stringify(answers), content: JSON.stringify(content),
          status: "PUBLISHED", subdomain: "demo-salon", publishedAt: now,
        },
      });
      await db.domain.create({
        data: { userId: demo.id, hostname: "demo-salon", type: "SUBDOMAIN", status: "ACTIVE" },
      });
    }
  }

  const inquiryCount = await db.inquiry.count();
  if (inquiryCount === 0) {
    await db.inquiry.create({
      data: {
        name: "Sample Poochtaachh", phone: "9812345678", business: "Sample Cafe",
        interest: "bundle",
        message: "Mujhe Shuruaat Bundle ke baare me jaanna hai. (Seed sample)",
        status: "NEW",
      },
    });
  }

  console.log("Seed done. Admin:", admin.email, "| Demo client:", demo.email);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => db.$disconnect());
