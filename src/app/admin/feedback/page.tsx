import { redirect } from "next/navigation";
// Retired route (C-23): no separate feedback inbox — client messages live in Support.
export default function Page() { redirect("/admin/support"); }
