import { redirect } from "next/navigation";
// Retired route (C-23): configuration lives in Settings.
export default function Page() { redirect("/admin/settings"); }
