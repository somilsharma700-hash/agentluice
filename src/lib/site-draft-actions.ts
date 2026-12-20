"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db, audit, emitEvent } from "./db";
import { requireUser } from "./auth";
import { snapshotSite } from "./site-versions";

/**
 * Duplicate + delete for a client's own websites (builder list).
 * Ownership is enforced server-side on every action: the site is always
 * looked up by { id, userId }, so another user's id simply reads as
 * "not found" and nothing is copied or removed.
 *
 * Published-site delete policy (safer choice): BLOCKED. A live website
 * must be unpublished first (Open -> Unpublish), then the draft can be
 * deleted. One click here can therefore never take a live site offline
 * and erase it in the same step.
 */

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const back = (k: "error" | "notice", m: string) =>
  `/dashboard/builder?${k}=${encodeURIComponent(m)}`;
const idem = (fd: FormData) => {
  const v = str(fd, "idem");
  return /^[A-Za-z0-9-]{8,80}$/.test(v) ? v : null;
};

export async function duplicateSiteAction(fd: FormData) {
  const user = await requireUser();
  const key = idem(fd);
  // Double-submit of the same form returns the copy already made.
  if (key) {
    const dup = await db.site.findFirst({ where: { idemKey: key, userId: user.id } });
    if (dup) redirect(`/dashboard/builder/${dup.id}`);
  }
  const src = await db.site.findFirst({ where: { id: str(fd, "siteId"), userId: user.id } });
  if (!src) redirect(back("error", "Website not found."));
  // Same creation cap as createSiteAction: duplicating is creating.
  const recent = await db.site.count({
    where: { userId: user.id, createdAt: { gte: new Date(Date.now() - 3600000) } },
  });
  if (recent >= 10)
    redirect(back("error", "You have created several websites in the last hour. Please wait a little."));

  const name = `Copy of ${src!.name}`.slice(0, 80);
  let copyId = "";
  try {
    copyId = await db.$transaction(async (tx) => {
      const copy = await tx.site.create({
        data: {
          userId: user.id,
          templateId: src!.templateId,
          name,
          category: src!.category,
          city: src!.city,
          phone: src!.phone,
          whatsapp: src!.whatsapp,
          services: src!.services,
          content: src!.content,
          appliedSuggestions: src!.appliedSuggestions,
          previewMode: src!.previewMode,
          // Always a fresh draft: never published, never on the
          // original's subdomain (unique), no published snapshot.
          status: "DRAFT",
          subdomain: null,
          publishedContent: "",
          publishedServices: "",
          publishedMedia: "",
          publishedBasics: "",
          idemKey: key,
        },
      });
      // Photos belong to the site row, so a real copy carries its own
      // copies; deleting/editing one site never touches the other's.
      const media = await tx.mediaAsset.findMany({
        where: { siteId: src!.id, userId: user.id },
        orderBy: { sortOrder: "asc" },
      });
      for (const m of media)
        await tx.mediaAsset.create({
          data: {
            userId: user.id, siteId: copy.id, filename: m.filename, mime: m.mime,
            size: m.size, sha256: m.sha256, data: m.data, status: m.status,
            sortOrder: m.sortOrder,
          },
        });
      await snapshotSite(tx, copy, "DRAFT", `Duplicated from "${src!.name}"`, user.email);
      return copy.id;
    });
  } catch {
    // Lost an idempotency race: the other submit's copy is the answer.
    if (key) {
      const dup = await db.site.findFirst({ where: { idemKey: key, userId: user.id } });
      if (dup) redirect(`/dashboard/builder/${dup.id}`);
    }
    redirect(back("error", "We could not duplicate the website. Please try again."));
  }
  await audit(user.email, "site-duplicate", `${copyId} from ${src!.id}`, user.id);
  await emitEvent("site-duplicate", user.id, src!.id);
  revalidatePath("/dashboard/builder");
  redirect(
    `/dashboard/builder/${copyId}?notice=${encodeURIComponent(
      `Copy created as a draft: "${name}". It is not published and has no web address yet — review it, then publish when ready.`
    )}`
  );
}

export async function deleteSiteDraftAction(fd: FormData) {
  const user = await requireUser();
  const site = await db.site.findFirst({ where: { id: str(fd, "siteId"), userId: user.id } });
  if (!site) redirect(back("error", "Website not found."));
  if (site!.status === "PUBLISHED")
    redirect(back("error",
      `"${site!.name}" is published, so it cannot be deleted from here. Open it, unpublish it first, then delete the draft.`));

  let deleted = false;
  try {
    await db.$transaction(async (tx) => {
      // Photos first: the media FK is SetNull on site delete, so after
      // the site row goes they could no longer be found by siteId.
      // Any domain record is kept but unlinked, never deleted.
      await tx.mediaAsset.deleteMany({ where: { siteId: site!.id, userId: user.id } });
      await tx.domain.updateMany({
        where: { siteId: site!.id, userId: user.id }, data: { siteId: null },
      });
      // Guarded delete re-checks owner + draft status atomically, so a
      // site published in another tab a moment ago is never erased;
      // count !== 1 rolls the whole transaction back (photos restored).
      // Version history cascades with the site row.
      const { count } = await tx.site.deleteMany({
        where: { id: site!.id, userId: user.id, status: "DRAFT" },
      });
      if (count !== 1) throw new Error("not-deletable");
    });
    deleted = true;
  } catch { /* rolled back: nothing was removed */ }
  if (!deleted)
    redirect(back("error",
      `"${site!.name}" could not be deleted — it may have just been published. Refresh and try again.`));
  await audit(user.email, "site-delete", `${site!.id} ${site!.name}`, user.id);
  await emitEvent("site-delete", user.id, site!.id);
  revalidatePath("/dashboard/builder");
  redirect(back("notice", `Draft "${site!.name}" deleted.`));
}
