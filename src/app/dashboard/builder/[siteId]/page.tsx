import Link from "next/link";
import { ArrowLeft, Check, ChevronDown } from "lucide-react";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db, safeJson } from "@/lib/db";
import { rupees, type Suggestion } from "@/lib/catalog";
import {
  applySuggestionsAction, saveSiteTextAction, saveSiteBasicsAction,
  publishSiteAction, unpublishSiteAction, buyTemplateAction,
  restoreSiteVersionAction, undoSiteAction, redoSiteAction, rollbackPublishAction, reorderSectionAction,
} from "@/lib/pdf-actions";
import { isActive, HONEST } from "@/lib/status";
import { appUrl, aiCopyConfigured } from "@/lib/integrations";
import { Badge, Notice, inputCls, Eyebrow, MetaLabel } from "@/components/ui";
import { IdemField, SubmitButton } from "@/components/client-bits";
import { type SiteContent } from "@/components/site-preview";
import { NoticeToast } from "./notice-toast";
import { AutosaveWatcher, MediaUpload, BuilderPreview, MediaDelete, MediaMakeMain, MediaMove, MediaRename, ClickToEdit, LiveSitePreview, SeoScore, EditorTabs, OpenEditorTabButton, FullscreenPreviewButton } from "./builder-tools";
import { fmtDate } from "@/lib/status";
export const dynamic = "force-dynamic";

function StepRail({ basicsDone, published }: { basicsDone: boolean; published: boolean }) {
  const steps = [
    { label: "Choose a template", state: "done" },
    { label: "Your business basics", state: basicsDone || published ? "done" : "current" },
    { label: published ? "Published — review and republish" : "Suggestions, review and publish", state: published ? "done" : basicsDone ? "current" : "todo" },
  ] as const;
  return (
    <ol className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-2" aria-label="Builder progress">
      {steps.map((step, i) => (
        <li key={step.label} className="flex items-center gap-2">
          <span aria-current={step.state === "current" ? "step" : undefined}
            className={`inline-flex items-center gap-2 rounded-full border py-1.5 pr-3.5 pl-1.5 text-note font-semibold ${
              step.state === "current"
                ? "border-accent bg-accent text-white"
                : step.state === "done"
                  ? "border-accent/40 bg-accent-soft text-accent-deep"
                  : "border-line bg-surface text-ink-faint"
            }`}>
            <span className={`flex h-6 w-6 items-center justify-center rounded-full font-mono text-micro font-semibold ${
              step.state === "current" ? "bg-white/20 text-white" : step.state === "done" ? "bg-accent text-white" : "bg-paper-deep text-ink-faint"
            }`}>
              {step.state === "done" ? <Check size={12} aria-hidden /> : i + 1}
            </span>
            {step.label}
          </span>
          {i < steps.length - 1 && <span aria-hidden className="hidden h-px w-5 bg-line-strong sm:block" />}
        </li>
      ))}
    </ol>
  );
}

export default async function Page({
  params, searchParams,
}: { params: Promise<{ siteId: string }>; searchParams: Promise<Record<string, string>> }) {
  const user = await requireUser();
  const { siteId } = await params;
  const sp = await searchParams;
  const site = await db.site.findFirst({ where: { id: siteId, userId: user.id }, include: { template: true } });
  if (!site) notFound();
  const content = safeJson<SiteContent>(site!.content, {});
  const suggestions = safeJson<Suggestion[]>(site!.template.suggestions, []);
  const applied = safeJson<string[]>(site!.appliedSuggestions, []);
  const owned = site!.template.tier !== "PAID" ||
    !!(await db.templatePurchase.findUnique({ where: { userId_templateId: { userId: user.id, templateId: site!.templateId } } }));
  const websiteSub = await db.subscription.findFirst({ where: { userId: user.id, plan: { slug: "website" } } });
  const websiteActive = isActive(websiteSub);
  const templateBlockNames = safeJson<string[]>(site!.template.sections, []).filter((x) => (content.blocks ?? {})[x] !== undefined);
  const savedOrder = (content.sectionOrder ?? []).filter((x, i, a) => templateBlockNames.includes(x) && a.indexOf(x) === i);
  const blockNames = [...savedOrder, ...templateBlockNames.filter((x) => !savedOrder.includes(x))];
  const [versions, media] = await Promise.all([
    db.siteVersion.findMany({ where: { siteId: site!.id }, orderBy: { version: "desc" }, take: 20 }),
    db.mediaAsset.findMany({ where: { siteId: site!.id, userId: user.id }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], take: 20, select: { id: true, filename: true, size: true, createdAt: true } }),
  ]);
  const published = site!.status === "PUBLISHED";
  const draftVersions = versions.filter((v) => v.kind === "DRAFT");
  const canUndo = draftVersions.length >= 2;
  const canRedo = /^Undo to version \d+$/.test(draftVersions[0]?.note ?? "");
  // Field-level attribution for the two key-form server errors.
  const nameFieldError = sp.error && /business name/i.test(sp.error) ? sp.error : undefined;
  const textFieldError = sp.error && /headline and about/i.test(sp.error) ? sp.error : undefined;
  const bannerError = sp.error && !nameFieldError && !textFieldError ? sp.error : undefined;
  return (
    <div>
      <p className="text-sm">
        <Link href="/dashboard/builder" className="inline-flex items-center gap-1.5 font-semibold text-accent-deep tap-inline underline-offset-4 hover:underline">
          <ArrowLeft size={14} aria-hidden /> Website builder
        </Link>
      </p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <h1 className="display-lg">{site!.name}</h1>
        <Badge tone={published ? "active" : "neutral"}>{published ? "Published" : "Draft"}</Badge>
      </div>
      <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-soft">
        <span>{site!.template.name} template</span>
        <span aria-hidden className="h-1 w-1 rounded-full bg-line-strong" />
        <span>{site!.category}{site!.city ? ` · ${site!.city}` : ""}</span>
        {published && site!.subdomain && (
          <>
            <span aria-hidden className="h-1 w-1 rounded-full bg-line-strong" />
            <Link href={`/site/${site!.subdomain}`} className="font-semibold text-accent-deep underline tap-inline underline-offset-4">
              {appUrl().replace("https://", "")}/site/{site!.subdomain}
            </Link>
          </>
        )}
      </p>
      <StepRail published={published} basicsDone={Boolean(site!.name?.trim() && site!.category?.trim() && (site!.city?.trim() || site!.phone?.trim()))} />
      {/* Publish prerequisites come before the sticky publish bar, so the
          requirements are read before the button that acts on them. */}
      <section aria-labelledby="publish-prereqs" className="panel mt-4 px-4 py-4 sm:px-5">
        <h2 id="publish-prereqs" className="text-sm font-semibold tracking-tight">{published ? "Publish checklist — your website is live" : "Before you publish"}</h2>
        <ul className="mt-3 grid gap-2.5 text-sm leading-relaxed text-ink-soft sm:grid-cols-3">
          <li className="flex gap-2.5">
            <span aria-hidden className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${websiteActive ? "bg-accent text-white" : "border border-line-strong text-ink-faint"}`}>
              {websiteActive ? <Check size={11} /> : <span className="font-mono text-micro font-semibold">1</span>}
            </span>
            <span><strong className="font-semibold text-ink">Website plan:</strong>{" "}
              {websiteActive ? "Active." : <>not active — <Link href="/checkout?plan=website&billing=MONTHLY" className="font-semibold text-accent-deep underline tap-inline underline-offset-4">choose the Website plan</Link>.</>}
            </span>
          </li>
          <li className="flex gap-2.5">
            <span aria-hidden className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${owned ? "bg-accent text-white" : "border border-line-strong text-ink-faint"}`}>
              {owned ? <Check size={11} /> : <span className="font-mono text-micro font-semibold">2</span>}
            </span>
            <span><strong className="font-semibold text-ink">Template:</strong>{" "}
              {owned
                ? (site!.template.tier === "PAID" ? "Purchased." : "Included with the Website plan.")
                : `${site!.template.name} is premium (${rupees(site!.template.pricePaise)} one-time, due at publish).`}
            </span>
          </li>
          <li className="flex gap-2.5">
            <span aria-hidden className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${published ? "bg-accent text-white" : "border border-line-strong font-mono text-micro font-semibold text-ink-faint"}`}>
              {published ? <Check size={11} /> : "3"}
            </span>
            <span><strong className="font-semibold text-ink">Address:</strong>{" "}
              {published && site!.subdomain
                ? <>live at <strong className="font-semibold text-ink">/site/{site!.subdomain}</strong>. A custom domain is optional — set one up on the{" "}
                    <Link href="/dashboard/domain" className="font-semibold text-accent-deep underline tap-inline underline-offset-4">Domain page</Link> whenever you are ready.</>
                : published
                  ? <>your website is published. A custom domain is optional — set one up on the{" "}
                      <Link href="/dashboard/domain" className="font-semibold text-accent-deep underline tap-inline underline-offset-4">Domain page</Link> whenever you are ready.</>
                  : <>your website link (/site/your-business) is created when you publish. A custom domain is optional and can be set up later on the{" "}
                      <Link href="/dashboard/domain" className="font-semibold text-accent-deep underline tap-inline underline-offset-4">Domain page</Link>.</>}
            </span>
          </li>
        </ul>
      </section>
      <div className="panel sticky top-[3.75rem] z-40 mt-4 flex flex-wrap items-center lg:top-4 gap-x-4 gap-y-3 px-4 py-3 shadow-lift sm:px-5">
        <span className="flex min-w-0 flex-col gap-0.5 text-sm">
          <span className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-0.5">
            <span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${published ? "bg-success" : "bg-line-strong"}`} />
            <strong className="min-w-0 font-semibold break-words">{site!.name}</strong>
            <span className="shrink-0 text-ink-soft">{published ? "Published" : "Draft — not live yet"}</span>
          </span>
          <span className="pl-[1.125rem] text-xs leading-relaxed text-ink-soft">
            {published
              ? "Edits stay in your draft until you republish."
              : "Check the draft preview, then publish when you are ready."}
          </span>
        </span>
        <span className="ml-auto flex w-full flex-wrap items-center justify-end gap-2.5 sm:w-auto">
          <Link href="#preview" className="inline-flex min-h-11 items-center rounded-full border border-line-strong bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent-deep">
            Draft preview
          </Link>
          {published && site!.subdomain && (
            <Link href={`/site/${site!.subdomain}`} className="inline-flex min-h-11 items-center rounded-full border border-accent bg-accent-soft px-4 py-2 text-sm font-semibold text-accent-deep transition-colors hover:bg-accent hover:text-white">
              View live website
            </Link>
          )}
          <form action={publishSiteAction} className="order-3 w-full sm:order-none sm:w-auto">
            <input type="hidden" name="siteId" value={site!.id} />
            <SubmitButton className="w-full justify-center sm:w-auto" pendingLabel="Publishing…">{published ? "Republish website" : "Publish website"}</SubmitButton>
          </form>
        </span>
      </div>
      <NoticeToast notice={sp.notice} error={sp.error} />
      <div className="mt-5 space-y-3">
        {bannerError && <Notice tone="err">{bannerError}</Notice>}
        {sp.notice && <Notice>{sp.notice}</Notice>}
        {published && site!.subdomain && (
          <p className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <span className="font-semibold text-ink">Your website is live at /site/{site!.subdomain}.</span>
            <span className="text-ink-soft">Use “View live website” in the bar above to open it.</span>
            <Link href="/dashboard" className="font-semibold text-accent-deep underline tap-inline underline-offset-4">Go to dashboard</Link>
          </p>
        )}
      </div>

      {/* DOM order is forms first, preview second — matching the desktop
          layout (tabbed editor left, sticky preview right; the sticky
          publish bar above stays visible in every tab). On mobile the
          preview still shows first via order utilities. Panels stay
          mounted (hidden only) so autosave/preview keep reading fields. */}
      <div className="mt-10 grid items-start gap-8 xl:grid-cols-[minmax(0,0.94fr)_minmax(0,1.06fr)] xl:gap-6">
      <div className="order-2 min-w-0 xl:order-1">
      <EditorTabs siteId={site!.id}
        initialTab={nameFieldError ? "details" : textFieldError ? "content" : undefined}
        panels={[
          { id: "content", label: "Content & offers", node: (<>
      <section className="panel p-5 sm:p-8">
        <Eyebrow>Suggestion cards</Eyebrow>
        <h2 className="display-md mt-2.5">Suggestion cards for {site!.template.name}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">
Ready-made prompts for this template. Your own edits stay safe.
        </p>
        {suggestions.length === 0 && (
          <p className="mt-6 rounded-xl border border-line bg-paper-deep/50 px-4 py-3 text-sm leading-relaxed text-ink-soft">
            This template has no suggestion cards. Write your headline and about text under
            {" "}<strong className="font-semibold text-ink">Review and refine</strong> below — the draft preview updates as you type.
          </p>
        )}
        {suggestions.length > 0 && (
        <details className="group mt-4">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl border border-line-strong bg-surface px-4 py-2 text-sm font-semibold text-ink hover:border-accent hover:text-accent-deep [&::-webkit-details-marker]:hidden">
            <span>{suggestions.length} suggestion card{suggestions.length === 1 ? "" : "s"}{applied.length > 0 ? ` · ${applied.length} applied` : ""} — tap to choose</span>
            <ChevronDown size={16} aria-hidden className="ml-auto shrink-0 text-ink-faint transition-transform group-open:rotate-180" />
          </summary>
        <form action={applySuggestionsAction} className="mt-4">
          <input type="hidden" name="siteId" value={site!.id} />
          <div className="grid gap-3 sm:grid-cols-2">
            {suggestions.map((s) => {
              const isApplied = applied.includes(s.id);
              return (
                <label key={s.id}
                  className={`group relative flex cursor-pointer gap-3.5 rounded-xl border p-4 transition-colors sm:p-5 has-checked:border-accent has-checked:bg-accent-soft/50 hover:border-accent ${isApplied ? "border-accent/50 bg-accent-soft/30" : "border-line bg-surface"}`}>
                  <input type="checkbox" name="suggestion" value={s.id} defaultChecked={isApplied}
                    className="mt-0.5 h-4.5 w-4.5 shrink-0 accent-accent" />
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-body font-semibold">{s.label}</span>
                      {isApplied && <Badge tone="active">Applied</Badge>}
                    </span>
                    <span className="mt-1.5 block text-sm leading-relaxed text-ink-soft">{s.changes}</span>
                  </span>
                </label>
              );
            })}
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-line pt-5">
            <SubmitButton pendingLabel="Applying…">Apply suggestions</SubmitButton>
            {!aiCopyConfigured() && <p className="max-w-md text-sm leading-relaxed text-ink-soft">{HONEST.draft}</p>}
          </div>
        </form>
        </details>
        )}
      </section>

      <section className="panel p-5 sm:p-8">
        <Eyebrow>Your words</Eyebrow>
        <h2 className="display-md mt-2.5">Review and refine</h2>
        <div className="mt-2"><AutosaveWatcher siteId={site!.id} initialUpdatedAt={site!.updatedAt.toISOString()} /></div>
        <form action={saveSiteTextAction} className="mt-6 space-y-5">
          <input type="hidden" name="siteId" value={site!.id} />
          <input type="hidden" name="baseUpdatedAt" value={site!.updatedAt.toISOString()} />
          <div>
            <label htmlFor="s-head" className="block text-sm font-semibold">Headline</label>
            <input id="s-head" name="headline" required maxLength={160} defaultValue={content.headline || ""}
              aria-invalid={textFieldError ? true : undefined}
              aria-describedby={textFieldError ? "s-head-error" : undefined}
              className={`${inputCls} mt-1.5 scroll-mt-48 ${textFieldError ? "border-danger" : ""}`} />
            {textFieldError && <p id="s-head-error" role="alert" className="mt-1.5 text-note font-medium text-danger">{textFieldError}</p>}
          </div>
          <div>
            <label htmlFor="s-about" className="block text-sm font-semibold">About</label>
            <textarea id="s-about" name="about" rows={4} required maxLength={1200} defaultValue={content.about || ""}
              aria-invalid={textFieldError ? true : undefined}
              className={`${inputCls} mt-1.5 scroll-mt-48 ${textFieldError ? "border-danger" : ""}`} />
          </div>
          <div>
            <label htmlFor="s-offers" className="block text-sm font-semibold">Offers <span className="font-normal text-ink-soft">(leave empty if you have none)</span></label>
            <input id="s-offers" name="offers" maxLength={400} defaultValue={content.offers || ""} className={`${inputCls} mt-1.5`} placeholder="Your own offer, in your words" />
          </div>
          {blockNames.map((name) => (
            <div key={name}>
              <label htmlFor={`s-block-${name.toLowerCase().replace(/[^a-z]+/g, "-")}`} className="block text-sm font-semibold">
                {name} <span className="font-normal text-ink-soft">(leave empty to hide this section)</span>
              </label>
              <textarea id={`s-block-${name.toLowerCase().replace(/[^a-z]+/g, "-")}`} name={`block__${name}`} rows={3}
                defaultValue={content.blocks?.[name] || ""} maxLength={800} className={`${inputCls} mt-1.5 scroll-mt-48`}
                placeholder={`Describe ${name.toLowerCase()} in your words`} />
            </div>
          ))}
          <div className="border-t border-line pt-5">
            <SubmitButton pendingLabel="Saving…">Save edits</SubmitButton>
          </div>
        </form>
      </section>


      <section className="panel p-5 sm:p-8" aria-labelledby="section-order">
        <Eyebrow>Section order</Eyebrow>
        <h2 id="section-order" className="display-md mt-2.5">Arrange your sections</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">Tap a section to edit it. Use arrows to move it, then republish.</p>
        <ol className="mt-5 divide-y divide-line border-y border-line">
          {blockNames.map((name, i) => (
            <li key={name} className="flex flex-wrap items-center gap-2 py-2.5">
              <span className="font-mono text-xs font-semibold text-ink-soft">{String(i + 1).padStart(2, "0")}</span>
              <a href={`#s-block-${name.toLowerCase().replace(/[^a-z]+/g, "-")}`} className="min-h-11 flex-1 content-center font-semibold text-accent-deep underline-offset-4 hover:underline">{name}</a>
              <form action={reorderSectionAction}>
                <input type="hidden" name="siteId" value={site!.id} />
                <input type="hidden" name="section" value={name} />
                <input type="hidden" name="direction" value="up" />
                <button type="submit" disabled={i === 0} aria-label={`Move ${name} up`} className="min-h-11 rounded-full border border-line-strong px-3.5 text-sm font-semibold disabled:opacity-40">↑ Up</button>
              </form>
              <form action={reorderSectionAction}>
                <input type="hidden" name="siteId" value={site!.id} />
                <input type="hidden" name="section" value={name} />
                <input type="hidden" name="direction" value="down" />
                <button type="submit" disabled={i === blockNames.length - 1} aria-label={`Move ${name} down`} className="min-h-11 rounded-full border border-line-strong px-3.5 text-sm font-semibold disabled:opacity-40">↓ Down</button>
              </form>
            </li>
          ))}
          {blockNames.length === 0 && <li className="py-4 text-sm text-ink-soft">This template has no extra sections to arrange.</li>}
        </ol>
      </section>

          </>) },
          { id: "details", label: "Business details", node: (
      <section className="panel p-5 sm:p-8">
        <Eyebrow>On the site</Eyebrow>
        <h2 className="display-md mt-2.5">Business details</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          These details show in the draft preview as you type, but they are saved only when you press
          {" "}<strong className="font-semibold text-ink">Save business details</strong>. Publishing is paused while they are unsaved, so your live website always matches the preview.
        </p>
        <form action={saveSiteBasicsAction} className="mt-6 grid gap-5 sm:grid-cols-2">
          <input type="hidden" name="siteId" value={site!.id} />
          <input type="hidden" name="baseUpdatedAt" value={site!.updatedAt.toISOString()} />
          <div>
            <label htmlFor="d-name" className="block text-sm font-semibold">Business name</label>
            <input id="d-name" name="name" required minLength={2} maxLength={80} defaultValue={site!.name}
              aria-invalid={nameFieldError ? true : undefined}
              aria-describedby={nameFieldError ? "d-name-error" : undefined}
              className={`${inputCls} mt-1.5 ${nameFieldError ? "border-danger" : ""}`} />
            {nameFieldError && <p id="d-name-error" role="alert" className="mt-1.5 text-note font-medium text-danger">{nameFieldError}</p>}
          </div>
          <div>
            <label htmlFor="d-cat" className="block text-sm font-semibold">Business type</label>
            <input id="d-cat" name="category" maxLength={60} defaultValue={site!.category} className={`${inputCls} mt-1.5`} />
          </div>
          <div>
            <label htmlFor="d-city" className="block text-sm font-semibold">City</label>
            <input id="d-city" name="city" maxLength={60} defaultValue={site!.city} className={`${inputCls} mt-1.5`} />
          </div>
          <div>
            <label htmlFor="d-phone" className="block text-sm font-semibold">Phone</label>
            <input id="d-phone" name="phone" type="tel" maxLength={20} pattern="[+0-9][0-9 ()-]{6,19}"
              title="Enter a valid phone number, for example +91 98765 43210" defaultValue={site!.phone} className={`${inputCls} mt-1.5`} />
          </div>
          <div>
            <label htmlFor="d-wa" className="block text-sm font-semibold">WhatsApp number</label>
            <input id="d-wa" name="whatsapp" type="tel" maxLength={20} pattern="[+0-9][0-9 ()-]{6,19}"
              title="Enter a valid WhatsApp number, for example +91 98765 43210" defaultValue={site!.whatsapp} className={`${inputCls} mt-1.5`} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="d-services" className="block text-sm font-semibold">Services, one per line</label>
            <textarea id="d-services" name="services" rows={4} maxLength={1200} defaultValue={site!.services} className={`${inputCls} mt-1.5 scroll-mt-48`} />
            <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">Write a price after a dash to show it on the site, for example: Haircut — ₹499</p>
          </div>
          <div className="border-t border-line pt-5 sm:col-span-2">
            <SubmitButton pendingLabel="Saving…">Save business details</SubmitButton>
          </div>
        </form>
      </section>
          ) },
          { id: "photos", label: media.length ? `Photos · ${media.length}` : "Photos", node: (
      <section className="panel p-5 sm:p-8">
        <Eyebrow>Photos</Eyebrow>
        <h2 className="display-md mt-2.5">Your photos</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">
JPG, PNG or WebP — up to 10 at a time, large phone photos are shrunk automatically. First photo is your main photo; use Move up/down to arrange the gallery.
        </p>
        <div className="mt-4"><MediaUpload siteId={site!.id} /></div>
        {media.length === 0 && (
          <p className="mt-4 rounded-xl border border-line bg-paper-deep/50 px-4 py-3 text-sm leading-relaxed text-ink-soft">
            No photos yet. Add your first photo above — it becomes the main photo on your website. Until then, a placeholder design shows in the preview instead of your real business.
          </p>
        )}
        {media.length > 0 && (
          <ul className="mt-4 divide-y divide-line border-y border-line text-sm">
            {media.map((m, i) => (
              <li key={m.id} className="flex flex-wrap items-center gap-3 py-3">
                <span className="min-w-0 flex-1 truncate font-medium">{m.filename}
                  <span className="ml-2 text-xs font-normal text-ink-soft">{i === 0 ? "Main photo" : `Gallery photo ${i}`}</span>
                </span>
                <span className="text-ink-soft">{Math.max(1, Math.round(m.size / 1024))} KB · {fmtDate(m.createdAt)}</span>
                <a href={`/api/media/${m.id}`} className="font-semibold text-accent-deep underline tap-inline underline-offset-4">View</a>
                {i > 0 && <MediaMakeMain id={m.id} />}
                <MediaMove id={m.id} direction="up" disabled={i === 0} />
                <MediaMove id={m.id} direction="down" disabled={i === media.length - 1} />
                <MediaRename id={m.id} filename={m.filename} />
                <MediaDelete id={m.id} />
              </li>
            ))}
          </ul>
        )}
      </section>

          ) },
          { id: "history", label: "History", node: (
      <section className="panel p-5 sm:p-8">
        <Eyebrow>History</Eyebrow>
        <h2 className="display-md mt-2.5">Version history</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">
Restore a version to your draft, or roll back your live website.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <form action={undoSiteAction}>
            <input type="hidden" name="siteId" value={site!.id} />
            <SubmitButton pendingLabel="Undoing…" disabled={!canUndo}>Undo last draft change</SubmitButton>
          </form>
          <form action={redoSiteAction}>
            <input type="hidden" name="siteId" value={site!.id} />
            <SubmitButton pendingLabel="Redoing…" disabled={!canRedo}>Redo</SubmitButton>
          </form>
          <p className="text-sm text-ink-soft">
            {canRedo ? "Redo brings back the change you just undid." : "Redo becomes available right after an undo."}
          </p>
        </div>
        <ul className="mt-6 divide-y divide-line border-y border-line text-sm">
          {versions.length === 0 && <li className="py-4 text-ink-soft">No versions yet. Save an edit and it will appear here.</li>}
          {versions.map((v) => (
            <li key={v.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3.5">
              <span className="font-mono text-xs font-semibold">v{v.version}</span>
              <Badge tone={v.kind === "PUBLISHED" ? "active" : "neutral"}>{v.kind === "PUBLISHED" ? "Published" : "Draft"}</Badge>
              {v.version === site!.draftVersion && <Badge tone="active">Current draft</Badge>}
              {published && v.version === site!.publishedVersion && <Badge tone="active">Live now</Badge>}
              <span className="min-w-0 flex-1">
                {v.note || "Saved"} <span className="text-ink-soft">· {fmtDate(v.createdAt)}</span>
              </span>
              <form action={restoreSiteVersionAction}>
                <input type="hidden" name="siteId" value={site!.id} />
                <input type="hidden" name="versionId" value={v.id} />
                <button type="submit" className="font-semibold text-accent-deep underline tap-inline underline-offset-4">Restore to draft</button>
              </form>
              {v.kind === "PUBLISHED" && published && v.version !== site!.publishedVersion && (
                <form action={rollbackPublishAction}>
                  <input type="hidden" name="siteId" value={site!.id} />
                  <input type="hidden" name="versionId" value={v.id} />
                  <button type="submit" className="font-semibold text-accent-deep underline tap-inline underline-offset-4">Make live (rollback)</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </section>

          ) },
          { id: "publish", label: "Publish", node: (
      <section className="band-ink rounded-2xl p-6 sm:p-8">
        <MetaLabel as="p" className="text-paper/60">Go live</MetaLabel>
        <h2 className="display-md mt-2.5 text-paper">Publish</h2>
        <ul className="mt-6 divide-y divide-white/12 border-y border-white/12 text-sm leading-relaxed">
          <li className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-4">
            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${websiteActive ? "bg-accent text-white" : "border border-white/30 text-paper/60"}`}>
              {websiteActive ? <Check size={12} aria-hidden /> : <span className="font-mono text-micro font-semibold">1</span>}
            </span>
            <span className="font-semibold text-paper">Website plan:</span>
            {websiteActive
              ? <Badge tone="active">Active</Badge>
              : <span>not active — <Link href="/checkout?plan=website&billing=MONTHLY" className="font-semibold text-paper underline tap-inline underline-offset-4">choose the Website plan</Link></span>}
          </li>
          <li className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-4">
            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${owned ? "bg-accent text-white" : "border border-white/30 text-paper/60"}`}>
              {owned ? <Check size={12} aria-hidden /> : <span className="font-mono text-micro font-semibold">2</span>}
            </span>
            <span className="font-semibold text-paper">Template:</span>
            {owned
              ? <Badge tone="active">{site!.template.tier === "PAID" ? "Purchased" : "Included"}</Badge>
              : <span>{site!.template.name} is a premium template ({rupees(site!.template.pricePaise)} one-time). Build free; purchase to publish.</span>}
          </li>
          <li className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-4">
            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${published ? "bg-accent text-white" : "border border-white/30 font-mono text-micro font-semibold text-paper/60"}`}>
              {published ? <Check size={12} aria-hidden /> : "3"}
            </span>
            <span className="font-semibold text-paper">Address:</span>
            {published && site!.subdomain
              ? <span>live at /site/{site!.subdomain}. A custom domain is optional — set one up on the{" "}
                  <Link href="/dashboard/domain" className="font-semibold text-paper underline tap-inline underline-offset-4">Domain page</Link> whenever you are ready.</span>
              : published
                ? <span>your website is published. A custom domain is optional — set one up on the{" "}
                    <Link href="/dashboard/domain" className="font-semibold text-paper underline tap-inline underline-offset-4">Domain page</Link> whenever you are ready.</span>
                : <span>your website link (/site/your-business) is created when you publish. A custom domain is optional and can be set up later on the{" "}
                    <Link href="/dashboard/domain" className="font-semibold text-paper underline tap-inline underline-offset-4">Domain page</Link>.</span>}
          </li>
        </ul>
        <p className="mt-5 text-sm leading-relaxed text-paper/80">
          {published
            ? "This is the same republish action as the bar at the top of the editor — use either one. Visitors keep seeing the last published version until you republish."
            : "This is the same publish action as the bar at the top of the editor — use either one when your draft preview looks right."}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          {!owned && (
            <form action={buyTemplateAction}>
              <IdemField />
              <input type="hidden" name="template" value={site!.template.slug} />
              <input type="hidden" name="back" value={`/dashboard/builder/${site!.id}`} />
              <SubmitButton className="border border-white/35 bg-transparent text-paper hover:border-paper hover:bg-white/10" pendingLabel="Processing payment…">
                Buy template · {rupees(site!.template.pricePaise)}
              </SubmitButton>
            </form>
          )}
          <form action={publishSiteAction}>
            <input type="hidden" name="siteId" value={site!.id} />
            <SubmitButton className="bg-paper text-ink hover:bg-white" pendingLabel="Publishing…">{published ? "Republish website" : "Publish website"}</SubmitButton>
          </form>
          {published && (
            <form action={unpublishSiteAction}>
              <input type="hidden" name="siteId" value={site!.id} />
              <SubmitButton className="border border-white/35 bg-transparent text-paper hover:border-paper hover:bg-white/10" pendingLabel="Unpublishing…">
                Unpublish
              </SubmitButton>
            </form>
          )}
        </div>
      </section>
          ) },
        ]} />
      </div>

      <aside aria-label="Your website, draft preview" className="order-1 min-w-0 [&_nav]:gap-3.5 xl:sticky xl:top-[5.5rem] xl:order-2 xl:flex xl:h-[calc(100vh-6.5rem)] xl:flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 xl:shrink-0">
        <div>
          <h2 className="display-md">Draft preview</h2>
          <p className="text-sm text-ink-soft">Updates as you type · visitors see the last published version.</p>
        </div>
        <FullscreenPreviewButton />
      </div>
      <div id="preview" className="browser-frame mt-4 scroll-mt-64 [&:fullscreen]:mt-0 [&:fullscreen]:flex [&:fullscreen]:h-full [&:fullscreen]:flex-col [&:fullscreen]:rounded-none [&:fullscreen]:bg-paper xl:flex xl:min-h-0 xl:flex-1 xl:flex-col xl:scroll-mt-44">
        <div className="browser-bar shrink-0" style={{ flexWrap: "wrap" }}>
          <span className="browser-dot" aria-hidden />
          <span className="browser-dot" aria-hidden />
          <span className="browser-dot" aria-hidden />
          <span className="browser-url" style={{ maxWidth: "none", minWidth: 0, whiteSpace: "normal", overflow: "visible", textOverflow: "clip", overflowWrap: "anywhere", borderRadius: 12 }}>
            {published && site!.subdomain ? `${appUrl().replace("https://", "")}/site/${site!.subdomain}` : `${site!.name} — draft`}
          </span>
          <span className="ml-auto shrink-0">
            <Badge tone={published ? "active" : "neutral"}>{published ? "Published" : "Draft"}</Badge>
          </span>
        </div>
        <div className="preview-scroll max-h-[75vh] overflow-y-auto bg-paper-deep/50 p-3 sm:p-5 [.fixed_&]:max-h-none [.fixed_&]:min-h-0 [.fixed_&]:flex-1 [:fullscreen_&]:max-h-none [:fullscreen_&]:min-h-0 [:fullscreen_&]:flex-1 xl:max-h-none xl:min-h-0 xl:flex-1 xl:p-3" tabIndex={0} role="region" aria-label="Draft preview of your website — scroll inside to see the full page">
          {media.length === 0 ? (
            <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-line bg-surface px-4 py-3 text-sm leading-relaxed">
              <p className="min-w-0 flex-1">
                <strong className="font-semibold">Placeholder design shown.</strong>{" "}
                <span className="text-ink-soft">This is not a photo of your business. Add your own photos so customers see your real work.</span>
              </p>
              <OpenEditorTabButton tab="photos" label="Add your photos" />
            </div>
          ) : (
            <p className="mb-3 rounded-xl border border-line bg-surface px-4 py-3 text-sm leading-relaxed text-ink-soft">
              <strong className="font-semibold text-ink">Your photos are showing</strong> in this draft preview ({media.length} {media.length === 1 ? "photo" : "photos"}).
              {published ? " Republish to update your live website with any changes." : " Publish to put them on your live website."}
            </p>
          )}
          <ClickToEdit><BuilderPreview siteId={site!.id} initialMobile={site!.previewMode === "MOBILE"}>
            <LiveSitePreview key={`${site!.updatedAt.toISOString()}-${site!.template.slug}-${media.map((m) => m.id).join(",")}`} template={site!.template} name={site!.name} category={site!.category} city={site!.city}
              phone={site!.phone} whatsapp={site!.whatsapp} services={site!.services} content={content}
              photos={media.map((m) => `/api/media/${m.id}`)} />
          </BuilderPreview></ClickToEdit>
          <SeoScore />
        </div>
      </div>
      <div className="panel mt-3 px-4 py-3.5 text-sm leading-relaxed xl:shrink-0">
        <p>
          <strong className="font-semibold">Next step:</strong>{" "}
          {published
            ? "make your edits, check this draft preview, then press “Republish website” in the bar above to update your live website."
            : "check this draft preview from top to bottom, then press “Publish website” in the bar above when you are ready to go live."}
        </p>
        <p className="mt-1.5 text-ink-soft">
          {published && site!.subdomain
            ? <>Live address: <strong className="font-semibold text-ink">/site/{site!.subdomain}</strong> — open it with “View live website” above. This preview is your working copy.</>
            : published
              ? "Your website is published. This preview is your working copy until you republish."
              : "Nothing here is visible to customers yet — this is your private draft."}
        </p>
      </div>
      </aside>

      </div>

    </div>
  );
}
