// AgentLuice RBAC — least-privilege role matrix (docs/48).
// Roles live in User.role (string, no schema change). Legacy "ADMIN" is the
// Owner-equivalent so the existing seeded admin keeps working; new staff get
// scoped roles and can never self-register (signup always forces CLIENT).
// Enforcement is server-side only; UI hiding is never the control (OWASP ASVS V4).

export const ROLES = [
  "OWNER", "ADMIN", "MANAGER", "DELIVERY", "SUPPORT", "SALES", "FINANCE", "CLIENT",
] as const;
export type Role = (typeof ROLES)[number];

export const STAFF_ROLES: Role[] = ["OWNER", "ADMIN", "MANAGER", "DELIVERY", "SUPPORT", "SALES", "FINANCE"];

export type Module =
  | "leads" | "clients" | "orders" | "invoices" | "refunds" | "catalog"
  | "delivery" | "support" | "domains" | "aiCost" | "audit" | "settings" | "team" | "export"
  // Business analytics (revenue/MRR/funnel aggregates) is its own module:
  // seeing an invoice for a ticket (SUPPORT) is not seeing company revenue.
  | "analytics";

export type Action = "view" | "create" | "edit" | "delete" | "approve";
export type Permission = `${Module}:${Action}`;

// V=view C=create E=edit D=delete A=approve. Absent = denied (fail closed).
const M: Record<Role, Partial<Record<Module, Action[]>>> = {
  OWNER: Object.fromEntries(
    (["leads","clients","orders","invoices","refunds","catalog","delivery","support","domains","aiCost","audit","settings","team","export","analytics"] as Module[])
      .map((m) => [m, ["view","create","edit","delete","approve"]]),
  ),
  // ADMIN is broad operations, NOT Owner: no refund approval, no settings/team
  // changes, no deletes. Owner-only powers stay with OWNER (founder order).
  ADMIN: {
    leads: ["view","create","edit"], clients: ["view","create","edit"],
    orders: ["view","create","edit"], invoices: ["view","create","edit"],
    refunds: ["view"], catalog: ["view","create","edit"],
    delivery: ["view","create","edit","approve"], support: ["view","create","edit"],
    domains: ["view","create","edit"], aiCost: ["view"], audit: ["view"],
    settings: ["view"], team: ["view"], export: ["view"], analytics: ["view"],
  },
  MANAGER: {
    leads: ["view","create","edit"], clients: ["view","edit"],
    orders: ["view","edit"], invoices: ["view"], refunds: ["view"], // refund approve = Owner/Finance
    catalog: ["view","edit"], delivery: ["view","create","edit","approve"],
    support: ["view","edit"], domains: ["view","edit"],
    aiCost: ["view"], audit: ["view"], team: ["view"], export: ["view"], analytics: ["view"], // invite/role-change = Owner
  },
  DELIVERY: {
    clients: ["view"], delivery: ["view","create","edit"],
    domains: ["view"], support: ["view"], orders: ["view"],
  },
  SUPPORT: {
    clients: ["view"], support: ["view","create","edit"],
    orders: ["view"], invoices: ["view"], domains: ["view"], delivery: ["view"],
    // No refunds, no catalog/pricing, no export, no settings (Shopify/Stripe pattern).
  },
  SALES: {
    leads: ["view","create","edit"], clients: ["view"],
    orders: ["view","create"], catalog: ["view"],
  },
  FINANCE: {
    orders: ["view","edit"], invoices: ["view","create","edit"],
    refunds: ["view","approve"], clients: ["view"], aiCost: ["view"], audit: ["view"], export: ["view"], analytics: ["view"],
  },
  CLIENT: {}, // clients act only on own records via ownership checks, never staff modules
};

export const normalizeRole = (r: string | null | undefined): Role =>
  (ROLES as readonly string[]).includes(r ?? "") ? (r as Role) : "CLIENT";

export const isStaff = (r: string | null | undefined) => STAFF_ROLES.includes(normalizeRole(r));

export function can(role: string | null | undefined, perm: Permission): boolean {
  const [mod, act] = perm.split(":") as [Module, Action];
  return (M[normalizeRole(role)][mod] ?? []).includes(act);
}

export function permissionsFor(role: string | null | undefined): Permission[] {
  const out: Permission[] = [];
  for (const [mod, acts] of Object.entries(M[normalizeRole(role)]))
    for (const a of acts ?? []) out.push(`${mod}:${a}` as Permission);
  return out;
}

// Client-profile field groups each staff role may see (purpose-bound on top).
export const PROFILE_GROUPS: Record<string, string[]> = {
  OWNER: ["identity","services","website","orders","delivery","support","notes","aiUsage","actions"],
  ADMIN: ["identity","services","website","orders","delivery","support","notes","aiUsage","actions"],
  MANAGER: ["identity","services","website","orders","delivery","support","notes","aiUsage","actions"],
  DELIVERY: ["identity","services","website","delivery","support"],
  SUPPORT: ["identity","services","website","orders","delivery","support","actions"],
  SALES: ["identity","services","orders","notes"],
  FINANCE: ["identity","services","orders","aiUsage"],
  CLIENT: [],
};
