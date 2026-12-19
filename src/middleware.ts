import { NextResponse, type NextRequest } from "next/server";

// Checkout is guest-visible (price summary first, account at payment step).
// Guests hitting protected pages are sent to login with a return-to that
// preserves the plan/template they chose. A present-but-invalid session is
// still re-checked server-side by requireUser().
export function middleware(req: NextRequest) {
  if (!req.cookies.get("al_session")?.value) {
    const url = req.nextUrl.clone();
    const next = req.nextUrl.pathname + req.nextUrl.search;
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("next", next);
    return NextResponse.redirect(url);
  }
  const headers = new Headers(req.headers);
  headers.set("x-pathname", req.nextUrl.pathname + req.nextUrl.search);
  return NextResponse.next({ request: { headers } });
}
export const config = { matcher: ["/dashboard/:path*", "/admin/:path*"] };
