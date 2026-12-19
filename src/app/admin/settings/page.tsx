import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { can, STAFF_ROLES, permissionsFor } from "@/lib/rbac";
import {
  razorpayConfigured, emailConfigured, aiCopyConfigured, registrarConfigured,
  whatsappConfigured, testPaymentsAllowed,
} from "@/lib/integrations";
import {
  adminSetRoleAction, adminCreateStaffAction, adminToggleStaffAction,
  adminSavePromptAction, adminRollbackPromptAction, adminSaveBusinessSettingsAction,
} from "@/lib/admin-actions";
import { getSettings } from "@/lib/settings";
import { Badge, Notice, Table, Th, Td, inputCls, btnGhost, Eyebrow, MetaLabel } from "@/components/ui";
import { cookies } from "next/headers";
import { mfaConfigured, mfaRequiredForRole, parseRecoveryHashes } from "@/lib/mfa";
import { claimPendingSecret } from "@/lib/mfa-pending";
import {
  adminResetMfaAction, clearRecoveryCodesAction, disableMfaAction,
  regenerateRecoveryCodesAction, mfaRecoveryDrillAction,
} from "@/lib/mfa-actions";
import { MfaEnrollPanel, StepUpField } from "@/components/mfa-bits";
export const dynamic = "force-dynamic";

const sel = "rounded-lg border border-line-strong bg-surface px-2 py-1.5 text-[13px] font-medium";
const h2 = "flex flex-wrap items-baseline gap-2 border-b border-line pb-2.5 text-[15px] font-semibold tracking-tight";
const ASSIGNABLE = ["MANAGER", "DELIVERY", "SUPPORT", "SALES", "FINANCE"];

/* Settings shows only real, backed controls: team roles (RBAC), the AI
   consultant prompt versions that actually run, and connection status read
   from the server environment. Integration keys are set in hosting
   settings, never in this UI, so there is no fake "connect" button. */
export default async function AdminSettings({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const admin = await requireAdmin();
  const sp = await searchParams;
  const role = admin.role;
  const canTeam = can(role, "team:view");
  const canSettings = can(role, "settings:view");
  const [staff, promptVersions, aiAgg] = await Promise.all([
    canTeam
      ? db.user.findMany({
          where: { role: { in: STAFF_ROLES } }, orderBy: { createdAt: "asc" },
          select: { id: true, name: true, email: true, role: true, disabled: true, createdAt: true, mustChangePassword: true, mfaEnabledAt: true },
        })
      : Promise.resolve([]),
    canSettings ? db.promptConfig.findMany({ orderBy: { version: "desc" }, take: 10 }) : Promise.resolve([]),
    can(role, "aiCost:view")
      ? db.aiCallLog.aggregate({ _count: true, _sum: { tokensIn: true, tokensOut: true, costMicroPaise: true } })
      : Promise.resolve(null),
  ]);
  const activePrompt = promptVersions.find((p) => p.active) ?? promptVersions[0];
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
    ["Payments (Razorpay)", razorpayConfigured(), "Checkout completes as a test payment until keys are connected in hosting settings."],
    ["Test payments", testPaymentsAllowed(), "One-click test payment is off."],
    ["Email (Resend)", emailConfigured(), "Password reset and notifications wait for the email provider."],
    ["AI copy", aiCopyConfigured(), "Builder drafts use template copy until an AI key is connected."],
    ["Domain registrar", registrarConfigured(), "Domain choices are saved; the team registers them in the client's name."],
    ["WhatsApp BSP", whatsappConfigured(), "WhatsApp service is delivered by the team until a WABA number is connected."],
  ];
  const dbMode = /^postgres(ql)?:\/\//.test(process.env.DATABASE_URL ?? "")
    ? "PostgreSQL (production database)"
    : "SQLite file (preview only — move to PostgreSQL before real customers)";

  return (
    <div className="rise">
      <div className="mt-5 border-b border-line pb-4">
        <Eyebrow>Admin · Settings</Eyebrow>
        <h1 className="display-md mt-2">Settings</h1>
        <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-ink-soft">
          Team roles and permissions, the AI consultant version that is live, and
          connection status. You are signed in as {admin.name} ({role}).
        </p>
      </div>
      {sp.error && <div className="mt-4"><Notice tone="err">{sp.error}</Notice></div>}
      {sp.notice && <div className="mt-4"><Notice>{sp.notice}</Notice></div>}

      <section className="panel mt-4 p-4">
        <h2 className={h2}>Your permissions</h2>
        <p className="mt-3 flex flex-wrap gap-1.5">
          {permissionsFor(role).length
            ? permissionsFor(role).map((p) => <Badge key={p}>{p}</Badge>)
            : <span className="text-sm text-ink-soft">No staff modules for this role.</span>}
        </p>
        <p className="mt-2.5 text-xs leading-relaxed text-ink-soft">
          Permissions are enforced on the server for every page and action; hiding a
          menu item is never the control.
        </p>
      </section>

      <section className="panel mt-4 p-4" id="security">
        <h2 className={h2}>Your account security</h2>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">
          Two-factor authentication (authenticator app) is{" "}
          {ownMfa?.mfaEnabledAt
            ? <><strong className="text-ink">on</strong> for your account since {ownMfa.mfaEnabledAt.toISOString().slice(0, 10)}. {parseRecoveryHashes(ownMfa.mfaRecoveryHashes).length} recovery code(s) remain.</>
            : <><strong className="text-ink">off</strong>.{mfaRequired
                ? ` Your role (${role}) requires it${admin.mfaGraceUntil ? ` — please set it up by ${admin.mfaGraceUntil.toISOString().slice(0, 10)}` : ""}.`
                : " It is optional for your role, and recommended."}</>}
          {" "}Refunds and team changes also ask for a step-up confirmation
          (password or code) that lasts 5 minutes.
        </p>
        {ownMfa?.mfaEnabledAt && (
          <p className="mt-2 text-xs leading-relaxed text-ink-soft">
            Recovery drill: enter one saved recovery code to prove it still works — the drill
            does not use the code up.{" "}
            {ownMfa.mfaRecoveryDrillAt
              ? `Last successful drill: ${ownMfa.mfaRecoveryDrillAt.toISOString().slice(0, 10)}.`
              : "No successful drill yet — run one now, especially for the Owner account."}
            {parseRecoveryHashes(ownMfa.mfaRecoveryHashes).length <= 2 &&
              " Warning: 2 or fewer recovery codes remain — issue new codes now."}
          </p>
        )}
        {recoveryCodes.length > 0 && (
          <div className="mt-3 rounded-xl border border-line bg-surface-2 p-4">
            <p className="text-sm font-semibold">Your recovery codes — shown once</p>
            <p className="mt-1 text-xs leading-relaxed text-ink-soft">
              Each code works once if you lose your phone. Store them somewhere
              safe, not with your password.
            </p>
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
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <form action={regenerateRecoveryCodesAction} className="flex flex-wrap items-center gap-2">
              <StepUpField id="mfa-regen-stepup" />
              <button className={btnGhost}>Issue new recovery codes</button>
            </form>
            <form action={mfaRecoveryDrillAction} className="flex flex-wrap items-center gap-2">
              <input name="code" required autoComplete="off" placeholder="Recovery code"
                aria-label="Recovery code for drill"
                className={`${inputCls} w-44 py-1.5 font-mono text-[13px]`} />
              <StepUpField id="mfa-drill-stepup" />
              <button className={btnGhost}>Run recovery drill</button>
            </form>
            {!mfaRequired && (
              <form action={disableMfaAction} className="flex flex-wrap items-center gap-2">
                <StepUpField id="mfa-disable-stepup" />
                <button className={btnGhost}>Switch off two-factor</button>
              </form>
            )}
          </div>
        )}
      </section>

      {canTeam && (
        <section className="panel mt-4 p-4">
          <h2 className={h2}>Team & roles <span className="text-ink-soft tabular-nums">({staff.length})</span></h2>
          <Table className="mt-2 text-[13px] [&_td]:py-2 [&_th]:py-2">
            <thead><tr><Th>Team member</Th><Th>Role</Th><Th>Can open</Th><Th>Actions</Th></tr></thead>
            <tbody>
              {staff.map((u) => {
                const locked = u.id === admin.id || ["OWNER", "ADMIN"].includes(u.role);
                return (
                  <tr key={u.id} className="transition-colors hover:bg-surface-2">
                    <Td><span className="font-medium">{u.name}</span>
                      {u.disabled && <> <Badge tone="expired">Disabled</Badge></>}
                      {u.mustChangePassword && <> <Badge tone="pending">Must change password</Badge></>}
                      {mfaRequiredForRole(u.role) && (u.mfaEnabledAt
                        ? <> <Badge tone="active">2FA on</Badge></>
                        : <> <Badge tone="pending">2FA not set up</Badge></>)}
                      <br /><span className="text-ink-soft">{u.email}</span></Td>
                    <Td><Badge tone={["OWNER", "ADMIN"].includes(u.role) ? "ink" : "neutral"}>{u.role}</Badge></Td>
                    <Td className="max-w-xs text-xs text-ink-soft">
                      {[...new Set(permissionsFor(u.role).map((p) => p.split(":")[0]))].join(", ") || "—"}
                    </Td>
                    <Td>
                      {locked ? (
                        <span className="text-xs text-ink-faint">{u.id === admin.id ? "You" : "Owner account — role is fixed"}</span>
                      ) : can(role, "team:edit") ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <form action={adminSetRoleAction} className="flex items-center gap-1.5">
                            <input type="hidden" name="id" value={u.id} />
                            <select name="role" defaultValue={u.role} className={sel} aria-label={`Role for ${u.email}`}>
                              {ASSIGNABLE.map((r) => <option key={r} value={r}>{r}</option>)}
                            </select>
                            <StepUpField id={`stepup-role-${u.id}`} />
                            <button className={btnGhost}>Set role</button>
                          </form>
                          <form action={adminToggleStaffAction} className="flex items-center gap-1.5">
                            <input type="hidden" name="id" value={u.id} />
                            <StepUpField id={`stepup-toggle-${u.id}`} />
                            <button className={btnGhost}>{u.disabled ? "Enable" : "Disable"}</button>
                          </form>
                          {u.mfaEnabledAt && (
                            <form action={adminResetMfaAction} className="flex items-center gap-1.5">
                              <input type="hidden" name="id" value={u.id} />
                              <StepUpField id={`stepup-mfa-${u.id}`} />
                              <button className={btnGhost}>Reset 2FA</button>
                            </form>
                          )}
                        </div>
                      ) : <span className="text-xs text-ink-faint">View only</span>}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
          {can(role, "team:create") && (
            <form action={adminCreateStaffAction} className="mt-4 flex flex-wrap items-end gap-2 border-t border-line pt-4">
              <div>
                <MetaLabel as="label" htmlFor="staff-name" className="block text-ink-soft">Name</MetaLabel>
                <input id="staff-name" name="name" required className={`${inputCls} mt-1.5 w-44 py-1.5 text-[13px]`} />
              </div>
              <div>
                <MetaLabel as="label" htmlFor="staff-email" className="block text-ink-soft">Email</MetaLabel>
                <input id="staff-email" name="email" type="email" required className={`${inputCls} mt-1.5 w-56 py-1.5 text-[13px]`} />
              </div>
              <div>
                <MetaLabel as="label" htmlFor="staff-role" className="block text-ink-soft">Role</MetaLabel>
                <select id="staff-role" name="role" className={`${sel} mt-1.5`}>
                  {ASSIGNABLE.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div>
                <MetaLabel as="label" htmlFor="staff-password" className="block text-ink-soft">Temporary password</MetaLabel>
                <input id="staff-password" name="password" type="password" required minLength={10} autoComplete="new-password"
                  className={`${inputCls} mt-1.5 w-52 py-1.5 text-[13px]`} />
              </div>
              <StepUpField id="stepup-create-staff" />
              <button className={btnGhost}>Add team member</button>
              <p className="w-full text-xs text-ink-soft">
                Share the temporary password through a safe channel. They must change it at first
                sign-in. Staff accounts can never be created by self-signup.
              </p>
            </form>
          )}
        </section>
      )}

      {canSettings && (
        <section className="panel mt-4 p-4">
          <h2 className={h2}>AI consultant</h2>
          {aiAgg && (
            <p className="mt-3 font-mono text-xs text-ink-soft tabular-nums">
              Usage so far: {aiAgg._count} calls · {(aiAgg._sum.tokensIn ?? 0) + (aiAgg._sum.tokensOut ?? 0)} tokens ·
              est. cost ₹{((aiAgg._sum.costMicroPaise ?? 0) / 100000).toFixed(2)}
            </p>
          )}
          {activePrompt ? (
            <form action={adminSavePromptAction} className="mt-3 space-y-3">
              <p className="text-sm text-ink-soft">
                Live version <strong className="text-ink">v{activePrompt.version}</strong> by {activePrompt.createdBy}.
                Saving creates a new version; old versions stay available for rollback.
              </p>
              <div>
                <MetaLabel as="label" htmlFor="ai-prompt" className="block text-ink-soft">System prompt</MetaLabel>
                <textarea id="ai-prompt" name="systemPrompt" rows={6} defaultValue={activePrompt.systemPrompt}
                  className={`${inputCls} mt-1.5 py-1.5 text-sm`} />
              </div>
              <div className="flex flex-wrap items-end gap-3">
                <div>
                  <MetaLabel as="label" htmlFor="ai-model" className="block text-ink-soft">Model</MetaLabel>
                  <select id="ai-model" name="model" defaultValue={activePrompt.model} className={`${sel} mt-1.5`}>
                    <option value="fallback-deterministic">Built-in (no AI key)</option>
                    <option value="gpt-4o-mini">gpt-4o-mini</option>
                    <option value="gpt-4o">gpt-4o</option>
                  </select>
                </div>
                <div>
                  <MetaLabel as="label" htmlFor="ai-temp" className="block text-ink-soft">Temperature</MetaLabel>
                  <input id="ai-temp" name="temperature" type="number" step="0.1" min="0" max="2"
                    defaultValue={activePrompt.temperature} className={`${inputCls} mt-1.5 w-28 py-1.5 tabular-nums`} />
                </div>
                <div>
                  <MetaLabel as="label" htmlFor="ai-max" className="block text-ink-soft">Max tokens</MetaLabel>
                  <input id="ai-max" name="maxTokens" type="number" min="100" max="4000"
                    defaultValue={activePrompt.maxTokens} className={`${inputCls} mt-1.5 w-28 py-1.5 tabular-nums`} />
                </div>
                <div>
                  <MetaLabel as="label" htmlFor="ai-usercap" className="block text-ink-soft">Daily cap / user</MetaLabel>
                  <input id="ai-usercap" name="dailyUserCap" type="number" min="1" max="10000"
                    defaultValue={activePrompt.dailyUserCap} className={`${inputCls} mt-1.5 w-28 py-1.5 tabular-nums`} />
                </div>
                <div>
                  <MetaLabel as="label" htmlFor="ai-wscap" className="block text-ink-soft">Daily cap / workspace</MetaLabel>
                  <input id="ai-wscap" name="dailyWorkspaceCap" type="number" min="1" max="10000"
                    defaultValue={activePrompt.dailyWorkspaceCap} className={`${inputCls} mt-1.5 w-32 py-1.5 tabular-nums`} />
                </div>
                {can(role, "settings:edit") && <button className={btnGhost}>Save as new version</button>}
              </div>
            </form>
          ) : <p className="mt-3 text-sm text-ink-soft">No AI consultant version saved yet; the built-in default runs.</p>}
          {promptVersions.length > 1 && can(role, "settings:edit") && (
            <div className="mt-4 border-t border-line pt-3">
              <MetaLabel as="h3" className="text-ink-soft">Roll back</MetaLabel>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {promptVersions.filter((p) => !p.active).map((p) => (
                  <form key={p.id} action={adminRollbackPromptAction}>
                    <input type="hidden" name="version" value={p.version} />
                    <button className={btnGhost}>Use v{p.version}</button>
                  </form>
                ))}
              </div>
            </div>
          )}
        </section>
      )}


      {canSettings && biz && (
        <section className="panel mt-4 p-4" id="business">
          <h2 className={h2}>Business, tax &amp; contact</h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-soft">
            Legal identity and GST details are stamped on new invoices; contact details are
            what the public site shows. Leave a field blank until the real value exists —
            blanks are hidden, never replaced with a placeholder. GST cannot be switched on
            without a real legal name, address and GSTIN.
          </p>
          {can(role, "settings:edit") ? (
            <form action={adminSaveBusinessSettingsAction} className="mt-4 space-y-5">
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
                  <div className="mt-2 grid gap-3 sm:grid-cols-2">
                    {fields.map(([key, labelText, type]) => (
                      <div key={key}>
                        <MetaLabel as="label" htmlFor={`biz-${key}`} className="block text-ink-soft">{labelText}</MetaLabel>
                        <input id={`biz-${key}`} name={key} type={type}
                          defaultValue={biz[key as keyof typeof biz]}
                          className={`${inputCls} mt-1.5 py-1.5 text-[13px]`} />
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
              <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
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
        </section>
      )}

      <section className="panel mt-4 overflow-hidden">
        <h2 className="border-b border-line px-4 py-3 text-[15px] font-semibold tracking-tight">Connections & database</h2>
        <ul className="divide-y divide-line px-4">
          {connections.map(([name, on, noteText]) => (
            <li key={name} className="flex items-start gap-3 py-3.5 text-sm">
              <span aria-hidden className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${on ? "bg-accent" : "bg-brass"}`} />
              <span className="flex-1"><strong className="font-semibold">{name}.</strong>{" "}
                <span className="text-ink-soft">{on ? "Live." : noteText}</span></span>
              <Badge tone={on ? "active" : "pending"}>{on ? "Connected" : "Not connected"}</Badge>
            </li>
          ))}
          <li className="flex items-start gap-3 py-3.5 text-sm">
            <span aria-hidden className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" />
            <span className="flex-1"><strong className="font-semibold">Database.</strong>{" "}
              <span className="text-ink-soft">{dbMode}. Keys and database are changed in hosting settings, not here.</span></span>
          </li>
        </ul>
      </section>
    </div>
  );
}
