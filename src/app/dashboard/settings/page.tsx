import { redirect } from "next/navigation";

// Legacy route kept as a redirect to the current page.
export default function Page() {
  redirect("/dashboard/security");
}
