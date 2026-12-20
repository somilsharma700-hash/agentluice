// Demo seed data (owner order 2026-12-20): admin panel + client dashboard
// bhara hua dikhe demo/review ke liye. Rules:
// - Har record clearly labelled demo: client/lead naam me "(Demo)",
//   emails @example.com, invoice LA-DEMO-*, paymentRef demo-seed-*.
// - Public site par koi fake customer claim nahi: demo sites DRAFT only,
//   koi testimonial/rating/stat nahi, phone masked (98XXXXXX..).
// - Existing QA/real data untouched: find-or-create only, kabhi update/
//   delete nahi. Re-run idempotent hai.
// - Prices DB plan rows se (final prices wahi jo catalogue me hain).
// - Band karna ho to DEMO_DATA_SEED=0. Demo orders testMode=false hain
//   taaki analytics/MRR demo me bhara dikhe — naam me (Demo) saaf hai,
//   ye real revenue nahi hai.
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import type { PrismaClient } from "../src/generated/prisma/client";

const day = 86400000;
const ago = (d: number) => new Date(Date.now() - d * day);
const ahead = (d: number) => new Date(Date.now() + d * day);

const CLIENTS = [
  { slug: "glow-salon", name: "Glow Studio Salon (Demo)", owner: "Priya Meena", category: "Salon & Spa", city: "Jaipur", plans: ["website", "social"], joinedDaysAgo: 24 },
  { slug: "spice-route", name: "Spice Route Restaurant (Demo)", owner: "Rohit Jain", category: "Restaurant & Café", city: "Jaipur", plans: ["website", "whatsapp"], joinedDaysAgo: 19 },
  { slug: "smile-dental", name: "Smile Dental Clinic (Demo)", owner: "Dr. Neha Gupta", category: "Clinic & Dental", city: "Jaipur", plans: ["website", "geo"], joinedDaysAgo: 15 },
  { slug: "iron-house", name: "Iron House Gym (Demo)", owner: "Vikram Singh", category: "Gym & Fitness", city: "Jaipur", plans: ["social", "ads"], joinedDaysAgo: 11 },
  { slug: "thread-boutique", name: "Thread & Lace Boutique (Demo)", owner: "Anjali Verma", category: "Boutique & Fashion", city: "Jaipur", plans: ["website"], joinedDaysAgo: 7 },
  { slug: "bright-coaching", name: "Bright Future Coaching (Demo)", owner: "Sanjay Yadav", category: "Coaching & Classes", city: "Jaipur", plans: ["ads", "whatsapp"], joinedDaysAgo: 4 },
];

const LEADS = [
  { name: "Kavita Sharma (Demo)", business: "Kavita Beauty Parlour (Demo)", interest: "Website", status: "NEW", source: "Website", daysAgo: 0, followUpIn: 0, message: "Website chahiye salon ke liye, price batao." },
  { name: "Amit Patel (Demo)", business: "Patel Electronics (Demo)", interest: "Ads", status: "NEW", source: "WhatsApp", daysAgo: 1, followUpIn: 0, message: "Diwali offer ke ads chalane hain." },
  { name: "Sunita Rao (Demo)", business: "Sunita Tiffin Service (Demo)", interest: "WhatsApp", status: "CONTACTED", source: "Website", daysAgo: 2, followUpIn: 1, message: "WhatsApp par order lena hai." },
  { name: "Manoj Kumar (Demo)", business: "MK Mobile Repair (Demo)", interest: "Website", status: "CONTACTED", source: "Referral", daysAgo: 3, followUpIn: 1, message: "Dukaan ki website aur Google par naam." },
  { name: "Rekha Singh (Demo)", business: "Rekha Boutique (Demo)", interest: "Social Media", status: "QUALIFIED", source: "Instagram", daysAgo: 5, followUpIn: 2, message: "Instagram posts ke liye team chahiye." },
  { name: "Deepak Joshi (Demo)", business: "Joshi Sweets (Demo)", interest: "Website", status: "QUALIFIED", source: "Website", daysAgo: 6, followUpIn: 3, message: "Menu aur order enquiry wali site." },
  { name: "Farhan Khan (Demo)", business: "FK Fitness Studio (Demo)", interest: "Ads", status: "PROPOSAL", source: "WhatsApp", daysAgo: 8, followUpIn: 2, message: "Trial class ke leads chahiye." },
  { name: "Pooja Agarwal (Demo)", business: "Pooja Makeover Studio (Demo)", interest: "Social Media", status: "PROPOSAL", source: "Referral", daysAgo: 10, followUpIn: 4, message: "Bridal season ke liye reels." },
  { name: "Ramesh Chandra (Demo)", business: "Chandra Kirana Store (Demo)", interest: "General", status: "LOST", source: "Website", daysAgo: 14, followUpIn: -1, message: "Abhi budget nahi hai, baad me." },
  { name: "Nisha Gupta (Demo)", business: "Nisha Yoga Classes (Demo)", interest: "Website", status: "CONVERTED", source: "Website", daysAgo: 18, followUpIn: -1, message: "Classes ki website ban gayi." },
];

export async function seedDemoData(db: PrismaClient) {
  if (process.env.DEMO_DATA_SEED === "0") {
    console.log("Demo data seed skipped (DEMO_DATA_SEED=0).");
    return;
  }
  const plans = await db.plan.findMany();
  const planBySlug = new Map(plans.map((p) => [p.slug, p]));
  const templates = await db.template.findMany({ orderBy: { sortOrder: "asc" } });
  let created = 0;
  const users = new Map<string, { id: string; name: string; email: string }>();

  for (const [i, c] of CLIENTS.entries()) {
    const email = `demo.${c.slug}@example.com`;
    let user = await db.user.findUnique({ where: { email } });
    if (!user) {
      user = await db.user.create({
        data: {
          name: c.name, email, role: "CLIENT",
          phone: `98XXXXXX${String(i + 1).padStart(2, "0")}`,
          // Random unknown password: koi known demo credential nahi.
          // Owner admin se reset karke client dashboard dekh sakta hai.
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
      const yearly = c.slug === "smile-dental" && planSlug === "website";
      const amountPaise = yearly ? plan.yearlyPaise : plan.monthlyPaise;
      const orderDaysAgo = Math.max(1, c.joinedDaysAgo - j * 2);
      const idemKey = `demo-seed-order-${c.slug}-${planSlug}`;
      let order = await db.order.findFirst({ where: { userId: user.id, idemKey } });
      if (!order) {
        order = await db.order.create({
          data: {
            userId: user.id, kind: "PLAN", itemSlug: plan.slug,
            itemName: `${plan.name} plan`, billing: yearly ? "YEARLY" : "MONTHLY",
            amountPaise, subtotalPaise: amountPaise, status: "PAID",
            testMode: false, paymentRef: `demo-seed-${c.slug}-${planSlug}`,
            idemKey, createdAt: ago(orderDaysAgo),
          },
        });
        created++;
        await db.invoice.create({
          data: {
            orderId: order.id,
            number: `LA-DEMO-${String(i * 3 + j + 1).padStart(4, "0")}`,
            amountPaise, subtotalPaise: amountPaise, status: "PAID",
            buyerName: c.name, buyerEmail: email, createdAt: ago(orderDaysAgo),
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
            // Ek demo plan jald expire hoga taaki renewal queue dikhe.
            currentPeriodEnd: c.slug === "iron-house" && planSlug === "social"
              ? ahead(5)
              : ahead(yearly ? 340 : 30 - orderDaysAgo),
            createdAt: ago(orderDaysAgo),
          },
        });
        created++;
      }
      const task = await db.serviceTask.findFirst({ where: { userId: user.id, service: planSlug, orderId: order.id } });
      if (!task) {
        const statuses = ["LIVE", "IN_PROGRESS", "WAITING_CLIENT", "SETUP"];
        await db.serviceTask.create({
          data: {
            userId: user.id, orderId: order.id, service: planSlug,
            status: statuses[(i + j) % statuses.length],
            assignee: "Team", dueAt: ahead(2 + ((i + j) % 5)),
            note: "Demo task — team delivery yahan track hoti hai.",
            createdAt: ago(orderDaysAgo),
          },
        });
        created++;
      }
    }
  }

  // Pending + cancelled demo orders (CRM queue bhara dikhe).
  const pending: Array<[string, string, string]> = [
    ["thread-boutique", "social", "PENDING_PAYMENT"],
    ["bright-coaching", "website", "PENDING_PAYMENT"],
    ["iron-house", "whatsapp", "CANCELLED"],
  ];
  for (const [slug, planSlug, status] of pending) {
    const user = users.get(slug)!;
    const plan = planBySlug.get(planSlug)!;
    const idemKey = `demo-seed-order-${slug}-${planSlug}-${status.toLowerCase()}`;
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
    const email = `demo.lead${i + 1}@example.com`;
    const idemKey = `demo-seed-lead-${i + 1}`;
    if (!(await db.lead.findFirst({ where: { email, idemKey } }))) {
      await db.lead.create({
        data: {
          name: l.name, email, phone: `97XXXXXX${String(i + 1).padStart(2, "0")}`,
          business: l.business, interest: l.interest, message: l.message,
          status: l.status, source: l.source, assignee: "Team",
          notes: "Demo lead — seed data.",
          followUpAt: l.followUpIn >= 0 ? ahead(l.followUpIn) : null,
          idemKey, createdAt: ago(l.daysAgo),
        },
      });
      created++;
    }
  }

  // Draft demo sites (public nahi) — client dashboard builder bhara dikhe.
  for (const [i, slug] of ["glow-salon", "spice-route", "thread-boutique"].entries()) {
    const user = users.get(slug)!;
    const c = CLIENTS.find((x) => x.slug === slug)!;
    const idemKey = `demo-seed-site-${slug}`;
    if (templates[i] && !(await db.site.findFirst({ where: { userId: user.id, idemKey } }))) {
      await db.site.create({
        data: {
          userId: user.id, templateId: templates[i].id, name: c.name,
          category: c.category, city: c.city, status: "DRAFT", idemKey,
          services: "Demo service — price client khud bharega",
          content: JSON.stringify({ headline: `${c.name} — demo draft`, demoLabel: "Demo draft by AgentLuice seed data." }),
          createdAt: ago(c.joinedDaysAgo - 1),
        },
      });
      created++;
    }
    const host = `demo-${slug}.agentluice.site`;
    if (!(await db.domain.findUnique({ where: { host } }))) {
      await db.domain.create({
        data: { userId: user.id, host, kind: "SUBDOMAIN", status: "PENDING_DNS", checkNote: "Demo domain — seed data.", createdAt: ago(c.joinedDaysAgo - 1) },
      });
      created++;
    }
  }

  const deliverables: Array<[string, string, string, string]> = [
    ["glow-salon", "social", "12 Instagram posts — demo batch", "WAITING_APPROVAL"],
    ["glow-salon", "social", "4 reels from salon clips — demo", "IN_PROGRESS"],
    ["spice-route", "whatsapp", "WhatsApp catalogue setup — demo", "DELIVERED"],
    ["smile-dental", "geo", "Google profile details check — demo", "APPROVED"],
    ["iron-house", "ads", "Trial class ad creative set — demo", "WAITING_APPROVAL"],
    ["iron-house", "social", "Monthly content calendar — demo", "QUEUED"],
    ["bright-coaching", "ads", "Admission enquiry ad — demo", "IN_PROGRESS"],
    ["thread-boutique", "website", "Homepage draft review — demo", "CHANGES_REQUESTED"],
  ];
  for (const [slug, service, title, status] of deliverables) {
    const user = users.get(slug)!;
    if (!(await db.serviceDeliverable.findFirst({ where: { userId: user.id, title } }))) {
      await db.serviceDeliverable.create({
        data: { userId: user.id, service, title, status, assignee: "Team", dueAt: ahead(3), clientNote: "Demo deliverable — seed data." },
      });
      created++;
    }
  }

  const tickets: Array<[string, string, string, string]> = [
    ["glow-salon", "Website par price change karna hai (Demo)", "Hair spa ka price badalna hai, kaise hoga?", "OPEN"],
    ["spice-route", "WhatsApp catalogue me item add (Demo)", "Naya thali item catalogue me jodna hai.", "REPLIED"],
    ["iron-house", "Ad report kab milegi? (Demo)", "Is hafte ke leads ki report chahiye.", "OPEN"],
    ["smile-dental", "Timing update (Demo)", "Sunday timing 11 se 2 karni hai.", "RESOLVED"],
    ["bright-coaching", "Naya batch page (Demo)", "Class 10 ka naya batch add karna hai.", "REPLIED"],
  ];
  for (const [i, [slug, subject, body, status]] of tickets.entries()) {
    const user = users.get(slug)!;
    const idemKey = `demo-seed-ticket-${i + 1}`;
    let ticket = await db.supportTicket.findFirst({ where: { userId: user.id, idemKey } });
    if (!ticket) {
      ticket = await db.supportTicket.create({
        data: { userId: user.id, subject, body, status, idemKey, createdAt: ago(i + 1) },
      });
      created++;
      if (status !== "OPEN") {
        await db.supportReply.create({
          data: { ticketId: ticket.id, authorId: user.id, authorRole: "ADMIN", body: "Demo reply — team yahan jawab deti hai.", createdAt: ago(i) },
        });
      }
    }
  }

  // Notifications + analytics events (demo labelled detail me).
  for (const c of CLIENTS) {
    const user = users.get(c.slug)!;
    const title = "Demo update: aapki service par kaam chal raha hai";
    if (!(await db.notification.findFirst({ where: { userId: user.id, title } }))) {
      await db.notification.create({
        data: { userId: user.id, type: "demo", title, body: "Ye demo seed notification hai.", href: "/dashboard", createdAt: ago(1) },
      });
      created++;
    }
  }
  const eventTypes = ["signup", "order", "payment", "inquiry", "pageview", "pageview", "publish", "support"];
  for (let d = 13; d >= 0; d--) {
    for (const [k, type] of eventTypes.entries()) {
      if ((d + k) % 3 !== 0) continue;
      const detail = `demo-seed:${type}:${d}:${k}`;
      if (!(await db.event.findFirst({ where: { detail } }))) {
        await db.event.create({ data: { type, detail, createdAt: ago(d) } });
        created++;
      }
    }
  }

  const counts = {
    demoClients: await db.user.count({ where: { email: { startsWith: "demo.", endsWith: "@example.com" } } }),
    demoLeads: await db.lead.count({ where: { email: { startsWith: "demo.lead" } } }),
    demoOrders: await db.order.count({ where: { idemKey: { startsWith: "demo-seed-order-" } } }),
    demoTickets: await db.supportTicket.count({ where: { idemKey: { startsWith: "demo-seed-ticket-" } } }),
  };
  console.log("Demo seed data ready (labelled Demo, existing data untouched). Created this run:", created, counts);
}
