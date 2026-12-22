import { db } from "@/lib/db";
import { popularPlanSlug } from "@/lib/plan-popularity";
import { classifyOrder } from "@/lib/revenue";

/** Slug of the plan with the most active, really-paid subscriptions
 *  (one subscription row per client per plan, so this counts clients).
 *  Test payments and seeded demo orders never count — the same
 *  classification revenue uses (lib/revenue.ts), applied in JS because
 *  SQL NOT over nullable markers silently drops real rows. Returns
 *  null when there is no clear leader; callers then show no
 *  "Most popular" badge rather than inventing one. */
export async function getPopularPlanSlug(): Promise<string | null> {
  const subs = await db.subscription.findMany({
    where: { status: "ACTIVE", order: { status: "PAID", testMode: false } },
    select: {
      plan: { select: { slug: true } },
      order: { select: { paymentRef: true, idemKey: true, testMode: true } },
      user: { select: { email: true } },
    },
  }).catch(() => []);
  const counts = new Map<string, number>();
  for (const s of subs) {
    if (!s.order) continue;
    if (classifyOrder({ ...s.order, user: s.user }) !== "real") continue;
    counts.set(s.plan.slug, (counts.get(s.plan.slug) ?? 0) + 1);
  }
  return popularPlanSlug([...counts].map(([slug, count]) => ({ slug, count })));
}
