"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PreviewToggle } from "@/components/client-bits";
import { SitePreview, type SiteContent } from "@/components/site-preview";

type PreviewProps = Parameters<typeof SitePreview>[0];

// Section tabs for the editor. Panels stay MOUNTED and are only hidden:
// autosave, the live preview, the SEO score and click-to-edit all read
// fields by id from the DOM, so unmounting an inactive tab would break
// them (blank autosave payloads, lost basics snapshot, dead preview).
export function revealField(el: HTMLElement | null) {
  if (!el) return;
  const panel = el.closest<HTMLElement>("[data-builder-panel]")?.dataset.builderPanel;
  if (panel) window.dispatchEvent(new CustomEvent("builder-tab", { detail: panel }));
  // Wait a tick so the panel is unhidden before scrolling/focusing —
  // a display:none field cannot take focus.
  window.setTimeout(() => {
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.focus({ preventScroll: true });
  }, panel ? 80 : 0);
}

// A real door from elsewhere on the page (e.g. the live-view
// placeholder note) into one editor tab. Panels stay mounted, so this
// only switches the visible tab and scrolls the editor into view.
export function OpenEditorTabButton({ tab, label }: { tab: string; label: string }) {
  return (
    <button type="button"
      onClick={() => {
        window.dispatchEvent(new CustomEvent("builder-tab", { detail: tab }));
        document.querySelector<HTMLElement>("[data-builder-tablist]")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }}
      className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-accent bg-accent-soft px-4 py-2 text-sm font-semibold text-accent-deep transition-colors hover:bg-accent hover:text-white">
      {label}
    </button>
  );
}

export function EditorTabs({ siteId, initialTab, panels }: {
  siteId: string;
  // Set only when the server knows where the owner must land (field
  // error). Otherwise the last-used tab is restored, so a save/publish
  // redirect does not throw the owner back to the first tab.
  initialTab?: string;
  panels: { id: string; label: string; node: React.ReactNode }[];
}) {
  const [active, setActive] = useState(initialTab ?? panels[0]?.id ?? "");
  const [canScroll, setCanScroll] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const tablistRef = useRef<HTMLDivElement>(null);
  const select = (id: string) => {
    setActive(id);
    try { sessionStorage.setItem(`builder-tab:${siteId}`, id); } catch { /* private mode */ }
  };
  useEffect(() => {
    if (!initialTab) {
      try {
        const saved = sessionStorage.getItem(`builder-tab:${siteId}`);
        if (saved && panels.some((p) => p.id === saved)) setActive(saved);
      } catch { /* private mode */ }
    }
    const onTab = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (panels.some((p) => p.id === id)) select(id);
    };
    window.addEventListener("builder-tab", onTab);
    return () => window.removeEventListener("builder-tab", onTab);
    // panels/siteId are stable for this mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Tab labels must never truncate: the row stays horizontally
  // scrollable at every width (flex-1 only shares spare space, labels
  // keep their full width), a hint appears only when it actually
  // overflows, and the active tab is scrolled fully into view.
  useEffect(() => {
    const el = tablistRef.current;
    if (!el) return;
    const measure = () => setCanScroll(el.scrollWidth > el.clientWidth + 1);
    measure();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    window.addEventListener("resize", measure);
    return () => { ro?.disconnect(); window.removeEventListener("resize", measure); };
  }, [panels.map((p) => p.label).join("|")]);
  useEffect(() => {
    const el = tablistRef.current;
    const btn = el?.querySelector<HTMLButtonElement>(`[data-builder-tab="${active}"]`);
    if (!el || !btn) return;
    const left = el.scrollLeft + (btn.getBoundingClientRect().left - el.getBoundingClientRect().left) - el.clientWidth / 2 + btn.clientWidth / 2;
    el.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  }, [active]);
  return (
    <div ref={rootRef} className="min-w-0 scroll-mt-40 lg:scroll-mt-[9.5rem] xl:scroll-mt-[10rem]">
      {/* Sticky only at xl, below the sticky publish bar (top 4.75rem +
          its height); below that the bar wraps and a fixed offset would
          slide the tabs underneath it. */}
      <div ref={tablistRef} data-builder-tablist role="tablist" aria-label="Website editor sections"
        className="panel flex scroll-mt-64 gap-1.5 overflow-x-auto p-1.5 [scrollbar-width:thin] xl:sticky xl:top-[5.5rem] xl:z-30 xl:scroll-mt-[6rem]"
        onKeyDown={(e) => {
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
          const i = panels.findIndex((p) => p.id === active);
          const next = panels[(i + (e.key === "ArrowRight" ? 1 : panels.length - 1)) % panels.length];
          select(next.id);
          rootRef.current?.querySelector<HTMLButtonElement>(`[data-builder-tab="${next.id}"]`)?.focus();
        }}>
        {panels.map((p) => (
          <button key={p.id} type="button" role="tab" data-builder-tab={p.id}
            aria-selected={active === p.id} aria-controls={`builder-panel-${p.id}`}
            onClick={() => {
              select(p.id);
              rootRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            className={`min-h-11 shrink-0 rounded-full xl:flex-1 px-3.5 py-2 text-note font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:px-4 sm:text-sm xl:px-2.5 xl:text-note ${
              active === p.id ? "bg-accent text-white" : "text-ink-soft hover:bg-accent-soft hover:text-accent-deep"
            }`}>
            {p.label}
          </button>
        ))}
      </div>
      {canScroll && (
        <p className="mt-1.5 text-xs text-ink-soft" aria-hidden>Scroll the tabs sideways to see all sections, including Publish.</p>
      )}
      {panels.map((p) => (
        <div key={p.id} id={`builder-panel-${p.id}`} role="tabpanel" aria-label={p.label}
          data-builder-panel={p.id} hidden={active !== p.id} className="mt-6 space-y-6">
          {p.node}
        </div>
      ))}
    </div>
  );
}

// True live-typing preview: every keystroke in the builder forms updates
// the preview instantly from local state — no save, no refresh, no wait.
// Autosave still persists the draft in the background.
export function LiveSitePreview(initial: PreviewProps) {
  const [props, setProps] = useState<PreviewProps>(initial);
  useEffect(() => {
    const text = (id: string) =>
      (document.getElementById(id) as HTMLInputElement | HTMLTextAreaElement | null)?.value;
    const sync = () => {
      const blocks: Record<string, string> = { ...(initial.content.blocks ?? {}) };
      document.querySelectorAll<HTMLTextAreaElement>('textarea[name^="block__"]')
        .forEach((b) => { blocks[b.name.slice(7)] = b.value; });
      const content: SiteContent = {
        ...initial.content, blocks,
        headline: text("s-head") ?? initial.content.headline,
        about: text("s-about") ?? initial.content.about,
        offers: text("s-offers") ?? initial.content.offers,
      };
      setProps({
        ...initial, content,
        name: text("d-name") || initial.name,
        category: text("d-cat") ?? initial.category,
        city: text("d-city") ?? initial.city,
        phone: text("d-phone") ?? initial.phone,
        whatsapp: text("d-wa") ?? initial.whatsapp,
        services: text("d-services") ?? initial.services,
      });
    };
    document.addEventListener("input", sync);
    return () => document.removeEventListener("input", sync);
    // initial is the server snapshot for this mount; live edits layer on it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <SitePreview {...props} editorEmptyHints />;
}

// Autosave watcher: debounced draft save of the "Your words" fields.
// Manual Save still works; autosave only protects against losing edits.
export function AutosaveWatcher({ siteId, initialUpdatedAt }: { siteId: string; initialUpdatedAt?: string }) {
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error" | "conflict" | "blank" | "basics">("idle");
  const [savedInfo, setSavedInfo] = useState("");
  const baseRef = useRef<string | undefined>(initialUpdatedAt);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const ids = ["s-head", "s-about", "s-offers"];
    const fields = ids.map((id) => document.getElementById(id)).filter(Boolean) as (HTMLInputElement | HTMLTextAreaElement)[];
    const blocks = [...document.querySelectorAll<HTMLTextAreaElement>('textarea[name^="block__"]')];
    let dirty = false;
    // Business-details fields are NOT autosaved (the autosave API only
    // takes draft text). The live preview shows them as typed, so an
    // unsaved basics edit + Publish would publish the OLD name/services
    // while the owner sees the new ones — preview != published. Guard:
    // block other forms until basics are saved with their own button.
    const basicsIds = ["d-name", "d-cat", "d-city", "d-phone", "d-wa", "d-services"];
    const basicsFields = basicsIds.map((id) => document.getElementById(id)).filter(Boolean) as (HTMLInputElement | HTMLTextAreaElement)[];
    const basicsSnapshot = () => basicsFields.map((f) => f.value).join("\u0000");
    const basicsInitial = basicsSnapshot();
    const basicsDirty = () => basicsSnapshot() !== basicsInitial;
    // Blank headline/about: the server keeps the last saved text, so
    // autosave must not claim "saved" and Publish must not snapshot the
    // old text while the preview shows it blank.
    const blankRequired = () => ["s-head", "s-about"].some((id) =>
      !((document.getElementById(id) as HTMLInputElement | HTMLTextAreaElement | null)?.value ?? "").trim());
    let inFlight: Promise<boolean> | null = null;
    let queued = false;
    const payload = () => {
      const val = (id: string) => (document.getElementById(id) as HTMLInputElement | HTMLTextAreaElement | null)?.value ?? "";
      const blockData: Record<string, string> = {};
      for (const b of blocks) blockData[b.name.slice(7)] = b.value;
      return JSON.stringify({ siteId, baseUpdatedAt: baseRef.current, headline: val("s-head"), about: val("s-about"), offers: val("s-offers"), blocks: blockData });
    };
    // Saves are serialized: a second save never overlaps the first, so a
    // slow network cannot make our own earlier save look like another
    // tab's edit (false 409 that permanently stopped autosave).
    const save = (): Promise<boolean> => {
      if (blankRequired()) { setState("blank"); return Promise.resolve(false); }
      if (inFlight) { queued = true; return inFlight.then(() => save()); }
      dirty = false;
      setState("saving");
      inFlight = (async () => {
        const res = await fetch("/api/builder/autosave", {
          method: "POST", headers: { "content-type": "application/json" }, body: payload(),
        }).catch(() => null);
        if (res?.ok) {
          const d = await res.json().catch(() => null);
          if (d?.updatedAt) {
            baseRef.current = d.updatedAt;
            // Keep manual-save forms' guard base current, or our own
            // autosave would make the next manual Save look stale.
            document.querySelectorAll<HTMLInputElement>('input[name="baseUpdatedAt"]')
              .forEach((el) => { el.value = d.updatedAt; });
          }
          if (d?.savedAt) {
            const time = new Date(d.savedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
            setSavedInfo(d?.version ? ` at ${time} (draft v${d.version})` : ` at ${time}`);
          }
          if (!queued && !dirty) setState("saved");
          return true;
        }
        dirty = true; // edits are still unsaved; keepalive/submit flush retries
        setState(res?.status === 409 ? "conflict" : "error");
        return false;
      })().finally(() => { inFlight = null; queued = false; });
      return inFlight;
    };
    const saveKeepalive = () => {
      if (!dirty) return;
      dirty = false;
      void fetch("/api/builder/autosave", {
        method: "POST", headers: { "content-type": "application/json" }, keepalive: true, body: payload(),
      }).catch(() => {});
    };
    const onInput = () => {
      dirty = true;
      setState(blankRequired() ? "blank" : "idle");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => { void save(); }, 1500);
    };
    // Flush pending edits BEFORE any other builder form (Publish,
    // suggestions, basics, reorder, restore…) reaches the server.
    // Otherwise Publish could snapshot the previous draft while the
    // owner's last keystrokes were still in the debounce window, and
    // the live site would silently miss them. The text form itself
    // submits the fields, so it needs no flush.
    let flushing = false;
    const onSubmit = (e: SubmitEvent) => {
      const form = e.target as HTMLFormElement;
      if (flushing) return;
      const isBasicsForm = !!form.querySelector("#d-name");
      if (!isBasicsForm && basicsDirty()) {
        e.preventDefault();
        setState("basics");
        const saveBtn = document.querySelector<HTMLButtonElement>("#d-name")?.closest("form")?.querySelector<HTMLButtonElement>('button[type="submit"]');
        revealField(saveBtn ?? null);
        return;
      }
      if (!form.querySelector("#s-head") && !form.querySelector('input[name="suggestion"]') && blankRequired()) {
        e.preventDefault();
        setState("blank");
        revealField(document.getElementById("s-head"));
        return;
      }
      // Manual text Save submits the fields itself, but must not race an
      // in-flight autosave (older payload landing after = lost edit).
      if (form.querySelector("#s-head")) {
        if (!inFlight) return;
        e.preventDefault();
        flushing = true;
        void inFlight.then(() => { flushing = false; form.requestSubmit(); });
        return;
      }
      if (!dirty && !inFlight) return;
      // Saving basics must not be held hostage by a blank headline:
      // the blank guard still blocks Publish itself.
      if (isBasicsForm && blankRequired() && !inFlight) return;
      e.preventDefault();
      flushing = true;
      if (timer.current) clearTimeout(timer.current);
      void save().then((ok) => {
        flushing = false;
        // On conflict/error do not publish stale text; the status line
        // above already tells the owner to refresh / save manually.
        if (ok) form.requestSubmit();
      });
    };
    const onHide = () => { if (document.visibilityState === "hidden") saveKeepalive(); };
    const onRetry = () => { dirty = true; void save(); };
    window.addEventListener("builder-autosave-retry", onRetry);
    [...fields, ...blocks].forEach((f) => f.addEventListener("input", onInput));
    const onBasicsInput = () => { if (basicsDirty()) setState("basics"); };
    basicsFields.forEach((f) => f.addEventListener("input", onBasicsInput));
    document.addEventListener("submit", onSubmit, true);
    window.addEventListener("pagehide", saveKeepalive);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      if (timer.current) clearTimeout(timer.current);
      saveKeepalive();
      document.removeEventListener("submit", onSubmit, true);
      window.removeEventListener("builder-autosave-retry", onRetry);
      window.removeEventListener("pagehide", saveKeepalive);
      document.removeEventListener("visibilitychange", onHide);
      [...fields, ...blocks].forEach((f) => f.removeEventListener("input", onInput));
      basicsFields.forEach((f) => f.removeEventListener("input", onBasicsInput));
    };
  }, [siteId]);
  return (
    <p className={`text-sm ${state === "error" || state === "conflict" || state === "blank" ? "font-medium text-danger" : state === "basics" ? "font-medium text-warn" : "text-ink-soft"}`} role="status" aria-live="polite">
      {state === "saving" && "Autosaving draft…"}
      {state === "saved" && `Draft autosaved${savedInfo}. Version history keeps earlier drafts.`}
      {state === "error" && <>Autosave could not save.{" "}
        <button type="button" className="font-semibold text-accent-deep underline underline-offset-4"
          onClick={() => window.dispatchEvent(new Event("builder-autosave-retry"))}>Retry autosave</button>
        {" "}or use Save edits below.</>}
      {state === "conflict" && "This draft changed in another tab, so autosave stopped to protect the newer edit. Refresh this page to continue."}
      {state === "blank" && "Headline and About cannot be empty. Add text again — until then, your last saved words stay on the draft and publishing is paused."}
      {state === "basics" && "Business details changed. Press \u201cSave business details\u201d in the Business details tab before publishing, so the live website matches this preview."}
      {state === "idle" && "Text edits autosave as a draft. Business details save with their own button. Publishing is always your choice."}
    </p>
  );
}

export function MediaUpload({ siteId }: { siteId: string }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const input = e.currentTarget.querySelector<HTMLInputElement>('input[name="file"]');
        const files = [...(input?.files ?? [])].slice(0, 10);
        if (!files.length) return;
        setBusy(true); setMsg("");
        let uploaded = 0;
        let firstError = "";
        // One request per photo: a single bad file never loses the rest,
        // and the server quota/validation stays per-photo.
        for (const original of files) {
          let file: File = original;
          // Phone photos are 3-5MB; shrink in the browser before upload so
          // owners never hit the 512KB server cap on a normal photo.
          if (file.size > 480 * 1024) {
            try {
              const bmp = await createImageBitmap(file);
              const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
              const canvas = document.createElement("canvas");
              canvas.width = Math.round(bmp.width * scale);
              canvas.height = Math.round(bmp.height * scale);
              canvas.getContext("2d")?.drawImage(bmp, 0, 0, canvas.width, canvas.height);
              const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.8));
              if (blob && blob.size < file.size)
                file = new File([blob], original.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
            } catch { /* server cap message will guide the owner */ }
          }
          const fd = new FormData();
          fd.set("siteId", siteId);
          fd.set("file", file);
          const res = await fetch("/api/media", { method: "POST", body: fd }).catch(() => null);
          if (res?.ok) uploaded++;
          else if (!firstError) {
            const data = res ? await res.json().catch(() => ({})) : {};
            firstError = data.error || "Upload failed. Please try again.";
          }
          setMsg(`Uploading… ${uploaded} of ${files.length} done.`);
        }
        setBusy(false);
        if (uploaded) router.refresh();
        setMsg(uploaded === files.length
          ? `${uploaded} photo${uploaded === 1 ? "" : "s"} uploaded — now showing in your draft. Publish to put them live.`
          : `${uploaded} of ${files.length} uploaded. ${firstError}`);
      }}
      className="flex flex-wrap items-center gap-3"
    >
      <input type="file" name="file" accept="image/jpeg,image/png,image/webp" required multiple
        aria-label="Upload images (JPG, PNG or WebP, up to 10 at a time; large phone photos are shrunk automatically)" className="max-w-full text-sm" />
      <button type="submit" disabled={busy}
        className="min-h-11 rounded-full border border-line-strong bg-surface px-4 py-2 text-sm font-semibold disabled:opacity-60">
        {busy ? "Uploading…" : "Upload photos"}
      </button>
      {msg && <p className="w-full text-sm text-ink-soft" role="status">{msg}</p>}
    </form>
  );
}

// Responsive preview with persisted mode (desktop/mobile survives reload).
// Full-screen draft preview: native Fullscreen API on the preview
// frame; where the browser has no element fullscreen (iPhone Safari),
// the frame becomes a fixed full-viewport overlay instead. Either way
// Esc / the same button exits, and the live preview stays mounted.
const OVERLAY = ["fixed", "inset-0", "z-50", "flex", "flex-col", "rounded-none", "bg-paper"];
export function FullscreenPreviewButton() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const sync = () => setOn(Boolean(document.fullscreenElement) || Boolean(document.getElementById("preview")?.classList.contains("fixed")));
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  const toggle = async () => {
    const el = document.getElementById("preview");
    if (!el) return;
    if (document.fullscreenElement) { await document.exitFullscreen().catch(() => {}); return; }
    if (el.classList.contains("fixed")) {
      el.classList.remove(...OVERLAY); document.body.style.overflow = ""; setOn(false); return;
    }
    try {
      if (!el.requestFullscreen) throw new Error("unsupported");
      await el.requestFullscreen();
    } catch {
      el.classList.add(...OVERLAY); document.body.style.overflow = "hidden"; setOn(true);
    }
  };
  return (
    <button type="button" onClick={toggle} aria-pressed={on}
      className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent-deep">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {on
          ? <path d="M8 3v5H3M16 3v5h5M8 21v-5H3M16 21v-5h5" />
          : <path d="M3 8V3h5M21 8V3h-5M3 16v5h5M21 16v5h-5" />}
      </svg>
      {on ? "Exit full screen" : "Full screen"}
    </button>
  );
}

export function BuilderPreview({ siteId, initialMobile, children }: {
  siteId: string; initialMobile: boolean; children: React.ReactNode;
}) {
  return (
    <PreviewToggle initialMobile={initialMobile}
      onModeChange={(mobile) => {
        void fetch("/api/builder/autosave", {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ siteId, previewMode: mobile ? "MOBILE" : "DESKTOP" }),
        }).catch(() => {});
      }}>
      {children}
    </PreviewToggle>
  );
}

function MediaAction({ id, method, label, busyLabel, doneLabel, body, disabled }: {
  id: string; method: "DELETE" | "PATCH"; label: string; busyLabel: string; doneLabel: string;
  body?: Record<string, string>; disabled?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [failed, setFailed] = useState(false);
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button type="button" disabled={busy || disabled}
        className="min-h-11 font-semibold text-accent-deep underline underline-offset-4 disabled:opacity-40 disabled:no-underline"
        onClick={async () => {
          setBusy(true); setMsg(""); setFailed(false);
          const res = await fetch(`/api/media/${id}`, {
            method,
            ...(body ? { headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {}),
          }).catch(() => null);
          setBusy(false);
          if (res?.ok) { setMsg(doneLabel); router.refresh(); }
          else { setFailed(true); setMsg("That did not work. Tap to try again."); }
        }}>
        {busy ? busyLabel : failed ? `Retry: ${label}` : label}
      </button>
      {msg && <span role="status" className={`text-note font-medium ${failed ? "text-danger" : "text-success"}`}>{msg}</span>}
    </span>
  );
}

export function MediaDelete({ id }: { id: string }) {
  return <MediaAction id={id} method="DELETE" label="Delete" busyLabel="Deleting…" doneLabel="Deleted." />;
}

export function MediaMakeMain({ id }: { id: string }) {
  return <MediaAction id={id} method="PATCH" label="Make main photo" busyLabel="Setting…" doneLabel="Main photo set." />;
}

export function MediaMove({ id, direction, disabled }: { id: string; direction: "up" | "down"; disabled?: boolean }) {
  return <MediaAction id={id} method="PATCH" disabled={disabled}
    label={direction === "up" ? "Move up" : "Move down"}
    busyLabel="Moving…" doneLabel="Order saved. Publish to put it live."
    body={{ action: "move", direction }} />;
}

export function MediaRename({ id, filename }: { id: string; filename: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(filename.replace(/\.[^.]+$/, ""));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  if (!open) return (
    <button type="button" onClick={() => setOpen(true)}
      className="min-h-11 font-semibold text-accent-deep underline underline-offset-4">Rename</button>
  );
  return (
    <form className="inline-flex flex-wrap items-center gap-2" onSubmit={async (e) => {
      e.preventDefault();
      setBusy(true); setMsg("");
      const res = await fetch(`/api/media/${id}`, {
        method: "PATCH", headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "rename", filename: name }),
      }).catch(() => null);
      setBusy(false);
      if (res?.ok) { setOpen(false); router.refresh(); }
      else {
        const data = res ? await res.json().catch(() => ({})) : {};
        setMsg(data.error || "Rename failed. Try again.");
      }
    }}>
      <label className="sr-only" htmlFor={`rename-${id}`}>Photo name</label>
      <input id={`rename-${id}`} value={name} onChange={(e) => setName(e.target.value)}
        maxLength={80} required className="min-h-11 max-w-full rounded-lg border border-line-strong bg-surface px-3 text-sm outline-none focus:border-accent" />
      <button type="submit" disabled={busy}
        className="min-h-11 font-semibold text-accent-deep underline underline-offset-4 disabled:opacity-60">
        {busy ? "Saving…" : "Save name"}
      </button>
      <button type="button" onClick={() => setOpen(false)}
        className="min-h-11 font-semibold text-ink-soft underline underline-offset-4">Cancel</button>
      {msg && <span role="status" className="text-note text-danger">{msg}</span>}
    </form>
  );
}

// Click-to-edit: clicking a section in the draft preview jumps to its
// field in "Your words" and focuses it. Template-first scope: sections
// are the template's own, text is the owner's.
export function ClickToEdit({ children }: { children: React.ReactNode }) {
  const [selected, setSelected] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    rootRef.current?.querySelectorAll<HTMLElement>("[data-edit-section]").forEach((el) => {
      el.tabIndex = 0;
      el.setAttribute("role", "button");
      el.setAttribute("aria-label", `Edit ${el.dataset.editSection} section`);
    });
  }, [children]);
  const activate = (name: string) => {
    setSelected(name);
    const slug = name.toLowerCase().replace(/[^a-z]+/g, "-");
    const fieldId = name === "Offers" ? "s-offers" : name === "Services" ? "d-services" : name === "Hero" ? "s-head" : `s-block-${slug}`;
    revealField(document.getElementById(fieldId));
  };
  return (
    <div>
      <p className="mb-2 text-sm text-ink-soft" role="status" aria-live="polite">
        {selected ? `Editing: ${selected}` : "Tip: click or tab to any section in the draft preview to edit it."}
      </p>
      <div ref={rootRef} onClick={(e) => {
        const el = (e.target as HTMLElement).closest<HTMLElement>("[data-edit-section]");
        if (el) activate(el.dataset.editSection ?? "");
      }} onKeyDown={(e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        const el = (e.target as HTMLElement).closest<HTMLElement>("[data-edit-section]");
        if (el) { e.preventDefault(); activate(el.dataset.editSection ?? ""); }
      }} className="[&_[data-edit-section]]:cursor-pointer [&_[data-edit-section]:hover]:outline-2 [&_[data-edit-section]:hover]:outline-dashed [&_[data-edit-section]:hover]:outline-accent/60 [&_[data-edit-section]]:outline-offset-4">
        {children}
      </div>
    </div>
  );
}

// Live SEO readiness score for the draft: plain checks on the owner's
// own words (headline, about, services, city, phone, WhatsApp, offers).
// Updates as they type; it is guidance, not a Google ranking promise.
export function SeoScore() {
  const [checks, setChecks] = useState<{ label: string; ok: boolean; tip: string }[]>([]);
  useEffect(() => {
    const val = (id: string) =>
      (document.getElementById(id) as HTMLInputElement | HTMLTextAreaElement | null)?.value?.trim() ?? "";
    const compute = () => {
      const head = val("s-head"), about = val("s-about"), services = val("d-services");
      const city = val("d-city"), phone = val("d-phone"), wa = val("d-wa"), offers = val("s-offers");
      const name = val("d-name"), cat = val("d-cat");
      setChecks([
        { label: "Business name and category", ok: name.length >= 2 && cat.length >= 2, tip: "Add your business name and what you do." },
        { label: "Headline says what and where", ok: head.length >= 25 && (!city || head.toLowerCase().includes(city.toLowerCase()) || cat.length > 0), tip: "Write a clear headline, e.g. best salon in your city." },
        { label: "About text is detailed", ok: about.length >= 120, tip: "Write 2-3 lines about your business and experience." },
        { label: "Services listed with prices", ok: services.split("\n").filter(Boolean).length >= 3, tip: "List at least 3 services, one per line." },
        { label: "City added for local search", ok: city.length >= 2, tip: "Add your city so nearby customers find you." },
        { label: "Phone number added", ok: phone.replace(/\D/g, "").length >= 10, tip: "Add a 10-digit phone number." },
        { label: "WhatsApp number added", ok: wa.replace(/\D/g, "").length >= 10, tip: "Add WhatsApp so customers can message you." },
        { label: "Offer or highlight added", ok: offers.length >= 10, tip: "Add a current offer or your best highlight." },
      ]);
    };
    compute();
    document.addEventListener("input", compute);
    return () => document.removeEventListener("input", compute);
  }, []);
  const done = checks.filter((c) => c.ok).length;
  const pct = checks.length ? Math.round((done / checks.length) * 100) : 0;
  return (
    <section aria-label="SEO readiness" className="panel mt-4 p-5">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-body font-semibold tracking-tight">Google readiness score</h2>
        <p className="text-sm font-semibold text-accent-deep tabular-nums">{pct}/100</p>
      </div>
      <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-paper-deep" role="progressbar"
        aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Google readiness score">
        <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${pct}%` }} />
      </div>
      <ul className="mt-3 space-y-2">
        {checks.map((c) => (
          <li key={c.label} className="flex items-start gap-2.5 text-sm">
            <span aria-hidden className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-micro font-bold ${c.ok ? "bg-accent-soft text-accent-deep" : "border border-line-strong text-ink-faint"}`}>
              {c.ok ? "✓" : "!"}
            </span>
            <span>
              <span className={c.ok ? "font-medium" : "font-semibold"}>{c.label}</span>
              {!c.ok && <span className="block text-note text-ink-soft">{c.tip}</span>}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs leading-relaxed text-ink-soft">
        Checks your details for Google. No ranking is promised.
      </p>
    </section>
  );
}
