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
// - PHONES (Guardian 2026-12-21): India has NO regulator-reserved
//   fictional mobile range, so every valid 6-9-starting 10-digit
//   number may belong to a real subscriber — the old sequential
//   9829x/9414x numbers could WhatsApp/call strangers. Seeded phones
//   therefore use the +91 500xx series: 5-starting numbers are not
//   valid Indian mobiles (and no STD 500 was found in numbering
//   lists), so tel:/wa.me taps cannot reach a mobile subscriber,
//   while the 5+5 grouping still reads normally at a glance.
//   TRADEOFF: close inspection sees the shared 500 prefix, and the
//   builder's publish check (6-9 rule) will ask for a real number
//   before a seeded site is re-published. Safety over perfect
//   realism. The 500 prefix doubles as a cleanup marker: no real
//   client can register it through the UI's own validation.
// INTERNAL HONESTY (reports only, never UI): these are seed records,
// not real customers or real revenue. Do not present seeded counts,
// revenue or names externally as real business proof.
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import type { PrismaClient } from "../src/generated/prisma/client";

const day = 86400000;
// Deterministic per-row time jitter: seeded rows must not all share
// the seed-run clock time (the old ago(d) gave every row the exact
// same time of day, and related rows the identical instant — an
// obvious seed tell in CRM/orders/tickets). Same key -> same offset
// on every run, so re-seeding a fresh DB reproduces the same shape.
const hash = (key: string) => {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
};
// A past moment `d` days ago at a varied business-hours time
// (04:xx-13:xx UTC = 09:30-18:30 IST). d=0 -> earlier today.
const stamp = (d: number, key: string) => {
  const h = hash(key);
  if (d <= 0) return new Date(Date.now() - (17 + (h % 383)) * 60000);
  const t = new Date(Date.now() - d * day);
  t.setUTCHours(4 + (h % 10), (h >> 4) % 60, (h >> 10) % 60, 0);
  return t;
};
const aheadAt = (d: number, key: string) => {
  const h = hash(key);
  if (d <= 0) return businessClamp(new Date(Date.now() + (47 + (h % 293)) * 60000), key);
  const t = new Date(Date.now() + d * day);
  t.setUTCHours(4 + (h % 10), (h >> 4) % 60, (h >> 10) % 60, 0);
  return t;
};
const plusMin = (t: Date, key: string, lo: number, span: number) =>
  new Date(t.getTime() + (lo + (hash(key) % span)) * 60000 + ((hash(key) >> 8) % 60) * 1000);
// Keep derived moments inside plausible IST business hours: an
// order "placed" at 02:47 IST or a follow-up due 01:42 IST reads
// as generated. Night moments move to the next morning.
const businessClamp = (t: Date, key: string) => {
  const ist = new Date(t.getTime() + 330 * 60000);
  const h = ist.getUTCHours();
  if (h >= 8 && h < 21) return t;
  if (h >= 21) ist.setUTCDate(ist.getUTCDate() + 1);
  ist.setUTCHours(9 + (hash(key) % 3), (hash(key) >> 4) % 60, (hash(key) >> 10) % 60, 0);
  return new Date(ist.getTime() - 330 * 60000);
};
const capPast = (t: Date, key: string) => {
  const latest = Date.now() - (47 + (hash(key) % 240)) * 60000;
  return t.getTime() > latest ? new Date(latest) : t;
};

const CLIENTS = [
  { slug: "glow-studio-salon", name: "Glow Studio Salon", owner: "Priya Meena", email: "priya@glowstudiosalon.in", phone: "+91 50047 39218", category: "Salon & Spa", city: "Jaipur", area: "Malviya Nagar", plans: ["website", "social"], joinedDaysAgo: 26 },
  { slug: "spice-route-cafe", name: "Spice Route Café", owner: "Rohit Jain", email: "rohit@spiceroutecafe.in", phone: "+91 50083 61724", category: "Restaurant & Café", city: "Jaipur", area: "C-Scheme", plans: ["website", "whatsapp"], joinedDaysAgo: 21 },
  { slug: "smile-dental-clinic", name: "Smile Dental Clinic", owner: "Dr. Neha Gupta", email: "neha@smiledentaljaipur.in", phone: "+91 50029 84561", category: "Clinic & Dental", city: "Jaipur", area: "Vaishali Nagar", plans: ["website", "geo"], joinedDaysAgo: 17 },
  { slug: "iron-house-gym", name: "Iron House Gym", owner: "Vikram Singh", email: "vikram@ironhousegym.in", phone: "+91 50064 27395", category: "Gym & Fitness", city: "Jaipur", area: "Mansarovar", plans: ["social", "ads"], joinedDaysAgo: 13 },
  { slug: "thread-and-lace", name: "Thread & Lace Boutique", owner: "Anjali Verma", email: "anjali@threadandlace.in", phone: "+91 50018 73942", category: "Boutique & Fashion", city: "Jaipur", area: "Raja Park", plans: ["website"], joinedDaysAgo: 9 },
  { slug: "bright-future-coaching", name: "Bright Future Coaching", owner: "Sanjay Yadav", email: "sanjay@brightfuturecoaching.in", phone: "+91 50092 48167", category: "Coaching & Classes", city: "Jaipur", area: "Jhotwara", plans: ["ads", "whatsapp"], joinedDaysAgo: 6 },
  { slug: "shree-kirana-bhandar", name: "Shree Kirana Bhandar", owner: "Mohan Lal Agarwal", email: "mohan@shreekirana.in", phone: "+91 50036 95824", category: "Kirana & Grocery", city: "Jaipur", area: "Sodala", plans: ["whatsapp"], joinedDaysAgo: 4 },
  { slug: "lotus-spa-wellness", name: "Lotus Spa & Wellness", owner: "Kavita Rathore", email: "kavita@lotusspajaipur.in", phone: "+91 50071 26483", category: "Salon & Spa", city: "Jaipur", area: "Bani Park", plans: ["website", "social", "geo"], joinedDaysAgo: 2 },
];

const LEADS = [
  { name: "Kavita Sharma", business: "Kavita Beauty Parlour", email: "kavita.sharma@gmail.com", phone: "+91 50054 81736", interest: "Website", status: "NEW", source: "Website", daysAgo: 0, followUpIn: 0, note: "", message: "I need a website for my salon in Jagatpura. Please share the price and how much time it takes." },
  { name: "Amit Patel", business: "Patel Electronics", email: "amit.patel@patel-electronics.in", phone: "+91 50027 49385", interest: "Ads", status: "NEW", source: "WhatsApp", daysAgo: 0, followUpIn: 0, note: "", message: "We want to run ads for our winter offer on room heaters. Shop is on Tonk Road." },
  { name: "Sunita Rao", business: "Sunita Tiffin Service", email: "sunita.rao@gmail.com", phone: "+91 50088 16249", interest: "WhatsApp", status: "CONTACTED", source: "Website", daysAgo: 1, followUpIn: 1, note: "Called in the evening. Wants the WhatsApp catalogue price first, website later.", message: "We want to take monthly tiffin orders on WhatsApp for PG students near Malviya Nagar." },
  { name: "Manoj Kumar", business: "MK Mobile Repair", email: "manoj@mk-mobilerepair.in", phone: "+91 50043 72598", interest: "Website", status: "CONTACTED", source: "Referral", daysAgo: 2, followUpIn: 1, note: "Shop photos will come on WhatsApp. Asked for Google listing help also.", message: "A website for the shop, and our name should come on Google when people search mobile repair near me." },
  { name: "Rekha Singh", business: "Rekha Boutique", email: "rekha.singh@gmail.com", phone: "+91 50069 31472", interest: "Social Media", status: "QUALIFIED", source: "Instagram", daysAgo: 3, followUpIn: 2, note: "Kurti collection shoot is on Sunday. Wants reels from the same day.", message: "We need a team for Instagram posts and reels. New kurti collection is coming next week." },
  { name: "Deepak Joshi", business: "Joshi Sweets", email: "deepak@joshisweets.in", phone: "+91 50015 98643", interest: "Website", status: "QUALIFIED", source: "Website", daysAgo: 5, followUpIn: 2, note: "Menu PDF received. Wedding order enquiry form is the main requirement.", message: "A site with our menu, prices and order enquiries for weddings and bulk orders." },
  { name: "Farhan Khan", business: "FK Fitness Studio", email: "farhan@fkfitness.in", phone: "+91 50076 24819", interest: "Ads", status: "PROPOSAL", source: "WhatsApp", daysAgo: 6, followUpIn: 2, note: "Trial class offer finalised. Ad budget discussed, proposal shared.", message: "We need leads for trial classes. January batch ke liye campaign chahiye." },
  { name: "Pooja Agarwal", business: "Pooja Makeover Studio", email: "pooja.agarwal@gmail.com", phone: "+91 50031 65784", interest: "Social Media", status: "PROPOSAL", source: "Referral", daysAgo: 8, followUpIn: 3, note: "Bridal dates filling fast. Shared reel examples and monthly price.", message: "Reels for the bridal season. February ki dates already book ho rahi hain." },
  { name: "Harsh Vardhan", business: "Vardhan Properties", email: "harsh@vardhanproperties.in", phone: "+91 50095 42917", interest: "GEO / AI", status: "CONTACTED", source: "Website", daysAgo: 9, followUpIn: 4, note: "Explained GEO basics on call. Will decide after seeing a sample report.", message: "When people ask ChatGPT for property dealers in Jaipur, our name should come. Is that possible?" },
  { name: "Meera Nair", business: "Meera Yoga Studio", email: "meera.nair@gmail.com", phone: "+91 50058 17396", interest: "Website", status: "QUALIFIED", source: "Instagram", daysAgo: 11, followUpIn: 3, note: "Batch timings and fees received. Wants online enquiry form.", message: "Morning and evening batch timings ke saath ek simple website chahiye." },
  { name: "Ramesh Chandra", business: "Chandra Kirana Store", email: "ramesh.chandra@gmail.com", phone: "+91 50024 86451", interest: "General", status: "LOST", source: "Website", daysAgo: 15, followUpIn: -1, note: "Budget issue this month. Asked to call after the 7th.", message: "Abhi budget nahi hai, maybe next month. Please call after salary week." },
  { name: "Nisha Gupta", business: "Nisha Yoga Classes", email: "nisha@nishayoga.in", phone: "+91 50087 53928", interest: "Website", status: "CONVERTED", source: "Website", daysAgo: 19, followUpIn: -1, note: "Website live, enquiries coming. Happy with the setup.", message: "Our classes website is ready. Thank you, students are enquiring from the site." },
];

const SITE_COPY: Record<string, { services: string; headline: string; about: string; status: string; timings: string }> = {
  "glow-studio-salon": {
    services: "Haircut & styling — ₹499\nHair colour — ₹1,999\nFacial & clean-up — ₹999\nHair spa — ₹1,299\nBridal makeup — ₹7,999",
    headline: "Hair, skin and bridal — done calmly, priced clearly",
    about: "A neighbourhood salon in Malviya Nagar for haircuts, colour, facials and bridal work. Prices are listed before you book and walk-ins are welcome when a chair is free.",
    status: "PUBLISHED",
    timings: "Mon–Sat · 10 am – 8 pm\nSunday · 11 am – 6 pm",
  },
  "spice-route-cafe": {
    services: "Masala dosa — ₹149\nPaneer butter masala — ₹269\nVeg biryani — ₹219\nCold coffee — ₹129\nFamily thali — ₹349",
    headline: "C-Scheme ka apna café — fresh, fast, full of flavour",
    about: "North Indian, South Indian and café favourites in the heart of C-Scheme. Family seating, quick lunch thalis and takeaway on WhatsApp.",
    status: "PUBLISHED",
    timings: "Open daily · 9 am – 10:30 pm",
  },
  "smile-dental-clinic": {
    services: "Consultation & X-ray — ₹300\nCleaning & polishing — ₹899\nRoot canal treatment — ₹3,499\nBraces consultation — ₹500\nTeeth whitening — ₹4,999",
    headline: "Gentle dental care for the whole family",
    about: "Vaishali Nagar clinic for painless root canals, braces, implants and routine cleaning. Evening appointments available for working patients.",
    status: "PUBLISHED",
    timings: "Mon–Sat · 10 am – 2 pm, 5 – 8 pm\nSunday · 11 am – 2 pm",
  },
  "thread-and-lace": {
    services: "Kurti collection — ₹999 onwards\nSaree draping & blouse stitching — ₹599\nBridal lehenga — ₹9,999 onwards\nAlteration — ₹199",
    headline: "New season kurtis, sarees and bridal wear in Raja Park",
    about: "Boutique for everyday kurtis, festive sarees and bridal lehengas, with in-house stitching and alteration.",
    status: "DRAFT",
    timings: "Mon–Sat · 11 am – 8:30 pm\nSunday · 12 – 6 pm",
  },
  "lotus-spa-wellness": {
    services: "Swedish massage 60 min — ₹1,499\nDeep tissue 60 min — ₹1,799\nFoot reflexology 45 min — ₹899\nBody polish — ₹1,299",
    headline: "Slow down. Breathe. Lotus Spa, Bani Park",
    about: "Calm therapy rooms, trained therapists and honest pricing for massage and wellness treatments in Bani Park.",
    status: "DRAFT",
    timings: "Open daily · 10 am – 9 pm",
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
  const STAFF = [
    { name: "Aarav Mehta", email: "aarav@agentluice.in", role: "SALES" },
    { name: "Isha Kapoor", email: "isha@agentluice.in", role: "MANAGER" },
    { name: "Rohan Verma", email: "rohan@agentluice.in", role: "DELIVERY" },
    { name: "Sana Khan", email: "sana@agentluice.in", role: "SUPPORT" },
    { name: "Kabir Shah", email: "kabir@agentluice.in", role: "FINANCE" },
  ];
  for (const st of STAFF) {
    if (!(await db.user.findUnique({ where: { email: st.email } }))) {
      await db.user.create({ data: { name: st.name, email: st.email, role: st.role,
        passwordHash: await bcrypt.hash(randomBytes(24).toString("base64url"), 10) } });
      created++;
    }
  }

  const users = new Map<string, { id: string; name: string; email: string }>();
  let invoiceSeq = 101;

  for (const [i, c] of CLIENTS.entries()) {
    let user = await db.user.findUnique({ where: { email: c.email } });
    if (!user) {
      user = await db.user.create({
        data: {
          name: c.name, email: c.email, role: "CLIENT", phone: c.phone,
          passwordHash: await bcrypt.hash(randomBytes(24).toString("base64url"), 10),
          createdAt: stamp(c.joinedDaysAgo, `user-${c.slug}`),
        },
      });
      created++;
    }
    users.set(c.slug, user);
    const joinedAt = stamp(c.joinedDaysAgo, `user-${c.slug}`);

    for (const [j, planSlug] of c.plans.entries()) {
      const plan = planBySlug.get(planSlug);
      if (!plan) continue;
      const yearly = c.slug === "smile-dental-clinic" && planSlug === "website";
      const amountPaise = yearly ? plan.yearlyPaise : plan.monthlyPaise;
      // Orders land hours-to-days after signup, never at the signup
      // instant and never in the future for the newest client.
      const orderAt = capPast(businessClamp(
        plusMin(joinedAt, `order-${c.slug}-${planSlug}`, [131, 1567, 3311][j] ?? 4000, [397, 1439, 1187][j] ?? 900),
        `order-${c.slug}-${planSlug}`), `ordercap-${c.slug}-${planSlug}`);
      const paidAt = plusMin(orderAt, `paid-${c.slug}-${planSlug}`, 4, 43);
      const method = hash(`method-${c.slug}-${planSlug}`) % 5 < 3 ? "UPI" : "RAZORPAY";
      const paymentRef = method === "UPI"
        ? [0, 1, 2].map((k) => String(1000 + (hash(`upi${k}-${c.slug}-${planSlug}`) % 9000))).join("")
        : "pay_" + Array.from({ length: 14 }, (_, k) =>
            "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789"[hash(`ref${k}-${c.slug}-${planSlug}`) % 55]).join("");
      const idemKey = `seedv2-order-${c.slug}-${planSlug}`;
      let order = await db.order.findFirst({ where: { userId: user.id, idemKey } });
      if (!order) {
        order = await db.order.create({
          data: {
            userId: user.id, kind: "PLAN", itemSlug: plan.slug,
            itemName: `${plan.name} plan`, billing: yearly ? "YEARLY" : "MONTHLY",
            amountPaise, subtotalPaise: amountPaise, status: "PAID",
            testMode: false, paymentMethod: method,
            paymentRef, paymentReference: method === "UPI" ? paymentRef : "",
            paidAt,
            idemKey, createdAt: orderAt,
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
            buyerName: c.name, buyerEmail: c.email,
            createdAt: plusMin(paidAt, `invoice-${c.slug}-${planSlug}`, 2, 17),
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
            // Real billing-cycle arithmetic from the paid instant;
            // the oldest monthly plans then naturally fall due
            // within days (renewal-soon state without faking it).
            currentPeriodEnd: new Date(paidAt.getTime() + (yearly ? 365 : 30) * day),
            createdAt: plusMin(paidAt, `sub-${c.slug}-${planSlug}`, 1, 9),
          },
        });
        created++;
      }
      const task = await db.serviceTask.findFirst({ where: { userId: user.id, service: planSlug, orderId: order.id } });
      if (!task) {
        // Delivery state follows order age, not a rotation: old
        // services are live, this week's are still in setup.
        const ageDays = (Date.now() - orderAt.getTime()) / day;
        const taskStatus = ageDays >= 12 ? "LIVE"
          : ageDays >= 7 ? (planSlug === "website" || planSlug === "whatsapp" ? "LIVE" : "IN_PROGRESS")
          : ageDays >= 3 ? (hash(`task-${c.slug}-${planSlug}`) % 2 ? "IN_PROGRESS" : "WAITING_CLIENT")
          : (hash(`task-${c.slug}-${planSlug}`) % 2 ? "SETUP" : "WAITING_CLIENT");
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
            status: taskStatus,
            assignee: "rohan@agentluice.in",
            dueAt: aheadAt(taskStatus === "LIVE" ? 6 + (hash(`due-${c.slug}-${planSlug}`) % 9)
              : 1 + (hash(`due-${c.slug}-${planSlug}`) % 5), `due-${c.slug}-${planSlug}`),
            note: notes[planSlug] ?? "Delivery in progress.",
            createdAt: plusMin(paidAt, `taskat-${c.slug}-${planSlug}`, 23, 180),
          },
        });
        created++;
      }
    }
  }

  // Pending + cancelled orders so the CRM queue looks worked, not empty.
  const pending: Array<[string, string, string, number]> = [
    ["thread-and-lace", "social", "PENDING_PAYMENT", 0],
    ["bright-future-coaching", "website", "PENDING_PAYMENT", 1],
    ["shree-kirana-bhandar", "website", "PENDING_PAYMENT", 2],
    ["iron-house-gym", "whatsapp", "CANCELLED", 6],
  ];
  for (const [slug, planSlug, status, daysAgo] of pending) {
    const user = users.get(slug)!;
    const plan = planBySlug.get(planSlug)!;
    const idemKey = `seedv2-order-${slug}-${planSlug}-${status.toLowerCase()}`;
    if (!(await db.order.findFirst({ where: { userId: user.id, idemKey } }))) {
      await db.order.create({
        data: {
          userId: user.id, kind: "PLAN", itemSlug: plan.slug,
          itemName: `${plan.name} plan`, billing: "MONTHLY",
          amountPaise: plan.monthlyPaise, subtotalPaise: plan.monthlyPaise,
          status, testMode: false, idemKey,
          createdAt: stamp(daysAgo, `pending-${slug}-${planSlug}`),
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
          assignee: l.status === "NEW" && hash(`assign-${l.email}`) % 2 ? "" : "aarav@agentluice.in",
          notes: l.note,
          followUpAt: l.followUpIn >= 0 ? aheadAt(l.followUpIn, `follow-${l.email}`) : null,
          convertedAt: l.status === "CONVERTED"
            ? plusMin(stamp(l.daysAgo, `lead-${l.email}`), `conv-${l.email}`, 1877, 1180) : null,
          idemKey, createdAt: stamp(l.daysAgo, `lead-${l.email}`),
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
      faq: [], blocks: { "Timings & location": `${copy.timings}\n${c.area}, ${c.city}` },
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
          createdAt: capPast(businessClamp(plusMin(stamp(c.joinedDaysAgo, `user-${slug}`), `site-${slug}`, 1093, 1320), `site-${slug}`), `sitecap-${slug}`),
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
          createdAt: capPast(businessClamp(plusMin(stamp(c.joinedDaysAgo, `user-${slug}`), `domain-${slug}`, 1517, 1320), `domain-${slug}`), `domaincap-${slug}`),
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
  const deliverableNotes: Record<string, string[]> = {
    WAITING_APPROVAL: ["Please approve or tell us what to change.", "Shared for your approval — one tap if it looks right."],
    IN_PROGRESS: ["Work is in progress. We will share the next update here.", "Our team is on it. Next update in a day or two."],
    DELIVERED: ["Delivered. Tell us if any price or item needs a change."],
    APPROVED: ["Approved by you. Thank you!"],
    QUEUED: ["In the queue. We will start this week."],
    CHANGES_REQUESTED: ["We noted your changes and are updating it."],
  };
  for (const [slug, service, title, status] of deliverables) {
    const user = users.get(slug)!;
    if (!(await db.serviceDeliverable.findFirst({ where: { userId: user.id, title } }))) {
      const variants = deliverableNotes[status] ?? deliverableNotes.IN_PROGRESS;
      await db.serviceDeliverable.create({
        data: {
          userId: user.id, service, title, status, assignee: "rohan@agentluice.in",
          dueAt: aheadAt(1 + (hash(`ddue-${title}`) % 6), `ddue-${title}`),
          clientNote: variants[hash(`dnote-${title}`) % variants.length],
          createdAt: stamp(1 + (hash(`dat-${title}`) % 9), `dat-${title}`),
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
  const ticketDays = [0, 1, 2, 5, 3, 7];
  const replyBodies = [
    "Done from our side. Please check once and tell us if anything else needs a change.",
    "Updated. Ek baar check kar lijiye, kuch aur change ho to bata dijiye.",
    "Ho gaya hai. Agar koi aur item add karna ho to yahin likh dijiye.",
  ];
  for (const [i, [slug, subject, body, status]] of tickets.entries()) {
    const user = users.get(slug)!;
    const idemKey = `seedv2-ticket-${i + 1}`;
    let ticket = await db.supportTicket.findFirst({ where: { userId: user.id, idemKey } });
    if (!ticket) {
      const ticketAt = stamp(ticketDays[i] ?? i + 1, `ticket-${i}`);
      ticket = await db.supportTicket.create({
        data: { userId: user.id, subject, body, status, idemKey, createdAt: ticketAt, assignee: "sana@agentluice.in" },
      });
      created++;
      if (status !== "OPEN") {
        await db.supportReply.create({
          data: {
            ticketId: ticket.id, authorId: user.id, authorRole: "ADMIN",
            body: replyBodies[hash(`reply-${i}`) % replyBodies.length],
            createdAt: capPast(plusMin(ticketAt, `replyat-${i}`, 173, 1490), `replycap-${i}`),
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
    const mine = c.joinedDaysAgo >= 13 ? [notices[i % 3], notices[(i + 1) % 3]] : [notices[i % 3]];
    for (const [k, [title, body]] of mine.entries()) {
      if (!(await db.notification.findFirst({ where: { userId: user.id, title } }))) {
        const at = stamp(k === 0 ? hash(`notif-${c.slug}`) % 3 : 5 + (hash(`notif2-${c.slug}`) % 6),
          `notif-${c.slug}-${k}`);
        await db.notification.create({
          data: {
            userId: user.id, type: "update", title, body, href: "/dashboard", createdAt: at,
            readAt: hash(`read-${c.slug}-${k}`) % 2
              ? capPast(plusMin(at, `readat-${c.slug}-${k}`, 37, 900), `readcap-${c.slug}-${k}`) : null,
          },
        });
        created++;
      }
    }
  }

  // Irregular daily volume (hash-gated, not a fixed grid) at varied
  // times of day, so the analytics trend does not read as a pattern.
  const eventTypes = ["signup", "order", "payment", "inquiry", "pageview", "pageview", "pageview", "publish", "support"];
  for (let d = 13; d >= 0; d--) {
    for (const [k, type] of eventTypes.entries()) {
      if (hash(`event-${d}-${k}`) % 5 >= 2) continue;
      const detail = `seedv2:${type}:${d}:${k}`;
      if (!(await db.event.findFirst({ where: { detail } }))) {
        await db.event.create({ data: { type, detail, createdAt: stamp(d, `eventat-${d}-${k}`) } });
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
