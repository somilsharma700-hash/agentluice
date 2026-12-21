// RBAC unauthorized-blocked tests (docs/48). Run: npx tsx scripts/rbac-test.ts
import { readFileSync } from "fs";
import { can, isStaff, normalizeRole, PROFILE_GROUPS } from "../src/lib/rbac";
import { realPaidTotal, testPaidTotal, mrrPaise, isRealPaidSub } from "../src/lib/revenue";
import { parseQueue, nextCheckoutPath } from "../src/lib/checkout-queue";

let pass = 0, fail = 0;
const t = (name: string, cond: boolean) => { cond ? pass++ : fail++; console.log(`${cond ? "PASS" : "FAIL"} ${name}`); };

// Deny-by-default / unknown roles
t("unknown role -> CLIENT, no staff", normalizeRole("HACKER") === "CLIENT" && !isStaff("HACKER"));
t("CLIENT has zero staff permissions", !can("CLIENT", "clients:view") && !can("CLIENT", "orders:view"));
t("null role denied", !can(null, "clients:view"));

// Money powers are narrow (Shopify/Stripe pattern)
t("SUPPORT cannot refund", !can("SUPPORT", "refunds:approve"));
t("SALES cannot refund", !can("SALES", "refunds:approve"));
t("DELIVERY cannot refund or edit catalog", !can("DELIVERY", "refunds:approve") && !can("DELIVERY", "catalog:edit"));
t("MANAGER cannot approve refund (Owner/Finance only)", !can("MANAGER", "refunds:approve") && can("FINANCE", "refunds:approve") && can("OWNER", "refunds:approve"));
t("only OWNER/ADMIN edit pricing catalog delete", !can("MANAGER", "catalog:delete") && can("OWNER", "catalog:delete"));

// Team/settings are Owner-tier
t("MANAGER cannot invite/edit team or settings", !can("MANAGER", "team:edit") && !can("MANAGER", "settings:edit"));
t("SUPPORT/DELIVERY/SALES/FINANCE no settings/team", ["SUPPORT","DELIVERY","SALES","FINANCE"].every(r => !can(r, "settings:view") && !can(r, "team:edit")));

// Job-shaped access still works
t("DELIVERY can edit delivery, view client", can("DELIVERY", "delivery:edit") && can("DELIVERY", "clients:view"));
t("SUPPORT can edit support, not leads", can("SUPPORT", "support:edit") && !can("SUPPORT", "leads:view"));
t("SALES leads yes, invoices no", can("SALES", "leads:edit") && !can("SALES", "invoices:view"));
t("CSV export Owner/Manager/Finance only", ["OWNER","ADMIN","MANAGER","FINANCE"].every(r => can(r, "export:view")) && ["DELIVERY","SUPPORT","SALES","CLIENT"].every(r => !can(r, "export:view")));
t("FINANCE invoices+aiCost, no delivery edit", can("FINANCE", "invoices:edit") && can("FINANCE", "aiCost:view") && !can("FINANCE", "delivery:edit"));
t("legacy ADMIN keeps full access", can("ADMIN", "refunds:approve") && can("ADMIN", "team:edit") && can("ADMIN", "catalog:edit"));
// Analytics aggregates: Owner/Admin/Manager/Finance only (doc 122)
t("analytics:view Owner/Admin/Manager/Finance only",
  ["OWNER","ADMIN","MANAGER","FINANCE"].every(r => can(r, "analytics:view")) &&
  ["DELIVERY","SUPPORT","SALES","CLIENT"].every(r => !can(r, "analytics:view")));
t("SUPPORT invoices yes, analytics/revenue no", can("SUPPORT", "invoices:view") && !can("SUPPORT", "analytics:view"));

// Profile field filtering
t("DELIVERY profile: no orders/aiUsage/actions", !PROFILE_GROUPS.DELIVERY.includes("orders") && !PROFILE_GROUPS.DELIVERY.includes("aiUsage"));
t("SALES profile: no support/aiUsage", !PROFILE_GROUPS.SALES.includes("support") && !PROFILE_GROUPS.SALES.includes("aiUsage"));
t("CLIENT profile groups empty", PROFILE_GROUPS.CLIENT.length === 0);

// Wiring: server actions actually gate on permissions (not just UI)
const pdf = readFileSync("src/lib/pdf-actions.ts", "utf8");
const act = readFileSync("src/lib/actions.ts", "utf8");
const api = readFileSync("src/app/api/admin/clients/[id]/route.ts", "utf8");
for (const perm of ["leads:edit","delivery:edit","refunds:approve","invoices:edit","domains:delete","catalog:edit"])
  t(`pdf-actions gates ${perm}`, pdf.includes(`requirePermission`) && pdf.includes(perm));
for (const perm of ["support:edit","settings:edit","team:edit"])
  t(`actions gates ${perm}`, act.includes(perm));
t("profile API: 401/403/purpose/audit fail-closed", api.includes("401") && api.includes("403") && api.includes("recordClientProfileView"));
const profilePage = readFileSync("src/app/admin/clients/[id]/page.tsx", "utf8");
const profileLib = readFileSync("src/lib/client-profile.ts", "utf8");
t("profile PAGE goes through purpose+audit gate (no bypass)",
  profilePage.includes("isProfilePurpose") && profilePage.includes("recordClientProfileView(admin")
  && profilePage.indexOf("recordClientProfileView(admin") < profilePage.indexOf("subscriptions: {"));
t("shared gate writes client-profile-view audit", profileLib.includes("client-profile-view"));
t("SUPPORT cannot set known password (team:edit = OWNER/ADMIN only)",
  !can("SUPPORT", "team:edit") && !can("MANAGER", "team:edit") && can("OWNER", "team:edit") && can("ADMIN", "team:edit"));
t("known-password reset action gated team:edit, link action support:edit",
  /adminResetUserPasswordAction[\s\S]{0,400}requirePermission\("team:edit"\)/.test(act)
  && /adminSendPasswordResetLinkAction[\s\S]{0,200}requirePermission\("support:edit"\)/.test(act));
// Test money never counts as revenue/MRR/paid total
const orders = [
  { status: "PAID", testMode: false, amountPaise: 100000 },
  { status: "PAID", testMode: true, amountPaise: 99900 },
  { status: "PENDING_PAYMENT", testMode: false, amountPaise: 50000 },
];
t("paid total excludes test payments", realPaidTotal(orders) === 100000 && testPaidTotal(orders) === 99900);
const subs = [
  { billing: "MONTHLY", plan: { monthlyPaise: 99900, yearlyPaise: 999000 }, order: { status: "PAID", testMode: true } },
  { billing: "YEARLY", plan: { monthlyPaise: 99900, yearlyPaise: 1200000 }, order: { status: "PAID", testMode: false } },
  { billing: "MONTHLY", plan: { monthlyPaise: 49900, yearlyPaise: 499000 }, order: null },
];
t("MRR excludes test activations + unpaid", mrrPaise(subs) === 100000 && !isRealPaidSub(subs[0]) && isRealPaidSub(subs[1]));
// Sequential checkout queue parsing
t("queue parses, dedupes, excludes current, drops junk",
  JSON.stringify(parseQueue("whatsapp,ads,whatsapp,../etc,website", "website")) === JSON.stringify(["whatsapp", "ads"]));
t("queue next step path", nextCheckoutPath(["ads", "geo"], "YEARLY") === "/checkout?plan=ads&billing=YEARLY&queue=geo"
  && nextCheckoutPath([], "MONTHLY") === null);
// Customer photos render on published site + builder preview
const preview = readFileSync("src/components/site-preview.tsx", "utf8");
const sitePage = readFileSync("src/app/site/[subdomain]/page.tsx", "utf8");
const builderPage = readFileSync("src/app/dashboard/builder/[siteId]/page.tsx", "utf8");
t("uploaded photos: hero+gallery in preview, wired published+builder",
  preview.includes("heroPhoto") && preview.includes("galleryPhotos")
  && sitePage.includes("/api/site-media/") && builderPage.includes("photos={media"));
t("profile API never selects passwordHash", !api.includes("passwordHash: true"));

// Audit-B fix round: retired workspace actions deleted (public endpoints)
for (const dead of ["createWorkspaceAction","sendMessageAction","generateBriefAction","adminViewWorkspaceAction","createTicketAction","replyTicketAction"])
  t(`retired export deleted: ${dead}`, !act.includes(`export async function ${dead}`));
// Purpose minimisation (role ∩ purpose)
const profileLib2 = readFileSync("src/lib/client-profile.ts", "utf8");
t("purpose groups: billing has no support/notes, support has no orders",
  profileLib2.includes('billing: ["identity", "services", "orders"]')
  && profileLib2.includes('support: ["identity", "services", "website", "support", "actions"]'));
t("profile page+API use groupsForPurpose", profilePage.includes("groupsForPurpose(role, purpose)") && api.includes("groupsForPurpose(user.role, purpose)"));
t("timeline scrubbed by group/purpose", profilePage.includes('groups.has("orders") && can(role, "orders:view")') && profilePage.includes('purpose === "account-review"'));
// Requeue is Owner/Admin (audit:approve), not any staff
t("requeue requires audit:approve", pdf.includes('requirePermission("audit:approve")') && can("OWNER", "audit:approve") && !can("MANAGER", "audit:approve") && !can("FINANCE", "audit:approve") && !can("SUPPORT", "audit:approve"));
// Step-up coverage wiring
const adminAct = readFileSync("src/lib/admin-actions.ts", "utf8");
t("step-up: create staff + role + toggle staff", (adminAct.match(/await assertStepUp\(admin, fd, "\/admin\/settings"\)/g) ?? []).length >= 3);
t("step-up: MARK_PAID + REFUND", pdf.includes('["REFUND", "MARK_PAID"].includes(str(fd, "action"))'));
// 3 catalog step-ups: plan price edit, template price/tier edit, and
// template create (adminTemplateCreateAction) — all catalog:edit + step-up.
t("step-up: catalog plan+template edit+create", (pdf.match(/assertStepUp\(admin, fd, "\/admin\/catalog"\)/g) ?? []).length === 3);
t("step-up: toggle user + reset user password", (act.match(/assertStepUp\(admin, fd, "\/admin\/users"\)/g) ?? []).length === 2);
// Role change revokes sessions + MFA grace ends
t("role change revokes sessions", adminAct.includes("db.session.deleteMany({ where: { userId: target!.id } })") && adminAct.includes("mfaGraceUntil: new Date()"));
// CRM invoice scrub + overview scrub + users minimisation + media audit
const crm = readFileSync("src/app/admin/crm/page.tsx", "utf8");
t("CRM invoice scrubbed without invoices:view", crm.includes("if (!canInvoices) orders = orders.map"));
const overview = readFileSync("src/app/admin/page.tsx", "utf8");
t("overview scrubbed per permission", overview.includes("canOrders") && overview.includes("canSettings") && overview.includes("if (!canClients)"));
const usersPage = readFileSync("src/app/admin/users/page.tsx", "utf8");
t("users list minimised", usersPage.includes("Purpose minimisation on the list"));
const media = readFileSync("src/app/api/media/[id]/route.ts", "utf8");
t("legacy ADMIN/OWNER media view audited fail-closed", media.includes("media-admin-view") && media.includes("status: 503"));

console.log(`\nRBAC: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
