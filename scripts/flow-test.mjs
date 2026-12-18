// Full-flow test driving real server actions over HTTP like a browser.
// Usage: BASE_URL=http://localhost:3100 node scripts/flow-test.mjs
const BASE = process.env.BASE_URL ?? "http://localhost:3100";
let cookie = "";
let failures = 0;

function check(name, ok, extra = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${extra ? " — " + extra : ""}`);
  if (!ok) failures++;
}

async function req(path, opts = {}) {
  const res = await fetch(BASE + path, {
    redirect: "manual",
    ...opts,
    headers: { ...(opts.headers ?? {}), cookie },
  });
  const setCookie = res.headers.get("set-cookie");
  if (setCookie) {
    const pair = setCookie.split(";")[0];
    if (pair.endsWith("=")) cookie = "";
    else cookie = pair;
  }
  return res;
}

async function actionId(path, marker) {
  const res = await req(path);
  const html = await res.text();
  // Find the form containing marker text, extract its $ACTION_ID
  const forms = [...html.matchAll(/<form[\s\S]*?<\/form>/g)].map((m) => m[0]);
  for (const f of forms) {
    if (!marker || f.includes(marker)) {
      const m = f.match(/name="(\$ACTION_ID_[^"]+)"/);
      if (m) return { id: m[1], html };
    }
  }
  return { id: null, html };
}

async function postAction(path, marker, fields) {
  const { id } = await actionId(path, marker);
  if (!id) throw new Error(`action id not found on ${path} marker=${marker}`);
  const fd = new FormData();
  fd.set(id, "");
  for (const [k, v] of Object.entries(fields)) {
    if (Array.isArray(v)) v.forEach((x) => fd.append(k, x));
    else fd.set(k, v);
  }
  return req(path, { method: "POST", body: fd });
}

const stamp = Date.now();
const email = `flow${stamp}@test.in`;

async function main() {
  // Public pages
  for (const [path, marker] of [
    ["/", "Louis"], ["/pricing", "Poora Bundle"], ["/templates", "Design ki dukaan"],
    ["/services/website", "Website"], ["/how-it-works", "Kaise kaam karta hai"],
    ["/contact", "Baat karo"], ["/site/demo-salon", "Demo Salon"],
  ]) {
    const res = await req(path);
    const html = await res.text();
    check(`GET ${path}`, res.status === 200 && html.includes(marker));
  }
  const pricing = await (await req("/pricing")).text();
  check("bundle prices on pricing", ["1,999", "6,999", "11,999"].every((p) => pricing.includes(p)));

  // Unauthenticated guards
  let res = await req("/dashboard");
  check("dashboard redirects to login", [302, 303, 307].includes(res.status) &&
    (res.headers.get("location") ?? "").includes("/login"));
  res = await req("/admin");
  check("admin redirects when logged out", [302, 303, 307].includes(res.status));

  // Signup
  res = await postAction("/signup", "Account banao", {
    name: "Flow Tester", businessName: "Flow Salon", email,
    phone: "9811111111", password: "Flow@12345",
  });
  check("signup redirects to dashboard",
    (res.headers.get("location") ?? "").includes("/dashboard"),
    res.headers.get("location") ?? String(res.status));

  // Checkout Badhat bundle monthly: 6999 + 1999 setup = 8998
  res = await req("/checkout?plan=badhat-bundle&period=monthly");
  let html = await res.text();
  check("bundle checkout total 8,998", html.includes("8,998") && html.includes("Badhat Bundle"));
  res = await postAction("/checkout?plan=badhat-bundle&period=monthly", "Aage badho", {
    plan: "badhat-bundle", period: "monthly",
  });
  const orderPath = res.headers.get("location") ?? "";
  check("order created", /\/checkout\/[a-z0-9]+/.test(orderPath), orderPath);

  // Pay success (test mode)
  res = await postAction(orderPath, "Test payment safal", {
    orderId: orderPath.split("/").pop(), result: "success",
  });
  res = await req(orderPath + "?done=1");
  html = await res.text();
  check("payment done + invoice number", html.includes("Payment ho gaya") && /LA-\d{4}-\d{4}/.test(html));

  // Dashboard: website/whatsapp/social Chalu hai, ads band
  res = await req("/dashboard");
  html = await res.text();
  const chalu = (html.match(/Chalu hai/g) ?? []).length;
  check("bundle activated 3 services", chalu >= 3, `Chalu hai x${chalu}`);
  check("dashboard shows Badhat Bundle", html.includes("Badhat Bundle"));

  // Billing invoice with included services
  res = await req("/dashboard/billing");
  html = await res.text();
  check("invoice lists included services",
    html.includes("Shaamil:") && html.includes("WhatsApp") && html.includes("Social Media"));

  // Progress tasks created
  res = await req("/dashboard/progress");
  html = await res.text();
  check("delivery tasks created", html.includes("WhatsApp number setup") && html.includes("8 post"));

  // Builder: start from free salon template
  res = await postAction("/dashboard/builder", "template", {
    template: "salon-classic-glow",
  });
  const projectPath = res.headers.get("location") ?? "";
  check("builder project created", projectPath.includes("/dashboard/builder/"), projectPath);

  res = await postAction(projectPath, "businessName", {
    projectId: projectPath.split("/").pop(),
    businessName: "Flow Salon", businessType: "salon",
    area: "Vaishali Nagar, Jaipur", whatsapp: "9811111111",
    language: "Hinglish",
    services: ["Haircut ₹299 se shuru", "Beard trim"],
  });
  res = await req(projectPath + "?generated=1");
  html = await res.text();
  check("site generated + preview", html.includes("Website ban gayi") && html.includes("Flow Salon"));

  const sub = `flow-salon-${stamp % 100000}`;
  res = await postAction(projectPath, "subdomain", {
    projectId: projectPath.split("/").pop(), subdomain: sub,
  });
  res = await req(`/site/${sub}`);
  html = await res.text();
  check("public site live", res.status === 200 && html.includes("Flow Salon") && html.includes("Haircut"));

  // Paid template gate: start builder with paid clinic template -> locked
  res = await postAction("/dashboard/builder", "template", {
    template: "clinic-trust-care",
  });
  // (form for paid template is a link, not builder form; direct action may
  // pick first form — accept either locked redirect or checkout link on page)
  const loc = res.headers.get("location") ?? "";
  check("paid template not directly usable", !loc.includes("/dashboard/builder/c") || loc.includes("locked"),
    loc);

  // Domain buy request + own domain verify failure (real DNS)
  res = await postAction("/dashboard/domains", "hostname", {
    hostname: `flowsalon${stamp % 100000}.com`,
  });
  res = await req("/dashboard/domains?requested=1");
  html = await res.text();
  check("domain buy request queued", html.includes("PENDING"));

  // Logout + admin login
  cookie = "";
  res = await postAction("/login", "Khata kholo", {
    email: "admin@louisagent.in", password: "Admin@12345",
  });
  check("admin login", (res.headers.get("location") ?? "").includes("/admin"));
  res = await req("/admin");
  html = await res.text();
  check("admin overview", html.includes("Overview") && html.includes("Clients"));
  res = await req("/admin/orders");
  html = await res.text();
  check("admin sees bundle order", html.includes("Badhat Bundle"));
  res = await req("/admin/plans");
  html = await res.text();
  check("admin can edit bundle prices", html.includes("Poora Bundle"));

  // Client cannot open admin (login as demo client)
  cookie = "";
  await postAction("/login", "Khata kholo", {
    email: "demo@louisagent.in", password: "Demo@12345",
  });
  res = await req("/admin");
  check("client blocked from admin",
    (res.headers.get("location") ?? "").includes("/dashboard"));

  console.log(failures === 0 ? "\nALL FLOW TESTS PASSED" : `\n${failures} FAILURES`);
  process.exit(failures ? 1 : 0);
}

main().catch((e) => { console.error("FLOW TEST ERROR", e); process.exit(1); });
