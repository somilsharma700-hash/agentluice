import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui";

export const metadata = { title: "Page not found — AgentLuice" };

export default function NotFound() {
  return (
    <div className="relative mx-auto max-w-2xl py-12 text-center sm:py-10">
      <div className="texture-dots pointer-events-none absolute inset-0 -z-10 opacity-50 [mask-image:radial-gradient(closest-side,black,transparent)]" aria-hidden />
      <p className="eyebrow rise">Page not found</p>
      <p className="display-xl rise rise-1 mt-4 text-accent-deep" aria-hidden>404</p>
      <h1 className="display-lg rise rise-2 mt-4">This page does not exist</h1>
      <p className="lede rise rise-2 mx-auto mt-4 max-w-md">
        The link may be old, or the page may have moved.
      </p>
      <div className="rise rise-3 mt-9 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
        <Link href="/" className={buttonVariants({ size: "lg", className: "w-full sm:w-auto" })}>Go home <ArrowRight size={16} aria-hidden /></Link>
        <Link href="/plans" className={buttonVariants({ variant: "outline", size: "lg", className: "w-full sm:w-auto" })}>See plans</Link>
      </div>
    </div>
  );
}
