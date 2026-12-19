"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { LogOut } from "lucide-react";
import { buttonVariants } from "@/components/ui-primitives";
import { logoutAction } from "@/lib/actions";
export function AuthButtons() {
  const [role, setRole] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    fetch("/api/session").then((r) => r.json()).then((d) => setRole(d.role)).catch(() => setRole(null));
  }, []);
  if (role === undefined) return <span className="inline-block h-11 w-24 shrink-0 sm:w-28" aria-hidden />;
  if (role) return (<>
    <Link href={role === "ADMIN" ? "/admin" : "/dashboard"} className={buttonVariants({ variant: "ink", size: "sm", className: "px-3.5 text-[13px] sm:px-4 sm:text-sm" })}>{role === "ADMIN" ? "Admin" : "Dashboard"}</Link>
    <form action={logoutAction}><button aria-label="Log out" className={buttonVariants({ variant: "outline", size: "sm", className: "px-3 text-[13px] sm:px-4 sm:text-sm" })}><LogOut size={14} aria-hidden /><span className="hidden sm:inline">Log out</span></button></form>
  </>);
  return (<>
    <span className="hidden sm:contents"><Link href="/login" className={buttonVariants({ variant: "ghost", size: "sm" })}>Log in</Link></span>
    <Link href="/signup" className={buttonVariants({ variant: "primary", size: "sm", className: "px-3.5 text-[13px] sm:px-4 sm:text-sm" })}>Get started</Link>
  </>);
}
