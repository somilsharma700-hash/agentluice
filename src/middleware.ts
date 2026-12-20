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

export function middleware(req: NextRequest) {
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
        return NextResponse.rewrite(url);
      }
    } else {
      url.pathname = `/site/host:${host}`;
      return NextResponse.rewrite(url);
    }
  }

  if ((path.startsWith("/dashboard") || path.startsWith("/admin")) && !req.cookies.get("al_session")?.value) {
    const url = req.nextUrl.clone();
    const next = path + req.nextUrl.search;
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("next", next);
    return NextResponse.redirect(url);
  }
  const headers = new Headers(req.headers);
  headers.set("x-pathname", path + req.nextUrl.search);
  return NextResponse.next({ request: { headers } });
}
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
