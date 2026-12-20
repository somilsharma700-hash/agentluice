import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings — AgentLuice" };

// Legacy route: profile/security now live in Settings tabs. Forward any
// error/notice (e.g. from account deletion) so nothing is swallowed.
export default async function Page({
  searchParams,
}: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const tab = sp.notice === "Profile saved." ? "profile" : "security";
  const q = new URLSearchParams({ tab });
  if (sp.error) q.set("error", sp.error);
  if (sp.notice) q.set("notice", sp.notice);
  redirect(`/dashboard/settings?${q.toString()}`);
}
