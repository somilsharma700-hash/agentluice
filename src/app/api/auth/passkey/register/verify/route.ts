import { NextRequest, NextResponse } from "next/server";
import { verifyRegistrationResponse } from "@simplewebauthn/server";
import { currentUser } from "@/lib/auth";
import { db, audit } from "@/lib/db";
import { rpId, expectedOrigins, consumeChallenge, challengeFromClientData, b64url, reauthOk } from "@/lib/easy-auth";
export async function POST(req: NextRequest) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });
  if (user.mustChangePassword) return NextResponse.json({ error: "Change your temporary password first." }, { status: 403 });
  const body = await req.json().catch(() => null);
  if (!(await reauthOk(user.id, user.sessionId, String(body?.credential ?? ""))))
    return NextResponse.json({ error: "Confirm it is you: enter your password or authenticator code, then add the passkey." }, { status: 403 });
  const challenge = challengeFromClientData(body?.response?.response?.clientDataJSON ?? "");
  const row = challenge ? await consumeChallenge("passkey-register", challenge) : null;
  if (!row || row.userId !== user.id) return NextResponse.json({ error: "Passkey setup expired. Try again." }, { status: 400 });
  try {
    const v = await verifyRegistrationResponse({
      response: body.response, expectedChallenge: challenge,
      expectedOrigin: expectedOrigins(), expectedRPID: rpId(), requireUserVerification: true,
    });
    if (!v.verified) return NextResponse.json({ error: "Passkey could not be verified." }, { status: 400 });
    const info = v.registrationInfo;
    await db.passkey.create({ data: {
      userId: user.id, credentialId: info.credential.id,
      publicKey: b64url(info.credential.publicKey), counter: info.credential.counter,
      transports: JSON.stringify(info.credential.transports ?? []),
      deviceType: info.credentialDeviceType, backedUp: info.credentialBackedUp,
      label: String(body.label ?? "Passkey").slice(0, 60) || "Passkey",
    }});
    await audit(user.email, "passkey-added", "", user.id);
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ error: "Passkey could not be added. It may already exist on this device." }, { status: 400 }); }
}
