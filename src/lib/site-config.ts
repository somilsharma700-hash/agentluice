/* Central public identity config — ONE place to swap demo -> real.
   Owner order 2026-12-20: fill contact/proof/WhatsApp with DEMO values
   for now, swap-ready; visible "(demo)" label removed by owner order
   2026-12-20 late night — this comment + isDemo flag are the internal
   reminder that these values are NOT real yet. Real values entered in
   Admin -> Settings always win over these. Never present demo proof
   as a real customer claim. Production swap: set real values in
   Admin -> Settings (or edit here + set isDemo false) and remind the
   owner about Owner 2FA at the same time. */
export const SITE_CONFIG = {
  isDemo: true,
  contact: {
    phone: "+91 99999 99999",
    whatsapp: "+91 99999 99999",
    email: "hello@agentluice.example",
    supportHours: "Mon–Sat, 10am–7pm IST",
  },
  proof: [
    { label: "Demo website", value: "See a sample published site", href: "/site/demo" },
    { label: "Demo dashboard report", value: "Daily & weekly report format", href: "/dashboard/reports" },
    { label: "Example result", value: "Sample numbers only — real customer proof will replace this", href: "/about" },
  ],
} as const;
