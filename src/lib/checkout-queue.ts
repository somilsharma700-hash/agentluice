// Checkout cart + sequential queue fallback.
//
// Default (single cart): the plans counter can hold several services;
// ?plan=first&queue=rest is ONE cart — one confirm, one order
// (kind PLAN_CART, itemSlug = the cart slugs joined by ","), one
// payment, one invoice, every service activated together.
//
// Fallback (queue): ?mode=sequential keeps the old one-service-at-a-
// time flow — each step its own checkout, order and invoice, and the
// buyer may stop after any step. Legacy pending single orders also
// still advance through the queue after payment (nextCheckoutPath).
//
// Either way the slugs are just URL/form input — every checkout
// re-validates them against active plans server-side, so a tampered
// cart/queue can only ever buy real plans at their real prices.
export const parseQueue = (raw: string | null | undefined, exclude?: string): string[] => {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of (raw ?? "").split(",")) {
    const slug = part.trim().toLowerCase();
    if (!/^[a-z0-9-]{2,40}$/.test(slug) || slug === exclude || seen.has(slug)) continue;
    seen.add(slug);
    out.push(slug);
    if (out.length >= 10) break;
  }
  return out;
};

export const queueParam = (queue: string[]) =>
  queue.length ? `&queue=${queue.join(",")}` : "";

export const nextCheckoutPath = (queue: string[], billing: string) =>
  queue.length
    ? `/checkout?plan=${queue[0]}&billing=${billing}${queueParam(queue.slice(1))}`
    : null;

/* ---------- Single cart ---------- */

/** Order kind for a multi-plan cart order. Single-plan orders stay
 *  kind "PLAN" with itemSlug = the one slug, exactly as before. */
export const CART_ORDER_KIND = "PLAN_CART";

/** The cart a checkout URL/form describes: first plan + queued rest,
 *  deduped, order preserved. */
export const cartSlugs = (first: string, queue: string[]): string[] =>
  [first, ...parseQueue(queue.join(","), first)];

/** itemSlug stored on a cart order: slugs joined by ",". A single-plan
 *  order's itemSlug parses back to a one-item list, so activation and
 *  refund code can treat both shapes the same way. */
export const cartItemSlug = (slugs: string[]) => slugs.join(",");
export const parseCartItemSlug = (itemSlug: string): string[] =>
  parseQueue(itemSlug);

/** Checkout path for a cart (or the sequential fallback for the same
 *  selection). Removing the first cart item promotes the next one. */
export function checkoutPath(
  slugs: string[], billing: string,
  opts: { sequential?: boolean; template?: string | null } = {},
): string {
  if (!slugs.length) return "/plans";
  const [first, ...rest] = slugs;
  return `/checkout?plan=${first}&billing=${billing}`
    + (opts.template ? `&template=${opts.template}` : "")
    + queueParam(rest)
    + (opts.sequential && rest.length ? "&mode=sequential" : "");
}
