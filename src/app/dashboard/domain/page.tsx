
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { domainAction, checkDomainAction } from "@/lib/pdf-actions";
import { Badge, Card, Notice, inputCls, btnCls, btnGhost } from "@/components/ui";
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<Record<string,string>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const domains = await db.domain.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
  return (
    <div>
      <h1 className="font-display text-3xl font-medium tracking-tight">Domain setup</h1>
      <p className="mt-1.5 max-w-xl leading-relaxed text-ink-soft">Step 1: enter a domain — choose any one option. Step 2: connect it. Your domain stays in your name.</p>
      <div className="mt-4 space-y-3">{sp.error && <Notice tone="err">{sp.error}</Notice>}{sp.notice && <Notice>{sp.notice}</Notice>}</div>

      {domains.length > 0 && (
        <Card className="mt-6 p-5"><h2 className="font-display text-xl font-semibold">Your domains</h2>
          <ul className="mt-3 space-y-3">{domains.map(d=>(
            <li key={d.id} className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-mono font-semibold">{d.host}</span>
              <Badge tone={d.status==="ACTIVE"?"verified":"inferred"}>{d.status.replaceAll("_"," ")}</Badge>
              <span className="text-ink-soft">{d.kind.replaceAll("_"," ")}{d.provider ? ` · ${d.provider}` : ""}</span>
              {d.status!=="ACTIVE" && <form action={checkDomainAction}><input type="hidden" name="id" value={d.id} /><button className={btnGhost}>Check connection</button></form>}
            </li>))}</ul>
        </Card>
      )}

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <h2 className="font-display text-lg font-semibold">1. Louis Agent subdomain</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">Start instantly with an address like yourbusiness.louisagent.site in this preview.</p>
          <form action={domainAction} className="mt-4 space-y-3">
            <input type="hidden" name="kind" value="SUBDOMAIN" />
            <label className="block text-sm font-semibold" htmlFor="sub">Subdomain name</label>
            <input id="sub" name="subdomain" required className={inputCls} placeholder="yourbusiness" />
            <button className={btnCls}>Use subdomain</button>
          </form>
        </Card>
        <Card className="p-5">
          <h2 className="font-display text-lg font-semibold">2. Buy a domain</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">Choose a .com domain and click Buy. <strong>Test mode:</strong> no real domain is registered and no payment is taken yet.</p>
          <form action={domainAction} className="mt-4 space-y-3">
            <input type="hidden" name="kind" value="BUY_TEST" />
            <label className="block text-sm font-semibold" htmlFor="buy">Domain</label>
            <input id="buy" name="domain" required className={inputCls} placeholder="yourbusiness.com" />
            <button className={btnCls}>Buy (test mode)</button>
          </form>
        </Card>
        <Card className="p-5">
          <h2 className="font-display text-lg font-semibold">3. Own domain</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">Add a domain you already have, then follow the connection steps for your provider.</p>
          <form action={domainAction} className="mt-4 space-y-3">
            <input type="hidden" name="kind" value="OWN" />
            <label className="block text-sm font-semibold" htmlFor="own">Your domain</label>
            <input id="own" name="domain" required className={inputCls} placeholder="yourbusiness.com" />
            <label className="block text-sm font-semibold" htmlFor="provider">Connect using</label>
            <select id="provider" name="provider" className={inputCls}><option>Manual DNS</option><option>Namecheap</option><option>Cloudflare</option></select>
            <button className={btnCls}>Connect domain</button>
          </form>
        </Card>
      </div>

      <Card className="mt-6 p-6">
        <h2 className="font-display text-xl font-semibold">Step 2: Connect the domain</h2>
        <div className="mt-4 grid gap-5 text-sm leading-relaxed text-ink-soft md:grid-cols-3">
          <div><h3 className="font-semibold text-ink">DNS set up manually</h3><ol className="mt-2 list-decimal space-y-1 pl-5"><li>Open your domain provider&apos;s DNS settings.</li><li>Add the records our team shares for your site.</li><li>Save, wait for DNS to spread, then press Check connection.</li></ol></div>
          <div><h3 className="font-semibold text-ink">Namecheap</h3><ol className="mt-2 list-decimal space-y-1 pl-5"><li>Domain List → Manage → Advanced DNS.</li><li>Add the host records we share.</li><li>Save and press Check connection here.</li></ol></div>
          <div><h3 className="font-semibold text-ink">Cloudflare</h3><ol className="mt-2 list-decimal space-y-1 pl-5"><li>Select your domain → DNS → Records.</li><li>Add the records we share.</li><li>Save and press Check connection here.</li></ol></div>
        </div>
        <p className="mt-4 text-sm text-ink-soft">Honest note: in this test preview, Check connection does not really verify DNS. Production verification switches your domain to Active once records are correct.</p>
      </Card>
    </div>
  );
}
