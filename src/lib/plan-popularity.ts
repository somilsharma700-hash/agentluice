// "Most popular" is a claim, so it is earned from records, never
// assigned by marketing: the plan with strictly the most active,
// really-paid subscriptions. No paid subscriptions, or a tie for
// first place, means no badge anywhere.
export function popularPlanSlug(
  counts: { slug: string; count: number }[],
): string | null {
  let best: { slug: string; count: number } | null = null;
  let tied = false;
  for (const c of counts) {
    if (c.count <= 0) continue;
    if (!best || c.count > best.count) {
      best = c;
      tied = false;
    } else if (c.count === best.count) {
      tied = true;
    }
  }
  return best && !tied ? best.slug : null;
}
