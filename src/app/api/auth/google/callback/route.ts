import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { googleConfigured, googleRedirectUri, googleUser, finishLogin } from "@/lib/easy-auth";
import { recordAttempt, signupIpCapped } from "@/lib/auth";
import { db } from "@/lib/db";

const JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));
const fail = (req: NextRequest, m: string) =>
  NextResponse.redirect(new URL("/login?error=" + encodeURIComponent(m), req.url));

export async function GET(req: NextRequest) {
  if (!googleConfigured()) return fail(req, "Google login is not connected yet.");
  const jar = await cookies();
  const raw = jar.get("al_oauth")?.value; jar.delete({ name: "al_oauth", path: "/" });
  let saved: any = null; try { saved = JSON.parse(raw ?? ""); } catch { /* */ }
  const code = req.nextUrl.searchParams.get("code") ?? "";
  const state = req.nextUrl.searchParams.get("state") ?? "";
  if (!saved || !code || state !== saved.state) return fail(req, "Google login could not be verified. Please try again.");
  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, redirect_uri: googleRedirectUri(), grant_type: "authorization_code", code_verifier: saved.verifier }),
    });
    if (!tokenRes.ok) return fail(req, "Google login failed. Please try again.");
    const tokens = await tokenRes.json();
    const { payload } = await jwtVerify(tokens.id_token, JWKS, {
      issuer: ["https://accounts.google.com", "accounts.google.com"],
      audience: process.env.GOOGLE_CLIENT_ID!,
    });
    if (payload.nonce !== saved.nonce) return fail(req, "Google login could not be verified. Please try again.");
    const email = String(payload.email ?? "").toLowerCase();
    if (!payload.sub || !email || payload.email_verified !== true)
      return fail(req, "Your Google email is not verified, so we cannot log you in with it.");
    const existing = await db.user.findFirst({ where: { OR: [{ googleSub: payload.sub }, { email }] }, select: { id: true } });
    if (!existing && await signupIpCapped())
      return fail(req, "Too many accounts created from this connection today. Please try again tomorrow.");
    const user = await googleUser(payload.sub, email, String(payload.name ?? ""));
    if (!user) { await recordAttempt(email, "LOGIN", false); return fail(req, "Google login failed. Please contact support."); }
    await recordAttempt(email, "LOGIN", true);
    const dest = await finishLogin(user, "google", saved.remember !== false, saved.next ?? "");
    return NextResponse.redirect(new URL(dest, req.url));
  } catch { return fail(req, "Google login failed. Please try again."); }
}
