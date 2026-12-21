/* Central public identity config — ONE place to swap demo -> real.
   Owner order 2026-12-20: fill contact/proof/WhatsApp with DEMO values
   for now, swap-ready. B-01 copy-truth (Milestone 2): these placeholder
   values must NEVER be presented as real, callable contact details.
   While contact.isPlaceholder is true, public surfaces hide the
   phone/WhatsApp/email values and route "talk to us" actions to the
   working in-product enquiry form (/contact, creates a lead) instead.
   Real values entered in Admin -> Settings always win over these and
   turn placeholder behaviour off (see getPublicSettings/contactIsDemo).
   Never present demo proof as a real customer claim. Production swap:
   set real values in Admin -> Settings (or edit here + set isDemo and
   contact.isPlaceholder false). */
export const SITE_CONFIG = {
  isDemo: true,
  contact: {
    /* Placeholder/demo values only — kept here for the founder swap,
       never displayed as real contact details while isPlaceholder. */
    isPlaceholder: true,
    phone: "+91 99999 99999",
    whatsapp: "+91 99999 99999",
    email: "hello@agentluice.example",
    supportHours: "Mon–Sat, 10am–7pm IST",
  },
  proof: [
    { label: "Sample website", value: "See a sample published site", href: "/site/demo" },
    { label: "Sample dashboard report", value: "Daily & weekly report format", href: "/dashboard/reports" },
    { label: "Example result", value: "Sample numbers only — real customer proof will replace this", href: "/about" },
  ],
} as const;
