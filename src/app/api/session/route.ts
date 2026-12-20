import { NextResponse } from "next/server";
import { currentUser, mustChangePasswordBlocked } from "@/lib/auth";
export const dynamic = "force-dynamic";
export async function GET() {
  const user = await currentUser();
  return NextResponse.json({ role: mustChangePasswordBlocked(user) ? null : user?.role ?? null }, { headers: { "cache-control": "no-store" } });
}
