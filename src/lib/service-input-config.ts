// Client-input fields per paid service (whatsapp/social/ads/geo).
// One config drives BOTH the service-page form and the server action's
// validation/composition, so the form can never ask for something the
// action silently drops. Submissions reuse the existing SupportTicket
// mechanism (team inbox + replies + email queue) — no new schema.

export type ServiceInputField = {
  name: string;
  label: string;
  type: "text" | "tel" | "url" | "number" | "textarea" | "select";
  required?: boolean;
  placeholder?: string;
  hint?: string;
  options?: string[];
  maxLength: number;
};

export type ServiceInputConfig = {
  label: string;
  intro: string;
  fields: ServiceInputField[];
};

export const SERVICE_INPUT: Record<string, ServiceInputConfig> = {
  whatsapp: {
    label: "WhatsApp",
    intro:
      "Tell us the number and messages to set up. Our team confirms here before anything goes live on your number.",
    fields: [
      { name: "number", label: "WhatsApp number", type: "tel", required: true, maxLength: 20,
        placeholder: "10-digit mobile number", hint: "The number customers will message." },
      { name: "displayName", label: "Business display name", type: "text", maxLength: 80,
        placeholder: "Name customers should see" },
      { name: "welcome", label: "Welcome message", type: "textarea", maxLength: 500,
        placeholder: "e.g. Hello! Thanks for messaging us. Ask for prices, timings or to book." },
      { name: "quickReplies", label: "Common questions, services and prices", type: "textarea", maxLength: 1000,
        placeholder: "One per line — e.g. Haircut — ₹300; Open 10am–9pm" },
    ],
  },
  social: {
    label: "Social Media",
    intro:
      "Share this month's offers and photos. Nothing is published without your approval on this page.",
    fields: [
      { name: "offers", label: "Offers or updates to post about", type: "textarea", required: true, maxLength: 1000,
        placeholder: "e.g. Festive offer: 20% off facials till Sunday" },
      { name: "photoLink", label: "Photos / videos link", type: "url", maxLength: 500,
        placeholder: "Paste a Google Drive or Photos link",
        hint: "Make sure the link opens for anyone with the link, so our team can download your photos." },
      { name: "topics", label: "Topics you want covered", type: "textarea", maxLength: 500,
        placeholder: "e.g. New services, customer results, staff introductions" },
      { name: "avoid", label: "Anything to avoid", type: "text", maxLength: 200,
        placeholder: "e.g. No discount posts this month" },
    ],
  },
  ads: {
    label: "Ads",
    intro:
      "Tell us your budget and area. Ad spend is paid to the ad platform separately — you set the budget, we agree the campaign with you before it runs.",
    fields: [
      { name: "budget", label: "Monthly ad budget (₹)", type: "number", required: true, maxLength: 10,
        placeholder: "e.g. 5000", hint: "Paid to Meta/Google directly, not part of your AgentLuice plan." },
      { name: "area", label: "Area / city to target", type: "text", required: true, maxLength: 120,
        placeholder: "e.g. Malviya Nagar, Jaipur — within 5 km" },
      { name: "goal", label: "Main goal", type: "select", required: true, maxLength: 40,
        options: ["More calls", "More WhatsApp messages", "More shop visits", "More website enquiries"] },
      { name: "offer", label: "Offer or message for the ad", type: "textarea", maxLength: 500,
        placeholder: "e.g. First visit 30% off" },
    ],
  },
  geo: {
    label: "GEO / AI",
    intro:
      "Give us the exact details to keep correct on Google and in AI answers. No ranking result is promised.",
    fields: [
      { name: "address", label: "Full business address", type: "textarea", required: true, maxLength: 400,
        placeholder: "Shop no., street, area, city, PIN" },
      { name: "hours", label: "Opening hours", type: "text", required: true, maxLength: 160,
        placeholder: "e.g. Mon–Sat 10am–9pm, Sun 11am–6pm" },
      { name: "phone", label: "Phone number customers should call", type: "tel", maxLength: 20,
        placeholder: "10-digit mobile number" },
      { name: "services", label: "Main services", type: "textarea", maxLength: 600,
        placeholder: "One per line, with prices if you want them shown" },
    ],
  },
};

/** SupportTicket subject prefix identifying a service-details submission. */
export const serviceInputSubject = (slug: string) =>
  `[Service details] ${SERVICE_INPUT[slug]?.label ?? slug}`;
