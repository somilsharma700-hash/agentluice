/* Indian mobile: 10 digits starting 6-9, optional +91/91/0 prefix.
   Returns normalised +91XXXXXXXXXX or null. One source for contact,
   published-site and demo enquiries and builder details. */
export function indianMobile(raw: string): string | null {
  const d = raw.replace(/[\s()-]/g, "").replace(/^\+91/, "").replace(/^91(?=\d{10}$)/, "").replace(/^0(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(d) ? `+91${d}` : null;
}
export const INDIAN_MOBILE_ERROR =
  "Please enter a 10-digit mobile number starting with 6-9 (with or without +91).";
