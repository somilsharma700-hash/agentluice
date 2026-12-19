import { NextResponse } from "next/server";
import { emitEvent } from "@/lib/db";
import { reserveCap } from "@/lib/ratelimit";
import { clientIp } from "@/lib/auth";
export const dynamic = "force-dynamic";
// Privacy-safe first-party funnel: allowlisted page names only, no PII,
// no cookies, IP used only for rate limiting and never stored.
const PAGES = new Set(["home", "plans", "templates", "checkout", "signup", "contact"]);
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const page = String(body.page ?? "");
  if (!PAGES.has(page)) return NextResponse.json({ ok: false }, { status: 400 });
  const ip = await clientIp().catch(() => "unknown");
  if (!(await reserveCap(`funnel:${ip}`, 60, 3600000))) return NextResponse.json({ ok: true, capped: true });
  await emitEvent("pageview", undefined, page);
  return NextResponse.json({ ok: true });
}
