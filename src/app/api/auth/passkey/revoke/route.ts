import { NextRequest, NextResponse } from "next/server";
import { currentUser, mustChangePasswordBlocked } from "@/lib/auth";
import { db, audit } from "@/lib/db";
import { reauthOk } from "@/lib/easy-auth";
export async function POST(req: NextRequest) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });
  if (mustChangePasswordBlocked(user)) return NextResponse.json({ error: "Change your temporary password first." }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  if (!(await reauthOk(user.id, user.sessionId, String(body.credential ?? ""))))
    return NextResponse.json({ error: "Confirm it is you: enter your password or authenticator code." }, { status: 403 });
  const del = await db.passkey.deleteMany({ where: { id: String(body.id ?? ""), userId: user.id } });
  if (del.count) await audit(user.email, "passkey-revoked", "", user.id);
  return NextResponse.json({ ok: del.count === 1 });
}
