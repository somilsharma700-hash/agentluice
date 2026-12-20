"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useFormStatus } from "react-dom";
import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, Copy, LogOut, Menu, X } from "lucide-react";
import { logoutAction } from "@/lib/actions";
import { cn } from "@/components/cn";
import { toast, Toaster } from "sonner";
import { AuthButtons } from "@/components/auth-buttons";
import { LogoMark, LogoWordmark } from "@/components/logo";
import { CommandPalette, PaletteHint } from "@/components/palette";
import { FunnelBeacon } from "@/components/funnel-beacon";
import { ThemeToggle } from "@/components/theme-toggle";

/* ---------- Route-aware shell (docs/47 slice A) ----------
   Marketing routes get the marketing header/footer. App routes
   (dashboard, admin, auth, checkout) get a compact topbar and no
   marketing footer. A customer's published site (/site/*) is bare:
   no AgentLuice chrome, palette or toaster in its DOM at all.
   usePathname is known during SSR, so the served HTML is already the
   right shell — no CSS hiding, no flash. Page files do not move. */

const APP_PREFIXES = ["/dashboard", "/admin", "/checkout"];
const AUTH_PREFIXES = ["/login", "/signup", "/forgot", "/reset", "/verify"];
const under = (pathname: string, prefixes: string[]) =>
  prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));

export function shellKind(pathname: string | null): "marketing" | "app" | "bare" {
  if (!pathname) return "marketing";
  if (pathname === "/site" || pathname.startsWith("/site/")) return "bare";
  if (under(pathname, APP_PREFIXES) || under(pathname, AUTH_PREFIXES)) return "app";
  return "marketing";
}

function AppTopbar({ pathname }: { pathname: string }) {
  const isAuth = under(pathname, AUTH_PREFIXES);
  const label = pathname.startsWith("/admin") ? "Admin"
    : pathname.startsWith("/dashboard") ? "Dashboard"
    : pathname.startsWith("/checkout") ? "Checkout" : "Account";
  const home = pathname.startsWith("/admin") ? "/admin"
    : pathname.startsWith("/dashboard") ? "/dashboard" : "/";
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper">
      <a href="#main" className="skip-link">Skip to content</a>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-2.5 sm:px-6 lg:px-8">
        <Link href={home} className="flex min-h-11 shrink-0 items-center gap-2" aria-label={`AgentLuice ${label}`}>
          <LogoMark className="h-8 w-8 shrink-0" />
          <LogoWordmark className="text-[17px] sm:text-lg" />
          <span className="hidden rounded-full bg-paper-deep px-2.5 py-1 sm:inline-block font-mono text-[11px] font-semibold tracking-wide text-ink-soft uppercase">{label}</span>
        </Link>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <PaletteHint />
          <ThemeToggle />
          {!isAuth && <AuthButtons hideHomeLink />}
        </div>
      </div>
    </header>
  );
}

export function Shell({ children, footer }: { children: React.ReactNode; footer?: React.ReactNode }) {
  const pathname = usePathname();
  useEffect(() => { if (!window.location.hash) window.scrollTo(0, 0); }, [pathname]);
  const kind = shellKind(pathname);
  if (kind === "bare") {
    return (
      <>
        <a href="#main" className="skip-link">Skip to content</a>
        <main id="main" tabIndex={-1} className="w-full flex-1">{children}</main>
      </>
    );
  }
  return (
    <>
      {kind === "app" ? (under(pathname ?? "", ["/admin", "/dashboard"]) ? null : <AppTopbar pathname={pathname ?? ""} />) : <Header />}
      <main id="main" tabIndex={-1} className={pathname === "/" ? "w-full flex-1 bg-white" : "mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 lg:px-8"}>{children}</main>
      {kind === "marketing" && footer}
      {kind === "app" && under(pathname ?? "", ["/admin", "/dashboard"]) && (
        <ThemeToggle className="fixed right-4 bottom-24 z-50 shadow-lift lg:bottom-6" />
      )}
      <CommandPalette />
      <FunnelBeacon />
      <Toaster position="bottom-right" offset={24} mobileOffset={{ bottom: 104, left: 16, right: 16 }} toastOptions={{ style: { borderRadius: 12, border: "1px solid var(--color-line)", background: "var(--color-surface)", color: "var(--color-ink)" } }} />
    </>
  );
}

const NAV = [
  ["/builder", "Website Builder"],
  ["/templates", "Templates"],
  ["/plans", "Plans"],
  ["/whatsapp", "WhatsApp"],
  ["/social-media", "Social Media"],
  ["/ads", "Ads"],
  ["/geo", "GEO / AI"],
  ["/how-it-works", "How it works"],
  ["/faq", "FAQ"],
  ["/contact", "Contact"],
] as const;


const SERVICES = [
  ["/builder", "Website Builder"], ["/whatsapp", "WhatsApp"],
  ["/social-media", "Social Media"], ["/ads", "Ads"], ["/geo", "GEO / AI"],
] as const;
const TOP = [["/templates", "Templates"], ["/plans", "Plans"]] as const;
const TAIL = [["/how-it-works", "How it works"], ["/faq", "FAQ"], ["/contact", "Contact"]] as const;

/** Desktop nav: 6 top items, Services grouped in a dropdown, active state. */
export function DesktopNav() {
  const pathname = usePathname();
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => { if (ref.current) ref.current.open = false; }, [pathname]);
  const link = (href: string, label: string) => (
    <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}
      className={cn("inline-flex min-h-11 items-center rounded-full px-3 py-2 transition-colors hover:text-ink",
        pathname === href ? "bg-accent-soft font-semibold text-accent-deep" : "hover:bg-paper-deep")}>{label}</Link>
  );
  const servicesActive = SERVICES.some(([h]) => pathname === h);
  return (
    <nav aria-label="Main" className="hidden items-center gap-1 text-[13.5px] font-medium text-ink-soft xl:flex">
      {TOP.map(([h, l]) => link(h, l))}
      <details ref={ref} className="group relative"
        onKeyDown={(e) => {
          if (e.key === "Escape" && e.currentTarget.open) {
            e.currentTarget.open = false;
            e.currentTarget.querySelector("summary")?.focus();
          }
        }}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) e.currentTarget.open = false; }}>
        <summary data-active={servicesActive || undefined}
          className={cn("flex min-h-11 cursor-pointer items-center gap-1 rounded-full px-3 py-2 transition-colors hover:text-ink",
            servicesActive ? "bg-accent-soft font-semibold text-accent-deep" : "hover:bg-paper-deep")}>
          Services <ChevronDown size={14} aria-hidden className="transition-transform group-open:rotate-180" />
        </summary>
        <div className="panel absolute top-full left-0 z-50 mt-2 w-56 p-2">
          {SERVICES.map(([h, l]) => (
            <Link key={h} href={h} aria-current={pathname === h ? "page" : undefined}
              className={cn("flex min-h-11 items-center rounded-full px-4 py-2.5 text-sm",
                pathname === h ? "bg-accent-soft font-semibold text-accent-deep" : "text-ink hover:bg-paper-deep")}>{l}</Link>
          ))}
        </div>
      </details>
      {TAIL.map(([h, l]) => link(h, l))}
    </nav>
  );
}

/** Mobile navigation (hamburger). Desktop nav lives in the header. */
export function MobileNav() {
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState<string | null>(null);
  const pathname = usePathname();
  useEffect(() => {
    fetch("/api/session").then((r) => r.json()).then((d) => setRole(d.role ?? null)).catch(() => setRole(null));
  }, [pathname]);
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open]);
  return (
    <div className="xl:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mobile-nav"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen(!open)}
        onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}
        className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line-strong bg-surface text-ink"
      >
        {open ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
      </button>
      {open && (
        <nav
          id="mobile-nav"
          aria-label="Mobile"
          onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}
          className="absolute inset-x-0 top-full z-50 max-h-[calc(100dvh-4.5rem)] w-full max-w-[100vw] overflow-y-auto overscroll-contain border-b border-line bg-paper px-4 py-3 shadow-sm"
        >
          <ul className="grid gap-1">
            <li className="mb-1 flex gap-2 border-b border-line pb-3">
              {role ? (<>
                <Link href={role === "ADMIN" ? "/admin" : "/dashboard"} onClick={() => setOpen(false)} className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-accent px-4 text-base font-semibold whitespace-nowrap text-white">{role === "ADMIN" ? "Admin" : "Dashboard"}</Link>
                <form action={logoutAction} className="flex-1"><button className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-base font-semibold whitespace-nowrap text-ink"><LogOut size={16} aria-hidden /> Log out</button></form>
              </>) : (<>
                <Link href="/login" onClick={() => setOpen(false)} className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full border border-line-strong bg-surface px-4 text-base font-semibold whitespace-nowrap text-ink">Log in</Link>
              </>)}
            </li>
            {NAV.map(([href, label]) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={() => setOpen(false)}
                  aria-current={pathname === href ? "page" : undefined}
                  className={cn(
                    "block rounded-full px-4 py-3 text-base font-medium",
                    pathname === href ? "bg-accent-soft text-accent-deep" : "text-ink hover:bg-paper-deep"
                  )}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}

/** Submit button with pending state — double-click safe in the UI as well. */
export function SubmitButton({
  children, className, pendingLabel = "Working…", name, value,
}: {
  children: React.ReactNode;
  className?: string;
  pendingLabel?: string;
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  const toastId = useId();
  useEffect(() => {
    if (!pending) { toast.dismiss(toastId); return; }
    const t = setTimeout(() => toast.loading(pendingLabel, { id: toastId }), 150);
    return () => { clearTimeout(t); toast.dismiss(toastId); };
  }, [pending, pendingLabel, toastId]);
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      aria-disabled={pending}
      aria-busy={pending}
      className={cn(
        "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-5 whitespace-nowrap py-2.5 text-sm font-semibold tracking-[-0.01em] text-white shadow-[0_8px_20px_-8px_rgba(37,99,235,.55)] transition-all duration-200 hover:-translate-y-px hover:bg-accent-deep active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
        className
      )}
    >
      {pending && <span aria-hidden className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {pending ? pendingLabel : children}
    </button>
  );
}

/** Copy-to-clipboard for DNS records and similar values. */
export function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent hover:text-accent-deep"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);; toast.success("Copied to clipboard")
          setDone(true);
          setTimeout(() => setDone(false), 2000);
        } catch { /* clipboard unavailable; value stays visible to copy manually */ }
      }}
    >
      {done ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
      {done ? "Copied" : label}
    </button>
  );
}

/** Idempotency key field: one key per form render, stable across retries. */
export function IdemField() {
  const [key] = useState(() =>
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2) + Date.now().toString(36)
  );
  return <input type="hidden" name="idem" value={key} />;
}

/** Dashboard sidebar with active state; collapses on mobile via <details>. */
export function DashboardNav({ items }: {
  items: { href: string; label: string; badge?: string; badgeTone?: "active" | "upgrade" | "warn" }[];
}) {
  const pathname = usePathname();
  const list = (
    <nav aria-label="Your services" className="space-y-1">
      {items.map((item) => {
        const active = item.href === "/dashboard"
          ? pathname === "/dashboard"
          : pathname.startsWith(item.href.split("?")[0]);
        return (
          <Link
            key={item.label}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center justify-between gap-2 rounded-full px-4 py-2 text-sm",
              active ? "bg-accent-soft font-semibold text-accent-deep" : "text-ink hover:bg-paper-deep"
            )}
          >
            <span>{item.label}</span>
            {item.badge && (
              <span className={cn(
                "rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wide uppercase",
                item.badgeTone === "active" ? "bg-accent-soft text-accent-deep"
                  : item.badgeTone === "warn" ? "bg-brass-soft text-brass"
                  : "text-accent-deep"
              )}>{item.badge}</span>
            )}
          </Link>
        );
      })}
      <form action={logoutAction} className="pt-2">
        <button className="flex min-h-11 w-full items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-ink hover:bg-paper-deep">
          <LogOut size={15} aria-hidden /> Log out
        </button>
      </form>
    </nav>
  );
  return (
    <>
      <details className="rounded-2xl border border-line bg-surface lg:hidden">
        <summary className="flex min-h-11 cursor-pointer items-center px-4 py-3 text-sm font-semibold">Your services menu</summary>
        <div className="border-t border-line px-2 py-2">{list}</div>
      </details>
      <div className="hidden lg:block">{list}</div>
    </>
  );
}

/** Desktop/mobile width toggle for template previews. */
export function PreviewToggle({ children, initialMobile = false, onModeChange }: { children: React.ReactNode; initialMobile?: boolean; onModeChange?: (mobile: boolean) => void }) {
  const [mobile, setMobile] = useState(initialMobile);
  return (
    <div>
      <div className="mb-2 flex gap-1" role="group" aria-label="View size">
        {(["Desktop", "Mobile"] as const).map((label) => {
          const isMobile = label === "Mobile";
          return (
            <button
              key={label} type="button" aria-pressed={mobile === isMobile}
              onClick={() => { setMobile(isMobile); onModeChange?.(isMobile); }}
              className={cn(
                "min-h-11 rounded-full border px-3.5 py-1.5 text-xs font-semibold",
                mobile === isMobile
                  ? "border-accent bg-accent-soft text-accent-deep"
                  : "border-line-strong bg-surface text-ink-soft hover:text-ink"
              )}
            >{label}</button>
          );
        })}
      </div>
      <div className={mobile ? "mx-auto max-w-[390px]" : ""}>{children}</div>
    </div>
  );
}

/* ---------- Marketing chrome (rendered by Shell on marketing routes only) ---------- */


export function Header() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-40 border-b border-[#eef2f7] bg-white">
      <a href="#main" className="skip-link">Skip to content</a>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-1.5 px-2 py-3 min-[400px]:px-3 sm:gap-3 sm:px-6 sm:py-3.5 lg:px-8">
        <Link href="/" className="flex min-h-11 shrink-0 items-center gap-2 sm:gap-2.5" aria-label="AgentLuice home">
          <LogoMark className="h-7 w-7 shrink-0 min-[400px]:h-8 min-[400px]:w-8 sm:h-9 sm:w-9" />
          <LogoWordmark className="text-[15px] min-[400px]:text-[19px] sm:text-[21px]" />
        </Link>
        <DesktopNav />
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <PaletteHint />
          <ThemeToggle />
          <MobileNav />
          <AuthButtons compactMobile />
        </div>
      </div>
    </header>
  );
}

