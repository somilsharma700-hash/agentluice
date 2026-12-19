import { NextRequest, NextResponse } from "next/server";
import { verifyAuthenticationResponse } from "@simplewebauthn/server";
import { db } from "@/lib/db";
import { recordAttempt, safeNext } from "@/lib/auth";
import { rpId, expectedOrigins, consumeChallenge, challengeFromClientData, fromB64url, finishLogin, ipRateOk } from "@/lib/easy-auth";
import { cookies } from "next/headers";
import { hashToken } from "@/lib/auth";
export async function POST(req: NextRequest) {
  if (!(await ipRateOk("pk-verify", 30))) return NextResponse.json({ error: "Too many attempts. Wait 15 minutes." }, { status: 429 });
  const body = await req.json().catch(() => null);
  const credId = String(body?.response?.id ?? "");
  const challenge = challengeFromClientData(body?.response?.response?.clientDataJSON ?? "");
  const jar = await cookies();
  const bound = jar.get("al_pk")?.value; jar.delete({ name: "al_pk", path: "/" });
  const row = challenge && bound === hashToken(challenge) ? await consumeChallenge("passkey-login", challenge) : null;
  const generic = NextResponse.json({ error: "Passkey login failed. Use email and password." }, { status: 400 });
  if (!row || !credId) return generic;
  const passkey = await db.passkey.findUnique({ where: { credentialId: credId }, include: { user: true } });
  if (!passkey || passkey.user.disabled) return generic;
  try {
    const v = await verifyAuthenticationResponse({
      response: body.response, expectedChallenge: challenge,
      expectedOrigin: expectedOrigins(), expectedRPID: rpId(),
      credential: { id: passkey.credentialId, publicKey: fromB64url(passkey.publicKey), counter: passkey.counter, transports: JSON.parse(passkey.transports || "[]") },
      requireUserVerification: true,
    });
    if (!v.verified || !v.authenticationInfo.userVerified) throw new Error("not verified");
    await db.passkey.update({ where: { id: passkey.id }, data: { counter: v.authenticationInfo.newCounter, lastUsedAt: new Date(), backedUp: v.authenticationInfo.credentialBackedUp } });
    await recordAttempt(passkey.user.email, "LOGIN", true);
    const dest = await finishLogin(passkey.user, "passkey", body.remember !== false, safeNext(body.next));
    return NextResponse.json({ ok: true, redirect: dest });
  } catch { return generic; }
}
