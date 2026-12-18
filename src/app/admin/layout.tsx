import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="py-8">
      <nav className="flex gap-2 overflow-x-auto text-sm font-bold">
        {[["/admin", "Overview"], ["/admin/users", "Users"], ["/admin/workspaces", "Workspaces"], ["/admin/config", "AI Config"], ["/admin/support", "Support"], ["/admin/audit", "Audit Log"]].map(([h, t]) => (
          <Link key={h} href={h} className="whitespace-nowrap rounded-full border border-line px-3 py-1.5">{t}</Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
