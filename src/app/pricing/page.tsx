import { redirect } from "next/navigation";

// Legacy route kept as a redirect to the current page, preserving the
// billing choice so /pricing?billing=YEARLY lands on yearly plans.
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const sp = await searchParams;
  const yearly = sp.billing?.toUpperCase() === "YEARLY";
  redirect(yearly ? "/plans?billing=YEARLY" : "/plans");
}
