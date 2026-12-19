"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PreviewToggle } from "@/components/client-bits";
import { SitePreview, type SiteContent } from "@/components/site-preview";

type PreviewProps = Parameters<typeof SitePreview>[0];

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
  return <SitePreview {...props} />;
}

// Autosave watcher: debounced draft save of the "Your words" fields.
// Manual Save still works; autosave only protects against losing edits.
export function AutosaveWatcher({ siteId }: { siteId: string }) {
  const seq = useRef(0);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const ids = ["s-head", "s-about", "s-offers"];
    const fields = ids.map((id) => document.getElementById(id)).filter(Boolean) as (HTMLInputElement | HTMLTextAreaElement)[];
    const blocks = [...document.querySelectorAll<HTMLTextAreaElement>('textarea[name^="block__"]')];
    const save = async () => {
      const my = ++seq.current;
      setState("saving");
      const val = (id: string) => (document.getElementById(id) as HTMLInputElement | HTMLTextAreaElement | null)?.value ?? "";
      const blockData: Record<string, string> = {};
      for (const b of blocks) blockData[b.name.slice(7)] = b.value;
      const res = await fetch("/api/builder/autosave", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ siteId, headline: val("s-head"), about: val("s-about"), offers: val("s-offers"), blocks: blockData }),
      }).catch(() => null);
      if (my !== seq.current) return; // stale save finished late; ignore
      setState(res?.ok ? "saved" : "error");
      // No router.refresh: LiveSitePreview already shows every keystroke,
      // and a refresh mid-typing could clobber the field being edited.
    };
    const onInput = () => {
      setState("idle");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(save, 1500);
    };
    [...fields, ...blocks].forEach((f) => f.addEventListener("input", onInput));
    return () => {
      if (timer.current) clearTimeout(timer.current);
      [...fields, ...blocks].forEach((f) => f.removeEventListener("input", onInput));
    };
  }, [siteId]);
  return (
    <p className="text-sm text-ink-soft" role="status" aria-live="polite">
      {state === "saving" && "Autosaving draft…"}
      {state === "saved" && "Draft autosaved. Version history keeps earlier drafts."}
      {state === "error" && "Autosave could not save. Use Save edits below."}
      {state === "idle" && "Edits autosave as a draft. Publishing is always your choice."}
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
        const fd = new FormData(e.currentTarget);
        fd.set("siteId", siteId);
        // Phone photos are 3-5MB; shrink in the browser before upload so
        // owners never hit the 512KB server cap on a normal photo.
        const file = fd.get("file");
        if (file instanceof File && file.size > 480 * 1024) {
          try {
            const bmp = await createImageBitmap(file);
            const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
            const canvas = document.createElement("canvas");
            canvas.width = Math.round(bmp.width * scale);
            canvas.height = Math.round(bmp.height * scale);
            canvas.getContext("2d")?.drawImage(bmp, 0, 0, canvas.width, canvas.height);
            const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.8));
            if (blob && blob.size < file.size) fd.set("file", new File([blob], "photo.jpg", { type: "image/jpeg" }));
          } catch { /* server cap message will guide the owner */ }
        }
        setBusy(true); setMsg("");
        const res = await fetch("/api/media", { method: "POST", body: fd }).catch(() => null);
        const data = res ? await res.json().catch(() => ({})) : {};
        setBusy(false);
        if (res?.ok) { setMsg("Photo uploaded — it now shows in your website preview. Publish to put it live."); router.refresh(); }
        else setMsg(data.error || "Upload failed. Please try again.");
      }}
      className="flex flex-wrap items-center gap-3"
    >
      <input type="file" name="file" accept="image/jpeg,image/png,image/webp" required
        aria-label="Upload an image (JPG, PNG or WebP; large phone photos are shrunk automatically)" className="text-sm" />
      <button type="submit" disabled={busy}
        className="min-h-11 rounded-full border border-line-strong bg-surface px-4 py-2 text-sm font-semibold disabled:opacity-60">
        {busy ? "Uploading…" : "Upload image"}
      </button>
      {msg && <p className="w-full text-sm text-ink-soft" role="status">{msg}</p>}
    </form>
  );
}

// Responsive preview with persisted mode (desktop/mobile survives reload).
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

export function MediaDelete({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button type="button" disabled={busy}
      className="font-semibold text-accent-deep underline underline-offset-4 disabled:opacity-60"
      onClick={async () => {
        setBusy(true);
        await fetch(`/api/media/${id}`, { method: "DELETE" }).catch(() => {});
        router.refresh();
      }}>
      {busy ? "Deleting…" : "Delete"}
    </button>
  );
}

export function MediaMakeMain({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button type="button" disabled={busy}
      className="font-semibold text-accent-deep underline underline-offset-4 disabled:opacity-60"
      onClick={async () => {
        setBusy(true);
        await fetch(`/api/media/${id}`, { method: "PATCH" }).catch(() => {});
        router.refresh();
      }}>
      {busy ? "Setting…" : "Make main photo"}
    </button>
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
    const field = document.getElementById(fieldId) as HTMLInputElement | HTMLTextAreaElement | null;
    if (field) { field.scrollIntoView({ behavior: "smooth", block: "center" }); field.focus({ preventScroll: true }); }
  };
  return (
    <div>
      <p className="mb-2 text-sm text-ink-soft" role="status" aria-live="polite">
        {selected ? `Editing: ${selected}` : "Tip: click or tab to any section in the preview to edit it."}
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
