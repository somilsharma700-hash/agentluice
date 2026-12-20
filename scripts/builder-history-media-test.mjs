#!/usr/bin/env node
// Builder history/media guards: redo, undo-walk, photo move/rename,
// multi-upload and autosave retry must not silently regress.
// Static checks always run; unauth API checks run when BASE_URL is set.
import { readFileSync } from "node:fs";

let p = 0, f = 0;
const ok = (name, cond) => { console.log(`${cond ? "PASS" : "FAIL"} ${name}`); cond ? p++ : f++; };
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const actions = read("src/lib/pdf-actions.ts");
ok("redo action exists", actions.includes("export async function redoSiteAction"));
ok("redo only after undo", actions.includes("Nothing to redo. Redo works right after an undo."));
ok("undo walks backwards not toggle", actions.includes("Undo must walk backwards, not toggle"));
ok("redo snapshots before redo", actions.includes('"Before redo"') && actions.includes("Redo to version"));

const page = read("src/app/dashboard/builder/[siteId]/page.tsx");
ok("redo button wired with disabled state", page.includes("redoSiteAction") && page.includes("disabled={!canRedo}"));
ok("current draft + live labels", page.includes("Current draft") && page.includes("Live now"));
ok("photo move + rename controls", page.includes("MediaMove") && page.includes("MediaRename"));

const tools = read("src/app/dashboard/builder/[siteId]/builder-tools.tsx");
ok("multi-photo upload", tools.includes("multiple") && tools.includes("slice(0, 10)"));
ok("autosave saved time + version", tools.includes("draft v") && tools.includes("savedInfo"));
ok("autosave retry button", tools.includes("Retry autosave") && tools.includes("builder-autosave-retry"));

const media = read("src/app/api/media/[id]/route.ts");
ok("media move action owner-scoped", media.includes('body.action === "move"') && media.includes("userId: user.id"));
ok("media rename preserves extension", media.includes('body.action === "rename"') && media.includes("extension is preserved"));
ok("media move transactional reorder", media.includes("db.$transaction(reordered.map"));

if (process.env.BASE_URL) {
  const base = process.env.BASE_URL.replace(/\/+$/, "");
  const patch = await fetch(`${base}/api/media/no-such-id`, {
    method: "PATCH", headers: { "content-type": "application/json" },
    body: JSON.stringify({ action: "move", direction: "up" }),
  });
  ok("unauth media move refused", [401, 403].includes(patch.status), );
  const autosave = await fetch(`${base}/api/builder/autosave`, {
    method: "POST", headers: { "content-type": "application/json" }, body: "{}",
  });
  ok("unauth autosave refused", [401, 403].includes(autosave.status));
}

console.log(`${p} passed, ${f} failed`);
process.exit(f ? 1 : 0);
