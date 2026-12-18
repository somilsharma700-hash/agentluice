import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const tabs = [["/admin","Overview"],["/admin/inquiries","Poochtaachh"],["/admin/orders","Orders"],["/admin/invoices","Invoices"],["/admin/clients","Clients"],["/admin/tasks","Delivery kaam"],["/admin/domains","Domain queue"],["/admin/plans","Plan keemat"],["/admin/templates","Design keemat"],["/admin/audit","Audit log"]];
  return (
    <div className="py-8">
      <p className="stamp text-brick">Admin Khata</p>
      <nav className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {tabs.map(([href,label]) => <Link key={href} href={href} className="whitespace-nowrap rounded-full border border-line bg-white px-4 py-2 text-sm font-bold hover:border-teal-deep">{label}</Link>)}
      </nav>
      {children}
    </div>
  );
}
