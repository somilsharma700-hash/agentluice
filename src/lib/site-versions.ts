// Builder version history + publish validation.
// Every draft save and every publish writes an immutable SiteVersion
// snapshot. Restore/rollback copies a snapshot back; history never mutates.
import { db, safeJson } from "./db";

export type SiteContentLike = {
  headline?: string; about?: string; offers?: string;
  blocks?: Record<string, string>; faq?: { q: string; a: string }[];
  [k: string]: unknown;
};

type SiteRow = {
  id: string; name: string; category: string; city: string; phone: string;
  whatsapp: string; services: string; content: string; appliedSuggestions: string;
  draftVersion: number; publishedVersion: number;
};
type Tx = Parameters<Parameters<typeof db.$transaction>[0]>[0];

/** Next version number is max(existing)+1 inside the caller's transaction,
 *  guarded by @@unique([siteId, version]) — a race fails loudly, never
 *  silently overwrites history. */
export async function snapshotSite(
  tx: Tx, site: SiteRow, kind: "DRAFT" | "PUBLISHED", note: string, createdBy: string,
  contentOverride?: string, servicesOverride?: string,
  published?: { basics: string; media: string }
) {
  const last = await tx.siteVersion.findFirst({
    where: { siteId: site.id }, orderBy: { version: "desc" }, select: { version: true },
  });
  const version = (last?.version ?? 0) + 1;
  await tx.siteVersion.create({
    data: {
      siteId: site.id, version, kind,
      content: contentOverride ?? site.content,
      services: servicesOverride ?? site.services,
      basics: JSON.stringify({
        name: site.name, category: site.category, city: site.city,
        phone: site.phone, whatsapp: site.whatsapp,
      }),
      // PUBLISHED snapshots record exactly what went live (basics + photo
      // ids) so rollback restores the live basics/media, never draft edits.
      publishedBasics: kind === "PUBLISHED" ? (published?.basics ?? "") : "",
      publishedMedia: kind === "PUBLISHED" ? (published?.media ?? "") : "",
      appliedSuggestions: site.appliedSuggestions,
      note: note.slice(0, 200), createdBy,
    },
  });
  await tx.site.update({
    where: { id: site.id },
    data: kind === "PUBLISHED" ? { publishedVersion: version, draftVersion: version } : { draftVersion: version },
  });
  // Retention: keep the newest 50 draft snapshots; published snapshots are
  // never pruned (rollback targets). See docs/47 retention policy.
  if (kind === "DRAFT") {
    const drafts = await tx.siteVersion.findMany({
      where: { siteId: site.id, kind: "DRAFT" }, orderBy: { version: "desc" },
      select: { id: true }, skip: 50,
    });
    if (drafts.length)
      await tx.siteVersion.deleteMany({ where: { id: { in: drafts.map((d) => d.id) } } });
  }
  return version;
}

const PLACEHOLDER_RE =
  /add your current offer|edit this text|service one|service two|your business details will appear|lorem ipsum|placeholder|your business name/i;

/** Publish gate: placeholder text, missing contact/services, and broken or
 *  unsafe links. Returns human-readable errors; empty = publishable. */
export function validateForPublish(
  content: SiteContentLike, services: string, phone: string, whatsapp: string
): string[] {
  const errors: string[] = [];
  const blocks = Object.values(content.blocks ?? {});
  const faqText = (content.faq ?? []).flatMap((f) => [f.q, f.a]);
  const allText = [content.headline ?? "", content.about ?? "", content.offers ?? "", ...blocks, ...faqText].join("\n");
  if (!content.headline?.trim()) errors.push("Add a headline before publishing.");
  if (!content.about?.trim()) errors.push("Add the About text before publishing.");
  if (!services.trim()) errors.push("Add at least one service in Business details before publishing.");
  // Indian mobile only: 10 digits starting 6-9, optional +91/91.
  // "1234567890" or a short number must never publish as a contact.
  const mobileOk = (raw: string) => {
    const d = raw.replace(/[\s()-]/g, "").replace(/^\+91/, "").replace(/^91(?=\d{10}$)/, "");
    return /^[6-9]\d{9}$/.test(d);
  };
  if (!mobileOk(phone) && !mobileOk(whatsapp))
    errors.push("Add a valid 10-digit mobile number (starting with 6-9) in Business details so customers can reach you.");
  else if ((phone.trim() && !mobileOk(phone)) || (whatsapp.trim() && !mobileOk(whatsapp)))
    errors.push("One contact number does not look like a valid 10-digit mobile (starting with 6-9). Fix it in Business details, then publish.");
  if (PLACEHOLDER_RE.test(allText) || PLACEHOLDER_RE.test(services))
    errors.push("Some draft text is still placeholder wording. Replace it with your own words, then publish.");
  // Broken/unsafe links: any URL-like token must parse and use a safe scheme.
  const tokens = allText.match(/(?:https?:\/\/|www\.|javascript:|data:)[^\s"'<>]+/gi) ?? [];
  for (const token of tokens) {
    if (/^(javascript:|data:)/i.test(token)) {
      errors.push("Remove unsafe links from your text before publishing.");
      break;
    }
    try {
      const u = new URL(token.startsWith("www.") ? `https://${token}` : token);
      if (!["http:", "https:"].includes(u.protocol) || !u.hostname.includes("."))
        throw new Error("bad host");
    } catch {
      errors.push(`This link looks broken: ${token.slice(0, 60)}. Fix or remove it, then publish.`);
      break;
    }
  }
  return [...new Set(errors)];
}

export function basicsOf(raw: string) {
  return safeJson<{ name?: string; category?: string; city?: string; phone?: string; whatsapp?: string }>(raw, {});
}
