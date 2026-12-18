import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { domainAction, checkDomainAction, deleteDomainAction } from "@/lib/pdf-actions";
import { label, DOMAIN_LABEL, HONEST } from "@/lib/status";
import { appUrl } from "@/lib/integrations";
import { Badge, Card, Notice, Table, Th, Td, inputCls, btnGhost } from "@/components/ui";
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
  return (
    <div>
      <h1 className="font-display text-3xl font-medium tracking-tight">Domain setup</h1>
      <p className="mt-1.5 max-w-xl leading-relaxed text-ink-soft">
        Choose one option below. Your domain stays in your name.
      </p>
      <div className="mt-4 space-y-3">
        {sp.error && <Notice tone="err">{sp.error}</Notice>}
        {sp.notice && <Notice>{sp.notice}</Notice>}
      </div>

      {domains.length > 0 && (
        <Card className="mt-6 p-5">
          <h2 className="font-display text-xl font-semibold">Your domains</h2>
          <ul className="mt-3 space-y-3">
            {domains.map((d) => {
              const sub = d.host.replace(/\.louisagent\.site$/, "");
              const linkedSite = sites.find((s) => s.id === d.siteId) ?? sites.find((s) => s.subdomain === sub);
              return (
                <li key={d.id} className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-mono font-semibold">{d.host}</span>
                  <Badge tone={d.status === "ACTIVE" ? "verified" : "inferred"}>{label(DOMAIN_LABEL, d.status)}</Badge>
                  <span className="text-ink-soft">
                    {d.kind === "SUBDOMAIN" ? "Louis Agent address" : d.kind === "BUY" ? "Registration requested" : `Own domain${d.provider ? ` · ${d.provider}` : ""}`}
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
                      <SubmitButton className="border border-line-strong bg-surface text-ink hover:border-accent" pendingLabel="Checking DNS…">
                        Check connection
                      </SubmitButton>
                    </form>
                  )}
                  <form action={deleteDomainAction}>
                    <input type="hidden" name="id" value={d.id} />
                    <button className={btnGhost}>Remove</button>
                  </form>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <h2 className="font-display text-lg font-semibold">1. Louis Agent address</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            Reserve a name like yourbusiness.louisagent.site. Your published website is live at{" "}
            <span className="font-mono text-xs">{appUrl().replace("https://", "")}/site/yourbusiness</span> right away.
          </p>
          <form action={domainAction} className="mt-4 space-y-3">
            <input type="hidden" name="kind" value="SUBDOMAIN" />
            <div>
              <label className="block text-sm font-semibold" htmlFor="sub">Name</label>
              <input id="sub" name="subdomain" required className={`${inputCls} mt-1.5`} placeholder="yourbusiness" />
            </div>
            {sites.length > 0 && (
              <div>
                <label className="block text-sm font-semibold" htmlFor="sub-site">For website</label>
                <select id="sub-site" name="siteId" className={`${inputCls} mt-1.5`}>
                  <option value="">Any of my websites</option>
                  {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
            )}
            <SubmitButton pendingLabel="Reserving…">Reserve name</SubmitButton>
          </form>
        </Card>

        <Card className="p-5">
          <h2 className="font-display text-lg font-semibold">2. Buy a domain</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">{HONEST.domainBuy}</p>
          <form action={domainAction} className="mt-4 space-y-3">
            <IdemField />
            <input type="hidden" name="kind" value="BUY" />
            <div>
              <label className="block text-sm font-semibold" htmlFor="buy">Domain</label>
              <input id="buy" name="domain" required className={`${inputCls} mt-1.5`} placeholder="yourbusiness.com" />
            </div>
            <SubmitButton pendingLabel="Saving…">Save domain choice</SubmitButton>
          </form>
        </Card>

        <Card className="p-5">
          <h2 className="font-display text-lg font-semibold">3. Own domain</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            Add a domain you already have, then add the DNS records shown below.
          </p>
          <form action={domainAction} className="mt-4 space-y-3">
            <input type="hidden" name="kind" value="OWN" />
            <div>
              <label className="block text-sm font-semibold" htmlFor="own">Your domain</label>
              <input id="own" name="domain" required className={`${inputCls} mt-1.5`} placeholder="yourbusiness.com" />
            </div>
            <div>
              <label className="block text-sm font-semibold" htmlFor="provider">Connect using</label>
              <select id="provider" name="provider" className={`${inputCls} mt-1.5`}>
                <option>Manual DNS</option><option>Namecheap</option><option>Cloudflare</option>
                <option>GoDaddy</option><option>Other</option>
              </select>
            </div>
            {sites.length > 0 && (
              <div>
                <label className="block text-sm font-semibold" htmlFor="own-site">For website</label>
                <select id="own-site" name="siteId" className={`${inputCls} mt-1.5`}>
                  <option value="">Any of my websites</option>
                  {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
            )}
            <SubmitButton pendingLabel="Saving…">Connect domain</SubmitButton>
          </form>
        </Card>
      </div>

      <Card className="mt-6 p-6">
        <h2 className="font-display text-xl font-semibold">Connect your own domain</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">{HONEST.dns}</p>
        {ownDomains.length === 0 ? (
          <p className="mt-3 text-sm text-ink-soft">
            Add your domain in option 3 above and your personal DNS records will appear here with copy buttons.
          </p>
        ) : ownDomains.map((d) => (
          <div key={d.id} className="mt-5">
            <h3 className="font-mono text-sm font-semibold">{d.host}</h3>
            <Table className="mt-2">
              <thead><tr><Th>Type</Th><Th>Host / Name</Th><Th>Value</Th><Th><span className="sr-only">Copy</span></Th></tr></thead>
              <tbody>
                <tr>
                  <Td>TXT</Td><Td className="font-mono text-xs">_louisagent</Td>
                  <Td className="font-mono text-xs break-all">louisagent-verify={d.verificationToken}</Td>
                  <Td><CopyButton value={`louisagent-verify=${d.verificationToken}`} /></Td>
                </tr>
                <tr>
                  <Td>CNAME</Td><Td className="font-mono text-xs">www</Td>
                  <Td className="font-mono text-xs">sites.louisagent.site</Td>
                  <Td><CopyButton value="sites.louisagent.site" /></Td>
                </tr>
              </tbody>
            </Table>
            <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm leading-relaxed text-ink-soft">
              <li>Open DNS settings at {d.provider || "your provider"}{d.provider === "Namecheap" ? " (Domain List → Manage → Advanced DNS)" : d.provider === "Cloudflare" ? " (your domain → DNS → Records)" : ""}.</li>
              <li>Add the two records above exactly as shown.</li>
              <li>Save, wait for DNS to spread (often under an hour, sometimes a few hours), then press Check connection.</li>
            </ol>
          </div>
        ))}
        <p className="mt-4 rounded-md border border-marigold/40 bg-[#f6ecd4] px-4 py-3 text-sm leading-relaxed text-marigold">
          <strong>Do not change MX records.</strong> MX records control your email. Adding the TXT and CNAME records above does not affect email — deleting or editing MX records will break it.
        </p>
      </Card>
    </div>
  );
}
