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
import { Badge, Notice, inputCls, btnGhost, Eyebrow, MetaLabel } from "@/components/ui";
import { cookies } from "next/headers";
import { mfaConfigured, mfaRequiredForRole, parseRecoveryHashes } from "@/lib/mfa";
import { claimPendingSecret } from "@/lib/mfa-pending";
import {
  adminResetMfaAction, clearRecoveryCodesAction, disableMfaAction,
  regenerateRecoveryCodesAction, mfaRecoveryDrillAction,
} from "@/lib/mfa-actions";
import { MfaEnrollPanel, StepUpField } from "@/components/mfa-bits";
import { HashScroll } from "@/components/hash-scroll";
import { ConfirmButton } from "@/components/admin-confirm";
import { fmtIstDate, fmtIstDateTime } from "@/lib/report-period";
export const dynamic = "force-dynamic";

const sel = "min-h-10 rounded-lg border border-line-strong bg-surface px-2 py-1.5 text-[13px] font-medium";
const h2 = "flex flex-wrap items-baseline gap-2 border-b border-line pb-2 text-[15px] font-semibold tracking-tight";
const ASSIGNABLE = ["MANAGER", "DELIVERY", "SUPPORT", "SALES", "FINANCE"];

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
          select: { id: true, name: true, email: true, role: true, disabled: true, createdAt: true, mustChangePassword: true, mfaEnabledAt: true,
            // Last login derived from newest completed sign-in session (no schema change).
            sessions: { where: { mfaPending: false }, orderBy: { createdAt: "desc" }, take: 1, select: { createdAt: true } } },
        })
      : Promise.resolve([]),
  ]);
  const ownMfa = await db.user.findUnique({
    where: { id: admin.id },
    select: { mfaEnabledAt: true, mfaRecoveryHashes: true, mfaRecoveryDrillAt: true },
  });
  // Pending secret is shown once only (claim stamps mfaPendingShownAt).
  const { secret: pendingSecret, hidden: pendingHidden } = ownMfa?.mfaEnabledAt
    ? { secret: null, hidden: false }
    : await claimPendingSecret(admin.id);
  const recoveryCodes = (await cookies()).get("la_mfa_recovery")?.value?.split(" ").filter(Boolean) ?? [];
  const biz = canSettings ? await getSettings() : null;
  const mfaRequired = mfaRequiredForRole(role);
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
        <Eyebrow>Admin · Settings</Eyebrow>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <h1 className="display-md">Settings</h1>
          <p className="min-w-0 truncate text-[13px] text-ink-soft">Signed in as {admin.name} ({role})</p>
        </div>
      </div>
      {sp.error && <div className="mt-3"><Notice tone="err">{sp.error}</Notice></div>}
      {sp.notice && <div className="mt-3"><Notice>{sp.notice}</Notice></div>}
      <nav aria-label="Settings sections" className="mt-3 flex flex-wrap gap-1.5">
        {([
          ["#security", "Security"],
          ...(canTeam ? [["#team", "Team & roles"]] : []),
          ...(canSettings && biz ? [["#business", "Business & tax"]] : []),
          ...(canSettings ? [["#connections", "Connections"]] : []),
          ["#access", "Your access"],
        ] as [string, string][]).map(([href, text]) => (
          <a key={href} href={href}
            className="inline-flex min-h-10 items-center rounded-full border border-line-strong bg-surface px-3 py-1 text-[13px] font-medium text-ink-soft hover:border-accent hover:text-accent-deep">
            {text}
          </a>
        ))}
      </nav>

      <div className="mt-3 grid items-start gap-3 lg:grid-cols-2">
      <section className="panel min-w-0 scroll-mt-40 p-3 lg:scroll-mt-28" id="security">
        <h2 className={h2}>Account security</h2>
        <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-soft">
          <span className="font-medium text-ink">Two-factor</span>
          {ownMfa?.mfaEnabledAt
            ? <><Badge tone="active">On</Badge>
                <span>since {ownMfa.mfaEnabledAt.toISOString().slice(0, 10)} · {parseRecoveryHashes(ownMfa.mfaRecoveryHashes).length} recovery codes left</span></>
            : <><Badge tone="pending">Off</Badge>
                <span>{mfaRequired
                  ? `required for ${role}${admin.mfaGraceUntil ? ` · set up by ${admin.mfaGraceUntil.toISOString().slice(0, 10)}` : ""}`
                  : "optional, recommended"}</span></>}
        </p>
        {ownMfa?.mfaEnabledAt && (
          <p className="mt-1.5 text-xs text-ink-soft">
            Recovery drill {ownMfa.mfaRecoveryDrillAt
              ? `last passed ${ownMfa.mfaRecoveryDrillAt.toISOString().slice(0, 10)}`
              : "not run yet — run one below"}
            {parseRecoveryHashes(ownMfa.mfaRecoveryHashes).length <= 2 &&
              " · Warning: 2 or fewer recovery codes left."}
          </p>
        )}
        {recoveryCodes.length > 0 && (
          <div className="mt-2.5 rounded-xl border border-line bg-surface-2 p-3">
            <p className="text-sm font-semibold">Your recovery codes — shown once</p>
            <p className="mt-1 text-xs text-ink-soft">Each code works once. Store safely, not with your password.</p>
            <ul className="mt-2 grid grid-cols-2 gap-1 font-mono text-sm tabular-nums sm:grid-cols-4">
              {recoveryCodes.map((c) => <li key={c} className="select-all">{c}</li>)}
            </ul>
            <form action={clearRecoveryCodesAction} className="mt-3">
              <button className={btnGhost}>I have saved these codes</button>
            </form>
          </div>
        )}
        {!ownMfa?.mfaEnabledAt && (
          <MfaEnrollPanel email={admin.email} pendingSecret={pendingSecret} pendingHidden={pendingHidden} configured={mfaConfigured()} needsStepUp />
        )}
        {ownMfa?.mfaEnabledAt && (
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <form action={regenerateRecoveryCodesAction} className="flex flex-wrap items-center gap-2">
              <StepUpField id="mfa-regen-stepup" />
              <button className={btnGhost}>Issue new recovery codes</button>
            </form>
            <form action={mfaRecoveryDrillAction} className="flex flex-wrap items-center gap-2">
              <input name="code" required autoComplete="off" placeholder="Recovery code"
                aria-label="Recovery code for drill"
                className={`${inputCls} min-h-10 w-44 px-2.5 py-1 font-mono text-[13px]`} />
              <StepUpField id="mfa-drill-stepup" />
              <button className={btnGhost}>Run recovery drill</button>
            </form>
            {!mfaRequired && (
              <form action={disableMfaAction} className="flex flex-wrap items-center gap-2">
                <StepUpField id="mfa-disable-stepup" />
                <ConfirmButton className={btnGhost} message="Switch off two-factor for your account? Your password alone will sign you in.">Switch off two-factor</ConfirmButton>
              </form>
            )}
          </div>
        )}
      </section>

      {canTeam && (
        <section id="team" className="panel min-w-0 scroll-mt-40 p-3 lg:scroll-mt-28">
          <h2 className={h2}>Team & roles <span className="text-ink-soft tabular-nums">({staff.length})</span></h2>
          <ul className="divide-y divide-line">
            {staffSorted.map((u) => {
              const locked = u.id === admin.id || ["OWNER", "ADMIN"].includes(u.role);
              const modules = new Set(permissionsFor(u.role).map((x) => x.split(":")[0])).size;
              return (
                <li key={u.id} className="py-2">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-sm font-medium">{u.id===admin.id ? `${u.name} (you)` : u.role==="ADMIN" ? "System admin" : u.name}</span>
                    <Badge tone={["OWNER", "ADMIN"].includes(u.role) ? "ink" : "neutral"}>{u.role}</Badge>
                    <span className="text-xs text-ink-soft">
                      {["OWNER", "ADMIN"].includes(u.role) ? "Full access" : `${modules} modules`}
                    </span>
                    {u.disabled && <Badge tone="expired">Disabled</Badge>}
                    {u.mustChangePassword && <Badge tone="pending">Must change password</Badge>}
                    {mfaRequiredForRole(u.role) && (u.mfaEnabledAt
                      ? <Badge tone="active">2FA on</Badge>
                      : <Badge tone="pending">2FA off</Badge>)}
                    {locked && (
                      <span className="ml-auto text-xs text-ink-faint">
                        {u.id === admin.id ? "Your account" : "System account — fixed"}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs break-all text-ink-soft">{u.email}</p>
                  <p className="mt-0.5 text-xs text-ink-soft tabular-nums">Last login: {u.sessions[0]
                    ? <span title={fmtIstDate(u.sessions[0].createdAt)}>{fmtIstDateTime(u.sessions[0].createdAt)} IST</span>
                    : "No login recorded (signing out clears it)"}</p>
                  {!locked && (can(role, "team:edit") ? (
                    <details className="mt-1">
                      <summary className="inline-flex min-h-10 cursor-pointer list-none items-center text-[13px] font-medium text-accent-deep">Manage</summary>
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
                      {u.mfaEnabledAt && (
                        <form action={adminResetMfaAction} className="flex w-full flex-wrap items-center gap-1.5 sm:w-auto">
                          <input type="hidden" name="id" value={u.id} />
                          <StepUpField id={`stepup-mfa-${u.id}`} />
                          <ConfirmButton className={`${btnGhost} shrink-0 whitespace-nowrap`} message={`Reset two-factor for ${u.name} (${u.email})? Their authenticator and recovery codes stop working; they must set it up again.`}>Reset 2FA for {u.name}</ConfirmButton>
                        </form>
                      )}
                    </div>
                    </details>
                  ) : <p className="mt-1 text-xs text-ink-faint">View only</p>)}
                </li>
              );
            })}
          </ul>
          {can(role, "team:create") && (
            <details className="mt-2 border-t border-line pt-1">
              <summary className="flex min-h-10 cursor-pointer items-center text-sm font-semibold">
                Add team member
                <span className="ml-2 text-xs font-normal text-ink-soft">tap to open</span>
              </summary>
              <form action={adminCreateStaffAction} className="flex flex-wrap items-end gap-2 pb-2">
                <div className="w-full sm:w-44">
                  <MetaLabel as="label" htmlFor="staff-name" className="block text-ink-soft">Name</MetaLabel>
                  <input id="staff-name" name="name" required className={`${inputCls} mt-1 min-h-10 px-2.5 py-1 text-[13px]`} />
                </div>
                <div className="w-full sm:w-56">
                  <MetaLabel as="label" htmlFor="staff-email" className="block text-ink-soft">Email</MetaLabel>
                  <input id="staff-email" name="email" type="email" required className={`${inputCls} mt-1 min-h-10 px-2.5 py-1 text-[13px]`} />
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
                    className={`${inputCls} mt-1 min-h-10 px-2.5 py-1 text-[13px]`} />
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
        <details className="panel min-w-0 scroll-mt-40 p-3 lg:scroll-mt-28" id="business">
          <summary className="flex min-h-10 cursor-pointer flex-wrap items-center text-[15px] font-semibold tracking-tight">
            Business, tax &amp; contact
            <span className="ml-2 text-xs font-normal text-ink-soft">invoice identity, GST, public contact — tap to open</span>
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
                          className={`${inputCls} mt-1 min-h-10 px-2.5 py-1 text-[13px]`} />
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
      <details className="panel min-w-0 scroll-mt-40 overflow-hidden lg:scroll-mt-28" id="connections">
        <summary className="flex min-h-10 cursor-pointer flex-wrap items-center px-3 py-2 text-[15px] font-semibold tracking-tight">
          Connections &amp; database
          <span className="ml-2 text-xs font-normal text-ink-soft">{connections.filter(([, on]) => on).length} of {connections.length} connected — tap to open</span>
        </summary>
        <ul className="divide-y divide-line px-3">
          {connections.map(([name, on, noteText]) => (
            <li key={name} className="flex items-start gap-2.5 py-2.5 text-[13px]">
              <span aria-hidden className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${on ? "bg-accent" : "bg-line-strong"}`} />
              <span className="flex-1"><strong className="font-semibold">{name}.</strong>{" "}
                <span className="text-ink-soft">{on ? "Live." : noteText}</span></span>
              <Badge tone={on ? "active" : "pending"}>{on ? "Connected" : "Not connected"}</Badge>
            </li>
          ))}
          <li className="flex items-start gap-2.5 py-2.5 text-[13px]">
            <span aria-hidden className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" />
            <span className="flex-1"><strong className="font-semibold">Database.</strong>{" "}
              <span className="text-ink-soft">{dbMode}. Keys and database are changed in hosting settings, not here.</span></span>
          </li>
        </ul>
      </details>)}
      <details className="panel min-w-0 scroll-mt-40 p-3 lg:scroll-mt-28" id="access">
        <summary className="flex min-h-10 cursor-pointer flex-wrap items-center gap-x-2 gap-y-1 text-[15px] font-semibold tracking-tight">
          Your access
          <Badge tone={["OWNER", "ADMIN"].includes(role) ? "ink" : "neutral"}>
            {["OWNER", "ADMIN"].includes(role) ? `${role} · Full access` : role}
          </Badge>
          <span className="text-xs font-normal text-ink-soft tabular-nums">
            {permissionsFor(role).length} permissions · tap to see details
          </span>
        </summary>
        <p className="mt-2 text-[13px] text-ink-soft">
          Modules: {[...new Set(permissionsFor(role).map((x) => x.split(":")[0].replace("aiCost", "AI cost")))].join(", ") || "none"}.
        </p>
        <p className="mt-2 font-mono text-[11px] leading-relaxed break-words text-ink-faint">
          {permissionsFor(role).join(" · ") || "No staff modules for this role."}
        </p>
      </details>
      </div>
    </div>
  );
}
