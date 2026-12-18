export const SERVICES = [
  { key: "website", name: "Website", href: "/services/website" },
  { key: "whatsapp", name: "WhatsApp", href: "/services/whatsapp" },
  { key: "social", name: "Social Media", href: "/services/social-media" },
  { key: "ads", name: "Ads", href: "/services/ads" },
] as const;

export type ServiceKey = (typeof SERVICES)[number]["key"];

export function serviceName(key: string) {
  return SERVICES.find((s) => s.key === key)?.name ?? key;
}

/** paise -> ₹1,999 (GST-inclusive amounts everywhere) */
export function inr(paise: number) {
  return "₹" + Math.round(paise / 100).toLocaleString("en-IN");
}

export function parseJson<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

/** Split a GST-inclusive total into base + CGST + SGST (18%). */
export function gstSplit(totalPaise: number) {
  const base = Math.round(totalPaise / 1.18);
  const gst = totalPaise - base;
  const cgst = Math.floor(gst / 2);
  return { basePaise: base, cgstPaise: cgst, sgstPaise: gst - cgst };
}

export function addMonths(date: Date, months: number) {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
}

export const GRACE_DAYS = 15;

export function subscriptionState(sub: {
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
} | null) {
  if (!sub) return "none" as const;
  const now = Date.now();
  const end = sub.currentPeriodEnd.getTime();
  if (end > now) return "active" as const;
  if (end + GRACE_DAYS * 86400000 > now) return "grace" as const;
  return "expired" as const;
}

export const RESERVED_SUBDOMAINS = new Set([
  "admin", "api", "app", "www", "mail", "login", "signup", "dashboard",
  "louis", "louisagent", "support", "help", "billing", "pricing",
  "templates", "site", "static", "assets", "test", "demo",
]);

export function validSubdomain(value: string) {
  return /^[a-z0-9](?:[a-z0-9-]{1,30}[a-z0-9])$/.test(value);
}

export function fmtDate(d: Date) {
  return d.toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
  });
}
