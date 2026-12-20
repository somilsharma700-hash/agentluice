#!/usr/bin/env node
// Builder undo/redo + autosave + photo management E2E (local test mode).
// Signup -> draft -> edit A -> edit B -> undo (A) -> redo (B);
// upload two photos -> move second up -> rename -> order verified.
import { jar, req, act, formId, ok, summary, dec, loc, signup } from "./test-helpers.mjs";

const stamp = Date.now();
async function loginOrSignup(j, email, envEmail, envPassword) {
  if (envEmail && envPassword) {
    const h = await (await req(j, "/login")).text();
    return act(j, "/login", formId(h, 'name="password"'),
      { email: envEmail, password: envPassword, next: "/dashboard" });
  }
  return signup(j, email);
}
const A = jar();
let r = await loginOrSignup(A, `history-${stamp}@example.com`,
  process.env.FLOW_CLIENT_EMAIL, process.env.FLOW_CLIENT_PASSWORD);
ok("client session", [302, 303].includes(r.status) && !dec(r).includes("error="), dec(r));

let html = await (await req(A, "/dashboard/builder?template=salon-classic")).text();
r = await act(A, "/dashboard/builder?template=salon-classic", formId(html, 'name="services"'), {
  template: "salon-classic", name: "History Salon", category: "Salon & Spa", city: "Jaipur",
  phone: "9999999999", whatsapp: "9999999999", services: "Haircut\nFacial", idem: `history-site-${stamp}`,
});
const sitePath = loc(r).split("?")[0];
const siteId = sitePath.split("/").pop();
ok("draft created", /\/dashboard\/builder\/.+/.test(sitePath), loc(r));

const baseOf = (h) => h.match(/name="baseUpdatedAt" value="([^"]+)"/)?.[1] ?? "";
async function saveHeadline(headline) {
  html = await (await req(A, sitePath)).text();
  return act(A, sitePath, formId(html, 'name="headline"'), {
    siteId, baseUpdatedAt: baseOf(html), headline,
    about: "History Salon in Jaipur for haircuts, facials and honest prices every day.",
    offers: "",
  });
}
r = await saveHeadline("Headline Alpha for History Salon");
ok("edit A saved", !dec(r).includes("error="), dec(r));
r = await saveHeadline("Headline Beta for History Salon");
ok("edit B saved", !dec(r).includes("error="), dec(r));

// Autosave API returns version + savedAt (UI shows both).
html = await (await req(A, sitePath)).text();
const auto = await req(A, "/api/builder/autosave", {
  method: "POST", headers: { "content-type": "application/json" },
  body: JSON.stringify({
    siteId, headline: "Headline Beta for History Salon",
    about: "History Salon in Jaipur for haircuts, facials and honest prices every day.",
    offers: "", blocks: {},
  }),
});
const autoData = await auto.json().catch(() => ({}));
ok("autosave ok with version", auto.ok && typeof autoData.version === "number" && !!autoData.savedAt,
  JSON.stringify(autoData).slice(0, 120));

// Undo -> Alpha, Redo -> Beta.
html = await (await req(A, sitePath)).text();
ok("redo disabled before undo", html.includes("Redo becomes available right after an undo."));
r = await act(A, sitePath, formId(html, "Undo last draft change"), { siteId });
ok("undo accepted", dec(r).includes("Undone"), dec(r));
html = await (await req(A, sitePath)).text();
ok("undo restored Alpha", html.includes("Headline Alpha for History Salon"));
ok("current draft label shown", html.includes("Current draft"));
r = await act(A, sitePath, formId(html, ">Redo<") ?? formId(html, "Redo"), { siteId });
ok("redo accepted", dec(r).includes("Redone"), dec(r));
html = await (await req(A, sitePath)).text();
ok("redo restored Beta", html.includes("Headline Beta for History Salon"));

// Photos: upload two, move second up, rename it, verify order.
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=",
  "base64");
async function upload(name) {
  const fd = new FormData();
  fd.set("siteId", siteId);
  fd.set("file", new File([png], name, { type: "image/png" }));
  const res = await req(A, "/api/media", { method: "POST", body: fd });
  return { res, data: await res.json().catch(() => ({})) };
}
const up1 = await upload("first-photo.png");
const up2 = await upload("second-photo.png");
ok("two photos uploaded", up1.res.ok && up2.res.ok, `${up1.res.status}/${up2.res.status}`);
const secondId = up2.data.asset?.id;
ok("second photo id returned", !!secondId);

let patch = await req(A, `/api/media/${secondId}`, {
  method: "PATCH", headers: { "content-type": "application/json" },
  body: JSON.stringify({ action: "move", direction: "up" }),
});
ok("move photo up", patch.ok, String(patch.status));
patch = await req(A, `/api/media/${secondId}`, {
  method: "PATCH", headers: { "content-type": "application/json" },
  body: JSON.stringify({ action: "rename", filename: "Salon front" }),
});
const patchData = await patch.json().catch(() => ({}));
ok("rename keeps extension", patch.ok && patchData.filename === "Salon front.png", JSON.stringify(patchData));
html = await (await req(A, sitePath)).text();
ok("renamed photo now first", html.indexOf("Salon front.png") > -1 &&
  html.indexOf("Salon front.png") < html.indexOf("first-photo.png"));
ok("move controls present", html.includes("Move up") && html.includes("Move down") && html.includes("Rename"));

// Cross-account: a stranger cannot move or rename the photo.
const B = jar();
await loginOrSignup(B, `history-other-${stamp}@example.com`,
  process.env.FLOW_OTHER_EMAIL, process.env.FLOW_OTHER_PASSWORD);
patch = await req(B, `/api/media/${secondId}`, {
  method: "PATCH", headers: { "content-type": "application/json" },
  body: JSON.stringify({ action: "rename", filename: "Stolen" }),
});
ok("cross-account rename refused", patch.status === 404, String(patch.status));

summary();
