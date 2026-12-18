import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { parseJson } from "@/lib/core";
import { Notice, TestModeBadge, inputCls, labelCls } from "@/components/ui";
import {
  generateSiteAction, refineSiteAction, publishSiteAction,
} from "@/lib/actions";
import type { SiteContent } from "@/lib/generator";

export const dynamic = "force-dynamic";

export default async function BuilderProject({
  params, searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const project = await db.builderProject.findFirst({
    where: { id, userId: user.id }, include: { template: true },
  });
  if (!project) notFound();
  const answers = parseJson<Record<string, unknown>>(project!.answers, {});
  const rawContent = parseJson<SiteContent | null>(project!.content, null);
  const content = rawContent?.businessName ? rawContent : null;
  const chips = parseJson<string[]>(project!.template.chips, []);
  const selected = new Set((answers.services as string[]) ?? []);
  const elapsedMin = Math.max(
    1, Math.round((Date.now() - project!.startedAt.getTime()) / 60000),
  );

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-black">
          {project!.name} <span className="text-base font-normal text-ink-soft">
            · {project!.template.name} design · {elapsedMin} minute hue (target ~9)
          </span>
        </h1>
        {project!.status === "PUBLISHED" && (
          <span className="stamp text-teal-deep">Live hai</span>
        )}
      </div>
      {sp.generated && <div className="mt-4"><Notice>Website ban gayi — neeche preview dekho, sudhaaro, phir live karo.</Notice></div>}
      {sp.published && (
        <div className="mt-4"><Notice>
          Badhai ho, website live hai:{" "}
          <Link href={`/site/${project!.subdomain}`} className="underline">
            /site/{project!.subdomain}
          </Link>{" "}
          — ye link WhatsApp par share karo.
        </Notice></div>
      )}
      {sp.error === "subdomain" && <div className="mt-4"><Notice tone="err">Ye naam nahi chalega — chhote akshar, number aur dash use karo, kuch naam reserved hain.</Notice></div>}
      {sp.error === "taken" && <div className="mt-4"><Notice tone="err">Ye naam kisi aur ne le liya hai, doosra chuno.</Notice></div>}
      {sp.error === "1" && <div className="mt-4"><Notice tone="err">6 zaroori jawab poore bharo.</Notice></div>}

      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="font-display text-2xl font-black">1. Taiyaar jawab do</h2>
          <p className="mt-1 text-sm text-ink-soft">
            Sirf 6 zaroori jawab. Baaki chaaho to bharo, nahi to hum taiyaar
            likhai laga denge. <TestModeBadge>Test mode generator</TestModeBadge>
          </p>
          <form action={generateSiteAction} className="receipt mt-4 space-y-4 rounded-xl p-6">
            <input type="hidden" name="projectId" value={project!.id} />
            <div>
              <label className={labelCls}>Dukaan ka naam *</label>
              <input name="businessName" required className={inputCls}
                defaultValue={String(answers.businessName ?? user.businessName ?? "")} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Dukaan kis cheez ki hai *</label>
                <input name="businessType" required className={inputCls}
                  defaultValue={String(answers.businessType ?? project!.template.businessType)} />
              </div>
              <div>
                <label className={labelCls}>Area / sheher *</label>
                <input name="area" required className={inputCls}
                  defaultValue={String(answers.area ?? "")} placeholder="Malviya Nagar, Jaipur" />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls}>WhatsApp number *</label>
                <input name="whatsapp" required className={inputCls}
                  defaultValue={String(answers.whatsapp ?? user.phone ?? "")} />
              </div>
              <div>
                <label className={labelCls}>Website ki bhasha *</label>
                <select name="language" className={inputCls}
                  defaultValue={String(answers.language ?? "Hinglish")}>
                  <option>Hinglish</option><option>Hindi</option><option>English</option>
                </select>
              </div>
            </div>
            <div>
              <label className={labelCls}>Services chuno (taiyaar jawab) *</label>
              <div className="flex flex-wrap gap-2">
                {chips.map((chip) => (
                  <label key={chip} className="cursor-pointer rounded-full border border-line bg-white px-3 py-1.5 text-sm has-checked:border-teal-deep has-checked:bg-teal-deep/10">
                    <input type="checkbox" name="services" value={chip}
                      defaultChecked={selected.has(chip)} className="mr-1" />
                    {chip}
                  </label>
                ))}
              </div>
            </div>
            <div>
              <label className={labelCls}>Headline (chaaho to)</label>
              <input name="headline" className={inputCls}
                defaultValue={String(answers.headline ?? "")} />
            </div>
            <div>
              <label className={labelCls}>Dukaan ke baare me (chaaho to)</label>
              <textarea name="about" rows={3} className={inputCls}
                defaultValue={String(answers.about ?? "")} />
            </div>
            <div>
              <label className={labelCls}>Khulne ka samay (chaaho to)</label>
              <input name="timing" className={inputCls}
                defaultValue={String(answers.timing ?? "")}
                placeholder="Roz subah 10 se raat 9" />
            </div>
            <button className="w-full rounded-full bg-brick px-6 py-3 font-bold text-white">
              {content ? "Dobara banao" : "Website banao"}
            </button>
          </form>

          {content && (
            <>
              <h2 className="mt-8 font-display text-2xl font-black">2. Sudhaaro</h2>
              <form action={refineSiteAction} className="receipt mt-4 space-y-4 rounded-xl p-6">
                <input type="hidden" name="projectId" value={project!.id} />
                <div><label className={labelCls}>Headline</label>
                  <input name="headline" className={inputCls} defaultValue={content.headline} /></div>
                <div><label className={labelCls}>Dukaan ke baare me</label>
                  <textarea name="about" rows={3} className={inputCls} defaultValue={content.about} /></div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div><label className={labelCls}>Samay</label>
                    <input name="timing" className={inputCls} defaultValue={content.timing} /></div>
                  <div><label className={labelCls}>WhatsApp number</label>
                    <input name="whatsapp" className={inputCls} defaultValue={content.whatsapp} /></div>
                </div>
                <button className="rounded-full bg-ink px-6 py-2.5 font-bold text-paper">Sudhaar save karo</button>
              </form>

              <h2 className="mt-8 font-display text-2xl font-black">3. Live karo</h2>
              <form action={publishSiteAction} className="receipt mt-4 space-y-4 rounded-xl p-6">
                <input type="hidden" name="projectId" value={project!.id} />
                <div>
                  <label className={labelCls}>Website ka naam (subdomain)</label>
                  <div className="flex items-center gap-1">
                    <input name="subdomain" required className={inputCls}
                      defaultValue={project!.subdomain ?? ""} placeholder="meri-dukaan" />
                    <span className="whitespace-nowrap text-sm text-ink-soft">.louisagent</span>
                  </div>
                  <p className="mt-1 text-xs text-ink-soft">
                    Apna .com domain jodna hai to{" "}
                    <Link href="/dashboard/domains" className="font-bold text-teal-deep underline">
                      Website ka naam wale page
                    </Link>{" "}par jao.
                  </p>
                </div>
                <button className="w-full rounded-full bg-teal-deep px-6 py-3 font-bold text-white">
                  Live karo
                </button>
              </form>
            </>
          )}
        </section>

        <section>
          <h2 className="font-display text-2xl font-black">Preview</h2>
          {!content ? (
            <p className="receipt mt-4 rounded-xl p-6 text-ink-soft">
              Jawab bharte hi website ka preview yahan dikhega.
            </p>
          ) : (
            <div className="mt-4 space-y-6">
              {(["Computer", "Phone"] as const).map((device) => (
                <div key={device}>
                  <p className="mb-2 text-sm font-bold text-ink-soft">{device} par aisi dikhegi</p>
                  <div className={device === "Phone" ? "mx-auto max-w-[360px]" : ""}>
                    <SiteRender content={content} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export function SiteRender({ content }: { content: SiteContent }) {
  const p = content.palette;
  return (
    <div className="overflow-hidden rounded-xl border border-line" style={{ background: p.bg, color: p.ink }}>
      <div className="flex items-center justify-between px-5 py-3" style={{ borderBottom: `3px solid ${p.accent}` }}>
        <b className="font-display text-lg">{content.businessName}</b>
        <a href={`https://wa.me/91${content.whatsapp.replace(/\D/g, "").slice(-10)}`}
          className="rounded-full px-4 py-1.5 text-sm font-bold text-white" style={{ background: p.accent }}>
          WhatsApp karo
        </a>
      </div>
      <div className="px-5 py-8">
        <p className="text-xs font-bold uppercase tracking-widest" style={{ color: p.accent }}>
          {content.businessType} · {content.area}
        </p>
        <h1 className="mt-2 font-display text-3xl font-black leading-tight">{content.headline}</h1>
        <p className="mt-3 leading-relaxed opacity-80">{content.about}</p>
        <p className="mt-3 text-sm font-bold">Samay: {content.timing}</p>
        <h2 className="mt-8 font-display text-xl font-black">Hamari services</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {content.services.map((s) => (
            <div key={s.title} className="rounded-lg p-4" style={{ background: `${p.accent}14` }}>
              <b>{s.title}</b>
              <p className="mt-1 text-sm opacity-75">{s.detail}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 rounded-lg p-5 text-center text-white" style={{ background: p.accent }}>
          <p className="font-display text-xl font-black">Booking ke liye WhatsApp karo</p>
          <p className="mt-1 text-sm opacity-90">{content.whatsapp} · {content.area}</p>
        </div>
        <p className="mt-6 text-center text-xs opacity-60">
          {content.businessName} · Louis Agent par bani website
        </p>
      </div>
    </div>
  );
}
