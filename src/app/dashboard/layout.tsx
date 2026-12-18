import Link from "next/link";
import { requireUser } from "@/lib/auth";
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const tabs = [
    ["/dashboard", "Mera Khata"], ["/dashboard/builder", "Website Builder"],
    ["/dashboard/domains", "Website ka naam"], ["/dashboard/progress", "Kaam ki progress"],
    ["/dashboard/billing", "Bill"], ["/dashboard/settings", "Settings"],
  ];
  return (
    <div className="py-8">
      <p className="text-sm text-ink-soft">Namaste, {user.name}{user.businessName ? ` · ${user.businessName}` : ""}</p>
      <nav className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {tabs.map(([href, label]) => (
          <Link key={href} href={href} className="whitespace-nowrap rounded-full border border-line bg-white px-4 py-2 text-sm font-bold hover:border-teal-deep">{label}</Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
