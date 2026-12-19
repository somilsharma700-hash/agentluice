import { NextRequest, NextResponse } from "next/server";
import { createHash, randomBytes } from "crypto";
import { cookies } from "next/headers";
import { googleConfigured, googleRedirectUri, ipRateOk } from "@/lib/easy-auth";
import { safeNext, cookieSecure } from "@/lib/auth";

export async function GET(req: NextRequest) {
  if (!googleConfigured())
    return NextResponse.redirect(new URL("/login?error=" + encodeURIComponent("Google login is not connected yet. Please log in with email and password."), req.url));
  if (!(await ipRateOk("google", 30))) return NextResponse.redirect(new URL("/login?error=" + encodeURIComponent("Too many attempts. Wait 15 minutes."), req.url));
  const state = randomBytes(24).toString("base64url");
  const nonce = randomBytes(24).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const jar = await cookies();
  const opts = { httpOnly: true, sameSite: "lax" as const, path: "/", maxAge: 600, secure: cookieSecure() };
  jar.set("al_oauth", JSON.stringify({ state, nonce, verifier, next: safeNext(req.nextUrl.searchParams.get("next")), remember: req.nextUrl.searchParams.get("remember") !== "0" }), opts);
  const u = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  u.searchParams.set("client_id", process.env.GOOGLE_CLIENT_ID!);
  u.searchParams.set("redirect_uri", googleRedirectUri());
  u.searchParams.set("response_type", "code");
  u.searchParams.set("scope", "openid email profile");
  u.searchParams.set("state", state); u.searchParams.set("nonce", nonce);
  u.searchParams.set("code_challenge", challenge); u.searchParams.set("code_challenge_method", "S256");
  u.searchParams.set("prompt", "select_account");
  return NextResponse.redirect(u);
}
