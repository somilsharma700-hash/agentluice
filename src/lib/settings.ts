// Admin-editable business settings: legal identity, GST/tax, public contact
// and renewal grace (doc59 P0: GST invoice, legal identity, contact trust).
// One registry shared by admin Settings, checkout/order creation, invoice
// PDFs and the marketing frontend. Empty string = NOT SET YET. Nothing here
// invents a GSTIN, address, phone or grievance contact — the owner fills
// real values in Admin -> Settings, and surfaces must hide/qualify empty
// values instead of showing placeholders as facts.
import { db } from "./db";
import { SITE_CONFIG } from "./site-config";

export const SETTING_KEYS = [
  // Legal identity (invoice seller + legal pages)
  "legal.name", "legal.address", "legal.gstin", "legal.placeOfSupply",
  "legal.grievanceName", "legal.grievanceEmail", "legal.grievancePhone",
  // Tax: enabled only with a real GSTIN + legal name/address (validated).
  "tax.enabled", "tax.ratePercent", "tax.inclusive", "tax.label", "tax.sacCode",
  // Public contact for the frontend (header/footer/contact/WhatsApp CTA).
  "contact.phone", "contact.whatsapp", "contact.email", "contact.supportHours",
  // Renewal grace: days service continues after period end while renewing.
  "renewal.graceDays",
] as const;
export type SettingKey = (typeof SETTING_KEYS)[number];

export const SETTING_DEFAULTS: Record<SettingKey, string> = {
  "legal.name": "", "legal.address": "", "legal.gstin": "",
  "legal.placeOfSupply": "", "legal.grievanceName": "",
  "legal.grievanceEmail": "", "legal.grievancePhone": "",
  "tax.enabled": "0", "tax.ratePercent": "18", "tax.inclusive": "0",
  "tax.label": "GST", "tax.sacCode": "",
  "contact.phone": "", "contact.whatsapp": "", "contact.email": "",
  "contact.supportHours": "", "renewal.graceDays": "7",
};

export type BusinessSettings = Record<SettingKey, string>;

const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
export const isValidGstin = (v: string) => GSTIN_RE.test(v.trim().toUpperCase());
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const PHONE_RE = /^[+0-9][0-9\s()-]{6,19}$/;

/** Pure validation for a full settings save. Returns error or clean values. */
export function validateSettings(
  input: Partial<Record<SettingKey, string>>,
): { ok: true; values: BusinessSettings } | { ok: false; error: string } {
  const v = { ...SETTING_DEFAULTS } as BusinessSettings;
  for (const k of SETTING_KEYS) {
    const raw = String(input[k] ?? "").trim();
    v[k] = raw.slice(0, k === "legal.address" ? 400 : 160);
  }
  v["legal.gstin"] = v["legal.gstin"].toUpperCase().replace(/\s/g, "");
  v["tax.enabled"] = v["tax.enabled"] === "1" || v["tax.enabled"] === "on" ? "1" : "0";
  v["tax.inclusive"] = v["tax.inclusive"] === "1" || v["tax.inclusive"] === "on" ? "1" : "0";
  if (v["legal.gstin"] && !isValidGstin(v["legal.gstin"]))
    return { ok: false, error: "That GSTIN does not look valid (15 characters, e.g. 08ABCDE1234F1Z5). Nothing was saved — never enter a sample GSTIN." };
  for (const k of ["legal.grievanceEmail", "contact.email"] as const)
    if (v[k] && !EMAIL_RE.test(v[k])) return { ok: false, error: `${k} is not a valid email address. Nothing was saved.` };
  for (const k of ["legal.grievancePhone", "contact.phone", "contact.whatsapp"] as const)
    if (v[k] && !PHONE_RE.test(v[k])) return { ok: false, error: `${k} is not a valid phone/WhatsApp number. Nothing was saved.` };
  const rate = Number(v["tax.ratePercent"]);
  if (!Number.isFinite(rate) || rate < 0 || rate > 40)
    return { ok: false, error: "Tax rate must be between 0% and 40%. Nothing was saved." };
  v["tax.ratePercent"] = String(rate);
  const grace = Number(v["renewal.graceDays"]);
  if (!Number.isInteger(grace) || grace < 0 || grace > 30)
    return { ok: false, error: "Renewal grace must be a whole number of days between 0 and 30. Nothing was saved." };
  v["renewal.graceDays"] = String(grace);
  if (!v["tax.label"]) v["tax.label"] = "GST";
  // Charging GST without a real seller identity would produce fake tax
  // invoices. Refuse to enable until the owner supplies the real details.
  if (v["tax.enabled"] === "1" && rate > 0) {
    if (!v["legal.gstin"] || !v["legal.name"] || !v["legal.address"])
      return { ok: false, error: "GST cannot be switched on until legal name, address and a real GSTIN are filled in above. Nothing was saved." };
  }
  return { ok: true, values: v };
}

export async function getSettings(): Promise<BusinessSettings> {
  const rows = await db.appSetting.findMany().catch(() => []);
  const out = { ...SETTING_DEFAULTS } as BusinessSettings;
  for (const r of rows)
    if ((SETTING_KEYS as readonly string[]).includes(r.key)) out[r.key as SettingKey] = r.value;
  return out;
}

/** Marketing frontend contact: ONE config, never mixed. Until the
 *  owner enters any real contact value in Admin -> Settings, every
 *  surface (footer, contact page, WhatsApp/call/email chips) shows
 *  the same central DEMO set from site-config.ts. The moment any
 *  real value exists, demo-fill stops entirely — empty fields stay
 *  empty and hidden instead of showing a demo number/email next to
 *  a real one. Legal/GST values are NEVER demo-filled. */
export async function getPublicSettings() {
  const s = await getSettings();
  const demo = SITE_CONFIG.contact;
  const hasRealContact = Boolean(s["contact.phone"] || s["contact.whatsapp"] || s["contact.email"]);
  return {
    phone: hasRealContact ? s["contact.phone"] : demo.phone,
    whatsapp: hasRealContact ? s["contact.whatsapp"] : demo.whatsapp,
    email: hasRealContact ? s["contact.email"] : demo.email,
    supportHours: hasRealContact ? s["contact.supportHours"] : demo.supportHours,
    contactIsDemo: !hasRealContact,
    legalName: s["legal.name"], legalAddress: s["legal.address"],
    gstin: s["legal.gstin"], grievanceName: s["legal.grievanceName"],
    grievanceEmail: s["legal.grievanceEmail"], grievancePhone: s["legal.grievancePhone"],
    taxEnabled: s["tax.enabled"] === "1", taxRatePercent: Number(s["tax.ratePercent"]) || 0,
    taxInclusive: s["tax.inclusive"] === "1", taxLabel: s["tax.label"] || "GST",
  };
}

export const graceDaysOf = (s: BusinessSettings) =>
  Math.min(30, Math.max(0, parseInt(s["renewal.graceDays"], 10) || 0));

export type TaxBreakdown = {
  subtotalPaise: number; taxPaise: number; totalPaise: number;
  taxRateBps: number; taxLabel: string;
};

/** Tax math for a catalogue price. Inclusive: price already contains tax
 *  (split it out). Exclusive: tax is added on top, so the payable total
 *  the gateway charges includes GST. Disabled/0%: total = price, tax 0. */
export function computeTax(pricePaise: number, s: BusinessSettings): TaxBreakdown {
  const rate = Number(s["tax.ratePercent"]) || 0;
  const taxRateBps = Math.round(rate * 100);
  if (s["tax.enabled"] !== "1" || taxRateBps <= 0 || pricePaise <= 0)
    return { subtotalPaise: pricePaise, taxPaise: 0, totalPaise: pricePaise, taxRateBps: 0, taxLabel: "" };
  if (s["tax.inclusive"] === "1") {
    const subtotalPaise = Math.round((pricePaise * 10000) / (10000 + taxRateBps));
    return { subtotalPaise, taxPaise: pricePaise - subtotalPaise, totalPaise: pricePaise, taxRateBps, taxLabel: s["tax.label"] || "GST" };
  }
  const taxPaise = Math.round((pricePaise * taxRateBps) / 10000);
  return { subtotalPaise: pricePaise, taxPaise, totalPaise: pricePaise + taxPaise, taxRateBps, taxLabel: s["tax.label"] || "GST" };
}

/** Seller snapshot stamped onto each invoice at issue time. */
export function sellerSnapshot(s: BusinessSettings) {
  return {
    sellerName: s["legal.name"], sellerAddress: s["legal.address"],
    sellerGstin: s["legal.gstin"],
    placeOfSupply: s["legal.placeOfSupply"] || (s["legal.gstin"] ? s["legal.gstin"].slice(0, 2) : ""),
    sacCode: s["tax.sacCode"],
  };
}
