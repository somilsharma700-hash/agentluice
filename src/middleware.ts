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

// Private/auth surfaces keep the strict per-request nonce CSP.
// Public marketing pages are ISR-cached (founder speed fix
// 2026-12-22): a fresh nonce per request forces dynamic rendering
// (Next CSP guide) and made the homepage no-store with 0.45-0.75s
// TTFB. Cached HTML cannot carry a matching nonce, so public pages
// allow inline framework scripts; they hold no session data, and
// every other directive (frame-ancestors, object-src, base-uri,
// form-action, connect-src) stays identical. Auth, dashboard,
// admin, checkout and builder never use the public policy.
const PRIVATE_PATH = /^\/(admin|dashboard|login|signup|checkout|builder|forgot|reset|verify|site)(\/|$)/;
function csp(nonce: string | null) {
  return [
    "default-src 'self'",
    nonce
      ? `script-src 'self' 'nonce-${nonce}' https://checkout.razorpay.com`
      : "script-src 'self' 'unsafe-inline' https://checkout.razorpay.com",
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
  const isPrivate = PRIVATE_PATH.test(req.nextUrl.pathname);
  const nonce = isPrivate ? Buffer.from(crypto.randomUUID()).toString("base64") : null;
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
  if (nonce) {
    headers.set("x-nonce", nonce);
    // Next reads the nonce from the CSP request header and stamps its
    // own framework scripts with it (private surfaces only).
    headers.set("Content-Security-Policy", policy);
  }
  return withCsp(NextResponse.next({ request: { headers } }));
}
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
