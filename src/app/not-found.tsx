import Link from "next/link";
import { buttonVariants } from "@/components/ui";
export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl py-16 text-center">
      <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">404</p>
      <h1 className="mt-3 font-display text-3xl font-medium tracking-tight">This page does not exist</h1>
      <p className="mt-3 leading-relaxed text-ink-soft">The link may be old, or the page may have moved.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/" className={buttonVariants({ size: "md" })}>Go home</Link>
        <Link href="/plans" className={buttonVariants({ variant: "outline", size: "md" })}>See plans</Link>
      </div>
    </div>
  );
}
