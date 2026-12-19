import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { generateAuthenticationOptions } from "@simplewebauthn/server";
import { rpId, saveChallenge, ipRateOk } from "@/lib/easy-auth";
import { hashToken, cookieSecure } from "@/lib/auth";
export async function POST() {
  if (!(await ipRateOk("pk-login", 30))) return NextResponse.json({ error: "Too many attempts. Wait 15 minutes." }, { status: 429 });
  const options = await generateAuthenticationOptions({ rpID: rpId(), userVerification: "required" });
  await saveChallenge("passkey-login", options.challenge);
  const jar = await cookies();
  jar.set("al_pk", hashToken(options.challenge), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 300, secure: cookieSecure() });
  return NextResponse.json(options);
}
