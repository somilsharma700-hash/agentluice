import { NextResponse, type NextRequest } from "next/server";

// Host-based serving for published customer sites, plus the auth gate.
// - <name>.<ROOT_DOMAIN> (default agentluice.site) serves /site/<name>
// - any other non-platform host (client's own domain) serves
//   /site/host:<host>, resolved against the Domain table in the page.
//   Code is ready; it goes live only when the domain's DNS points here
//   and the host is added to the Vercel project (user/Vercel step).
// Checkout is guest-visible; guests hitting protected pages go to login
// with a return-to. A present-but-invalid session is re-checked
// server-side by requireUser().
const ROOT_DOMAIN = (process.env.ROOT_DOMAIN || "agentluice.site").toLowerCase();
const RESERVED = new Set(["www", "app", "admin", "api", "mail"]);

function csp(nonce: string) {
  return [
    "default-src 'self'",
    // Nonce-based: inline scripts run only with this per-request nonce;
    // no 'unsafe-inline' for scripts any more. 'self' stays because
    // statically prerendered pages (privacy/terms/…) ship framework
    // scripts without a nonce — 'strict-dynamic' would block them
    // (verified locally). Razorpay host kept for checkout loader.
    `script-src 'self' 'nonce-${nonce}' https://checkout.razorpay.com`,
    // Styles still need unsafe-inline (Tailwind + inline style attrs).
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self' data:",
    "connect-src 'self' https://api.razorpay.com https://checkout.razorpay.com https://lumberjack.razorpay.com",
    "frame-src https://api.razorpay.com https://checkout.razorpay.com https://www.google.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join("; ");
}

export function middleware(req: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const policy = csp(nonce);
  const withCsp = (res: NextResponse) => {
    res.headers.set("Content-Security-Policy", policy);
    return res;
  };
  const host = (req.headers.get("host") || "").toLowerCase().split(":")[0];
  const path = req.nextUrl.pathname;
  const isAsset = path.startsWith("/_next") || path.startsWith("/api") || /\.[a-z0-9]+$/i.test(path);
  const isPlatform =
    !host || host === "localhost" || host.endsWith(".vercel.app") ||
    host === ROOT_DOMAIN || host === `www.${ROOT_DOMAIN}`;

  if (!isAsset && !isPlatform) {
    const url = req.nextUrl.clone();
    if (host.endsWith(`.${ROOT_DOMAIN}`)) {
      const sub = host.slice(0, -(ROOT_DOMAIN.length + 1));
      if (sub && !sub.includes(".") && !RESERVED.has(sub)) {
        url.pathname = `/site/${sub}`;
        return withCsp(NextResponse.rewrite(url));
      }
    } else {
      url.pathname = `/site/host:${host}`;
      return withCsp(NextResponse.rewrite(url));
    }
  }

  if ((path.startsWith("/dashboard") || path.startsWith("/admin")) && !req.cookies.get("al_session")?.value) {
    const url = req.nextUrl.clone();
    const next = path + req.nextUrl.search;
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("next", next);
    return withCsp(NextResponse.redirect(url));
  }
  const headers = new Headers(req.headers);
  headers.set("x-pathname", path + req.nextUrl.search);
  headers.set("x-nonce", nonce);
  // Next reads the nonce from the CSP request header and stamps its own
  // framework scripts with it.
  headers.set("Content-Security-Policy", policy);
  return withCsp(NextResponse.next({ request: { headers } }));
}
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
