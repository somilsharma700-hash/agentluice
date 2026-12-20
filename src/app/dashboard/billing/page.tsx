import { redirect } from "next/navigation";

// Legacy route: billing now lives in the Settings Billing tab (full
// order/invoice history stays at /dashboard/orders, linked from there).
export default function Page() {
  redirect("/dashboard/settings?tab=billing");
}
