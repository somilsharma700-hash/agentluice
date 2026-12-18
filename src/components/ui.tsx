import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { logoutAction } from "@/lib/actions";
import { aiConfigured } from "@/lib/ai";

export async function Header() {
  const user = await currentUser();
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="font-display text-2xl font-black tracking-tight">
          Agent<span className="text-brick">Luice</span>
        </Link>
        <div className="flex items-center gap-2">
          {!aiConfigured() && <span className="hidden rounded bg-marigold/15 px-2 py-1 text-xs font-bold text-marigold sm:inline">Test AI (fallback)</span>}
          {user ? (
            <>
              <Link href={user.role === "ADMIN" ? "/admin" : "/dashboard"} className="rounded-full bg-ink px-4 py-2 text-sm font-bold text-paper">
                {user.role === "ADMIN" ? "Admin" : "Mere Ideas"}
              </Link>
              <form action={logoutAction}>
                <button className="rounded-full border border-line px-3 py-2 text-sm font-semibold">Logout</button>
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
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-16 border-t border-line bg-paper-deep">
      <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-ink-soft">
        <p className="font-display text-lg font-black text-ink">AgentLuice</p>
        <p className="mt-1 max-w-xl">AI consultant ke saath apna business idea saaf karo — structured brief banao, jo tum khud edit kar sakte ho. AI bina saboot ke number nahi deta; har baat Verified / Inferred / Unknown me banti hai.</p>
        <p className="mt-3 flex gap-4 font-semibold">
          <Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/login">Login</Link>
        </p>
        <p className="mt-3 text-xs">Phase 1 test version hai. Website builder, ads aur payment abhi isme nahi hain.</p>
      </div>
    </footer>
  );
}

export function Notice({ children, tone = "ok" }: { children: React.ReactNode; tone?: "ok" | "err" }) {
  return (
    <p className={`rounded-lg border px-4 py-3 text-sm font-semibold ${tone === "ok" ? "border-teal-deep/40 bg-teal-deep/10 text-teal-deep" : "border-brick/40 bg-brick/10 text-brick"}`}>{children}</p>
  );
}

export function EvidenceBadge({ value }: { value: string }) {
  const cls = value === "VERIFIED" ? "bg-teal-deep/15 text-teal-deep" : value === "INFERRED" ? "bg-marigold/15 text-marigold" : "bg-brick/10 text-brick";
  return <span className={`rounded px-1.5 py-0.5 text-[11px] font-black ${cls}`}>{value}</span>;
}

export const inputCls = "w-full rounded-lg border border-line bg-white px-3 py-2.5 text-base";
export const btnCls = "rounded-full bg-brick px-5 py-2.5 font-bold text-white disabled:opacity-50";
export const btnGhost = "rounded-full border border-line px-4 py-2 text-sm font-bold";
