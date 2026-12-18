// PDF Phase 1 catalogue seed data. Prices are editable seed assumptions
// (the PDF gives no prices) — admin can change them in /admin/catalog.
export const PLAN_SEED = [
  { slug: "website", name: "Website", tagline: "Your business website, built from a template with AI help.", description: "Choose a template, answer a few questions, and publish on your domain. Basic templates are included; premium templates can be bought separately.", monthlyPaise: 99900, sortOrder: 1 },
  { slug: "whatsapp", name: "WhatsApp", tagline: "Bookings and enquiries on the number customers already use.", description: "WhatsApp booking and enquiry setup for your business, managed from your dashboard. Message charges, if any, are shown separately before you confirm.", monthlyPaise: 149900, sortOrder: 2 },
  { slug: "social", name: "Social Media", tagline: "Regular posts, planned with our team.", description: "Monthly social media posts for your business, planned and delivered by the Louis Agent team. You approve before anything is published.", monthlyPaise: 499900, sortOrder: 3 },
  { slug: "ads", name: "Ads", tagline: "Local ads, set up and watched by our team.", description: "Ad campaigns for your business, set up by our team. Ad spend is paid to the ad platform and is separate from this plan.", monthlyPaise: 599900, sortOrder: 4 },
  { slug: "geo", name: "GEO / AI", tagline: "Help AI search tools describe your business correctly.", description: "We set up clear, accurate business information so search and AI tools can find and describe your business. No ranking result is promised.", monthlyPaise: 149900, sortOrder: 5 },
];

export type Suggestion = { id: string; label: string; changes: string; effect: string };
const sug = (category: string): Suggestion[] => [
  { id: "premium-tone", label: "Make it sound premium", changes: "Rewrites the headline and about text in a calmer, premium tone. Your services and prices stay unchanged.", effect: "premium" },
  { id: "friendly-tone", label: "Make it friendly and local", changes: "Rewrites the headline and about text in warm, everyday language.", effect: "friendly" },
  { id: "whatsapp-cta", label: "Push WhatsApp bookings", changes: "Makes WhatsApp the main button across the page.", effect: "whatsapp" },
  { id: "offers", label: `Add a ${category} offers section`, changes: "Adds an offers section you can edit. No offer or price is invented — you fill in your own.", effect: "offers" },
  { id: "faq", label: "Add common questions", changes: "Adds a short FAQ section with questions customers usually ask. Answers use only details you gave.", effect: "faq" },
  { id: "short", label: "Keep it short and simple", changes: "Shortens the text so the page reads quickly on a phone.", effect: "short" },
];

export const TEMPLATE_SEED = [
  { slug: "salon-classic", name: "Salon Classic", category: "Salon & Spa", tier: "BASIC", pricePaise: 0, palette: "#7a4a2b", surface: "#fffaf3", styleName: "Warm and calm", description: "Services, prices you set, and WhatsApp booking for salons and spas.", sections: ["Hero", "About", "Services", "Offers", "FAQ", "Contact"] },
  { slug: "salon-signature", name: "Salon Signature", category: "Salon & Spa", tier: "PAID", pricePaise: 399900, palette: "#1f2937", surface: "#fbfaf7", styleName: "Premium editorial", description: "Premium layout with membership and package sections for established salons and spas.", sections: ["Hero", "About", "Services", "Memberships", "Packages", "Gallery", "FAQ", "Contact"] },
  { slug: "restaurant-table", name: "Restaurant Table", category: "Restaurant & Café", tier: "BASIC", pricePaise: 0, palette: "#8f3b2c", surface: "#fffaf5", styleName: "Warm and appetising", description: "Menu highlights, timings, location and table enquiries on WhatsApp.", sections: ["Hero", "About", "Menu highlights", "Offers", "FAQ", "Contact"] },
  { slug: "clinic-care", name: "Clinic Care", category: "Clinic & Dental", tier: "BASIC", pricePaise: 0, palette: "#0e5f52", surface: "#f7fbf9", styleName: "Clean and trustworthy", description: "Treatments, doctor introduction, timings and appointment enquiries.", sections: ["Hero", "About", "Treatments", "FAQ", "Contact"] },
  { slug: "coaching-focus", name: "Coaching Focus", category: "Coaching & Classes", tier: "BASIC", pricePaise: 0, palette: "#274690", surface: "#f8faff", styleName: "Clear and confident", description: "Courses, batches, results you choose to share, and enquiry form.", sections: ["Hero", "About", "Courses", "Batches", "FAQ", "Contact"] },
  { slug: "boutique-rail", name: "Boutique Rail", category: "Boutique & Fashion", tier: "PAID", pricePaise: 499900, palette: "#5b2333", surface: "#fdf8f8", styleName: "Fashion editorial", description: "Collection-led layout for boutiques and clothing labels, with WhatsApp ordering.", sections: ["Hero", "Collections", "About", "Offers", "FAQ", "Contact"] },
  { slug: "gym-strength", name: "Gym Strength", category: "Gym & Fitness", tier: "BASIC", pricePaise: 0, palette: "#111827", surface: "#f9fafb", styleName: "Bold and direct", description: "Plans, trainers, timings and trial enquiries for gyms and studios.", sections: ["Hero", "About", "Plans", "Trainers", "FAQ", "Contact"] },
  { slug: "local-services", name: "Local Services", category: "Home & Local Services", tier: "BASIC", pricePaise: 0, palette: "#9a5b00", surface: "#fffdf5", styleName: "Practical and clear", description: "Service list, service area, and call or WhatsApp enquiries for local businesses.", sections: ["Hero", "Services", "About", "FAQ", "Contact"] },
].map((t) => ({ ...t, suggestions: sug(t.category.toLowerCase()) }));

export const rupees = (paise: number) => "₹" + Math.round(paise / 100).toLocaleString("en-IN");
export const SERVICE_SIDEBAR = [
  { slug: "website", label: "Website Builder" },
  { slug: "whatsapp", label: "WhatsApp" },
  { slug: "geo", label: "GEO / AI" },
  { slug: "ads", label: "Ads" },
  { slug: "social", label: "Social Media" },
];
