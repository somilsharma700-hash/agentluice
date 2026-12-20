"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check, Plus, X } from "lucide-react";
import { buttonVariants } from "@/components/ui-primitives";
import { choosePlanLabel, planCtaHref, useSignedIn } from "@/components/plan-cta";

// Exact paise (mirrors lib/catalog rupees): never round away paise.
const rupees = (paise: number) =>
  "₹" + (paise / 100).toLocaleString("en-IN", {
    minimumFractionDigits: paise % 100 ? 2 : 0, maximumFractionDigits: 2,
  });
// Yearly as clean per-month equivalent (display only; charge = yearly).
const monthlyEquivalent = (yearlyPaise: number) =>
  rupees(Math.round(yearlyPaise / 1200) * 100);

export type PlanData = {
  id: string; slug: string; name: string; tagline: string; description: string;
  monthlyPaise: number; yearlyPaise: number; deliverables: string;
};

/* Comparison rows derived from each plan's own deliverables text, so
   the matrix stays truthful when deliverables are edited in admin. */
const MATRIX: { label: string; keywords: string[]; strip?: string }[] = [
  { label: "Main service included", keywords: [] },
  { label: "Monthly summary or check", keywords: ["Monthly summary", "Monthly check"] },
  { label: "Setup timing", keywords: ["draft in one sitting", "First posts", "Campaign live", "First audit", "within"] },
  { label: "Charged separately", keywords: ["separately", "separate"] },
  { label: "Not included", keywords: ["Not included"], strip: "Not included:" },
];

function matrixCell(plan: PlanData, row: (typeof MATRIX)[number]): string {
  const lines = plan.deliverables.replaceAll("a AgentLuice", "an AgentLuice").replaceAll("a AgentLuice", "an AgentLuice").replaceAll("AgentLuice", "AgentLuice").split("\n").filter(Boolean);
  if (row.keywords.length === 0) return lines[0] ?? "—";
  const hit = lines.find((l) => row.keywords.some((k) => l.toLowerCase().includes(k.toLowerCase())));
  if (!hit) return "—";
  return row.strip && hit.startsWith(row.strip) ? hit.slice(row.strip.length).trim() : hit;
}

/** Billing toggle switches prices client-side (no reload, no scroll
    jump) and keeps the URL shareable: /plans?billing=YEARLY still
    opens yearly, and toggling updates the query in place. */
export function PlansClient({ plans, initialYearly }: { plans: PlanData[]; initialYearly: boolean }) {
  const signedIn = useSignedIn();
  const [yearly, setYearly] = useState(initialYearly);
  // Plan builder: services on "your counter". Checkout is sequential:
  // the first pick checks out now, the rest queue behind it
  // (?queue=slug,slug) and each gets its own checkout + invoice.
  const [selected, setSelected] = useState<string[]>([]); // nothing pre-selected: visitor chooses
  const [goal, setGoal] = useState("");
  const GOALS: [string, string[]][] = [
    ["Get a website", ["website"]],
    ["Website + WhatsApp bookings", ["website", "whatsapp"]],
    ["Regular social posts", ["social"]],
    ["More local enquiries", ["website", "ads"]],
    ["Be found correctly by search & AI", ["website", "geo"]],
  ];
  const toggle = (slug: string) =>
    setSelected((cur) => (cur.includes(slug) ? cur.filter((x) => x !== slug) : [...cur, slug]));
  const picked = plans.filter((p) => selected.includes(p.slug));
  const total = picked.reduce((sum, p) => sum + (yearly ? p.yearlyPaise : p.monthlyPaise), 0);
  const yearlySaving = picked.reduce((sum, p) => sum + Math.max(0, p.monthlyPaise * 12 - p.yearlyPaise), 0);
  const choose = (y: boolean) => {
    setYearly(y);
    const url = new URL(window.location.href);
    url.searchParams.set("billing", y ? "YEARLY" : "MONTHLY");
    window.history.replaceState(null, "", url);
  };
  return (
    <>
      <div className="mt-6 flex justify-start lg:justify-end"><div className="inline-flex rounded-full border border-line-strong bg-surface p-1" role="group" aria-label="Billing period">
        <button type="button" aria-pressed={!yearly} onClick={() => choose(false)}
          className={`min-h-11 rounded-full px-5 py-2 text-sm font-semibold transition-colors ${!yearly ? "bg-accent text-white" : "text-ink-soft hover:text-ink"}`}>Monthly</button>
        <button type="button" aria-pressed={yearly} onClick={() => choose(true)}
          className={`min-h-11 rounded-full px-5 py-2 text-sm font-semibold transition-colors ${yearly ? "bg-accent text-white" : "text-ink-soft hover:text-ink"}`}>Yearly</button>
      </div></div>

      {/* Price summary cards sit under the toggle and follow it, so
          the first prices a visitor reads match the billing period. */}
      <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5" aria-label="All services and monthly prices">
        {plans.map((p) => (
          <li key={p.id}>
            <Link href={`#plan-${p.slug}`} className="block min-h-11 rounded-xl border border-line bg-surface px-3.5 py-3 transition-colors hover:border-accent">
              <span className="block text-sm font-semibold">{p.name}</span>
              <span className="mt-0.5 block text-lg leading-tight font-bold tracking-tight text-accent-deep tabular-nums">
                {rupees(yearly ? p.yearlyPaise : p.monthlyPaise)}
                <span className="text-[13px] font-medium text-ink-soft"> /{yearly ? "year" : "month"}</span>
              </span>
              <span className="block text-[13px] text-ink-soft tabular-nums">
                {yearly ? `≈ ${monthlyEquivalent(p.yearlyPaise)} /month billed yearly` : `or ${rupees(p.yearlyPaise)} /year`}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {/* ---------- Plan builder rows ---------- */}
      <div className="mt-8 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 className="display-md">Choose your services</h2>
        <p className="text-sm text-ink-soft">Add the services you want — the total updates as you go, and checkout takes you through them one by one.</p>
      </div>
      <div className="mt-5 rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <p className="text-sm font-semibold">Start from your goal</p>
        <p className="mt-1 text-[13px] text-ink-soft">Pick one — we select the matching services below. You can add or remove any of them.</p>
        <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Choose your goal">
          {GOALS.map(([label, slugs]) => (
            <button key={label} type="button" aria-pressed={goal === label}
              onClick={() => { setGoal(label); setSelected(slugs.filter((x) => plans.some((p) => p.slug === x))); }}
              className={`inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full border px-3.5 py-2 text-[13px] font-semibold ${goal === label ? "border-accent bg-accent text-white" : "border-line-strong bg-surface text-ink-soft hover:border-accent hover:text-accent-deep"}`}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-6 border-t border-line-strong">
        {plans.map((p, i) => {
          const recommended = p.slug === "website";
          return (
            <article key={p.id} id={`plan-${p.slug}`} className={`scroll-mt-24 ${recommended
              ? "relative my-4 grid gap-6 rounded-3xl border border-accent/50 bg-accent-soft/40 px-5 py-9 shadow-[0_18px_40px_-24px_rgba(37,99,235,.45)] sm:px-7 md:grid-cols-12 md:gap-6 lg:gap-8"
              : "grid gap-6 border-b border-line px-5 py-9 transition-colors hover:bg-surface-2 sm:px-7 md:grid-cols-12 md:gap-6 lg:gap-8"}`}>
              <div className="md:col-span-4">
                <p className="flex flex-wrap items-center gap-3">
                  <span className="numeral text-5xl text-brass">{String(i + 1).padStart(2, "0")}</span>
                  {recommended && <span className="stamp text-accent-deep">Recommended start</span>}
                </p>
                <h2 className="display-md mt-3">{p.name}</h2>
                <p className="mt-2 font-medium text-accent-deep">{p.tagline}</p>
                <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-soft">{p.description.replaceAll("a AgentLuice", "an AgentLuice").replaceAll("a AgentLuice", "an AgentLuice").replaceAll("AgentLuice", "AgentLuice")}</p>
              </div>
              <ul className="grid content-start gap-x-6 gap-y-2.5 text-sm leading-relaxed text-ink-soft sm:grid-cols-2 md:col-span-5 md:grid-cols-1 md:pt-9 lg:grid-cols-2">
                {p.deliverables.replaceAll("a AgentLuice", "an AgentLuice").replaceAll("a AgentLuice", "an AgentLuice").replaceAll("AgentLuice", "AgentLuice").split("\n").filter(Boolean).map((x) => {
                  const excluded = x.startsWith("Not included:");
                  return (
                    <li key={x} className={`flex gap-2 ${excluded ? "text-ink-faint" : ""}`}>
                      {excluded
                        ? <X size={15} className="mt-0.5 shrink-0 text-brick" aria-hidden />
                        : <Check size={15} className="mt-0.5 shrink-0 text-accent" aria-hidden />}
                      {x}
                    </li>
                  );
                })}
              </ul>
              <div className="min-w-0 md:col-span-3 md:pt-7 md:text-right">
                <p>
                  <span className="text-[28px] leading-none font-bold tracking-tight tabular-nums">{rupees(yearly ? p.yearlyPaise : p.monthlyPaise)}</span>{" "}
                  <span className="text-sm text-ink-soft">/ {yearly ? "year" : "month"}</span>
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-faint tabular-nums">
                  {yearly
                    ? `≈ ${monthlyEquivalent(p.yearlyPaise)} / month, billed yearly${p.yearlyPaise < p.monthlyPaise * 12 ? ` · you save ${rupees(p.monthlyPaise * 12 - p.yearlyPaise)} a year` : ""}`
                    : `${rupees(p.yearlyPaise)} / year if you switch`}
                </p>
                <Link href={planCtaHref(`/checkout?plan=${p.slug}&billing=${yearly ? "YEARLY" : "MONTHLY"}`, signedIn)} className={`${buttonVariants({ size: "md", variant: recommended ? "primary" : "outline" })} mt-5 w-full justify-center`}>
                  {choosePlanLabel(p.name, signedIn)} <ArrowRight size={15} aria-hidden />
                </Link>
                <button type="button" aria-pressed={selected.includes(p.slug)} onClick={() => toggle(p.slug)}
                  className={`mt-3 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${selected.includes(p.slug) ? "border-accent bg-accent-soft text-accent-deep" : "border-line-strong bg-surface text-ink-soft hover:border-ink hover:text-ink"}`}>
                  {selected.includes(p.slug) ? <Check size={15} aria-hidden /> : <Plus size={15} aria-hidden />}
                  {selected.includes(p.slug) ? "Selected" : "Add service"}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* ---------- Counter total (sticky) ---------- */}
      <div className={`band-ink mt-8 ${picked.length ? "sticky bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20" : ""} flex min-h-24 items-center rounded-2xl px-5 py-4 shadow-[0_20px_44px_-16px_rgba(15,23,42,.45)] sm:px-6`} aria-live="polite">
        {picked.length ? (
          <div className="flex w-full flex-wrap items-center gap-x-6 gap-y-3">
            <div className="min-w-0">
              <p className="meta-label" style={{ color: "var(--color-brass-soft)" }}>
                Your selection · {picked.map((p) => p.name).join(" + ")}
              </p>
              <p className="mt-1 text-2xl leading-none font-bold tracking-tight tabular-nums">
                {rupees(total)} <span className="text-sm font-medium text-paper-soft">/ {yearly ? "year" : "month"} total</span>
                {yearly && yearlySaving > 0 && (
                  <span className="ml-2 align-middle text-[13px] font-semibold text-mint">saves {rupees(yearlySaving)} a year</span>
                )}
              </p>
              <p className="mt-1.5 hidden max-w-md text-[13px] leading-relaxed text-paper-soft lg:block">
                A premium template, if you pick one, is one-time at publish and is not in this total.
              </p>
            </div>
            <p className="hidden max-w-xs text-[13px] leading-relaxed text-paper-soft lg:block">
              {!signedIn && "Create your account first — your selection stays saved, and you review checkout before paying. "}
              {picked.length > 1
                ? `Checkout goes one service at a time, in this order: ${picked.map((p) => p.name).join(" → ")}. Each gets its own invoice and shows as Active once bought.`
                : `${picked[0].name} shows as Active in your dashboard once bought.`}
            </p>
            <Link href={planCtaHref(`/checkout?plan=${picked[0].slug}&billing=${yearly ? "YEARLY" : "MONTHLY"}${picked.length > 1 ? `&queue=${picked.slice(1).map((p) => p.slug).join(",")}` : ""}`, signedIn)}
              className="ml-auto inline-flex min-h-12 items-center gap-2 rounded-xl bg-paper px-6 py-3 text-[15px] font-semibold whitespace-nowrap text-ink transition-colors hover:bg-brass-soft">
              <span className="sm:hidden">{signedIn ? "Start checkout" : "Create account"}{picked.length > 1 ? ` (1 of ${picked.length})` : ""}</span>
              <span className="hidden sm:inline">{signedIn ? `Start checkout — ${picked[0].name}` : `Create account — start with ${picked[0].name}`}{picked.length > 1 ? ` (1 of ${picked.length})` : ""}</span> <ArrowRight size={16} aria-hidden />
            </Link>
          </div>
        ) : (
          <p className="text-[15px] font-medium">No service selected yet — add one above to see your total.</p>
        )}
      </div>

      {/* ---------- Compare at a glance ---------- */}
      <section className="mt-12 min-w-0" aria-label="Compare plans">
        <div className="flex items-baseline gap-4 border-t border-line-strong pt-5">
          <h2 className="display-md">Compare at a glance</h2>
        </div>
        <p className="mt-3 text-sm text-ink-soft sm:hidden">Swipe sideways to compare all five plans.</p>
        <div className="mt-3 max-w-full overflow-x-auto rounded-2xl border border-line bg-surface sm:mt-6" tabIndex={0} role="region" aria-label="Compare plans table, scroll sideways to see all plans">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className="meta-label px-5 py-4">Plan</th>
                {plans.map((p) => (
                  <th key={p.id} scope="col" className={`px-4 py-4 align-top ${p.slug === "website" ? "bg-accent-soft/50" : ""}`}>
                    <span className="font-display text-base font-semibold tracking-tight">{p.name}</span>
                    {p.slug === "website" && <span className="mt-0.5 block text-[11px] font-semibold text-accent-deep">Recommended start</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {([
                ["Monthly", (p: PlanData) => `${rupees(p.monthlyPaise)} / month`],
                ["Yearly", (p: PlanData) => `${rupees(p.yearlyPaise)} / year`],
                ["Yearly saving", (p: PlanData) => p.yearlyPaise < p.monthlyPaise * 12 ? rupees(p.monthlyPaise * 12 - p.yearlyPaise) : "—"],
              ] as [string, (p: PlanData) => string][]).map(([label, cell]) => (
                <tr key={label} className="border-b border-line">
                  <th scope="row" className="px-5 py-3.5 font-medium whitespace-nowrap text-ink-soft">{label}</th>
                  {plans.map((p) => (
                    <td key={p.id} className={`px-4 py-3.5 font-semibold tabular-nums ${p.slug === "website" ? "bg-accent-soft/50 text-accent-deep" : ""}`}>{cell(p)}</td>
                  ))}
                </tr>
              ))}
              {MATRIX.map((row) => (
                <tr key={row.label} className="border-b border-line last:border-0">
                  <th scope="row" className="px-5 py-3.5 align-top font-medium whitespace-nowrap text-ink-soft">{row.label}</th>
                  {plans.map((p) => (
                    <td key={p.id} className={`px-4 py-3.5 align-top leading-relaxed ${p.slug === "website" ? "bg-accent-soft/50" : "text-ink-soft"}`}>
                      {matrixCell(p, row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-ink-faint">
          Prices from the plans above. Ad spend and message charges, where they apply, are separate and shown before you confirm.
        </p>
      </section>
    </>
  );
}
