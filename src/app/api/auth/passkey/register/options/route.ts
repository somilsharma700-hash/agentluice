import { NextResponse } from "next/server";
import { generateRegistrationOptions } from "@simplewebauthn/server";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { rpId, saveChallenge, ipRateOk } from "@/lib/easy-auth";
export async function POST() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });
  if (user.mustChangePassword) return NextResponse.json({ error: "Change your temporary password first." }, { status: 403 });
  if (!(await ipRateOk("pk-reg", 20))) return NextResponse.json({ error: "Too many attempts. Wait 15 minutes." }, { status: 429 });
  if ((await db.passkey.count({ where: { userId: user.id } })) >= 10)
    return NextResponse.json({ error: "Passkey limit reached. Remove an old passkey first." }, { status: 400 });
  const existing = await db.passkey.findMany({ where: { userId: user.id }, select: { credentialId: true, transports: true } });
  const options = await generateRegistrationOptions({
    rpName: "Agent Louis", rpID: rpId(),
    userName: user.email, userDisplayName: user.name,
    userID: new TextEncoder().encode(user.id),
    attestationType: "none",
    excludeCredentials: existing.map((c) => ({ id: c.credentialId, transports: JSON.parse(c.transports || "[]") })),
    authenticatorSelection: { residentKey: "preferred", userVerification: "required" },
  });
  await saveChallenge("passkey-register", options.challenge, user.id);
  return NextResponse.json(options);
}
