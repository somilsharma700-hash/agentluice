import { requireAdmin } from "@/lib/auth";
import { AdminNav } from "@/components/admin-nav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="py-8">
      <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">Louis Agent · Admin</p>
      <div className="mt-3">
        <AdminNav />
      </div>
      {children}
    </div>
  );
}
