"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { LogOut } from "lucide-react";
import { buttonVariants } from "@/components/ui-primitives";
import { logoutAction } from "@/lib/actions";
export function AuthButtons({ hideHomeLink = false, compactMobile = false }: { hideHomeLink?: boolean; compactMobile?: boolean }) {
  const [role, setRole] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    fetch("/api/session").then((r) => r.json()).then((d) => setRole(d.role)).catch(() => setRole(null));
  }, []);
  if (role === undefined) return <span className="inline-block h-11 w-[7.5rem] shrink-0 sm:w-[13rem]" aria-hidden />;
  if (role) return (<span className={compactMobile ? "hidden sm:flex sm:w-[13rem] sm:shrink-0 sm:items-center sm:justify-end sm:gap-2" : "flex w-[7.5rem] shrink-0 items-center justify-end gap-1.5 sm:w-[13rem] sm:gap-2"}>
    {!hideHomeLink && <Link href={role === "ADMIN" ? "/admin" : "/dashboard"} className={buttonVariants({ variant: "ink", size: "sm", className: "px-3.5 text-[13px] sm:px-4 sm:text-sm" })}>{role === "ADMIN" ? "Admin" : "Dashboard"}</Link>}
    <form action={logoutAction}><button className={buttonVariants({ variant: "outline", size: "sm", className: "px-3 text-[13px] whitespace-nowrap sm:px-4 sm:text-sm" })}><LogOut size={14} aria-hidden />Log out</button></form>
  </span>);
  return (<span className="flex w-[7.5rem] shrink-0 items-center justify-end gap-1.5 sm:w-[13rem] sm:gap-2">
    <span className="hidden sm:contents"><Link href="/login" className={buttonVariants({ variant: "ghost", size: "sm" })}>Log in</Link></span>
    <Link href="/signup" className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-[#2563eb] px-2.5 text-[13px] min-[400px]:px-4 min-[400px]:text-sm font-semibold text-white transition hover:bg-[#1d4ed8]">Get started</Link>
  </span>);
}
