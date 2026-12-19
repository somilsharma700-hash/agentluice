// Sequential checkout queue: the plans counter can hold several
// services; checkout sells them one at a time in order. The queue is
// just plan slugs in the URL/form — every step re-validates the slug
// against active plans server-side, so a tampered queue can only ever
// queue real plans at their real prices.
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
