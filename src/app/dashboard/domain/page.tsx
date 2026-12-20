import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { domainAction, checkDomainAction, deleteDomainAction } from "@/lib/pdf-actions";
import { label, DOMAIN_LABEL, HONEST } from "@/lib/status";
import { appUrl } from "@/lib/integrations";
import { Badge, Notice, Table, Th, Td, inputCls, btnGhost, Eyebrow } from "@/components/ui";
import { CopyButton, IdemField, SubmitButton } from "@/components/client-bits";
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
  return (
    <div className="rise">
      <Eyebrow>Domain</Eyebrow>
      <div className="mt-2 border-b border-line pb-5">
        <h1 className="display-md">Domain setup</h1>
        <p className="mt-1.5 max-w-xl text-[15px] leading-relaxed text-ink-soft">
          Your published website is live on a website link (/site/yourbusiness). Custom-domain setup is assisted by our team, and your domain stays in your name.
        </p>
      </div>
      {sp.error && <div className="mt-4"><Notice tone="err">{sp.error}</Notice></div>}

      {domains.length > 0 && (
        <section className="panel mt-6 overflow-hidden">
          <h2 className="border-b border-line px-5 py-3.5 text-[15px] font-semibold tracking-tight">Your domains</h2>
          <ul className="divide-y divide-line px-5">
            {domains.map((d) => {
              const sub = d.host.split(".")[0];
              const linkedSite = sites.find((s) => s.id === d.siteId) ?? sites.find((s) => s.subdomain === sub);
              return (
                <li key={d.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3.5 text-sm">
                  {!(d.kind === "SUBDOMAIN" && linkedSite?.status === "PUBLISHED") && <span className="font-mono text-[13px] font-semibold">{d.kind === "SUBDOMAIN" ? `/site/${sub}` : d.host}</span>}
                  <Badge tone={d.status === "ACTIVE" && !(d.kind === "SUBDOMAIN" && linkedSite?.status !== "PUBLISHED") ? "active" : "pending"}>{d.kind === "SUBDOMAIN" && linkedSite?.status !== "PUBLISHED" ? "Saved — publish to go live" : label(DOMAIN_LABEL, d.status)}</Badge>
                  <span className="text-ink-soft">
                    {d.kind === "SUBDOMAIN" ? "Your website link" : d.kind === "BUY" ? "Registration requested" : `Own domain${d.provider ? ` · ${d.provider}` : ""}`}
                    {linkedSite ? ` · ${linkedSite.name}` : ""}
                  </span>
                  {d.kind === "SUBDOMAIN" && linkedSite?.status === "PUBLISHED" && (
                    <Link href={`/site/${sub}`} className="font-semibold text-accent-deep underline">
                      {appUrl().replace("https://", "")}/site/{sub}
                    </Link>
                  )}
                  {d.checkNote && <span className="w-full text-xs text-ink-soft">{d.checkNote}</span>}
                  {d.kind === "OWN" && d.status !== "ACTIVE" && (
                    <form action={checkDomainAction}>
                      <input type="hidden" name="id" value={d.id} />
                      <SubmitButton className="rounded-full border border-line-strong bg-surface text-ink hover:border-accent" pendingLabel="Checking DNS…">
                        Check connection
                      </SubmitButton>
                    </form>
                  )}
                  {d.kind === "SUBDOMAIN" && linkedSite?.status === "PUBLISHED" ? (
                    <span className="ml-auto text-xs text-ink-soft">Live address — kept while your website is published</span>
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

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <section className="panel panel-hover flex flex-col p-5">
          <Eyebrow>Option 1</Eyebrow>
          <h2 className="mt-2 font-display text-xl font-semibold tracking-tight">Your website link</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            Choose the name in your website link. Your published website is live at{" "}
            <span className="font-mono text-xs">{appUrl().replace("https://", "")}/site/yourbusiness</span> right away.
            A separate subdomain address is not serving yet, so we do not promise one.
          </p>
          {publishedSite ? (
            <div className="mt-4 flex flex-1 flex-col gap-3">
              <p className="rounded-xl border border-accent/25 bg-accent-soft/60 px-4 py-3 text-sm leading-relaxed text-accent-deep">
                Your website is live at{" "}
                <Link href={`/site/${publishedSite.subdomain}`} className="font-mono text-[13px] font-semibold underline">
                  {appUrl().replace("https://", "")}/site/{publishedSite.subdomain}
                </Link>
                {" "}— this is its one address. Saving another name would not serve your website, so there is nothing else to set up here.
              </p>
            </div>
          ) : (
          <form action={domainAction} className="mt-4 flex flex-1 flex-col gap-3 [&>button]:mt-auto">
            <input type="hidden" name="kind" value="SUBDOMAIN" />
            <div>
              <label className="block text-[13px] font-semibold" htmlFor="sub">Name</label>
              <input id="sub" name="subdomain" required className={`${inputCls} mt-1.5`} placeholder="yourbusiness" />
            </div>
            {sites.length > 0 && (
              <div>
                <label className="block text-[13px] font-semibold" htmlFor="sub-site">For website</label>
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

        <section className="panel panel-hover flex flex-col p-5">
          <Eyebrow>Option 2</Eyebrow>
          <h2 className="mt-2 font-display text-xl font-semibold tracking-tight">Buy a domain</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">{HONEST.domainBuy}</p>
          <form action={domainAction} className="mt-4 flex flex-1 flex-col gap-3 [&>button]:mt-auto">
            <IdemField />
            <input type="hidden" name="kind" value="BUY" />
            <div>
              <label className="block text-[13px] font-semibold" htmlFor="buy">Domain</label>
              <input id="buy" name="domain" required className={`${inputCls} mt-1.5`} placeholder="yourbusiness.com" />
            </div>
            <SubmitButton className="rounded-full" pendingLabel="Saving…">Save domain choice</SubmitButton>
          </form>
        </section>

        <section className="panel panel-hover flex flex-col p-5">
          <Eyebrow>Option 3</Eyebrow>
          <h2 className="mt-2 font-display text-xl font-semibold tracking-tight">Own domain</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            Add a domain you already have. Setup is assisted: add the verification record shown below and our team helps finish the connection.
          </p>
          <form action={domainAction} className="mt-4 flex flex-1 flex-col gap-3 [&>button]:mt-auto">
            <input type="hidden" name="kind" value="OWN" />
            <div>
              <label className="block text-[13px] font-semibold" htmlFor="own">Your domain</label>
              <input id="own" name="domain" required className={`${inputCls} mt-1.5`} placeholder="yourbusiness.com" />
            </div>
            <div>
              <label className="block text-[13px] font-semibold" htmlFor="provider">Connect using</label>
              <select id="provider" name="provider" className={`${inputCls} mt-1.5`}>
                <option>Manual DNS</option><option>Namecheap</option><option>Cloudflare</option>
                <option>GoDaddy</option><option>Other</option>
              </select>
            </div>
            {sites.length > 0 && (
              <div>
                <label className="block text-[13px] font-semibold" htmlFor="own-site">For website</label>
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

      <section className="panel mt-6 p-5 sm:p-6">
        <Eyebrow>DNS records</Eyebrow>
        <h2 className="mt-2 font-display text-xl font-semibold tracking-tight">Verify your own domain</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">{HONEST.dns}</p>
        {ownDomains.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-sm text-ink-soft">
            Add your domain in option 3 above and your personal verification record will appear here with a copy button.
          </p>
        ) : ownDomains.map((d) => (
          <div key={d.id} className="mt-5 rounded-xl border border-line bg-surface-2/60 p-4">
            <h3 className="font-mono text-sm font-semibold">{d.host}</h3>
            <Table className="mt-2">
              <thead><tr><Th>Type</Th><Th>Host / Name</Th><Th>Value</Th><Th><span className="sr-only">Copy</span></Th></tr></thead>
              <tbody>
                <tr>
                  <Td>TXT</Td><Td className="font-mono text-xs">_agentluice</Td>
                  <Td className="font-mono text-xs break-all">agentluice-verify={d.verificationToken}</Td>
                  <Td><CopyButton value={`agentluice-verify=${d.verificationToken}`} /></Td>
                </tr>
              </tbody>
            </Table>
            <ol className="mt-4 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-ink-soft marker:font-mono marker:text-xs marker:text-accent">
              <li>Open DNS settings at {d.provider || "your provider"}{d.provider === "Namecheap" ? " (Domain List → Manage → Advanced DNS)" : d.provider === "Cloudflare" ? " (your domain → DNS → Records)" : ""}.</li>
              <li>Add the TXT record above exactly as shown. Do not add a CNAME or point www anywhere yet — our team will give you the exact records when your domain is ready to serve.</li>
              <li>Save, wait for DNS to spread (often under an hour, sometimes a few hours), then press Check connection.</li>
            </ol>
          </div>
        ))}
        <p className="mt-4 rounded-md border border-marigold/40 bg-[#fffbeb] px-4 py-3 text-sm leading-relaxed text-marigold">
          <strong>Do not change MX records.</strong> MX records control your email. Adding the TXT record above does not affect email — deleting or editing MX records will break it.
        </p>
      </section>
    </div>
  );
}
