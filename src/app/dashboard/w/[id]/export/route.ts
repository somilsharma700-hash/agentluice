import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { BRIEF_SECTIONS } from "@/lib/consultant";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const ws = await db.workspace.findFirst({ where: { id, ownerId: user.id }, include: { brief: true } });
  if (!ws || !ws.brief) return new Response("Brief nahi mila", { status: 404 });
  const sections: Record<string, string> = JSON.parse(ws.brief.sections);
  const md = `# ${ws.title} — Business Brief v${ws.brief.version}\n\n` +
    BRIEF_SECTIONS.map((s) => `## ${s.label}\n\n${sections[s.key] ?? ""}\n`).join("\n") +
    `\n---\nAgentLuice se banaya gaya. Verified/Inferred/Unknown labels dhyaan se padho.\n`;
  return new Response(md, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="agentluice-brief-v${ws.brief.version}.md"`,
    },
  });
}
