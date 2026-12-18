"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Users, FolderOpen, SlidersHorizontal, LifeBuoy, ScrollText, MessageSquare, Briefcase, LayoutTemplate } from "lucide-react";
import { cn } from "@/components/cn";

const ITEMS = [
  ["/admin", "Overview", LayoutDashboard],
  ["/admin/crm", "CRM", Briefcase],
  ["/admin/catalog", "Plans & Templates", LayoutTemplate],
  ["/admin/users", "Users", Users],
  ["/admin/workspaces", "Workspaces", FolderOpen],
  ["/admin/config", "AI Config", SlidersHorizontal],
  ["/admin/support", "Support", LifeBuoy],
  ["/admin/feedback", "Feedback", MessageSquare],
  ["/admin/audit", "Audit Log", ScrollText],
] as const;

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto border-b border-line pb-px text-sm font-medium">
      {ITEMS.map(([href, label, Icon]) => {
        const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 whitespace-nowrap",
              active ? "border-accent text-accent-deep" : "border-transparent text-ink-soft hover:text-ink"
            )}
          >
            <Icon size={15} aria-hidden /> {label}
          </Link>
        );
      })}
    </nav>
  );
}
