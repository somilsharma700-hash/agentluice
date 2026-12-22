"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard, Globe, MessageCircle, Sparkles, Megaphone, Share2,
  LayoutTemplate, Link2, Bell, ReceiptText, LifeBuoy, Settings,
  ChartColumn, Inbox, LogOut, ChevronRight, type LucideIcon,
} from "lucide-react";
import { cn } from "@/components/cn";
import { logoutAction } from "@/lib/actions";

export type DashNavItem = {
  href: string;
  label: string;
  icon: string;
  badge?: string;
  badgeTone?: "active" | "upgrade" | "warn";
};
export type DashNavSection = { title: string; items: DashNavItem[] };

const ICONS: Record<string, LucideIcon> = {
  overview: LayoutDashboard,
  website: Globe,
  whatsapp: MessageCircle,
  geo: Sparkles,
  ads: Megaphone,
  social: Share2,
  builder: LayoutTemplate,
  domain: Link2,
  notifications: Bell,
  orders: ReceiptText,
  support: LifeBuoy,
  reports: ChartColumn,
  inbox: Inbox,
  settings: Settings,
};

export const badgeCls = {
  active: "bg-success-soft text-success",
  warn: "bg-warn-soft text-warn",
  upgrade: "bg-accent-soft text-accent-deep ring-1 ring-accent-border",
} as const;

// Desktop sidebar is deep navy-blue with white text (reference navy
// sidebar, own blue family) — badges tuned for that surface. The
// mobile drawer stays light and keeps badgeCls above.
const sideBadgeCls = {
  active: "bg-success-soft text-success",
  warn: "bg-warn-soft text-warn",
  upgrade: "bg-white/10 text-accent-wash ring-1 ring-white/25",
} as const;

export function isNavActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  const base = href.split("?")[0];
  return pathname === base || pathname.startsWith(base + "/");
}

/** Desktop left sidebar nav: grouped sections, icon + label + badge,
 *  clear active state. Same data drives the mobile drawer. */
export function DashboardSidebarNav({ sections }: { sections: DashNavSection[] }) {
  const pathname = usePathname();
  const [pending, setPending] = useState<string | null>(null);
  useEffect(() => { setPending(null); }, [pathname]);
  return (
    <nav aria-label="Dashboard" className="px-2 pb-2">
      {sections.map((section) => (
        <div key={section.title} className="pt-3 first:pt-1">
          <p className="px-3 pb-1.5 text-micro font-semibold tracking-[0.08em] text-accent-border/60 uppercase">
            {section.title}
          </p>
          <ul className="space-y-0.5">
            {section.items.map((item) => {
              const Icon = ICONS[item.icon] ?? LayoutDashboard;
              const active = pending ? pending === item.href : isNavActive(pathname, item.href);
              return (
                <li key={`${section.title}-${item.label}`}>
                  <Link
                    href={item.href}
                    onClick={() => setPending(item.href)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-11 items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-colors",
                      active
                        ? "bg-accent font-semibold text-white shadow-accent"
                        : "font-medium text-accent-soft/85 hover:bg-white/10 hover:text-white"
                    )}
                  >
                    <Icon size={17} aria-hidden className={cn("shrink-0", active ? "text-white" : "text-accent-border/80")} />
                    <span className="min-w-0 flex-1 leading-tight">{item.label}</span>
                    {item.badge && (
                      <span className={cn(
                        "shrink-0 rounded-full px-1.5 py-0.5 text-micro font-semibold whitespace-nowrap tabular-nums",
                        sideBadgeCls[item.badgeTone ?? "upgrade"]
                      )}>
                        {item.badge}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <form action={logoutAction} className="mt-3 border-t border-white/15 px-1 pt-2">
        <button className="flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-accent-soft/85 hover:bg-white/10 hover:text-white">
          <LogOut size={17} aria-hidden className="text-accent-border/80" /> Log out
        </button>
      </form>
    </nav>
  );
}

/** Mobile drawer body: same sections as the desktop sidebar. */
export function DashboardDrawerNav({ sections, onNavigate }: {
  sections: DashNavSection[];
  onNavigate: () => void;
}) {
  const pathname = usePathname();
  const [pending, setPending] = useState<string | null>(null);
  useEffect(() => { setPending(null); }, [pathname]);
  return (
    <div className="px-3 pb-3">
      {sections.map((section) => (
        <div key={section.title} className="pt-3 first:pt-1">
          <p className="px-2 pb-1.5 text-micro font-semibold tracking-[0.08em] text-ink-faint uppercase">
            {section.title}
          </p>
          <ul className="space-y-0.5">
            {section.items.map((item) => {
              const Icon = ICONS[item.icon] ?? LayoutDashboard;
              const active = pending ? pending === item.href : isNavActive(pathname, item.href);
              return (
                <li key={`${section.title}-${item.label}`}>
                  <Link
                    href={item.href}
                    onClick={() => { setPending(item.href); onNavigate(); }}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-12 items-center gap-3 rounded-xl px-3 py-2.5 text-sm",
                      active ? "bg-accent-soft font-semibold text-accent-deep" : "font-medium text-ink hover:bg-surface-2"
                    )}
                  >
                    <Icon size={18} aria-hidden className={cn("shrink-0", active ? "text-accent-deep" : "text-ink-soft")} />
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    {item.badge && (
                      <span className={cn(
                        "shrink-0 rounded-full px-2.5 py-1 text-micro font-semibold whitespace-nowrap tabular-nums",
                        badgeCls[item.badgeTone ?? "upgrade"]
                      )}>
                        {item.badge}
                      </span>
                    )}
                    <ChevronRight size={15} aria-hidden className="shrink-0 text-ink-faint" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
