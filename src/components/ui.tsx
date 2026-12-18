import Link from "next/link";
import { cva, type VariantProps } from "class-variance-authority";
import { LogOut } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { logoutAction } from "@/lib/actions";
import { MobileNav } from "@/components/client-bits";
import { cn } from "@/components/cn";

export { cn };

/* ---------- Primitives ---------- */

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-md text-sm font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary: "bg-accent text-white hover:bg-accent-deep",
        ink: "bg-ink text-paper hover:bg-ink/85",
        outline: "border border-line-strong bg-surface text-ink hover:border-accent hover:text-accent-deep",
        ghost: "text-ink-soft hover:bg-paper-deep hover:text-ink",
      },
      size: {
        sm: "min-h-10 px-3 py-2",
        md: "min-h-11 px-4 py-2",
        lg: "px-6 py-3 text-base",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  }
);

export function Button({
  className, variant, size, ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>) {
  return <button className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

export const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 font-mono text-[11px] font-semibold tracking-wide uppercase",
  {
    variants: {
      tone: {
        verified: "bg-accent-soft text-accent-deep",
        inferred: "bg-[#f6ecd4] text-marigold",
        unknown: "bg-[#f7e6df] text-brick",
        neutral: "bg-paper-deep text-ink-soft",
        ink: "bg-ink text-paper",
      },
    },
    defaultVariants: { tone: "neutral" },
  }
);

export function Badge({
  className, tone, ...props
}: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}

// VERIFIED in the database is displayed as "Stated by you": the user said
// it, and it has not been externally verified.
export function EvidenceBadge({ value }: { value: string }) {
  const tone = value === "VERIFIED" ? "verified" : value === "INFERRED" ? "inferred" : "unknown";
  const label = value === "VERIFIED" ? "Stated by you" : value === "INFERRED" ? "Inferred" : "Unknown";
  return <Badge tone={tone}>{label}</Badge>;
}

export const inputCls =
  "w-full rounded-md border border-line-strong bg-surface px-3 py-2.5 text-base text-ink placeholder:text-ink-soft/70";
export const btnCls = buttonVariants({ variant: "primary", size: "md" });
export const btnGhost = buttonVariants({ variant: "outline", size: "sm" });

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(inputCls, className)} {...props} />;
}

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("block text-sm font-semibold text-ink", className)} {...props} />;
}

export function Card({ className, ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={cn("rounded-lg border border-line bg-surface shadow-[0_1px_2px_rgba(26,34,30,0.05)]", className)}
      {...props}
    />
  );
}

export function Table({ className, ...props }: React.TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="overflow-x-auto">
      <table className={cn("w-full text-left text-sm", className)} {...props} />
    </div>
  );
}
export function Th({ className, ...props }: React.ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      scope="col"
      className={cn("border-b border-line-strong py-2 pr-4 font-mono text-[11px] font-semibold tracking-wider text-ink-soft uppercase", className)}
      {...props}
    />
  );
}
export function Td({ className, ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn("border-b border-line py-2.5 pr-4 align-top", className)} {...props} />;
}

export function Notice({ children, tone = "ok" }: { children: React.ReactNode; tone?: "ok" | "err" | "warn" }) {
  const cls =
    tone === "ok"
      ? "border-accent/40 bg-accent-soft text-accent-deep"
      : tone === "warn"
        ? "border-marigold/40 bg-[#f6ecd4] text-marigold"
        : "border-brick/40 bg-[#f7e6df] text-brick";
  return (
    <p role={tone === "err" ? "alert" : "status"} className={cn("rounded-md border px-4 py-3 text-sm font-medium", cls)}>
      {children}
    </p>
  );
}

export function SectionHeading({
  index, title, children,
}: { index: string; title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <span className="font-mono text-xs font-semibold tracking-widest text-accent">{index}</span>
      <h2 className="font-display text-2xl font-semibold tracking-tight">{title}</h2>
      {children}
    </div>
  );
}

/* ---------- Chrome ---------- */

export async function Header() {
  const user = await currentUser();
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-semibold">Skip to content</a>
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="font-display text-[22px] font-semibold tracking-tight" aria-label="Louis Agent home">
          Louis<span className="text-accent"> Agent</span>
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-4 text-sm font-medium lg:flex">
          <Link href="/builder" className="hover:text-accent-deep">Website Builder</Link>
          <Link href="/templates" className="hover:text-accent-deep">Templates</Link>
          <Link href="/plans" className="hover:text-accent-deep">Plans</Link>
          <Link href="/whatsapp" className="hover:text-accent-deep">WhatsApp</Link>
          <Link href="/social-media" className="hover:text-accent-deep">Social Media</Link>
          <Link href="/ads" className="hover:text-accent-deep">Ads</Link>
          <Link href="/geo" className="hover:text-accent-deep">GEO / AI</Link>
          <Link href="/how-it-works" className="hover:text-accent-deep">How it works</Link>
          <Link href="/faq" className="hover:text-accent-deep">FAQ</Link>
          <Link href="/contact" className="hover:text-accent-deep">Contact</Link>
        </nav>
        <div className="relative flex items-center gap-2">
          <MobileNav />
          {user ? (
            <>
              <Link href={user.role === "ADMIN" ? "/admin" : "/dashboard"} className={buttonVariants({ variant: "ink", size: "sm" })}>
                {user.role === "ADMIN" ? "Admin" : "Dashboard"}
              </Link>
              <form action={logoutAction}>
                <button className={buttonVariants({ variant: "outline", size: "sm" })}>
                  <LogOut size={14} aria-hidden /> Log out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className={buttonVariants({ variant: "ghost", size: "sm" })}>Log in</Link>
              <Link href="/signup" className={buttonVariants({ variant: "primary", size: "sm" })}>Get started</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-16 border-t border-line bg-paper-deep/60">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm text-ink-soft sm:px-6 md:grid-cols-[2fr_1fr]">
        <div>
          <p className="font-display text-lg font-semibold text-ink">
            Louis<span className="text-accent"> Agent</span>
          </p>
          <p className="mt-2 max-w-md leading-relaxed">
            Websites, WhatsApp, social media and ads for local businesses —
            choose a plan, set up your domain, and manage every service from
            one dashboard.
          </p>
        </div>
        <nav aria-label="Footer" className="flex flex-col gap-2 font-medium">
          <Link href="/plans" className="hover:text-accent-deep">Plans</Link>
          <Link href="/templates" className="hover:text-accent-deep">Templates</Link>
          <Link href="/builder" className="hover:text-accent-deep">Website Builder</Link>
          <Link href="/whatsapp" className="hover:text-accent-deep">WhatsApp</Link>
          <Link href="/social-media" className="hover:text-accent-deep">Social Media</Link>
          <Link href="/ads" className="hover:text-accent-deep">Ads</Link>
          <Link href="/geo" className="hover:text-accent-deep">GEO / AI</Link>
          <Link href="/how-it-works" className="hover:text-accent-deep">How it works</Link>
          <Link href="/faq" className="hover:text-accent-deep">FAQ</Link>
          <Link href="/contact" className="hover:text-accent-deep">Contact</Link>
          <Link href="/trust" className="hover:text-accent-deep">Trust & support</Link>
          <Link href="/privacy" className="hover:text-accent-deep">Privacy</Link>
          <Link href="/terms" className="hover:text-accent-deep">Terms</Link>
          <Link href="/login" className="hover:text-accent-deep">Log in</Link>
          <Link href="/signup" className="hover:text-accent-deep">Get started</Link>
        </nav>
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-6xl px-4 py-4 font-mono text-[11px] tracking-wider text-ink-soft uppercase sm:px-6">
          © Louis Agent
        </p>
      </div>
    </footer>
  );
}
