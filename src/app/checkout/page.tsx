import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { createOrderAction } from "@/lib/actions";
import { inr, parseJson, serviceName } from "@/lib/core";
import { TestModeBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function Checkout({
  searchParams,
}: { searchParams: Promise<{ plan?: string; template?: string; period?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const period = sp.period === "yearly" ? "yearly" : "monthly";

  if (sp.template) {
    const t = await db.template.findUnique({ where: { slug: sp.template } });
    if (!t) redirect("/templates");
    return (
      <div className="mx-auto max-w-xl py-10">
        <h1 className="font-display text-4xl font-black">Design khareedo</h1>
        <div className="receipt mt-6 rounded-xl p-6">
          <p className="font-display text-xl font-black">{t!.name}</p>
          <p className="text-sm text-ink-soft">Ek baar ki keemat, ek website ke liye, hamesha tumhara.</p>
          <div className="mt-4 space-y-1 border-t border-dashed border-line pt-4 text-sm">
            <p className="flex justify-between"><span>Design</span><b>{inr(t!.pricePaise)}</b></p>
            <p className="flex justify-between text-lg"><span>Total (GST ke saath)</span><b>{inr(t!.pricePaise)}</b></p>
          </div>
          <form action={createOrderAction} className="mt-6">
            <input type="hidden" name="template" value={t!.slug} />
            <button className="w-full rounded-full bg-brick px-6 py-3 font-bold text-white">
              Aage badho — payment karo
            </button>
          </form>
          <p className="mt-3 text-center"><TestModeBadge /></p>
        </div>
      </div>
    );
  }

  const plan = await db.plan.findUnique({ where: { slug: sp.plan ?? "" } });
  if (!plan) redirect("/pricing");
  const planPaise = period === "yearly"
    ? plan!.monthlyPaise * plan!.yearlyMultiplier
    : plan!.monthlyPaise;
  const setupPaise = period === "yearly" ? 0 : plan!.setupFeePaise;
  const services = parseJson<string[]>(plan!.includedServices, []);
  const exclusions = parseJson<string[]>(plan!.exclusions, []);

  return (
    <div className="mx-auto max-w-xl py-10">
      <h1 className="font-display text-4xl font-black">Order pakka karo</h1>
      <p className="mt-2 text-ink-soft">Namaste {user.name} — ye raha poora hisaab, kuch chhupa nahi.</p>
      <div className="receipt mt-6 rounded-xl p-6">
        <p className="font-display text-2xl font-black">{plan!.name}</p>
        <p className="text-sm font-semibold text-teal-deep">
          {services.map(serviceName).join(" + ")} chalu hoga
        </p>
        <div className="mt-4 space-y-1 border-t border-dashed border-line pt-4 text-sm">
          <p className="flex justify-between">
            <span>{plan!.name} ({period === "yearly" ? "saal wala" : "mahina wala"})</span>
            <b>{inr(planPaise)}</b>
          </p>
          <p className="flex justify-between">
            <span>Setup fee {period === "yearly" ? "(saal wale par maaf)" : "(sirf pehli baar)"}</span>
            <b>{setupPaise ? inr(setupPaise) : "₹0"}</b>
          </p>
          <p className="flex justify-between border-t border-dashed border-line pt-2 text-lg">
            <span>Total (GST ke saath)</span><b>{inr(planPaise + setupPaise)}</b>
          </p>
        </div>
        {exclusions.length > 0 && (
          <p className="mt-3 text-xs text-ink-soft">Alag se lagega: {exclusions.join(" · ")}</p>
        )}
        <form action={createOrderAction} className="mt-6">
          <input type="hidden" name="plan" value={plan!.slug} />
          <input type="hidden" name="period" value={period} />
          <button className="w-full rounded-full bg-brick px-6 py-3 font-bold text-white">
            Aage badho — payment karo
          </button>
        </form>
        <p className="mt-3 text-center"><TestModeBadge>Test mode — asli paisa nahi katega</TestModeBadge></p>
      </div>
    </div>
  );
}
