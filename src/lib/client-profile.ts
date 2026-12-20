import { db } from "./db";

// Purpose-bound client-profile access (docs/48). ONE gate shared by the
// profile page and the profile API — the page must never query client
// data around it. Audit row is written BEFORE data is shown; if the
// audit write fails the caller must show nothing (fail-closed).
export const PROFILE_PURPOSES = [
  "support", "delivery", "billing", "sales", "account-review",
] as const;
export type ProfilePurpose = (typeof PROFILE_PURPOSES)[number];

export const PROFILE_PURPOSE_LABELS: Record<ProfilePurpose, string> = {
  support: "Support — helping this client with a problem",
  delivery: "Delivery — setting up or delivering their service",
  billing: "Billing — orders, invoices or a payment question",
  sales: "Sales — following up an enquiry or upgrade",
  "account-review": "Account review — checking the account overall",
};

/** Cookie remembering the last stated purpose (value "<adminId>:<purpose>",
 *  set by chooseClientProfilePurposeAction; account-review is never stored). */
export const PROFILE_PURPOSE_COOKIE = "la_profile_purpose";

export const isProfilePurpose = (v: string | null | undefined): v is ProfilePurpose =>
  (PROFILE_PURPOSES as readonly string[]).includes(v ?? "");

/** Write the access audit row. Returns false = do not show the profile. */
export async function recordClientProfileView(
  viewer: { id: string; email: string; role: string },
  clientId: string,
  purpose: ProfilePurpose,
): Promise<boolean> {
  try {
    await db.auditLog.create({
      data: {
        actor: viewer.email, actorId: viewer.id, action: "client-profile-view",
        detail: `${clientId} purpose:${purpose} role:${viewer.role}`,
      },
    });
    return true;
  } catch {
    return false;
  }
}

import { normalizeRole, PROFILE_GROUPS } from "./rbac";

/** Purpose minimisation: the stated purpose narrows the role's profile
 *  groups. A billing opening does not show support/notes; a support
 *  opening does not show orders. account-review is the full role view. */
export const PURPOSE_GROUPS: Record<ProfilePurpose, string[]> = {
  support: ["identity", "services", "website", "support", "actions"],
  delivery: ["identity", "services", "website", "delivery"],
  billing: ["identity", "services", "orders"],
  sales: ["identity", "services", "notes"],
  "account-review": ["identity", "services", "website", "orders", "delivery", "support", "notes", "aiUsage", "actions"],
};

export function groupsForPurpose(role: string, purpose: ProfilePurpose): Set<string> {
  const roleGroups = new Set(PROFILE_GROUPS[normalizeRole(role)] ?? []);
  return new Set(PURPOSE_GROUPS[purpose].filter((g) => roleGroups.has(g)));
}
