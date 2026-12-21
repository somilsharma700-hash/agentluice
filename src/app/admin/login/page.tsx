import { redirect } from "next/navigation";
export const metadata = { title: "Admin log in — AgentLuice", robots: { index: false, follow: false } };
// Deliberate admin entry point. The admin layout/middleware guard runs
// first: signed-out visitors go to /login?next=/admin/login and land
// here after signing in; clients get the "needs the admin account"
// message; staff pass through to the panel. Public /login itself
// always lands in the client dashboard.
export default function AdminLogin() {
  redirect("/admin");
}
