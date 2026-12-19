// Media upload validation — pure functions, unit-tested in acceptance suite.
// Defence in depth: size cap, extension allowlist, MIME allowlist AND
// magic-byte sniffing (a renamed executable must never pass as an image).
// SVG is deliberately rejected in Phase 1 (script-bearing format).
export const MAX_MEDIA_BYTES = 512 * 1024;
export const MAX_MEDIA_PER_USER = 50;

const TYPES: Record<string, { mime: string; exts: string[]; magic: (b: Uint8Array) => boolean }> = {
  jpeg: {
    mime: "image/jpeg", exts: ["jpg", "jpeg"],
    magic: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  png: {
    mime: "image/png", exts: ["png"],
    magic: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  },
  webp: {
    mime: "image/webp", exts: ["webp"],
    magic: (b) =>
      String.fromCharCode(...b.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...b.slice(8, 12)) === "WEBP",
  },
};

export type MediaVerdict =
  | { ok: true; mime: string; ext: string }
  | { ok: false; reason: string };

export function validateMedia(filename: string, declaredMime: string, bytes: Uint8Array): MediaVerdict {
  if (bytes.length === 0) return { ok: false, reason: "The file is empty." };
  if (bytes.length > MAX_MEDIA_BYTES)
    return { ok: false, reason: "Images must be 512 KB or smaller for now. Please compress the image and try again." };
  const ext = (filename.split(".").pop() ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
  for (const t of Object.values(TYPES)) {
    if (!t.exts.includes(ext)) continue;
    if (declaredMime && declaredMime !== t.mime)
      return { ok: false, reason: "That file type does not match its contents." };
    if (!t.magic(bytes))
      return { ok: false, reason: "That file is not a valid image of the type it claims to be." };
    return { ok: true, mime: t.mime, ext };
  }
  return { ok: false, reason: "Only JPG, PNG or WebP images are supported." };
}

/** Safe display filename: basename only, no path/control characters. */
export function safeFilename(name: string): string {
  return name.split(/[\\/]/).pop()!.replace(/[^\w.\- ]/g, "").slice(0, 80) || "image";
}
