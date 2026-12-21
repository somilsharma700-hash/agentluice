"use client";
/* Price-save confirm (C-10): reads the new amounts from the same form
   and shows old -> new before submitting, because catalogue changes go
   live on the website immediately. The server action still re-checks
   permission + step-up password; this only stops price slips. It never
   changes the amounts typed in the form. */
const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

export function PriceConfirmButton({ name, oldMonthly, oldYearly, oldPrice, className, disabled, children }: {
  name: string;
  oldMonthly?: number; // rupees
  oldYearly?: number; // rupees
  oldPrice?: number; // rupees (template)
  className?: string; disabled?: boolean; children: React.ReactNode;
}) {
  return (
    <button type="submit" className={className} disabled={disabled}
      onClick={(e) => {
        const form = e.currentTarget.form;
        const read = (field: string) => {
          const el = form?.elements.namedItem(field) as HTMLInputElement | null;
          const v = el ? Number(el.value) : NaN;
          return Number.isFinite(v) ? v : null;
        };
        const lines: string[] = [`Save ${name}?`];
        if (oldMonthly !== undefined) {
          const m = read("monthly"), y = read("yearly");
          lines.push(`Monthly: ${inr(oldMonthly)} → ${m === null ? "?" : inr(m)}`);
          if (oldYearly !== undefined) lines.push(`Yearly: ${inr(oldYearly)} → ${y === null ? "?" : inr(y)}`);
        } else if (oldPrice !== undefined) {
          const p = read("price");
          lines.push(`Price: ${inr(oldPrice)} → ${p === null ? "?" : inr(p)}`);
        }
        lines.push("This goes live on the website immediately.");
        if (!window.confirm(lines.join("\n"))) e.preventDefault();
      }}>
      {children}
    </button>
  );
}
