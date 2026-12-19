import Link from "next/link";
import { inr } from "@/lib/core";

export * from "@/components/ui-primitives";
export { Header } from "@/components/client-bits";

export const labelCls = "block text-sm font-medium mb-1";

export function TestModeBadge() {
  return <span className="badge badge-warning">Test mode</span>;
}

type PlanLike = {
  slug?: string;
  name?: string;
  tagline?: string | null;
  description?: string | null;
  monthlyPaise?: number;
  yearlyPaise?: number;
  annualPaise?: number;
  deliverables?: string | null;
  features?: string | null;
};

export function PlanCard({ plan, period = "monthly", highlight = false }: { plan: PlanLike; period?: string; highlight?: boolean }) {
  const yearly = period === "yearly" || period === "annual";
  const price = yearly ? (plan.yearlyPaise ?? plan.annualPaise ?? (plan.monthlyPaise ? plan.monthlyPaise * 10 : 0)) : (plan.monthlyPaise ?? 0);
  const items = (plan.deliverables || plan.features || "").split("\n").map((s) => s.trim()).filter(Boolean);
  return (
    <div className={"card " + (highlight ? "ring-2 ring-primary" : "")}>
      {highlight ? <span className="badge badge-primary">Popular</span> : null}
      <h3>{plan.name}</h3>
      {plan.tagline ? <p>{plan.tagline}</p> : null}
      <p><strong>{inr(price)}</strong> / {yearly ? "year" : "month"}</p>
      {plan.description ? <p>{plan.description}</p> : null}
      {items.length ? <ul>{items.map((item) => <li key={item}>{item}</li>)}</ul> : null}
      <Link className="btn btn-primary" href={"/signup?plan=" + encodeURIComponent(plan.slug || plan.name || "") + "&period=" + period}>Choose {plan.name}</Link>
    </div>
  );
}
