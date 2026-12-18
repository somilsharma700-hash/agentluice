import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { BRIEF_SECTIONS } from "@/lib/consultant";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const ws = await db.workspace.findFirst({ where: { id, ownerId: user.id }, include: { brief: true } });
  if (!ws || !ws.brief) return new Response("Brief not found.", { status: 404 });
  let sections: Record<string, string> = {};
  try { sections = JSON.parse(ws.brief.sections); } catch { sections = {}; }
  const header = [
    `# ${ws.title} — Business Brief v${ws.brief.version}`,
    "",
    "> Prepared with Louis Agent from the information you provided.",
    "> How to read the labels: [Stated by you] = you said it; it has not been externally verified. [Inferred] = a reasoned guess, not yet checked. [Unknown] = not known yet; a next test is attached instead of an invented number.",
    "",
  ].join("\n");
  const md = header +
    BRIEF_SECTIONS.map((s) => `## ${s.label}\n\n${sections[s.key] ?? ""}\n`).join("\n") +
    `\n---\nLouis Agent · Business Brief v${ws.brief.version} · Turn a business idea or growth plan into a clear, decision-ready brief.\n`;
  return new Response(md, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="louis-agent-brief-v${ws.brief.version}.md"`,
      "Cache-Control": "private, no-store",
    },
  });
}
