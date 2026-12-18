import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { logoutAction } from "@/lib/actions";
import { inr, parseJson, serviceName } from "@/lib/core";

export async function Header() {
  const user = await currentUser();
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="font-display text-2xl font-black tracking-tight">
          Louis<span className="text-brick"> Agent</span>
        </Link>
        <nav className="hidden items-center gap-5 text-sm font-semibold md:flex">
          <Link href="/pricing" className="hover:text-teal-deep">Keemat</Link>
          <Link href="/templates" className="hover:text-teal-deep">Design</Link>
          <Link href="/how-it-works" className="hover:text-teal-deep">Kaise kaam karta hai</Link>
          <Link href="/contact" className="hover:text-teal-deep">Baat karo</Link>
        </nav>
        <div className="flex items-center gap-2">
          {user ? (
            <>
              <Link href={user.role === "ADMIN" ? "/admin" : "/dashboard"}
                className="rounded-full bg-ink px-4 py-2 text-sm font-bold text-paper">
                {user.role === "ADMIN" ? "Admin Khata" : "Mera Khata"}
              </Link>
              <form action={logoutAction}>
                <button className="rounded-full border border-line px-3 py-2 text-sm font-semibold">Bahir</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="rounded-full border border-line px-4 py-2 text-sm font-bold">Login</Link>
              <Link href="/signup" className="rounded-full bg-brick px-4 py-2 text-sm font-bold text-white">Shuru karo</Link>
            </>
          )}
        </div>
      </div>
      <nav className="flex gap-4 overflow-x-auto px-4 pb-2 text-sm font-semibold md:hidden">
        <Link href="/pricing">Keemat</Link>
        <Link href="/templates">Design</Link>
        <Link href="/how-it-works">Kaise kaam karta hai</Link>
        <Link href="/contact">Baat karo</Link>
      </nav>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-16 border-t border-line bg-paper-deep">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-4">
        <div>
          <p className="font-display text-xl font-black">Louis Agent</p>
          <p className="mt-2 text-sm text-ink-soft">
            Dukaan ki website, WhatsApp, Social Media aur Ads — ek hi khate me,
            saaf keemat ke saath. Domain aur account hamesha aapke naam par.
          </p>
        </div>
        <div className="text-sm">
          <p className="font-bold">Services</p>
          <ul className="mt-2 space-y-1 text-ink-soft">
            <li><Link href="/services/website">Website</Link></li>
            <li><Link href="/services/whatsapp">WhatsApp</Link></li>
            <li><Link href="/services/social-media">Social Media</Link></li>
            <li><Link href="/services/ads">Ads</Link></li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="font-bold">Dekho</p>
          <ul className="mt-2 space-y-1 text-ink-soft">
            <li><Link href="/pricing">Keemat aur Bundle</Link></li>
            <li><Link href="/templates">Design ki dukaan</Link></li>
            <li><Link href="/how-it-works">Kaise kaam karta hai</Link></li>
            <li><Link href="/contact">Baat karo</Link></li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="font-bold">Niyam</p>
          <ul className="mt-2 space-y-1 text-ink-soft">
            <li><Link href="/terms">Terms</Link></li>
            <li><Link href="/privacy">Privacy</Link></li>
            <li><Link href="/refund">Refund niyam</Link></li>
          </ul>
          <p className="mt-3 text-xs text-ink-soft">
            Abhi test mode chal raha hai — asli payment/domain live hone par
            yahan saaf likha jayega.
          </p>
        </div>
      </div>
    </footer>
  );
}

export function TestModeBadge({ children }: { children?: React.ReactNode }) {
  return (
    <span className="inline-block rounded bg-marigold/15 px-2 py-0.5 text-xs font-bold text-marigold">
      {children ?? "Test mode"}
    </span>
  );
}

export type PlanRow = {
  id: string; slug: string; name: string; kind: string; tagline: string;
  monthlyPaise: number; yearlyMultiplier: number; setupFeePaise: number;
  includedServices: string; features: string; exclusions: string;
};

export function PlanCard({ plan, period, highlight }: {
  plan: PlanRow; period: "monthly" | "yearly"; highlight?: boolean;
}) {
  const price = period === "yearly"
    ? plan.monthlyPaise * plan.yearlyMultiplier
    : plan.monthlyPaise;
  const services = parseJson<string[]>(plan.includedServices, []);
  const features = parseJson<string[]>(plan.features, []);
  const exclusions = parseJson<string[]>(plan.exclusions, []);
  return (
    <article className={`receipt relative flex flex-col rounded-xl p-5 ${highlight ? "ring-2 ring-brick" : ""}`}>
      {highlight && (
        <span className="stamp absolute -top-3 right-4 bg-paper text-brick">Sabse zyada chalta hai</span>
      )}
      <h3 className="font-display text-xl font-black">{plan.name}</h3>
      <p className="mt-1 text-sm text-ink-soft">{plan.tagline}</p>
      <p className="mt-3 text-sm font-semibold text-teal-deep">
        {services.map(serviceName).join(" + ")}
      </p>
      <p className="mt-3">
        <span className="font-display text-4xl font-black">{inr(price)}</span>
        <span className="text-sm text-ink-soft"> /{period === "yearly" ? "saal" : "mahina"}</span>
      </p>
      <p className="text-xs text-ink-soft">
        GST ke saath total.{" "}
        {period === "yearly"
          ? "Setup fee maaf."
          : `Pehli baar setup ${inr(plan.setupFeePaise)} alag.`}
      </p>
      <ul className="mt-4 flex-1 space-y-1.5 text-sm">
        {features.map((f) => (
          <li key={f} className="border-b border-dashed border-line pb-1.5">✓ {f}</li>
        ))}
      </ul>
      {exclusions.length > 0 && (
        <p className="mt-3 text-xs text-ink-soft">
          Alag se lagega: {exclusions.join(" · ")}
        </p>
      )}
      <Link
        href={`/checkout?plan=${plan.slug}&period=${period}`}
        className="mt-5 rounded-full bg-ink px-5 py-3 text-center font-bold text-paper hover:bg-teal-deep"
      >
        Chalu karo
      </Link>
    </article>
  );
}

export function TemplatePreview({ palette, layout, name, headline }: {
  palette: string; layout: string; name: string; headline: string;
}) {
  let p = { bg: "#FAF6EE", ink: "#221C15", accent: "#0F766E" };
  try { p = { ...p, ...JSON.parse(palette) }; } catch {}
  return (
    <div className="overflow-hidden rounded-lg border border-line" style={{ background: p.bg, color: p.ink }}>
      <div className="flex items-center justify-between px-4 py-2 text-xs font-bold" style={{ borderBottom: `2px solid ${p.accent}` }}>
        <span>{name}</span>
        <span style={{ color: p.accent }}>WhatsApp karo</span>
      </div>
      <div className={`px-4 py-5 ${layout === "minimal" ? "text-center" : ""}`}>
        <p className={`font-display font-black leading-tight ${layout === "bold" ? "text-2xl uppercase" : "text-xl"}`}>
          {headline}
        </p>
        <div className="mt-3 flex gap-2">
          <span className="rounded-full px-3 py-1 text-xs font-bold text-white" style={{ background: p.accent }}>
            Booking karo
          </span>
          <span className="rounded-full border px-3 py-1 text-xs font-bold" style={{ borderColor: p.accent, color: p.accent }}>
            Services dekho
          </span>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded p-2 text-[10px] font-semibold" style={{ background: `${p.accent}1a` }}>
              Service {i + 1}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Notice({ children, tone = "ok" }: { children: React.ReactNode; tone?: "ok" | "err" }) {
  return (
    <p className={`rounded-lg border px-4 py-3 text-sm font-semibold ${
      tone === "ok"
        ? "border-teal-deep/40 bg-teal-deep/10 text-teal-deep"
        : "border-brick/40 bg-brick/10 text-brick"
    }`}>
      {children}
    </p>
  );
}

export const inputCls =
  "w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm";
export const labelCls = "block text-sm font-bold mb-1";
