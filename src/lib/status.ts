// Single source of truth for subscription/order status derivation.
// Every screen (sidebar, dashboard, service page, builder, CRM, publish
// gate, public site) must use these helpers — never re-derive inline.

export type SubLike = {
  status: string; currentPeriodEnd: Date;
  graceUntil?: Date | null; cancelAtPeriodEnd?: boolean;
} | null | undefined;

/** Service runs while ACTIVE inside its period, plus the renewal grace
 *  window after period end (doc59: no sudden cut-off) — unless the client
 *  chose cancel-at-period-end, in which case it stops at period end. */
export function isActive(sub: SubLike, now = new Date()): boolean {
  if (!sub || sub.status !== "ACTIVE") return false;
  if (sub.currentPeriodEnd > now) return true;
  return !sub.cancelAtPeriodEnd && !!sub.graceUntil && sub.graceUntil > now; // grace is a renewal window; cancelling ends at period end (terms + renewals agree)
}

/** True only during the post-period grace window (renewal still possible). */
export function inGrace(sub: SubLike, now = new Date()): boolean {
  return !!sub && sub.status === "ACTIVE" && sub.currentPeriodEnd <= now && isActive(sub, now);
}

export type SubState = "active" | "pending-payment" | "expired" | "cancelled" | "none";
export function subState(sub: SubLike, now = new Date()): SubState {
  if (!sub) return "none";
  if (isActive(sub, now)) return "active";
  if (sub.status === "PENDING_PAYMENT") return "pending-payment";
  if (sub.status === "CANCELLED") return "cancelled";
  return "expired";
}

export const ORDER_LABEL: Record<string, string> = {
  PENDING_PAYMENT: "Pending payment",
  PAID: "Paid",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
  PAID_TEST: "Pending payment", // legacy rows, if any survive cleanup
};
export const INVOICE_LABEL: Record<string, string> = {
  ISSUED: "Issued",
  PAID: "Paid",
  VOID: "Void",
  CREDITED: "Credited (refunded)",
  ISSUED_TEST: "Issued",
  PAID_TEST: "Paid",
};
export const DOMAIN_LABEL: Record<string, string> = {
  ACTIVE: "Active",
  PENDING_DNS: "Waiting for DNS",
  PENDING_REGISTRATION: "Registration requested",
  FAILED: "Check failed",
  RELEASED: "Released",
};
export const TASK_LABEL: Record<string, string> = {
  SETUP: "Setting up",
  IN_PROGRESS: "In progress",
  WAITING_CLIENT: "Waiting for you",
  LIVE: "Live",
};
export const DELIVERABLE_LABEL: Record<string, string> = {
  QUEUED: "In queue",
  IN_PROGRESS: "In progress",
  WAITING_APPROVAL: "Waiting for your approval",
  APPROVED: "Approved",
  CHANGES_REQUESTED: "Changes requested",
  DELIVERED: "Delivered",
};
export const label = (map: Record<string, string>, v: string) =>
  map[v] ?? v.replaceAll("_", " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());

export const fmtDate = (d: Date) =>
  d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

// The seven honest lines. Each appears once, at its action point, and only
// while the matching integration is not connected. When keys are connected
// (see lib/integrations.ts) the line is replaced by the real flow.
export const HONEST = {
  checkout:
    "No payment is taken on this page. Confirm to save your order — our team will confirm payment with you, and your service starts after that. Your invoice appears in Orders & invoices.",
  domainBuy:
    "Domain registration is not available online yet. Save your choice and our team will register it in your name.",
  dns:
    "Add the TXT record below so we can verify the domain is yours. Custom-domain setup is assisted: our team then helps finish the connection and confirms when your domain is serving your website. Until then, your website link (/site/yourbusiness) stays live — please do not point www anywhere yet; we will give you the exact records when your domain is ready.",
  draft:
    "Your draft is created from the template and the details you entered. Review every line before publishing.",
  consultant: "Answer one question at a time. Your answers are saved to your brief.",
  forgot:
    "Password reset by email is not available yet. Contact support and we will help you regain access.",
  email:
    "Order and service updates appear in your dashboard. Email notifications will be added soon.",
} as const;
