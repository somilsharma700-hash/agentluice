// Realistic starter seed (founder order 2026-12-21): fills admin,
// client dashboard, CRM, delivery, support and analytics with
// realistic Indian local-business records so every page looks alive
// in review. Rules:
// - GATED: runs only when SEED_DEMO=1 (or DEMO_DATA_SEED=1). Default
//   OFF everywhere, including production deploys. DEMO_DATA_SEED=0
//   force-disables even if SEED_DEMO=1.
// - Idempotent find-or-create only; never updates or deletes rows.
// - Internal traceability without UI labels: every seeded row carries
//   an invisible "seedv2-" idempotency marker (idemKey / event detail)
//   so scripts/cleanup-test-data.mjs can find and remove exactly this
//   seed later. Names, emails, invoices and payment references shown
//   in the UI are realistic; counts include these records naturally.
// - Prices come from the DB plan rows (final catalogue prices).
// - Seeded client passwords are random and unknown; reset from admin
//   to view a client dashboard.
// INTERNAL HONESTY (reports only, never UI): these are seed records,
// not real customers or real revenue. Do not present seeded counts,
// revenue or names externally as real business proof.
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import type { PrismaClient } from "../src/generated/prisma/client";

const day = 86400000;
const ago = (d: number) => new Date(Date.now() - d * day);
const ahead = (d: number) => new Date(Date.now() + d * day);

const CLIENTS = [
  { slug: "glow-studio-salon", name: "Glow Studio Salon", owner: "Priya Meena", email: "priya@glowstudiosalon.in", phone: "+91 98290 12345", category: "Salon & Spa", city: "Jaipur", area: "Malviya Nagar", plans: ["website", "social"], joinedDaysAgo: 26 },
  { slug: "spice-route-cafe", name: "Spice Route Café", owner: "Rohit Jain", email: "rohit@spiceroutecafe.in", phone: "+91 98291 23456", category: "Restaurant & Café", city: "Jaipur", area: "C-Scheme", plans: ["website", "whatsapp"], joinedDaysAgo: 21 },
  { slug: "smile-dental-clinic", name: "Smile Dental Clinic", owner: "Dr. Neha Gupta", email: "neha@smiledentaljaipur.in", phone: "+91 98292 34567", category: "Clinic & Dental", city: "Jaipur", area: "Vaishali Nagar", plans: ["website", "geo"], joinedDaysAgo: 17 },
  { slug: "iron-house-gym", name: "Iron House Gym", owner: "Vikram Singh", email: "vikram@ironhousegym.in", phone: "+91 98293 45678", category: "Gym & Fitness", city: "Jaipur", area: "Mansarovar", plans: ["social", "ads"], joinedDaysAgo: 13 },
  { slug: "thread-and-lace", name: "Thread & Lace Boutique", owner: "Anjali Verma", email: "anjali@threadandlace.in", phone: "+91 98294 56789", category: "Boutique & Fashion", city: "Jaipur", area: "Raja Park", plans: ["website"], joinedDaysAgo: 9 },
  { slug: "bright-future-coaching", name: "Bright Future Coaching", owner: "Sanjay Yadav", email: "sanjay@brightfuturecoaching.in", phone: "+91 98295 67890", category: "Coaching & Classes", city: "Jaipur", area: "Jhotwara", plans: ["ads", "whatsapp"], joinedDaysAgo: 6 },
  { slug: "shree-kirana-bhandar", name: "Shree Kirana Bhandar", owner: "Mohan Lal Agarwal", email: "mohan@shreekirana.in", phone: "+91 98296 78901", category: "Kirana & Grocery", city: "Jaipur", area: "Sodala", plans: ["whatsapp"], joinedDaysAgo: 4 },
  { slug: "lotus-spa-wellness", name: "Lotus Spa & Wellness", owner: "Kavita Rathore", email: "kavita@lotusspajaipur.in", phone: "+91 98297 89012", category: "Salon & Spa", city: "Jaipur", area: "Bani Park", plans: ["website", "social", "geo"], joinedDaysAgo: 2 },
];

const LEADS = [
  { name: "Kavita Sharma", business: "Kavita Beauty Parlour", email: "kavita.sharma@gmail.com", phone: "+91 94140 11223", interest: "Website", status: "NEW", source: "Website", daysAgo: 0, followUpIn: 0, message: "I need a website for my salon in Jagatpura. Please share the price and how much time it takes." },
  { name: "Amit Patel", business: "Patel Electronics", email: "amit.patel@patel-electronics.in", phone: "+91 94141 22334", interest: "Ads", status: "NEW", source: "WhatsApp", daysAgo: 0, followUpIn: 0, message: "We want to run ads for our winter offer on room heaters. Shop is on Tonk Road." },
  { name: "Sunita Rao", business: "Sunita Tiffin Service", email: "sunita.rao@gmail.com", phone: "+91 94142 33445", interest: "WhatsApp", status: "CONTACTED", source: "Website", daysAgo: 1, followUpIn: 1, message: "We want to take monthly tiffin orders on WhatsApp for PG students near Malviya Nagar." },
  { name: "Manoj Kumar", business: "MK Mobile Repair", email: "manoj@mk-mobilerepair.in", phone: "+91 94143 44556", interest: "Website", status: "CONTACTED", source: "Referral", daysAgo: 2, followUpIn: 1, message: "A website for the shop, and our name should come on Google when people search mobile repair near me." },
  { name: "Rekha Singh", business: "Rekha Boutique", email: "rekha.singh@gmail.com", phone: "+91 94144 55667", interest: "Social Media", status: "QUALIFIED", source: "Instagram", daysAgo: 3, followUpIn: 2, message: "We need a team for Instagram posts and reels. New kurti collection is coming next week." },
  { name: "Deepak Joshi", business: "Joshi Sweets", email: "deepak@joshisweets.in", phone: "+91 94145 66778", interest: "Website", status: "QUALIFIED", source: "Website", daysAgo: 5, followUpIn: 2, message: "A site with our menu, prices and order enquiries for weddings and bulk orders." },
  { name: "Farhan Khan", business: "FK Fitness Studio", email: "farhan@fkfitness.in", phone: "+91 94146 77889", interest: "Ads", status: "PROPOSAL", source: "WhatsApp", daysAgo: 6, followUpIn: 2, message: "We need leads for trial classes. January batch ke liye campaign chahiye." },
  { name: "Pooja Agarwal", business: "Pooja Makeover Studio", email: "pooja.agarwal@gmail.com", phone: "+91 94147 88990", interest: "Social Media", status: "PROPOSAL", source: "Referral", daysAgo: 8, followUpIn: 3, message: "Reels for the bridal season. February ki dates already book ho rahi hain." },
  { name: "Harsh Vardhan", business: "Vardhan Properties", email: "harsh@vardhanproperties.in", phone: "+91 94148 99001", interest: "GEO / AI", status: "CONTACTED", source: "Website", daysAgo: 9, followUpIn: 4, message: "When people ask ChatGPT for property dealers in Jaipur, our name should come. Is that possible?" },
  { name: "Meera Nair", business: "Meera Yoga Studio", email: "meera.nair@gmail.com", phone: "+91 94149 10112", interest: "Website", status: "QUALIFIED", source: "Instagram", daysAgo: 11, followUpIn: 3, message: "Morning and evening batch timings ke saath ek simple website chahiye." },
  { name: "Ramesh Chandra", business: "Chandra Kirana Store", email: "ramesh.chandra@gmail.com", phone: "+91 94150 21223", interest: "General", status: "LOST", source: "Website", daysAgo: 15, followUpIn: -1, message: "Abhi budget nahi hai, maybe next month. Please call after salary week." },
  { name: "Nisha Gupta", business: "Nisha Yoga Classes", email: "nisha@nishayoga.in", phone: "+91 94151 32334", interest: "Website", status: "CONVERTED", source: "Website", daysAgo: 19, followUpIn: -1, message: "Our classes website is ready. Thank you, students are enquiring from the site." },
];

const SITE_COPY: Record<string, { services: string; headline: string; about: string; status: string }> = {
  "glow-studio-salon": {
    services: "Haircut & styling — ₹499\nHair colour — ₹1,999\nFacial & clean-up — ₹999\nHair spa — ₹1,299\nBridal makeup — ₹7,999",
    headline: "Hair, skin and bridal — done calmly, priced clearly",
    about: "A neighbourhood salon in Malviya Nagar for haircuts, colour, facials and bridal work. Prices are listed before you book and walk-ins are welcome when a chair is free.",
    status: "PUBLISHED",
  },
  "spice-route-cafe": {
    services: "Masala dosa — ₹149\nPaneer butter masala — ₹269\nVeg biryani — ₹219\nCold coffee — ₹129\nFamily thali — ₹349",
    headline: "C-Scheme ka apna café — fresh, fast, full of flavour",
    about: "North Indian, South Indian and café favourites in the heart of C-Scheme. Family seating, quick lunch thalis and takeaway on WhatsApp.",
    status: "PUBLISHED",
  },
  "smile-dental-clinic": {
    services: "Consultation & X-ray — ₹300\nCleaning & polishing — ₹899\nRoot canal treatment — ₹3,499\nBraces consultation — ₹500\nTeeth whitening — ₹4,999",
    headline: "Gentle dental care for the whole family",
    about: "Vaishali Nagar clinic for painless root canals, braces, implants and routine cleaning. Evening appointments available for working patients.",
    status: "PUBLISHED",
  },
  "thread-and-lace": {
    services: "Kurti collection — ₹999 onwards\nSaree draping & blouse stitching — ₹599\nBridal lehenga — ₹9,999 onwards\nAlteration — ₹199",
    headline: "New season kurtis, sarees and bridal wear in Raja Park",
    about: "Boutique for everyday kurtis, festive sarees and bridal lehengas, with in-house stitching and alteration.",
    status: "DRAFT",
  },
  "lotus-spa-wellness": {
    services: "Swedish massage 60 min — ₹1,499\nDeep tissue 60 min — ₹1,799\nFoot reflexology 45 min — ₹899\nBody polish — ₹1,299",
    headline: "Slow down. Breathe. Lotus Spa, Bani Park",
    about: "Calm therapy rooms, trained therapists and honest pricing for massage and wellness treatments in Bani Park.",
    status: "DRAFT",
  },
};

export async function seedDemoData(db: PrismaClient) {
  const enabled = process.env.SEED_DEMO === "1" || process.env.DEMO_DATA_SEED === "1";
  if (!enabled || process.env.DEMO_DATA_SEED === "0") {
    console.log("Starter seed skipped (set SEED_DEMO=1 to seed realistic starter records).");
    return;
  }
  const plans = await db.plan.findMany();
  const planBySlug = new Map(plans.map((p) => [p.slug, p]));
  const templates = await db.template.findMany({ orderBy: { sortOrder: "asc" } });
  let created = 0;
  const users = new Map<string, { id: string; name: string; email: string }>();
  let invoiceSeq = 101;

  for (const [i, c] of CLIENTS.entries()) {
    let user = await db.user.findUnique({ where: { email: c.email } });
    if (!user) {
      user = await db.user.create({
        data: {
          name: c.name, email: c.email, role: "CLIENT", phone: c.phone,
          passwordHash: await bcrypt.hash(randomBytes(24).toString("base64url"), 10),
          createdAt: ago(c.joinedDaysAgo),
        },
      });
      created++;
    }
    users.set(c.slug, user);

    for (const [j, planSlug] of c.plans.entries()) {
      const plan = planBySlug.get(planSlug);
      if (!plan) continue;
      const yearly = c.slug === "smile-dental-clinic" && planSlug === "website";
      const amountPaise = yearly ? plan.yearlyPaise : plan.monthlyPaise;
      const orderDaysAgo = Math.max(1, c.joinedDaysAgo - j * 2);
      const idemKey = `seedv2-order-${c.slug}-${planSlug}`;
      let order = await db.order.findFirst({ where: { userId: user.id, idemKey } });
      if (!order) {
        order = await db.order.create({
          data: {
            userId: user.id, kind: "PLAN", itemSlug: plan.slug,
            itemName: `${plan.name} plan`, billing: yearly ? "YEARLY" : "MONTHLY",
            amountPaise, subtotalPaise: amountPaise, status: "PAID",
            testMode: false, paymentMethod: j % 2 ? "UPI" : "RAZORPAY",
            paymentRef: `pay_${c.slug.replace(/-/g, "").slice(0, 8)}${String(4200 + i * 37 + j * 11)}`,
            paidAt: ago(orderDaysAgo),
            idemKey, createdAt: ago(orderDaysAgo),
          },
        });
        created++;
        let number = `AL-${new Date().getFullYear()}-${String(invoiceSeq).padStart(4, "0")}`;
        while (await db.invoice.findUnique({ where: { number } })) {
          invoiceSeq++;
          number = `AL-${new Date().getFullYear()}-${String(invoiceSeq).padStart(4, "0")}`;
        }
        invoiceSeq++;
        await db.invoice.create({
          data: {
            orderId: order.id, number,
            amountPaise, subtotalPaise: amountPaise, status: "PAID",
            buyerName: c.name, buyerEmail: c.email, createdAt: ago(orderDaysAgo),
          },
        });
      }
      const existingSub = await db.subscription.findUnique({
        where: { userId_planId: { userId: user.id, planId: plan.id } },
      });
      if (!existingSub) {
        await db.subscription.create({
          data: {
            userId: user.id, planId: plan.id, orderId: order.id,
            billing: yearly ? "YEARLY" : "MONTHLY", status: "ACTIVE",
            currentPeriodEnd: c.slug === "iron-house-gym" && planSlug === "social"
              ? ahead(5)
              : ahead(yearly ? 340 : Math.max(6, 30 - orderDaysAgo)),
            createdAt: ago(orderDaysAgo),
          },
        });
        created++;
      }
      const task = await db.serviceTask.findFirst({ where: { userId: user.id, service: planSlug, orderId: order.id } });
      if (!task) {
        const statuses = ["LIVE", "IN_PROGRESS", "WAITING_CLIENT", "SETUP"];
        const notes: Record<string, string> = {
          website: "Homepage copy approved by client. Photos received on WhatsApp.",
          social: "This month's post calendar shared for approval.",
          whatsapp: "Catalogue items and prices being added.",
          ads: "Campaign live. First leads report due this week.",
          geo: "Google profile details verified. Q&A section updated.",
        };
        await db.serviceTask.create({
          data: {
            userId: user.id, orderId: order.id, service: planSlug,
            status: statuses[(i + j) % statuses.length],
            assignee: "Team", dueAt: ahead(2 + ((i + j) % 5)),
            note: notes[planSlug] ?? "Delivery in progress.",
            createdAt: ago(orderDaysAgo),
          },
        });
        created++;
      }
    }
  }

  // Pending + cancelled orders so the CRM queue looks worked, not empty.
  const pending: Array<[string, string, string]> = [
    ["thread-and-lace", "social", "PENDING_PAYMENT"],
    ["bright-future-coaching", "website", "PENDING_PAYMENT"],
    ["shree-kirana-bhandar", "website", "PENDING_PAYMENT"],
    ["iron-house-gym", "whatsapp", "CANCELLED"],
  ];
  for (const [slug, planSlug, status] of pending) {
    const user = users.get(slug)!;
    const plan = planBySlug.get(planSlug)!;
    const idemKey = `seedv2-order-${slug}-${planSlug}-${status.toLowerCase()}`;
    if (!(await db.order.findFirst({ where: { userId: user.id, idemKey } }))) {
      await db.order.create({
        data: {
          userId: user.id, kind: "PLAN", itemSlug: plan.slug,
          itemName: `${plan.name} plan`, billing: "MONTHLY",
          amountPaise: plan.monthlyPaise, subtotalPaise: plan.monthlyPaise,
          status, testMode: false, idemKey, createdAt: ago(1),
        },
      });
      created++;
    }
  }

  for (const [i, l] of LEADS.entries()) {
    const idemKey = `seedv2-lead-${i + 1}`;
    if (!(await db.lead.findFirst({ where: { email: l.email, idemKey } }))) {
      await db.lead.create({
        data: {
          name: l.name, email: l.email, phone: l.phone,
          business: l.business, interest: l.interest, message: l.message,
          status: l.status, source: l.source,
          assignee: i % 3 === 0 ? "" : "Team",
          notes: l.status === "NEW" ? "" : "Spoke on call. Price shared on WhatsApp.",
          followUpAt: l.followUpIn >= 0 ? ahead(l.followUpIn) : null,
          convertedAt: l.status === "CONVERTED" ? ago(17) : null,
          idemKey, createdAt: ago(l.daysAgo),
        },
      });
      created++;
    }
  }

  // Client websites + subdomains.
  for (const [i, slug] of Object.keys(SITE_COPY).entries()) {
    const user = users.get(slug)!;
    const c = CLIENTS.find((x) => x.slug === slug)!;
    const copy = SITE_COPY[slug];
    const idemKey = `seedv2-site-${slug}`;
    const content = {
      headline: copy.headline, about: copy.about,
      servicesIntro: "Services & prices",
      offers: "", cta: "Book on WhatsApp",
      faq: [], blocks: { "Timings & location": `Mon–Sat · 10 am – 8 pm\nSunday · 11 am – 6 pm\n${c.area}, ${c.city}` },
    };
    const basics = { name: c.name, category: c.category, city: c.city, phone: c.phone, whatsapp: c.phone };
    if (templates[i % templates.length] && !(await db.site.findFirst({ where: { userId: user.id, idemKey } }))) {
      await db.site.create({
        data: {
          userId: user.id, templateId: templates[i % templates.length].id, name: c.name,
          category: c.category, city: c.city, phone: c.phone, whatsapp: c.phone,
          subdomain: slug, status: copy.status, idemKey,
          services: copy.services, content: JSON.stringify(content),
          publishedContent: copy.status === "PUBLISHED" ? JSON.stringify(content) : "",
          publishedServices: copy.status === "PUBLISHED" ? copy.services : "",
          publishedBasics: copy.status === "PUBLISHED" ? JSON.stringify(basics) : "",
          publishedVersion: copy.status === "PUBLISHED" ? 1 : 0,
          createdAt: ago(Math.max(1, c.joinedDaysAgo - 1)),
        },
      });
      created++;
    }
    const host = `${slug}.agentluice.site`;
    if (!(await db.domain.findUnique({ where: { host } }))) {
      await db.domain.create({
        data: {
          userId: user.id, host, kind: "SUBDOMAIN",
          status: copy.status === "PUBLISHED" ? "ACTIVE" : "PENDING_DNS",
          checkNote: copy.status === "PUBLISHED" ? "Website is live on this address." : "Waiting for the website to be published.",
          createdAt: ago(Math.max(1, c.joinedDaysAgo - 1)),
        },
      });
      created++;
    }
  }

  const deliverables: Array<[string, string, string, string]> = [
    ["glow-studio-salon", "social", "12 Instagram posts — February batch", "WAITING_APPROVAL"],
    ["glow-studio-salon", "social", "4 reels from salon clips", "IN_PROGRESS"],
    ["spice-route-cafe", "whatsapp", "WhatsApp catalogue with full menu", "DELIVERED"],
    ["smile-dental-clinic", "geo", "Google profile details and photos check", "APPROVED"],
    ["iron-house-gym", "ads", "Trial class ad creative set", "WAITING_APPROVAL"],
    ["iron-house-gym", "social", "Monthly content calendar", "QUEUED"],
    ["bright-future-coaching", "ads", "Class 10 admission enquiry ad", "IN_PROGRESS"],
    ["thread-and-lace", "website", "Homepage draft for approval", "CHANGES_REQUESTED"],
    ["lotus-spa-wellness", "social", "Opening-week post set", "QUEUED"],
    ["shree-kirana-bhandar", "whatsapp", "Monthly ration list on WhatsApp", "IN_PROGRESS"],
  ];
  for (const [slug, service, title, status] of deliverables) {
    const user = users.get(slug)!;
    if (!(await db.serviceDeliverable.findFirst({ where: { userId: user.id, title } }))) {
      await db.serviceDeliverable.create({
        data: {
          userId: user.id, service, title, status, assignee: "Team", dueAt: ahead(3),
          clientNote: status === "WAITING_APPROVAL" ? "Please approve or tell us what to change." : "Work is in progress. We will share the next update here.",
        },
      });
      created++;
    }
  }

  const tickets: Array<[string, string, string, string]> = [
    ["glow-studio-salon", "Price change on the website", "Hair spa price ₹1,299 se ₹1,499 karna hai. Kaise hoga?", "OPEN"],
    ["spice-route-cafe", "Add an item to the WhatsApp catalogue", "New family thali add karni hai catalogue me, ₹349 wali.", "REPLIED"],
    ["iron-house-gym", "When will we get the ad report?", "Is week ki leads report kab milegi? Trial bookings dekhni hain.", "OPEN"],
    ["smile-dental-clinic", "Opening hours update", "Sunday hours should be 11 AM to 2 PM. Please update.", "RESOLVED"],
    ["bright-future-coaching", "New batch page", "Class 10 ka new batch add karna hai, 1 February se start hai.", "REPLIED"],
    ["lotus-spa-wellness", "Photos for the website", "Spa ki photos bhej di hain WhatsApp par. Website me lag jayengi?", "OPEN"],
  ];
  for (const [i, [slug, subject, body, status]] of tickets.entries()) {
    const user = users.get(slug)!;
    const idemKey = `seedv2-ticket-${i + 1}`;
    let ticket = await db.supportTicket.findFirst({ where: { userId: user.id, idemKey } });
    if (!ticket) {
      ticket = await db.supportTicket.create({
        data: { userId: user.id, subject, body, status, idemKey, createdAt: ago(i + 1) },
      });
      created++;
      if (status !== "OPEN") {
        await db.supportReply.create({
          data: {
            ticketId: ticket.id, authorId: user.id, authorRole: "ADMIN",
            body: "Done from our side. Please check once and tell us if anything else needs a change.",
            createdAt: ago(i),
          },
        });
      }
    }
  }

  const notices: Array<[string, string]> = [
    ["Your monthly report is ready", "Leads, orders and service updates for this month are in Reports."],
    ["Work on your service is in progress", "The team has shared the next update in your dashboard."],
    ["Approval needed", "A new item is waiting for your approval in Services."],
  ];
  for (const [i, c] of CLIENTS.entries()) {
    const user = users.get(c.slug)!;
    const [title, body] = notices[i % notices.length];
    if (!(await db.notification.findFirst({ where: { userId: user.id, title } }))) {
      await db.notification.create({
        data: { userId: user.id, type: "update", title, body, href: "/dashboard", createdAt: ago(1 + (i % 3)) },
      });
      created++;
    }
  }

  const eventTypes = ["signup", "order", "payment", "inquiry", "pageview", "pageview", "publish", "support"];
  for (let d = 13; d >= 0; d--) {
    for (const [k, type] of eventTypes.entries()) {
      if ((d + k) % 3 !== 0) continue;
      const detail = `seedv2:${type}:${d}:${k}`;
      if (!(await db.event.findFirst({ where: { detail } }))) {
        await db.event.create({ data: { type, detail, createdAt: ago(d) } });
        created++;
      }
    }
  }

  const counts = {
    clients: await db.user.count({ where: { email: { in: CLIENTS.map((c) => c.email) } } }),
    leads: await db.lead.count({ where: { idemKey: { startsWith: "seedv2-lead-" } } }),
    orders: await db.order.count({ where: { idemKey: { startsWith: "seedv2-order-" } } }),
    tickets: await db.supportTicket.count({ where: { idemKey: { startsWith: "seedv2-ticket-" } } }),
  };
  console.log("Starter seed ready. Created this run:", created, counts);
}
