// AgentLuice catalogue seed data. Prices and deliverables are editable in
// /admin/catalog; the website reads them from the database on every request.
export const PLAN_SEED = [
  {
    slug: "website", name: "Website",
    tagline: "Your business website, built from a template.",
    description: "Choose a template, add your business details, and publish on your domain. Included templates come with the plan; premium templates can be bought separately.",
    monthlyPaise: 99900, sortOrder: 1,
    deliverables: [
      "1 business website (home page with services, offers, FAQ and contact)",
      "Included templates + suggestion cards for your template",
      "Publish on an AgentLuice address; connect your own domain",
      "Call and WhatsApp buttons with your numbers",
      "Up to 4 content edits a month by our team, or edit anytime yourself",
      "Hosting and SSL while the plan is active",
      "Setup: draft in one sitting; live the same day you publish",
      "Not included: domain registration fee, premium templates, online store/checkout",
    ].join("\n"),
  },
  {
    slug: "whatsapp", name: "WhatsApp",
    tagline: "Bookings and enquiries on the number customers already use.",
    description: "WhatsApp booking and enquiry setup for your business, managed from your dashboard. Message charges, if any, are shown separately before you confirm.",
    monthlyPaise: 149900, sortOrder: 2,
    deliverables: [
      "WhatsApp Business profile setup on your number",
      "Catalogue of up to 20 services or products",
      "Quick replies and greeting/away messages (up to 10)",
      "Booking and enquiry flow linked from your website",
      "Monthly summary of enquiries received",
      "Per-message charges, where they apply, are billed separately at cost",
      "Setup within 2 business days of receiving your number details",
      "Not included: WhatsApp API/BSP charges, broadcast message costs",
    ].join("\n"),
  },
  {
    slug: "social", name: "Social Media",
    tagline: "Regular posts, planned with our team.",
    description: "Monthly social media posts for your business, planned and delivered by the AgentLuice team. You approve before anything is published.",
    monthlyPaise: 499900, sortOrder: 3,
    deliverables: [
      "12 posts a month for Instagram and Facebook",
      "4 reels a month from photos or clips you share",
      "Captions and hashtags written for your business",
      "Every post waits for your approval before publishing",
      "Monthly summary: posts delivered and reach",
      "Extra posts available as an add-on; ad spend is separate",
      "First posts within 3 business days of approval of the content plan",
      "Not included: ad spend, photography/videography shoots, influencer fees",
    ].join("\n"),
  },
  {
    slug: "ads", name: "Ads",
    tagline: "Local ads, set up and watched by our team.",
    description: "Ad campaigns for your business, set up by our team. Ad spend is paid to the ad platform and is separate from this plan.",
    monthlyPaise: 599900, sortOrder: 4,
    deliverables: [
      "1 local campaign on Meta (Facebook/Instagram) or Google",
      "Audience, location and budget setup with you",
      "Up to 4 ad creatives a month",
      "Weekly check and adjustment by our team",
      "Monthly summary: spend, enquiries and cost per enquiry",
      "Ad spend is paid to the platform separately — you set the budget",
      "Campaign live within 3 business days of budget and account access",
      "Not included: ad spend itself, landing-page development beyond your website",
    ].join("\n"),
  },
  {
    slug: "geo", name: "GEO / AI",
    tagline: "Be found correctly on Google and in AI answers (GEO / AI).",
    description: "When customers search on Google or ask an AI tool, your name, address, phone and services should be correct everywhere. We set that up and keep it accurate. No ranking result is promised.",
    monthlyPaise: 149900, sortOrder: 5,
    deliverables: [
      "Business profile audit: name, address, phone, hours, services",
      "Corrections across your website and business listings",
      "Clear service descriptions search and AI tools can quote",
      "FAQ content answering what customers ask",
      "Monthly check that your details stay accurate",
      "No ranking or placement result is promised",
      "First audit and corrections within 5 business days",
      "Not included: paid listings, review generation, ranking guarantees",
    ].join("\n"),
  },
];

export type Suggestion = { id: string; label: string; changes: string; effect: string };
const TRADE_CARDS: Record<string, { whatsapp: string; faq: string }> = {
  "salon-classic": { whatsapp: "Push WhatsApp bookings", faq: "Add booking & bridal questions" },
  "salon-signature": { whatsapp: "Push appointment requests", faq: "Add membership questions" },
  "restaurant-table": { whatsapp: "Push table bookings on WhatsApp", faq: "Add table & delivery questions" },
  "clinic-care": { whatsapp: "Push appointment enquiries", faq: "Add appointment & cost questions" },
  "coaching-focus": { whatsapp: "Push demo-class enquiries", faq: "Add admission & batch questions" },
  "boutique-basic": { whatsapp: "Push WhatsApp ordering", faq: "Add size & exchange questions" },
  "kirana-store": { whatsapp: "Push WhatsApp grocery orders", faq: "Add delivery & monthly-list questions" },
  "boutique-rail": { whatsapp: "Push WhatsApp ordering", faq: "Add ordering & exchange questions" },
  "gym-strength": { whatsapp: "Push free-trial bookings", faq: "Add trial & plan questions" },
  "local-services": { whatsapp: "Push visit bookings", faq: "Add visit & pricing questions" },
  "cafe-bakery": { whatsapp: "Push cake & table enquiries", faq: "Add cake-order questions" },
  "physio-wellness": { whatsapp: "Push assessment enquiries", faq: "Add pain & session questions" },
  "men-grooming": { whatsapp: "Push chair bookings", faq: "Add grooming questions" },
  "home-cleaning-pro": { whatsapp: "Push cleaning bookings", faq: "Add home-size & pricing questions" },
};
const base = (category: string, slug: string): Suggestion[] => [
  { id: "premium-tone", label: "Make it sound premium", changes: "Rewrites the headline and about text in a calmer, premium tone. Your services and prices stay unchanged.", effect: "premium" },
  { id: "friendly-tone", label: "Make it friendly and local", changes: "Rewrites the headline and about text in warm, everyday language.", effect: "friendly" },
  { id: "whatsapp-cta", label: TRADE_CARDS[slug]?.whatsapp ?? "Push WhatsApp bookings", changes: "Makes WhatsApp the main button across the page, with your number.", effect: "whatsapp" },
  { id: "offers", label: `Add a ${category} offers section`, changes: "Adds an offers section you fill in with your own offer and dates. Nothing is invented for you.", effect: "offers" },
  { id: "faq", label: TRADE_CARDS[slug]?.faq ?? "Add common questions", changes: "Adds a short FAQ section with questions customers usually ask. Answers use only details you gave — check and edit them before publishing.", effect: "faq" },
  { id: "short", label: "Keep it short and simple", changes: "Shortens the text so the page reads quickly on a phone.", effect: "short" },
];
// Category cards make the suggestion set genuinely different per template.
const extra: Record<string, Suggestion[]> = {
  "salon-classic": [
    { id: "price-list", label: "Show a price list", changes: "Presents your services as a clean price list. Add prices only where you want them shown.", effect: "pricelist" },
    { id: "bridal", label: "Write your bridal section", changes: "Opens the bridal section for packages you describe in your words. It stays hidden on your published site until you write it.", effect: "block:Bridal" },
    { id: "gallery-note", label: "Write your gallery note", changes: "Opens the gallery section for photos of your work that you upload. It stays hidden on your published site until you write it.", effect: "block:Gallery" },
    { id: "timings", label: "Add timings and location", changes: "Opens opening hours and directions for you to fill in, so walk-ins know when to come. It stays hidden on your published site until you write it.", effect: "block:Timings & location" },
  ],
  "salon-signature": [
    { id: "memberships", label: "Write your memberships", changes: "Opens the membership section for regular clients. You set the plans and prices. It stays hidden on your published site until you write it.", effect: "block:Memberships" },
    { id: "packages", label: "Write your packages", changes: "Opens package cards — for example a monthly grooming package — with details you provide. It stays hidden on your published site until you write it.", effect: "block:Packages" },
    { id: "bridal", label: "Write your bridal section", changes: "Opens the bridal section: trial, day-of services and party bookings in your words. It stays hidden on your published site until you write it.", effect: "block:Bridal" },
    { id: "gallery-note", label: "Write your gallery note", changes: "Opens the gallery section for photos of your work that you upload. It stays hidden on your published site until you write it.", effect: "block:Gallery" },
    { id: "timings", label: "Add timings and location", changes: "Opens opening hours and directions for you to fill in. It stays hidden on your published site until you write it.", effect: "block:Timings & location" },
  ],
  "restaurant-table": [
    { id: "menu", label: "Show menu highlights", changes: "Presents your dishes as a dotted-leader menu with prices you set.", effect: "pricelist" },
    { id: "packages", label: "Write party & family packs", changes: "Opens the packages section for family packs, party orders or bulk tiffins — only what you actually offer. It stays hidden on your published site until you write it.", effect: "block:Packages" },
    { id: "gallery-note", label: "Write your food gallery note", changes: "Opens the gallery section for photos of your food and space that you upload. It stays hidden on your published site until you write it.", effect: "block:Gallery" },
    { id: "timings", label: "Add timings and location", changes: "Opens an opening-hours and directions section for you to fill in. It stays hidden on your published site until you write it.", effect: "block:Timings & location" },
  ],
  "clinic-care": [
    { id: "treatments", label: "List treatments clearly", changes: "Presents treatments in a calm, scannable price list. Show a price only where you are sure of it.", effect: "pricelist" },
    { id: "packages", label: "Write check-up packages", changes: "Opens the packages section for check-up or cleaning packages with inclusions you state. It stays hidden on your published site until you write it.", effect: "block:Packages" },
    { id: "doctor", label: "Introduce the doctor", changes: "Opens a doctor introduction written from details you provide — name, qualifications, experience. Nothing is added for you. It stays hidden on your published site until you write it.", effect: "block:Meet your doctor" },
    { id: "timings", label: "Add clinic timings", changes: "Opens consultation hours and directions for you to fill in. It stays hidden on your published site until you write it.", effect: "block:Timings & location" },
  ],
  "coaching-focus": [
    { id: "courses", label: "Describe your courses", changes: "Opens the courses section: classes, subjects and what each course covers, in your words. It stays hidden on your published site until you write it.", effect: "block:Courses" },
    { id: "batches", label: "Show batches and timings", changes: "Opens the batches section with days and timings you set. It stays hidden on your published site until you write it.", effect: "block:Batches" },
    { id: "demo-class", label: "Offer a demo class", changes: "Opens a demo-class enquiry section. Dates and terms are yours to fill in. It stays hidden on your published site until you write it.", effect: "block:Demo class" },
    { id: "timings", label: "Add centre timings and location", changes: "Opens opening hours and directions for parents and students. It stays hidden on your published site until you write it.", effect: "block:Timings & location" },
  ],
  "boutique-rail": [
    { id: "collections", label: "Lead with collections", changes: "Opens the collections section, each rail described in your words, with WhatsApp ordering. It stays hidden on your published site until you write it.", effect: "block:Collections" },
    { id: "new-arrivals", label: "Write new arrivals", changes: "Opens a new-arrivals section you update as stock changes. It stays hidden on your published site until you write it.", effect: "block:New arrivals" },
    { id: "gallery-note", label: "Write your gallery note", changes: "Opens the gallery section for photos of pieces and the store that you upload. It stays hidden on your published site until you write it.", effect: "block:Gallery" },
    { id: "timings", label: "Add store timings and location", changes: "Opens opening hours and directions for you to fill in. It stays hidden on your published site until you write it.", effect: "block:Timings & location" },
  ],
  "boutique-basic": [
    { id: "collections", label: "Show collections", changes: "Opens collections in your words with WhatsApp ordering. Hidden until you write it.", effect: "block:Collections" },
    { id: "timings", label: "Add store timings", changes: "Opens opening hours and directions. Hidden until you write it.", effect: "block:Timings & location" },
  ],
  "kirana-store": [
    { id: "monthly-list", label: "Monthly grocery list", changes: "Opens a monthly-list section customers send on WhatsApp. Hidden until you write it.", effect: "block:Monthly list" },
    { id: "delivery", label: "Show delivery areas", changes: "Opens delivery areas and timings in your words. Hidden until you write it.", effect: "block:Delivery" },
  ],
  "gym-strength": [
    { id: "plans", label: "Show membership plans", changes: "Presents your plans with prices you set — monthly, quarterly, yearly.", effect: "pricelist" },
    { id: "trainers", label: "Introduce trainers", changes: "Opens a trainers section from names and specialities you provide. It stays hidden on your published site until you write it.", effect: "block:Trainers" },
    { id: "trial", label: "Offer a trial session", changes: "Opens a trial-session enquiry section with terms you state. It stays hidden on your published site until you write it.", effect: "block:Free trial" },
    { id: "gallery-note", label: "Write your gallery note", changes: "Opens the gallery section for photos of your floor and equipment that you upload. It stays hidden on your published site until you write it.", effect: "block:Gallery" },
    { id: "timings", label: "Add gym timings", changes: "Opens opening hours and batch timings for you to fill in. It stays hidden on your published site until you write it.", effect: "block:Timings & location" },
  ],
  "local-services": [
    { id: "rate-card", label: "Show a rate card", changes: "Presents services with starting prices you set, so customers know the range before they call.", effect: "pricelist" },
    { id: "packages", label: "Write service packages", changes: "Opens the packages section for combined jobs — for example cleaning plus pest control — with prices you set. It stays hidden on your published site until you write it.", effect: "block:Packages" },
    { id: "service-area", label: "Show your service area", changes: "Opens the areas you cover, in your words. It stays hidden on your published site until you write it.", effect: "block:Service area" },
    { id: "timings", label: "Add working hours", changes: "Opens your working hours and how to reach you. It stays hidden on your published site until you write it.", effect: "block:Timings & location" },
  ],
  "cafe-bakery": [
    { id: "menu", label: "Show bakes and prices", changes: "Presents cakes, bakes and coffee as a clean menu with prices you set.", effect: "pricelist" },
    { id: "packages", label: "Write celebration packs", changes: "Opens the packages section for birthday cakes and party boxes you actually offer. It stays hidden until you write it.", effect: "block:Packages" },
    { id: "gallery-note", label: "Write your gallery note", changes: "Opens the gallery for photos of your cakes and café that you upload. It stays hidden until you write it.", effect: "block:Gallery" },
    { id: "timings", label: "Add timings and location", changes: "Opens opening hours and directions for you to fill in. It stays hidden until you write it.", effect: "block:Timings & location" },
  ],
  "physio-wellness": [
    { id: "treatments", label: "List treatments clearly", changes: "Presents assessment and therapy options in a calm list. Show a price only where you are sure of it.", effect: "pricelist" },
    { id: "packages", label: "Write recovery packages", changes: "Opens the packages section for session bundles with inclusions you state. It stays hidden until you write it.", effect: "block:Packages" },
    { id: "doctor", label: "Introduce your therapist", changes: "Opens an introduction written from details you provide — name, qualifications, experience. Nothing is added for you.", effect: "block:Meet your doctor" },
    { id: "timings", label: "Add clinic timings", changes: "Opens consultation hours and directions for you to fill in. It stays hidden until you write it.", effect: "block:Timings & location" },
  ],
  "men-grooming": [
    { id: "price-list", label: "Show a price list", changes: "Presents cuts, beard and grooming services as a clean price list.", effect: "pricelist" },
    { id: "packages", label: "Write grooming packages", changes: "Opens package cards — for example a monthly cut-and-beard plan — with details you provide. It stays hidden until you write it.", effect: "block:Packages" },
    { id: "gallery-note", label: "Write your gallery note", changes: "Opens the gallery for photos of your work that you upload. It stays hidden until you write it.", effect: "block:Gallery" },
    { id: "timings", label: "Add timings and location", changes: "Opens opening hours and directions for you to fill in. It stays hidden until you write it.", effect: "block:Timings & location" },
  ],
  "home-cleaning-pro": [
    { id: "rate-card", label: "Show a rate card", changes: "Presents cleaning by home size with starting prices you set.", effect: "pricelist" },
    { id: "packages", label: "Write cleaning packages", changes: "Opens the packages section for deep-clean and monthly plans with prices you set. It stays hidden until you write it.", effect: "block:Packages" },
    { id: "service-area", label: "Show your service area", changes: "Opens the areas you cover, in your words. It stays hidden until you write it.", effect: "block:Service area" },
    { id: "timings", label: "Add working hours", changes: "Opens your working hours and how to book. It stays hidden until you write it.", effect: "block:Timings & location" },
  ],
};

export const TEMPLATE_SEED = [
  { slug: "salon-classic", name: "Salon Classic", category: "Salon & Spa", tier: "BASIC", pricePaise: 0, palette: "#17493a", surface: "#f6f4ec", styleName: "Deep green and cream", layout: "classic", description: "Priced service list, bridal section, work gallery, timings and WhatsApp booking for neighbourhood salons and spas.", sections: ["Hero", "About", "Services", "Bridal", "Gallery", "Offers", "Timings & location", "FAQ", "Contact"] },
  { slug: "salon-signature", name: "Salon Signature", category: "Salon & Spa", tier: "PAID", pricePaise: 399900, palette: "#1f2937", surface: "#fbfaf7", styleName: "Premium editorial", layout: "editorial", description: "Editorial split layout with numbered services, memberships, packages, a bridal section, gallery and timings for established salons and spas.", sections: ["Hero", "About", "Services", "Memberships", "Packages", "Bridal", "Gallery", "Timings & location", "FAQ", "Contact"] },
  { slug: "restaurant-table", name: "Restaurant Table", category: "Restaurant & Café", tier: "BASIC", pricePaise: 0, palette: "#7f1d2d", surface: "#fbf7f2", styleName: "Wine and cream", layout: "menu", description: "Centred masthead, dotted-leader menu, family and party packages, food gallery, timings and table enquiries on WhatsApp.", sections: ["Hero", "About", "Menu highlights", "Packages", "Gallery", "Offers", "Timings & location", "FAQ", "Contact"] },
  { slug: "clinic-care", name: "Clinic Care", category: "Clinic & Dental", tier: "BASIC", pricePaise: 0, palette: "#0e5f52", surface: "#f7fbf9", styleName: "Clean and trustworthy", layout: "classic", description: "Calm priced treatment list, check-up packages, doctor introduction, clinic timings and appointment enquiries.", sections: ["Hero", "About", "Treatments", "Packages", "Meet your doctor", "Timings & location", "FAQ", "Contact"] },
  { slug: "coaching-focus", name: "Coaching Focus", category: "Coaching & Classes", tier: "BASIC", pricePaise: 0, palette: "#274690", surface: "#f8faff", styleName: "Clear and confident", layout: "grid", description: "Course tiles, a batch timetable, demo-class enquiries, centre timings and clear fees for coaching and classes.", sections: ["Hero", "About", "Courses", "Batches", "Demo class", "Timings & location", "FAQ", "Contact"] },
  { slug: "boutique-rail", name: "Boutique Rail", category: "Boutique & Fashion", tier: "PAID", pricePaise: 499900, palette: "#5b2333", surface: "#fdf8f8", styleName: "Fashion editorial", layout: "collection", description: "Collection tiles first, new arrivals, a store gallery, offers, timings and WhatsApp ordering for boutiques and clothing labels.", sections: ["Hero", "Collections", "New arrivals", "Gallery", "About", "Offers", "Timings & location", "FAQ", "Contact"] },
  { slug: "boutique-basic", name: "Boutique Basic", category: "Boutique & Fashion", tier: "BASIC", pricePaise: 0, palette: "#7c2d4e", surface: "#fdf7f9", styleName: "Clean boutique", layout: "collection", description: "Included starter boutique site: collections, prices, offers, timings and WhatsApp ordering. Publish without a premium template.", sections: ["Hero", "Collections", "About", "Offers", "Timings & location", "FAQ", "Contact"] },
  { slug: "kirana-store", name: "Kirana Store", category: "Kirana & Grocery", tier: "BASIC", pricePaise: 0, palette: "#166534", surface: "#f7fbf7", styleName: "Fresh grocery", layout: "grid", description: "Grocery categories, monthly list on WhatsApp, delivery areas, offers, timings and call ordering for kirana stores.", sections: ["Hero", "Categories", "Monthly list", "Delivery", "Offers", "Timings & location", "FAQ", "Contact"] },
  { slug: "gym-strength", name: "Gym Strength", category: "Gym & Fitness", tier: "BASIC", pricePaise: 0, palette: "#111827", surface: "#f9fafb", styleName: "Bold and direct", layout: "bold", description: "Bold poster hero, plan tiles, trainer introductions, a floor gallery, free-trial enquiries and gym timings.", sections: ["Hero", "About", "Plans", "Trainers", "Free trial", "Gallery", "Timings & location", "FAQ", "Contact"] },
  { slug: "local-services", name: "Local Services", category: "Home & Local Services", tier: "BASIC", pricePaise: 0, palette: "#0f4c81", surface: "#f5f8fc", styleName: "Practical blue", layout: "grid", description: "Practical service tiles, combined-job packages, the areas you cover, working hours, a rate card and call or WhatsApp enquiries for local businesses.", sections: ["Hero", "Services", "Packages", "Service area", "About", "Timings & location", "FAQ", "Contact"] },
  { slug: "cafe-bakery", name: "Café & Bakery", category: "Restaurant & Café", tier: "BASIC", pricePaise: 0, palette: "#6d28d9", surface: "#faf7ff", styleName: "Warm café menu", layout: "menu", description: "Cake and bake menu, celebration packs, a photo gallery, timings and WhatsApp cake enquiries for cafés and home bakers.", sections: ["Hero", "About", "Menu highlights", "Packages", "Gallery", "Offers", "Timings & location", "FAQ", "Contact"] },
  { slug: "physio-wellness", name: "Physio & Wellness", category: "Clinic & Dental", tier: "BASIC", pricePaise: 0, palette: "#0f766e", surface: "#f4fbf9", styleName: "Calm recovery", layout: "classic", description: "Assessment-first treatment list, recovery packages, therapist introduction, clinic timings and appointment enquiries.", sections: ["Hero", "About", "Treatments", "Packages", "Meet your doctor", "Timings & location", "FAQ", "Contact"] },
  { slug: "men-grooming", name: "Men's Grooming", category: "Salon & Spa", tier: "BASIC", pricePaise: 0, palette: "#1c1917", surface: "#fafaf9", styleName: "Bold barber", layout: "bold", description: "Bold price list, grooming packages, work gallery, timings and chair bookings on WhatsApp for barbers and men's salons.", sections: ["Hero", "About", "Services", "Packages", "Gallery", "Offers", "Timings & location", "FAQ", "Contact"] },
  { slug: "home-cleaning-pro", name: "Home Cleaning Pro", category: "Home & Local Services", tier: "BASIC", pricePaise: 0, palette: "#0369a1", surface: "#f4f9fd", styleName: "Fresh and practical", layout: "grid", description: "Cleaning rate card by home size, deep-clean packages, service areas, working hours and WhatsApp bookings.", sections: ["Hero", "Services", "Packages", "Service area", "About", "Timings & location", "FAQ", "Contact"] },
].map((t) => ({ ...t, suggestions: [...base(t.category.toLowerCase(), t.slug), ...(extra[t.slug] ?? [])] }));

/** Exact paise display (doc64 P2): whole rupees stay clean (₹999), any
 *  paise remainder shows 2 decimals (₹1,178.82) so the shown amount
 *  always equals the charged amount — never Math.round away paise. */
export const rupees = (paise: number) =>
  "₹" + (paise / 100).toLocaleString("en-IN", {
    minimumFractionDigits: paise % 100 ? 2 : 0, maximumFractionDigits: 2,
  });
/** Yearly price as a clean per-month equivalent for display only
 *  (₹9,990/yr -> ₹833/month). The charged amount stays yearlyPaise. */
export const monthlyEquivalent = (yearlyPaise: number) =>
  rupees(Math.round(yearlyPaise / 1200) * 100);
export const SERVICE_SIDEBAR = [
  { slug: "website", label: "Website Builder" },
  { slug: "whatsapp", label: "WhatsApp" },
  { slug: "geo", label: "Google & AI (GEO)" },
  { slug: "ads", label: "Ads" },
  { slug: "social", label: "Social Media" },
];
export const SERVICE_PAGE: Record<string, string> = {
  website: "/builder", whatsapp: "/whatsapp", social: "/social-media", ads: "/ads", geo: "/geo",
};
