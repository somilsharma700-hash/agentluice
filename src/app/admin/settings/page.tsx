import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { can, STAFF_ROLES, permissionsFor } from "@/lib/rbac";
import {
  razorpayConfigured, emailConfigured, aiCopyConfigured, registrarConfigured,
  whatsappConfigured, testPaymentsAllowed,
} from "@/lib/integrations";
import {
  adminSetRoleAction, adminCreateStaffAction, adminToggleStaffAction,
  adminSaveBusinessSettingsAction,
} from "@/lib/admin-actions";
import { getSettings } from "@/lib/settings";
import { Badge, Notice, inputCls, btnGhost, MetaLabel } from "@/components/ui";
import { ChevronDown } from "lucide-react";
import { StepUpField } from "@/components/step-up-field";
import { HashScroll } from "@/components/hash-scroll";
import { ConfirmButton } from "@/components/admin-confirm";
import { fmtIstDate, fmtIstDateTime } from "@/lib/report-period";
export const dynamic = "force-dynamic";

const sel = "min-h-10 rounded-lg border border-line-strong bg-surface px-2 py-1.5 text-note font-medium";
const h2 = "flex flex-wrap items-baseline gap-2 border-b border-line pb-2 text-body font-semibold tracking-tight";
const ASSIGNABLE = ["MANAGER", "DELIVERY", "SUPPORT", "SALES", "FINANCE"];
// Plain module names for the Your-access list (never raw permission keys).
const MODULE_LABEL: Record<string, string> = {
  leads: "Leads", clients: "Clients", orders: "Orders", invoices: "Invoices",
  refunds: "Refunds", catalog: "Catalogue", delivery: "Delivery", support: "Support",
  domains: "Domains", aiCost: "AI cost", audit: "Audit log", settings: "Settings",
  team: "Team & roles", export: "Export", analytics: "Analytics",
};
const ACTION_LABEL: Record<string, string> = {
  view: "view", create: "add", edit: "change", delete: "delete", approve: "approve",
};
function plainAccess(role: string): [string, string][] {
  const byModule = new Map<string, string[]>();
  for (const perm of permissionsFor(role)) {
    const [mod, act] = perm.split(":");
    byModule.set(mod, [...(byModule.get(mod) ?? []), ACTION_LABEL[act] ?? act]);
  }
  return [...byModule.entries()].map(([mod, acts]) => [MODULE_LABEL[mod] ?? mod, acts.join(", ")]);
}

/* Settings shows only real, backed controls: team roles (RBAC), business
   and contact details, and connection status read from the server
   environment. Integration keys are set in hosting settings, never in
   this UI, so there is no fake "connect" button. */
export default async function AdminSettings({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const admin = await requireAdmin();
  const sp = await searchParams;
  const role = admin.role;
  const canTeam = can(role, "team:view");
  const canSettings = can(role, "settings:view");
  const [staff] = await Promise.all([
    canTeam
      ? db.user.findMany({
          where: { role: { in: STAFF_ROLES } }, orderBy: { createdAt: "asc" },
          select: { id: true, name: true, email: true, role: true, disabled: true, createdAt: true, mustChangePassword: true,
            // Last login derived from newest completed sign-in session (no schema change).
            sessions: { orderBy: { createdAt: "desc" }, take: 1, select: { createdAt: true } } },
        })
      : Promise.resolve([]),
  ]);
  const biz = canSettings ? await getSettings() : null;
  const connections: [string, boolean, string][] = [
    ["Payments (Razorpay)", razorpayConfigured(), "Until keys are connected, checkout starts the service and the team confirms payment details."],
    ["Checkout without payment", testPaymentsAllowed(), "One-click start is off; orders wait for the team to confirm payment."],
    ["Email (Resend)", emailConfigured(), "Password reset and notifications wait for the email provider."],
    ["AI copy", aiCopyConfigured(), "Builder drafts use template copy until an AI key is connected."],
    ["Domain registrar", registrarConfigured(), "Domain choices are saved; the team registers them in the client's name."],
    ["WhatsApp BSP", whatsappConfigured(), "WhatsApp service is delivered by the team until a WABA number is connected."],
  ];
  const dbMode = /^postgres(ql)?:\/\//.test(process.env.DATABASE_URL ?? "")
    ? "PostgreSQL (production database)"
    : "SQLite file (local only — move to PostgreSQL before real customers)";

  const staffSorted = [...staff].sort((a,b)=> (a.role==="OWNER"?0:a.role==="ADMIN"?1:2)-(b.role==="OWNER"?0:b.role==="ADMIN"?1:2));
  return (
    <div className="rise">
      <HashScroll />
      <div className="mt-1 border-b border-line pb-2">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <h1 className="display-md">Settings</h1>
          <p className="min-w-0 truncate text-note text-ink-soft">Signed in as {admin.name} ({role})</p>
        </div>
      </div>
      {sp.error && <div className="mt-3"><Notice tone="err">{sp.error}</Notice></div>}
      {sp.notice && <div className="mt-3"><Notice>{sp.notice}</Notice></div>}
      <nav aria-label="Settings sections" className="mt-3 flex flex-wrap gap-1.5">
        {([
          ...(canTeam ? [["#team", "Team & roles"]] : []),
          ...(canSettings && biz ? [["#business", "Business & tax"]] : []),
          ...(canSettings ? [["#connections", "Connections"]] : []),
          ["#access", "Your access"],
          ["#account", "Your account"],
        ] as [string, string][]).map(([href, text]) => (
          <a key={href} href={href}
            className="inline-flex min-h-10 items-center rounded-full border border-line-strong bg-surface px-3 py-1 text-note font-medium text-ink-soft hover:border-accent hover:text-accent-deep">
            {text}
          </a>
        ))}
      </nav>

      <div className="mt-3 lg:columns-2 lg:gap-3 [&>*]:mb-3 [&>*]:break-inside-avoid">
      {canTeam && (
        <section id="team" className="panel min-w-0 scroll-mt-40 p-3 lg:scroll-mt-28">
          <h2 className={h2}>Team & roles <span className="text-ink-soft tabular-nums">({staff.length})</span></h2>
          <ul className="divide-y divide-line">
            {staffSorted.map((u) => {
              const locked = u.id === admin.id || ["OWNER", "ADMIN"].includes(u.role);
              const modules = new Set(permissionsFor(u.role).map((x) => x.split(":")[0])).size;
              return (
                <li key={u.id} className="py-1.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="text-sm font-medium">{u.id===admin.id ? `${u.name} (you)` : u.name}</span>
                    <Badge tone="neutral">{u.role}</Badge>
                    <span className="text-xs text-ink-soft">
                      {["OWNER", "ADMIN"].includes(u.role) ? "Full access" : `${modules} modules`}
                    </span>
                    {u.disabled && <Badge tone="expired">Disabled</Badge>}
                  </div>
                  <details className="group">
                    <summary className="inline-flex min-h-8 cursor-pointer list-none items-center gap-0.5 text-xs font-medium text-accent-deep [&::-webkit-details-marker]:hidden">
                      Details
                      <ChevronDown size={13} aria-hidden className="transition-transform group-open:rotate-180" />
                    </summary>
                    <div className="space-y-0.5 pb-1 text-xs text-ink-soft">
                      <p className="break-all">{u.email}</p>
                      <p className="tabular-nums">Last login: {u.sessions[0]
                        ? <span title={fmtIstDate(u.sessions[0].createdAt)}>{fmtIstDateTime(u.sessions[0].createdAt)} IST</span>
                        : "No login recorded (signing out clears it)"}</p>
                      {u.mustChangePassword && <p>Must change password at next sign-in.</p>}
                      {locked && <p>{u.id === admin.id ? "Your account." : "System account — fixed."}</p>}
                      {!locked && !can(role, "team:edit") && <p>View only.</p>}
                    </div>
                  {!locked && can(role, "team:edit") && (
                    <div className="flex flex-col items-start gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2">
                      <form action={adminSetRoleAction} className="flex w-full flex-wrap items-center gap-1.5 sm:w-auto">
                        <input type="hidden" name="id" value={u.id} />
                        <select name="role" defaultValue={u.role} className={sel} aria-label={`Role for ${u.email}`}>
                          {ASSIGNABLE.map((r) => <option key={r} value={r}>{r}</option>)}
                        </select>
                        <StepUpField id={`stepup-role-${u.id}`} />
                        <button className={`${btnGhost} shrink-0 whitespace-nowrap`}>Set role</button>
                      </form>
                      <form action={adminToggleStaffAction} className="flex w-full flex-wrap items-center gap-1.5 sm:w-auto">
                        <input type="hidden" name="id" value={u.id} />
                        <StepUpField id={`stepup-toggle-${u.id}`} />
                        {u.disabled
                          ? <button className={`${btnGhost} shrink-0 whitespace-nowrap`}>Enable {u.name}</button>
                          : <ConfirmButton className={`${btnGhost} shrink-0 whitespace-nowrap`} message={`Disable ${u.name} (${u.email})? They will be signed out and cannot sign in until re-enabled.`}>Disable {u.name}</ConfirmButton>}
                      </form>
                    </div>
                  )}
                  </details>
                </li>
              );
            })}
          </ul>
          {can(role, "team:create") && (
            <details className="group mt-2 border-t border-line pt-1">
              <summary className="flex min-h-10 cursor-pointer list-none items-center text-sm font-semibold [&::-webkit-details-marker]:hidden">
                Add team member
                <ChevronDown size={15} aria-hidden className="ml-auto shrink-0 text-ink-faint transition-transform group-open:rotate-180" />
              </summary>
              <form action={adminCreateStaffAction} className="flex flex-wrap items-end gap-2 pb-2">
                <div className="w-full sm:w-44">
                  <MetaLabel as="label" htmlFor="staff-name" className="block text-ink-soft">Name</MetaLabel>
                  <input id="staff-name" name="name" required className={`${inputCls} mt-1 min-h-10 px-2.5 py-1 text-note`} />
                </div>
                <div className="w-full sm:w-56">
                  <MetaLabel as="label" htmlFor="staff-email" className="block text-ink-soft">Email</MetaLabel>
                  <input id="staff-email" name="email" type="email" required className={`${inputCls} mt-1 min-h-10 px-2.5 py-1 text-note`} />
                </div>
                <div>
                  <MetaLabel as="label" htmlFor="staff-role" className="block text-ink-soft">Role</MetaLabel>
                  <select id="staff-role" name="role" className={`${sel} mt-1.5`}>
                    {ASSIGNABLE.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div className="w-full sm:w-52">
                  <MetaLabel as="label" htmlFor="staff-password" className="block text-ink-soft">Temporary password</MetaLabel>
                  <input id="staff-password" name="password" type="password" required minLength={10} autoComplete="new-password"
                    className={`${inputCls} mt-1 min-h-10 px-2.5 py-1 text-note`} />
                </div>
                <StepUpField id="stepup-create-staff" />
                <button className={`${btnGhost} shrink-0 whitespace-nowrap`}>Add member</button>
                <p className="w-full text-xs text-ink-soft">
                  They must change the temporary password at first sign-in.
                </p>
              </form>
            </details>
          )}
        </section>
      )}

      {canSettings && biz && (
        <details className="group panel min-w-0 scroll-mt-40 p-3 lg:scroll-mt-28" id="business">
          <summary className="flex min-h-10 cursor-pointer list-none flex-wrap items-center gap-x-2 text-body font-semibold tracking-tight [&::-webkit-details-marker]:hidden">
            Business, tax &amp; contact
            <span className="text-xs font-normal text-ink-soft">Invoice identity · GST · public contact</span>
            <ChevronDown size={16} aria-hidden className="ml-auto shrink-0 text-ink-faint transition-transform group-open:rotate-180" />
          </summary>
          {can(role, "settings:edit") ? (
            <form action={adminSaveBusinessSettingsAction} className="mt-3 space-y-4">
              {([
                ["Legal identity (invoice seller)", [
                  ["legal.name", "Legal / business name", "text"],
                  ["legal.address", "Registered address", "text"],
                  ["legal.gstin", "GSTIN (real, 15 characters)", "text"],
                  ["legal.placeOfSupply", "Place of supply (state name/code)", "text"],
                  ["legal.grievanceName", "Grievance officer name", "text"],
                  ["legal.grievanceEmail", "Grievance email", "email"],
                  ["legal.grievancePhone", "Grievance phone", "tel"],
                ]],
                ["Tax (GST)", [
                  ["tax.ratePercent", "GST rate %", "number"],
                  ["tax.label", "Tax label", "text"],
                  ["tax.sacCode", "SAC code", "text"],
                ]],
                ["Public contact (shown on the website)", [
                  ["contact.phone", "Phone", "tel"],
                  ["contact.whatsapp", "WhatsApp number", "tel"],
                  ["contact.email", "Support email", "email"],
                  ["contact.supportHours", "Support hours (e.g. Mon-Sat, 10am-7pm IST)", "text"],
                ]],
                ["Renewals", [
                  ["renewal.graceDays", "Grace days after period end (0-30)", "number"],
                ]],
              ] as [string, [string, string, string][]][]).map(([group, fields]) => (
                <fieldset key={group}>
                  <legend className="text-sm font-semibold">{group}</legend>
                  <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
                    {fields.map(([key, labelText, type]) => (
                      <div key={key}>
                        <MetaLabel as="label" htmlFor={`biz-${key}`} className="block text-ink-soft">{labelText}</MetaLabel>
                        <input id={`biz-${key}`} name={key} type={type}
                          defaultValue={biz[key as keyof typeof biz]}
                          className={`${inputCls} mt-1 min-h-10 px-2.5 py-1 text-note`} />
                      </div>
                    ))}
                    {group.startsWith("Tax") && (
                      <>
                        <label className="flex items-center gap-2 pt-6 text-sm">
                          <input type="checkbox" name="tax.enabled" defaultChecked={biz["tax.enabled"] === "1"} />
                          Charge GST on new orders
                        </label>
                        <label className="flex items-center gap-2 pt-6 text-sm">
                          <input type="checkbox" name="tax.inclusive" defaultChecked={biz["tax.inclusive"] === "1"} />
                          Plan prices already include GST
                        </label>
                      </>
                    )}
                  </div>
                </fieldset>
              ))}
              <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
                <StepUpField id="stepup-business-settings" />
                <button className={btnGhost}>Save business settings</button>
                <span className="text-xs text-ink-soft">
                  {biz["legal.gstin"]
                    ? "GSTIN is set: new invoices are tax invoices."
                    : "No GSTIN set yet: invoices honestly state they are not GST tax invoices."}
                </span>
              </div>
            </form>
          ) : <p className="mt-3 text-sm text-ink-soft">View only for your role.</p>}
        </details>
      )}

      {canSettings && (
      <details className="group panel min-w-0 scroll-mt-40 overflow-hidden lg:scroll-mt-28" id="connections">
        <summary className="flex min-h-10 cursor-pointer list-none flex-wrap items-center gap-x-2 px-3 py-2 text-body font-semibold tracking-tight [&::-webkit-details-marker]:hidden">
          Connections &amp; database
          <span className="text-xs font-normal text-ink-soft tabular-nums">{connections.filter(([, on]) => on).length} of {connections.length} connected</span>
          <ChevronDown size={16} aria-hidden className="ml-auto shrink-0 text-ink-faint transition-transform group-open:rotate-180" />
        </summary>
        <ul className="divide-y divide-line px-3">
          {connections.map(([name, on, noteText]) => (
            <li key={name} className="flex items-start gap-2.5 py-2.5 text-note">
              <span aria-hidden className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${on ? "bg-accent" : "bg-line-strong"}`} />
              <span className="flex-1"><strong className="font-semibold">{name}.</strong>{" "}
                <span className="text-ink-soft">{on ? "Live." : noteText}</span></span>
              <Badge tone={on ? "active" : "pending"}>{on ? "Connected" : "Not connected"}</Badge>
            </li>
          ))}
          <li className="flex items-start gap-2.5 py-2.5 text-note">
            <span aria-hidden className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" />
            <span className="flex-1"><strong className="font-semibold">Database.</strong>{" "}
              <span className="text-ink-soft">{dbMode}. Keys and database are changed in hosting settings, not here.</span></span>
          </li>
        </ul>
      </details>)}
      <details className="group panel min-w-0 scroll-mt-40 p-3 lg:scroll-mt-28" id="access">
        <summary className="flex min-h-10 cursor-pointer list-none flex-wrap items-center gap-x-2 gap-y-1 text-body font-semibold tracking-tight [&::-webkit-details-marker]:hidden">
          Your access
          <Badge tone="neutral">{role}</Badge>
          <span className="text-xs font-normal text-ink-soft tabular-nums">
            {["OWNER", "ADMIN"].includes(role) ? "Full access · " : ""}{plainAccess(role).length} modules
          </span>
          <ChevronDown size={16} aria-hidden className="ml-auto shrink-0 text-ink-faint transition-transform group-open:rotate-180" />
        </summary>
        {plainAccess(role).length ? (
          <ul className="mt-2 divide-y divide-line text-note">
            {plainAccess(role).map(([mod, acts]) => (
              <li key={mod} className="flex flex-wrap items-baseline gap-x-2 py-1.5">
                <span className="font-medium">{mod}</span>
                <span className="text-ink-soft">can {acts}</span>
              </li>
            ))}
          </ul>
        ) : <p className="mt-2 text-note text-ink-soft">No staff modules for this role.</p>}
      </details>
      <section id="account" className="panel min-w-0 scroll-mt-40 p-3 lg:scroll-mt-28">
        <h2 className={h2}>Your account</h2>
        <p className="mt-2 text-note text-ink-soft">
          {admin.name} · {role} · <span className="break-all">{admin.email}</span>
        </p>
        <p className="mt-1 text-xs text-ink-soft">
          Changing your password needs the current one and signs out other sessions.
        </p>
        <Link href="/dashboard/settings?tab=password"
          className="mt-2 inline-flex min-h-10 items-center rounded-lg border border-line-strong bg-surface px-3 py-1 text-note font-semibold hover:border-accent hover:text-accent-deep">
          Change your password
        </Link>
      </section>
      </div>
    </div>
  );
}
