import { NextResponse } from "next/server";
import { db, emitEvent } from "@/lib/db";
import { isActive } from "@/lib/status";
import { reserveCap } from "@/lib/ratelimit";
import { clientIp } from "@/lib/auth";
export const dynamic = "force-dynamic";

/* Outcome taps from a published customer website: a visitor tapped
   Call or WhatsApp. Counted for the owner's outcome report as taps —
   never as completed calls or chats, which AgentLuice cannot see.
   Privacy-safe: no visitor data stored, IP used only for rate
   limiting (same shape as /api/funnel). Only a live published site
   (active Website plan, owner not disabled) can record a tap. */
const KINDS = { call: "site-call-tap", whatsapp: "site-whatsapp-tap" } as const;

export async function POST(req: Request) {
  const reader = req.body?.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  if (reader) {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > 1024) return NextResponse.json({ ok: false }, { status: 413 });
      chunks.push(value);
    }
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  const body = (() => { try { return JSON.parse(raw || "{}"); } catch { return {}; } })();
  const kind = String(body?.kind ?? "") as keyof typeof KINDS;
  const subdomain = String(body?.subdomain ?? "").toLowerCase().slice(0, 80);
  if (!KINDS[kind] || !/^[a-z0-9][a-z0-9-]*$/.test(subdomain))
    return NextResponse.json({ ok: false }, { status: 400 });

  const site = await db.site.findFirst({
    where: { subdomain, status: "PUBLISHED" },
    select: { userId: true, user: { select: { disabled: true } } },
  }).catch(() => null);
  if (!site || site.user.disabled) return NextResponse.json({ ok: false }, { status: 404 });
  const sub = await db.subscription.findFirst({
    where: { userId: site.userId, plan: { slug: "website" } },
  }).catch(() => null);
  if (!isActive(sub)) return NextResponse.json({ ok: false }, { status: 404 });

  const ip = await clientIp().catch(() => "unknown");
  if (!(await reserveCap(`site-outcome:${ip}:${subdomain}`, 60, 3600000)))
    return NextResponse.json({ ok: true, capped: true });
  await emitEvent(KINDS[kind], site.userId, subdomain);
  return NextResponse.json({ ok: true });
}
