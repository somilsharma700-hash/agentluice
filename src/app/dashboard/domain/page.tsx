import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { domainAction, checkDomainAction, deleteDomainAction } from "@/lib/pdf-actions";
import { HONEST } from "@/lib/status";
import { appUrl } from "@/lib/integrations";
import { Badge, Notice, Table, Th, Td, inputCls, btnGhost, Eyebrow } from "@/components/ui";
import { CopyButton, IdemField, SubmitButton } from "@/components/client-bits";
export const metadata = { title: "Domain setup — AgentLuice" };
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const [domains, sites] = await Promise.all([
    db.domain.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
    db.site.findMany({ where: { userId: user.id }, select: { id: true, name: true, subdomain: true, status: true } }),
  ]);
  const ownDomains = domains.filter((d) => d.kind === "OWN");
  const publishedSite = sites.find((s) => s.status === "PUBLISHED" && s.subdomain);
  // Plain client wording for internal statuses; never show raw check notes
  // that carry internal/demo wording.
  const plainStatus = (d: (typeof domains)[number], live: boolean) =>
    d.kind === "SUBDOMAIN" && !live ? "Saved — publish to go live"
    : d.status === "ACTIVE" ? (d.kind === "OWN" ? "Connected" : "Live")
    : d.status === "PENDING_DNS" ? "Waiting for verification"
    : d.status === "PENDING_REGISTRATION" ? "Registration requested"
    : d.status === "FAILED" ? "Check did not pass"
    : d.status === "RELEASED" ? "Removed" : "In progress";
  const clientNote = (note: string | null) =>
    note && !/\b(seed|demo-seed)\b/i.test(note) ? note : null;
  return (
    <div className="rise">
      <Eyebrow>Domain</Eyebrow>
      <div className="mt-2 border-b border-line pb-5">
        <h1 className="display-md">Domain setup</h1>
        <p className="mt-1.5 max-w-xl text-body leading-relaxed text-ink-soft">
          {publishedSite ? (
            <>Your website is live at{" "}
              <Link href={`/site/${publishedSite.subdomain}`} className="font-mono text-note font-semibold text-accent-deep underline">
                {appUrl().replace("https://", "")}/site/{publishedSite.subdomain}
              </Link>
              {" "}— that is the one address to share. Adding your own domain below is optional.</>
          ) : (
            <>Your website link goes live as soon as you publish your website. Adding your own domain is optional — our team helps connect it.</>
          )}
        </p>
      </div>
      {sp.error && <div className="mt-4"><Notice tone="err">{sp.error}</Notice></div>}

      {domains.length > 0 && (
        <section className="panel mt-6 overflow-hidden">
          <h2 className="border-b border-line px-5 py-3.5 text-body font-semibold tracking-tight">Your addresses</h2>
          <ul className="divide-y divide-line px-5">
            {domains.map((d) => {
              const sub = d.host.split(".")[0];
              const linkedSite = sites.find((s) => s.id === d.siteId) ?? sites.find((s) => s.subdomain === sub);
              return (
                <li key={d.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3.5 text-sm">
                  {!(d.kind === "SUBDOMAIN" && linkedSite?.status === "PUBLISHED") && <span className="font-mono text-note font-semibold">{d.kind === "SUBDOMAIN" ? `/site/${sub}` : d.host}</span>}
                  <Badge tone={d.status === "ACTIVE" && !(d.kind === "SUBDOMAIN" && linkedSite?.status !== "PUBLISHED") ? "active" : "pending"}>{plainStatus(d, linkedSite?.status === "PUBLISHED")}</Badge>
                  <span className="text-ink-soft">
                    {d.kind === "SUBDOMAIN"
                      ? linkedSite?.status === "PUBLISHED" ? "Your live address — share this link" : "Saved name — publish your website to make this address live"
                      : d.kind === "BUY" ? "Saved choice — our team will register it in your name and confirm here"
                      : d.status === "ACTIVE" ? "Your own domain — connected to your website"
                      : "Your own domain — not connected yet. Next step: add the verification code below, then press Check connection"}
                    {linkedSite ? ` · ${linkedSite.name}` : ""}
                  </span>
                  {d.kind === "SUBDOMAIN" && linkedSite?.status === "PUBLISHED" && (
                    <Link href={`/site/${sub}`} className="font-semibold text-accent-deep underline">
                      {appUrl().replace("https://", "")}/site/{sub}
                    </Link>
                  )}
                  {clientNote(d.checkNote) && <span className="w-full text-xs text-ink-soft">{clientNote(d.checkNote)}</span>}
                  {d.kind === "OWN" && d.status !== "ACTIVE" && (
                    <form action={checkDomainAction}>
                      <input type="hidden" name="id" value={d.id} />
                      <SubmitButton className="rounded-full border border-line-strong bg-surface text-ink hover:border-accent" pendingLabel="Checking…">
                        Check connection
                      </SubmitButton>
                    </form>
                  )}
                  {d.kind === "SUBDOMAIN" && linkedSite?.status === "PUBLISHED" ? (
                    <span className="ml-auto text-xs text-ink-soft">Kept while your website is published</span>
                  ) : (
                    <form action={deleteDomainAction} className="ml-auto">
                      <input type="hidden" name="id" value={d.id} />
                      <button className={btnGhost} title="Remove this saved address. Your website and plan stay as they are.">Remove saved address</button>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="panel mt-6 p-5">
        <h2 className="font-display text-xl font-semibold tracking-tight">First, one question: do you already have your own domain?</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">Pick the answer that fits — you only need one of these. Your website link works on its own; a domain is optional.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <a href="#domain-link" className="rounded-full border border-line-strong bg-surface px-4 py-2 text-sm font-semibold hover:border-accent">No — use my website link</a>
          <a href="#domain-new" className="rounded-full border border-line-strong bg-surface px-4 py-2 text-sm font-semibold hover:border-accent">No — I want a new domain</a>
          <a href="#domain-own" className="rounded-full border border-line-strong bg-surface px-4 py-2 text-sm font-semibold hover:border-accent">Yes — I already own one</a>
        </div>
      </section>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <section id="domain-link" className="panel panel-hover flex scroll-mt-24 flex-col p-5">
          <Eyebrow>Option 1</Eyebrow>
          <h2 className="mt-2 font-display text-xl font-semibold tracking-tight">Your website link</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            This is your AgentLuice address. Choose the name in your website link, for example{" "}
            <span className="font-mono text-xs">{appUrl().replace("https://", "")}/site/yourbusiness</span>.
            It goes live when you publish your website — no extra setup needed.
          </p>
          {publishedSite ? (
            <div className="mt-4 flex flex-1 flex-col gap-3">
              <p className="rounded-xl border border-accent/25 bg-accent-soft/60 px-4 py-3 text-sm leading-relaxed text-accent-deep">
                Your website is live at{" "}
                <Link href={`/site/${publishedSite.subdomain}`} className="font-mono text-note font-semibold underline">
                  {appUrl().replace("https://", "")}/site/{publishedSite.subdomain}
                </Link>
                {" "}— this is its one address, the link to share. There is nothing else to set up here unless you want your own domain (options below).
              </p>
            </div>
          ) : (
          <form action={domainAction} className="mt-4 flex flex-1 flex-col gap-3 [&>button]:mt-auto">
            <input type="hidden" name="kind" value="SUBDOMAIN" />
            <div>
              <label className="block text-note font-semibold" htmlFor="sub">Name</label>
              <input id="sub" name="subdomain" required className={`${inputCls} mt-1.5`} placeholder="yourbusiness" />
            </div>
            {sites.length > 0 && (
              <div>
                <label className="block text-note font-semibold" htmlFor="sub-site">For website</label>
                <select id="sub-site" name="siteId" className={`${inputCls} mt-1.5`}>
                  <option value="">Any of my websites</option>
                  {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
            )}
            <SubmitButton className="rounded-full" pendingLabel="Saving…">Save website name</SubmitButton>
          </form>
          )}
        </section>

        <section id="domain-new" className="panel panel-hover flex scroll-mt-24 flex-col p-5">
          <Eyebrow>Option 2</Eyebrow>
          <h2 className="mt-2 font-display text-xl font-semibold tracking-tight">Ask us to register a domain</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">{HONEST.domainBuy}</p>
          <form action={domainAction} className="mt-4 flex flex-1 flex-col gap-3 [&>button]:mt-auto">
            <IdemField />
            <input type="hidden" name="kind" value="BUY" />
            <div>
              <label className="block text-note font-semibold" htmlFor="buy">Domain</label>
              <input id="buy" name="domain" required className={`${inputCls} mt-1.5`} placeholder="yourbusiness.com" />
            </div>
            <SubmitButton className="rounded-full" pendingLabel="Saving…">Save domain choice</SubmitButton>
          </form>
        </section>

        <section id="domain-own" className="panel panel-hover flex scroll-mt-24 flex-col p-5">
          <Eyebrow>Option 3</Eyebrow>
          <h2 className="mt-2 font-display text-xl font-semibold tracking-tight">Own domain</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            Already own a domain? Add it here — our team helps finish connecting it to your website.
          </p>
          <form action={domainAction} className="mt-4 flex flex-1 flex-col gap-3 [&>button]:mt-auto">
            <input type="hidden" name="kind" value="OWN" />
            <div>
              <label className="block text-note font-semibold" htmlFor="own">Your domain</label>
              <input id="own" name="domain" required className={`${inputCls} mt-1.5`} placeholder="yourbusiness.com" />
            </div>
            <div>
              <label className="block text-note font-semibold" htmlFor="provider">Where did you buy it?</label>
              <select id="provider" name="provider" className={`${inputCls} mt-1.5`}>
                <option value="Manual DNS">Not sure / somewhere else</option><option>Namecheap</option><option>Cloudflare</option>
                <option>GoDaddy</option><option>Other</option>
              </select>
            </div>
            {sites.length > 0 && (
              <div>
                <label className="block text-note font-semibold" htmlFor="own-site">For website</label>
                <select id="own-site" name="siteId" className={`${inputCls} mt-1.5`}>
                  <option value="">Any of my websites</option>
                  {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
            )}
            <SubmitButton className="rounded-full" pendingLabel="Saving…">Start assisted setup</SubmitButton>
          </form>
        </section>
      </div>

      <details open={ownDomains.length > 0} className="panel mt-6 p-5 sm:p-6">
        <summary className="cursor-pointer list-none">
          <span className="eyebrow">Only if you chose Option 3</span>
          <span className="mt-2 block font-display text-xl font-semibold tracking-tight">Show that this domain is yours</span>
          <span className="mt-1 block text-sm text-ink-soft">{ownDomains.length > 0 ? "Your verification code and the steps to add it are below." : "You can skip this unless you already own a domain — tap to see what is involved."}</span>
        </summary>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          Every domain has a settings page (called DNS) where you show it belongs to you. Add the code
          below there — our team then finishes connecting your domain and confirms when it opens your website.
          Until then, your website link above stays live, so keep sharing that.
        </p>
        {ownDomains.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-sm text-ink-soft">
            Add your domain in Option 3 above to get your code.
          </p>
        ) : ownDomains.map((d) => (
          <div key={d.id} className="mt-5 rounded-xl border border-line bg-surface-2/60 p-4">
            <h3 className="font-mono text-sm font-semibold">{d.host}</h3>
            <Table className="mt-2">
              <thead><tr><Th>Record type</Th><Th>Name</Th><Th>Code to paste</Th><Th><span className="sr-only">Copy</span></Th></tr></thead>
              <tbody>
                <tr>
                  <Td>TXT</Td><Td className="font-mono text-xs">_agentluice</Td>
                  <Td className="font-mono text-xs break-all">agentluice-verify={d.verificationToken}</Td>
                  <Td><CopyButton value={`agentluice-verify=${d.verificationToken}`} /></Td>
                </tr>
              </tbody>
            </Table>
            <ol className="mt-4 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-ink-soft marker:font-mono marker:text-xs marker:text-accent">
              <li>Open the domain settings (DNS) at {d.provider && d.provider !== "Manual DNS" ? d.provider : "the company where you bought the domain"}{d.provider === "Namecheap" ? " (Domain List → Manage → Advanced DNS)" : d.provider === "Cloudflare" ? " (your domain → DNS → Records)" : ""}.</li>
              <li>Add a new record exactly as shown above — type TXT, name _agentluice, and paste the code. Do not change any other records yet.</li>
              <li>Save. It can take up to a few hours to take effect — then press Check connection above.</li>
            </ol>
          </div>
        ))}
        <p className="mt-4 rounded-lg border border-warn/40 bg-warn-soft px-4 py-3 text-sm leading-relaxed text-warn">
          <strong>Do not change your email records</strong> (called MX) — they control your email.
        </p>
        <p className="mt-4 text-sm leading-relaxed text-ink-soft">
          Stuck on this page? Send us a screenshot of your domain settings page through{" "}
          <Link href="/dashboard/support" className="font-semibold text-accent-deep underline">Support</Link>{" "}
          and we will tell you exactly where to paste the code. Never share your password with anyone.
        </p>
      </details>
    </div>
  );
}
