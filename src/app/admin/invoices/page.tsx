import { redirect } from "next/navigation";

// Orders & invoices live on one screen (CRM). This legacy path used to
// 404; send it to the real screen instead of a dead end. The CRM page
// itself enforces permission, so no data leaks through this redirect.
export default function Page() {
  redirect("/admin/crm?tab=orders#orders");
}
