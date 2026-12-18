// Louis Agent catalogue seed data. Prices and deliverables are editable in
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
      "Publish on a Louis Agent address; connect your own domain",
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
    description: "Monthly social media posts for your business, planned and delivered by the Louis Agent team. You approve before anything is published.",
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
    tagline: "Help search and AI tools describe your business correctly.",
    description: "We set up clear, accurate business information so search and AI tools can find and describe your business. No ranking result is promised.",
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
const base = (category: string): Suggestion[] => [
  { id: "premium-tone", label: "Make it sound premium", changes: "Rewrites the headline and about text in a calmer, premium tone. Your services and prices stay unchanged.", effect: "premium" },
  { id: "friendly-tone", label: "Make it friendly and local", changes: "Rewrites the headline and about text in warm, everyday language.", effect: "friendly" },
  { id: "whatsapp-cta", label: "Push WhatsApp bookings", changes: "Makes WhatsApp the main button across the page.", effect: "whatsapp" },
  { id: "offers", label: `Add a ${category} offers section`, changes: "Adds an offers section you fill in with your own offer and dates. Nothing is invented for you.", effect: "offers" },
  { id: "faq", label: "Add common questions", changes: "Adds a short FAQ section with questions customers usually ask. Answers use only details you gave.", effect: "faq" },
  { id: "short", label: "Keep it short and simple", changes: "Shortens the text so the page reads quickly on a phone.", effect: "short" },
];
// Category cards make the suggestion set genuinely different per template.
const extra: Record<string, Suggestion[]> = {
  "salon-classic": [
    { id: "price-list", label: "Show a price list", changes: "Presents your services as a clean price list. Add prices only where you want them shown.", effect: "pricelist" },
    { id: "bridal", label: "Add a bridal section", changes: "Adds a section for bridal and occasion packages that you describe in your words.", effect: "block:Bridal" },
  ],
  "salon-signature": [
    { id: "memberships", label: "Add memberships", changes: "Adds a membership section for regular clients. You set the plans and prices.", effect: "block:Memberships" },
    { id: "packages", label: "Add packages", changes: "Adds package cards — for example a monthly grooming package — with details you provide.", effect: "block:Packages" },
    { id: "gallery-note", label: "Add a gallery note", changes: "Adds a gallery section describing the work you want to show. Photos are added with our team.", effect: "block:Gallery" },
  ],
  "restaurant-table": [
    { id: "menu", label: "Show menu highlights", changes: "Presents your dishes as menu highlights with prices you set.", effect: "pricelist" },
    { id: "timings", label: "Add timings and location", changes: "Adds an opening-hours and directions section you fill in.", effect: "block:Timings & location" },
  ],
  "clinic-care": [
    { id: "doctor", label: "Introduce the doctor", changes: "Adds a doctor introduction section written from details you provide.", effect: "block:Meet your doctor" },
    { id: "treatments", label: "List treatments clearly", changes: "Presents treatments in a calm, scannable list.", effect: "pricelist" },
  ],
  "coaching-focus": [
    { id: "batches", label: "Show batches and timings", changes: "Adds a batches section with days and timings you set.", effect: "block:Batches" },
    { id: "demo-class", label: "Offer a demo class", changes: "Adds a demo-class enquiry section. Dates are yours to fill in.", effect: "block:Demo class" },
  ],
  "boutique-rail": [
    { id: "collections", label: "Lead with collections", changes: "Puts your collections first, each described in your words, with WhatsApp ordering.", effect: "block:Collections" },
    { id: "new-arrivals", label: "Add new arrivals", changes: "Adds a new-arrivals section you update as stock changes.", effect: "block:New arrivals" },
  ],
  "gym-strength": [
    { id: "plans", label: "Show membership plans", changes: "Presents your plans with prices you set — monthly, quarterly, yearly.", effect: "pricelist" },
    { id: "trainers", label: "Introduce trainers", changes: "Adds a trainers section from names and specialities you provide.", effect: "block:Trainers" },
    { id: "trial", label: "Offer a trial session", changes: "Adds a trial-session enquiry section.", effect: "block:Free trial" },
  ],
  "local-services": [
    { id: "service-area", label: "Show your service area", changes: "Adds the areas you cover, in your words.", effect: "block:Service area" },
    { id: "rate-card", label: "Show a rate card", changes: "Presents services with starting prices you set.", effect: "pricelist" },
  ],
};

export const TEMPLATE_SEED = [
  { slug: "salon-classic", name: "Salon Classic", category: "Salon & Spa", tier: "BASIC", pricePaise: 0, palette: "#7a4a2b", surface: "#fffaf3", styleName: "Warm and calm", layout: "classic", description: "Services, prices you set, and WhatsApp booking for salons and spas.", sections: ["Hero", "About", "Services", "Offers", "FAQ", "Contact"] },
  { slug: "salon-signature", name: "Salon Signature", category: "Salon & Spa", tier: "PAID", pricePaise: 399900, palette: "#1f2937", surface: "#fbfaf7", styleName: "Premium editorial", layout: "editorial", description: "Editorial split layout with membership, package and gallery sections for established salons and spas.", sections: ["Hero", "About", "Services", "Memberships", "Packages", "Gallery", "FAQ", "Contact"] },
  { slug: "restaurant-table", name: "Restaurant Table", category: "Restaurant & Café", tier: "BASIC", pricePaise: 0, palette: "#8f3b2c", surface: "#fffaf5", styleName: "Warm and appetising", layout: "menu", description: "Menu highlights, timings, location and table enquiries on WhatsApp.", sections: ["Hero", "About", "Menu highlights", "Offers", "FAQ", "Contact"] },
  { slug: "clinic-care", name: "Clinic Care", category: "Clinic & Dental", tier: "BASIC", pricePaise: 0, palette: "#0e5f52", surface: "#f7fbf9", styleName: "Clean and trustworthy", layout: "classic", description: "Treatments, doctor introduction, timings and appointment enquiries.", sections: ["Hero", "About", "Treatments", "FAQ", "Contact"] },
  { slug: "coaching-focus", name: "Coaching Focus", category: "Coaching & Classes", tier: "BASIC", pricePaise: 0, palette: "#274690", surface: "#f8faff", styleName: "Clear and confident", layout: "grid", description: "Courses, batches, results you choose to share, and enquiry form.", sections: ["Hero", "About", "Courses", "Batches", "FAQ", "Contact"] },
  { slug: "boutique-rail", name: "Boutique Rail", category: "Boutique & Fashion", tier: "PAID", pricePaise: 499900, palette: "#5b2333", surface: "#fdf8f8", styleName: "Fashion editorial", layout: "collection", description: "Collection-led layout for boutiques and clothing labels, with WhatsApp ordering.", sections: ["Hero", "Collections", "About", "Offers", "FAQ", "Contact"] },
  { slug: "gym-strength", name: "Gym Strength", category: "Gym & Fitness", tier: "BASIC", pricePaise: 0, palette: "#111827", surface: "#f9fafb", styleName: "Bold and direct", layout: "bold", description: "Plans, trainers, timings and trial enquiries for gyms and studios.", sections: ["Hero", "About", "Plans", "Trainers", "FAQ", "Contact"] },
  { slug: "local-services", name: "Local Services", category: "Home & Local Services", tier: "BASIC", pricePaise: 0, palette: "#9a5b00", surface: "#fffdf5", styleName: "Practical and clear", layout: "grid", description: "Service list, service area, and call or WhatsApp enquiries for local businesses.", sections: ["Hero", "Services", "About", "FAQ", "Contact"] },
].map((t) => ({ ...t, suggestions: [...base(t.category.toLowerCase()), ...(extra[t.slug] ?? [])] }));

export const rupees = (paise: number) => "₹" + Math.round(paise / 100).toLocaleString("en-IN");
export const SERVICE_SIDEBAR = [
  { slug: "website", label: "Website Builder" },
  { slug: "whatsapp", label: "WhatsApp" },
  { slug: "geo", label: "GEO / AI" },
  { slug: "ads", label: "Ads" },
  { slug: "social", label: "Social Media" },
];
export const SERVICE_PAGE: Record<string, string> = {
  website: "/builder", whatsapp: "/whatsapp", social: "/social-media", ads: "/ads", geo: "/geo",
};
