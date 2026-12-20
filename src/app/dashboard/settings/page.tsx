import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { isActive, inGrace, label, ORDER_LABEL, INVOICE_LABEL, fmtDate } from "@/lib/status";
import { AddPasskey, RevokePasskey, UnlinkGoogle } from "@/components/easy-login";
import { googleConfigured } from "@/lib/easy-auth";
import { changePasswordAction } from "@/lib/actions";
import { deleteMyAccountAction } from "@/lib/account-actions";
import { updateClientProfileAction } from "@/lib/client-dashboard-actions";
import { Badge, EmptyState, Notice, buttonVariants, inputCls, Eyebrow } from "@/components/ui";
import { fmtIstDateTime } from "@/lib/report-period";
import { SubmitButton } from "@/components/client-bits";
import { PasswordField } from "@/app/login/password-field";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings — AgentLuice" };

// One Settings place: Profile / Billing / Security / Password tabs.
// Content reuses the existing profile, orders, passkey/Google, data and
// password mechanisms — the old /dashboard/security and
// /dashboard/billing routes now land on the matching tab, and
// /dashboard/change-password does too (it still renders its own form
// when a temporary password must be changed, which requireUser
// enforces before Settings can open).
const TABS = [
  { id: "profile", label: "Profile" },
  { id: "billing", label: "Billing" },
  { id: "security", label: "Security" },
  { id: "password", label: "Password" },
] as const;
type TabId = (typeof TABS)[number]["id"];

export default async function Settings({
  searchParams,
}: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const user = await requireUser();
  const tab: TabId = TABS.some((t) => t.id === sp.tab) ? (sp.tab as TabId) : "profile";

  const [me, site, passkeys, subs, orders] = await Promise.all([
    db.user.findUnique({
      where: { id: user.id },
      select: { googleSub: true, name: true, phone: true, email: true },
    }),
    db.site.findFirst({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
      select: { id: true, name: true, category: true, city: true, status: true },
    }),
    db.passkey.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
    db.subscription.findMany({
      where: { userId: user.id },
      include: { plan: { select: { name: true, slug: true } } },
      orderBy: { createdAt: "asc" },
    }),
    db.order.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { invoice: true },
    }),
  ]);
  const activeSubs = subs.filter((s) => isActive(s));
  // Test payments are not money paid — same honesty rule as Orders.
  const paidTotal = orders
    .filter((o) => o.status === "PAID" && !o.testMode)
    .reduce((sum, o) => sum + o.amountPaise, 0);
  const maskedPhone = /x/i.test(me?.phone ?? "");

  // Attribute a password error to its field; other errors stay a banner.
  const currentError =
    tab === "password" && sp.error && /current password is incorrect/i.test(sp.error)
      ? sp.error : undefined;
  const nextError =
    tab === "password" && sp.error && /^new password/i.test(sp.error) ? sp.error : undefined;
  const bannerError = sp.error && !currentError && !nextError ? sp.error : undefined;

  return (
    <div className="rise mx-auto max-w-2xl">
      <Eyebrow>Account</Eyebrow>
      <h1 className="display-md mt-2">Settings</h1>
      <nav aria-label="Settings" className="mt-4 flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={`/dashboard/settings?tab=${t.id}`}
            aria-current={tab === t.id ? "page" : undefined}
            className={`inline-flex min-h-11 shrink-0 items-center border-b-2 px-3.5 text-sm font-medium ${
              tab === t.id
                ? "border-accent font-semibold text-accent-deep"
                : "border-transparent text-ink-soft hover:text-ink"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {bannerError && <div className="mt-4"><Notice tone="err">{bannerError}</Notice></div>}
      {sp.notice && <div className="mt-4"><Notice tone="ok">{sp.notice}</Notice></div>}

      {tab === "profile" && (
        <section className="panel mt-5 p-5 sm:p-6">
          <h2 className="text-[15px] font-semibold tracking-tight">Profile</h2>
          <form action={updateClientProfileAction} className="mt-4 grid gap-3">
            <label className="grid gap-1 text-sm font-medium">Your name
              <input name="name" defaultValue={me?.name ?? ""} required maxLength={80}
                className={inputCls} autoComplete="name" />
            </label>
            <label className="grid gap-1 text-sm font-medium">Phone (for service updates)
              {/* A masked stored value (e.g. demo 98XXXXXX01) is not a real
                  number — never prefill it into an editable field. */}
              <input name="phone" defaultValue={maskedPhone ? "" : me?.phone ?? ""}
                inputMode="tel" className={inputCls} autoComplete="tel"
                placeholder="Add your phone number" />
              {maskedPhone && (
                <span className="text-xs font-normal text-ink-soft">
                  No real phone number is saved yet — add yours for service updates.
                </span>
              )}
            </label>
            <p className="text-sm text-ink-soft">
              Login email: <span className="font-semibold text-ink">{me?.email}</span> — this
              stays your login ID. To change it,{" "}
              <Link href="/dashboard/support" className="font-semibold text-accent-deep underline underline-offset-2">
                message our team
              </Link>.
            </p>
            <SubmitButton className="w-fit rounded-full px-5 py-2.5" pendingLabel="Saving…">
              Save profile
            </SubmitButton>
          </form>
          <div className="mt-5 border-t border-line pt-4">
            <h3 className="text-sm font-semibold">Your business</h3>
            {site ? (
              <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                <span className="font-semibold text-ink">{site.name}</span>
                {site.category ? ` · ${site.category}` : ""}
                {site.city ? ` · ${site.city}` : ""}
                {site.status === "PUBLISHED" ? " · website live" : " · website draft"}
                <br />
                Business name, category and city are edited in the website builder, so your
                website and profile always match.{" "}
                <Link href={`/dashboard/builder/${site.id}`}
                  className="font-semibold text-accent-deep underline underline-offset-2">
                  Edit in builder
                </Link>
              </p>
            ) : (
              <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                No business website yet. Your business name and details are added when you
                build your website.{" "}
                <Link href="/dashboard/builder"
                  className="font-semibold text-accent-deep underline underline-offset-2">
                  Open builder
                </Link>
              </p>
            )}
          </div>
        </section>
      )}

      {tab === "billing" && (
        <div className="mt-5 space-y-4">
          <section className="panel overflow-hidden">
            <h2 className="border-b border-line px-5 py-3.5 text-[15px] font-semibold tracking-tight">
              Your plans
            </h2>
            {activeSubs.length ? (
              <ul className="divide-y divide-line px-5">
                {activeSubs.map((s) => (
                  <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-3.5">
                    <span className="text-sm font-semibold">{s.plan.name}</span>
                    <Badge tone={inGrace(s) ? "pending" : "active"}>
                      {inGrace(s) ? "Active · renew soon" : "Active"}
                    </Badge>
                    <span className="text-sm text-ink-soft">
                      {s.billing === "YEARLY" ? "Yearly" : "Monthly"} ·{" "}
                      {inGrace(s) && s.graceUntil
                        ? `stays on until ${fmtDate(s.graceUntil)}`
                        : `active until ${fmtDate(s.currentPeriodEnd)}`}
                      {s.cancelAtPeriodEnd ? " · will not renew" : ""}
                    </span>
                    {/* Manage = plan management (renew/cancel/status) for
                        every plan incl. Website — never the builder.
                        The builder keeps its own separate door. */}
                    <span className="ml-auto inline-flex flex-wrap items-center gap-x-3 gap-y-1">
                      {s.plan.slug === "website" && (
                        <Link href="/dashboard/builder" className="inline-flex items-center gap-1 text-sm font-medium text-ink-soft underline-offset-2 hover:underline">
                          Open builder
                        </Link>
                      )}
                      <Link
                        href={`/dashboard/service/${s.plan.slug}`}
                        className="inline-flex items-center gap-1 text-sm font-semibold text-accent-deep underline-offset-2 hover:underline"
                      >
                        Manage plan <ArrowRight size={13} aria-hidden />
                      </Link>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 py-5 text-sm leading-relaxed text-ink-soft">
                No active plan yet.{" "}
                <Link href="/plans" className="font-semibold text-accent-deep underline underline-offset-2">
                  See plans
                </Link>
              </p>
            )}
            <p className="border-t border-line bg-surface-2/60 px-5 py-3 text-xs text-ink-soft">
              Nothing is charged automatically. Renewal is always your click.
            </p>
          </section>

          <section className="panel overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3.5">
              <h2 className="text-[15px] font-semibold tracking-tight">Recent orders &amp; invoices</h2>
              <Link href="/dashboard/orders"
                className="text-sm font-semibold text-accent-deep underline-offset-2 hover:underline">
                All orders &amp; invoices
              </Link>
            </div>
            {orders.length ? (
              <>
                <ul className="divide-y divide-line px-5">
                  {orders.map((o) => (
                    <li key={o.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3.5">
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold">{o.itemName}</span>
                        <span className="block text-xs text-ink-soft tabular-nums">
                          {fmtDate(o.createdAt)}
                          {o.invoice ? ` · Invoice ${o.invoice.number}` : ""}
                          {o.testMode ? " · test payment — no money taken" : ""}
                        </span>
                      </span>
                      <span className="ml-auto text-sm font-semibold tabular-nums">{rupees(o.amountPaise)}</span>
                      <Badge tone={o.status === "PAID" ? "active" : o.status === "PENDING_PAYMENT" ? "pending" : "expired"}>
                        {label(ORDER_LABEL, o.status)}
                      </Badge>
                      {o.invoice && (
                        <a href={`/dashboard/orders/invoice/${o.invoice.id}`}
                          className="text-sm font-semibold text-accent-deep underline-offset-2 hover:underline">
                          {o.testMode ? "Test invoice PDF" : `${label(INVOICE_LABEL, o.invoice.status)} · PDF`}
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
                <p className="border-t border-line px-5 py-3 text-xs text-ink-soft">
                  Paid in total (recent orders above, test payments excluded):{" "}
                  <span className="font-semibold text-ink tabular-nums">{rupees(paidTotal)}</span>
                </p>
              </>
            ) : (
              <div className="p-5">
                <EmptyState title="No orders yet."
                  action={<Link href="/plans" className={buttonVariants({ size: "sm" })}>See plans</Link>}>
                  When you buy a plan, the order and its invoice will appear here.
                </EmptyState>
              </div>
            )}
          </section>
        </div>
      )}

      {tab === "security" && (
        <div className="mt-5 space-y-4">
          <section className="panel space-y-4 p-5 sm:p-6">
            <div>
              <h2 className="text-[15px] font-semibold tracking-tight">Passkey &amp; Google login</h2>
              <p className="mt-1 text-sm text-ink-soft">
                Face ID / passkey on this device — no password typing here.
              </p>
            </div>
            <AddPasskey />
            {passkeys.length > 0 && (
              <ul className="space-y-2 text-sm text-ink-soft">
                {passkeys.map((k) => (
                  <li key={k.id} className="flex flex-wrap justify-between gap-2 border-t border-line pt-2">
                    <span>{k.label}</span>
                    <span>
                      {k.lastUsedAt ? `Last used ${fmtIstDateTime(k.lastUsedAt)} IST` : "Not used yet"}{" "}
                      <RevokePasskey id={k.id} />
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-sm text-ink-soft">
              Google login:{" "}
              {me?.googleSub
                ? <>connected to this account. <UnlinkGoogle /></>
                : googleConfigured()
                  ? "log in with Google using this email to connect it."
                  : "not connected yet."}
            </p>
            <p className="border-t border-line pt-4 text-sm">
              <Link href="/dashboard/settings?tab=password"
                className="font-semibold text-accent-deep underline underline-offset-2">
                Change your password
              </Link>
            </p>
          </section>
          <section className="panel space-y-4 p-5 sm:p-6">
            <h2 className="text-[15px] font-semibold tracking-tight">Your data</h2>
            <p className="text-sm text-ink-soft">
              Download everything we hold about your account — profile, orders, invoices,
              plans, websites, domains and support messages — as one file.
            </p>
            <a href="/api/account/export"
              className="inline-flex min-h-11 items-center rounded-full border border-line-strong px-5 py-2.5 text-sm font-semibold">
              Download my data
            </a>
            <details className="border-t border-line pt-4">
              <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-red-700">
                Delete my account
              </summary>
              <p className="mt-2 text-sm text-ink-soft">
                This erases your name, email, phone and login, unpublishes your websites and
                cancels active plans. Order and invoice records are kept without your
                personal details, as tax law requires. This cannot be undone — download your
                data first if you want a copy.
              </p>
              <form action={deleteMyAccountAction} className="mt-3 grid max-w-sm gap-3">
                <label className="grid gap-1 text-sm font-medium">Your password
                  <input name="password" type="password" required
                    autoComplete="current-password" className={inputCls} />
                </label>
                <label className="grid gap-1 text-sm font-medium">Type DELETE to confirm
                  <input name="confirm" required autoComplete="off" className={inputCls} placeholder="DELETE" />
                </label>
                <button className="min-h-11 w-fit rounded-full bg-red-700 px-5 py-2.5 text-sm font-semibold text-white">
                  Delete my account
                </button>
              </form>
            </details>
          </section>
        </div>
      )}

      {tab === "password" && (
        <section className="panel mt-5 p-5 sm:p-6">
          <h2 className="text-[15px] font-semibold tracking-tight">Change password</h2>
          <p className="mt-1 text-sm text-ink-soft">
            Changing your password signs out your other sessions.
          </p>
          <form action={changePasswordAction} className="mt-4 max-w-md space-y-4">
            <PasswordField id="settings-current" name="current" label="Current password"
              autoComplete="current-password" error={currentError} />
            <PasswordField id="settings-next" name="next" label="New password"
              autoComplete="new-password" minLength={8}
              hint="At least 8 characters, different from your current password."
              error={nextError} />
            <SubmitButton className="w-full rounded-full py-3" pendingLabel="Changing password…">
              Change password
            </SubmitButton>
          </form>
        </section>
      )}
    </div>
  );
}
