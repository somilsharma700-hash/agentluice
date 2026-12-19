"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Users, LifeBuoy, ScrollText, Briefcase, LayoutTemplate,
  SquareKanban, ContactRound, Settings, LogOut,
} from "lucide-react";
import { cn } from "@/components/cn";
import { logoutAction } from "@/lib/actions";

/* Role-aware nav: the server passes only the hrefs this staff role may open
   (docs/48 matrix). Hiding is presentation only — every page and action
   re-checks permission server-side. */
const ITEMS = [
  ["/admin", "Overview", LayoutDashboard, null],
  ["/admin/crm", "CRM", Briefcase, "newLeads"],
  ["/admin/clients", "Clients", ContactRound, null],
  ["/admin/delivery", "Delivery", SquareKanban, "deliveryOpen"],
  ["/admin/catalog", "Plans & Templates", LayoutTemplate, null],
  ["/admin/users", "Users", Users, null],
  ["/admin/support", "Support", LifeBuoy, "openTickets"],
  ["/admin/audit", "Audit Log", ScrollText, null],
  ["/admin/settings", "Settings", Settings, null],
] as const;

export type AdminNavCounts = { newLeads: number; openTickets: number; deliveryOpen: number };

export function AdminNav({ counts, allowed }: { counts?: AdminNavCounts; allowed?: string[] }) {
  const pathname = usePathname();
  const items = allowed ? ITEMS.filter(([href]) => allowed.includes(href)) : ITEMS;
  return (
    <nav aria-label="Admin" className="flex flex-wrap gap-1 px-2 py-2 text-sm font-medium sm:px-3">
      {items.map(([href, label, Icon, countKey]) => {
        const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
        const count = countKey && counts ? counts[countKey] : 0;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            aria-label={count > 0 ? `${label}, ${count} ${countKey === "newLeads" ? "new leads" : countKey === "openTickets" ? "open tickets" : "open delivery items"}` : undefined}
            className={cn(
              "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 whitespace-nowrap transition-colors",
              active
                ? "bg-accent-soft font-semibold text-accent-deep shadow-[inset_0_0_0_1px_rgba(37,99,235,0.18)]"
                : "text-ink-soft hover:bg-paper-deep hover:text-ink"
            )}
          >
            <Icon size={15} aria-hidden className={active ? "text-accent" : "text-ink-faint"} /> {label}
            {count > 0 && (
              <span aria-hidden className="ml-0.5 inline-flex min-w-5 items-center justify-center rounded-full bg-accent px-1.5 py-0.5 text-[11px] leading-none font-semibold text-white tabular-nums">
                {count > 99 ? "99+" : count}
              </span>
            )}
          </Link>
        );
      })}
      <form action={logoutAction} className="ml-auto">
        <button className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 py-2 whitespace-nowrap text-ink-soft transition-colors hover:bg-paper-deep hover:text-ink">
          <LogOut size={15} aria-hidden /> Log out
        </button>
      </form>
    </nav>
  );
}
