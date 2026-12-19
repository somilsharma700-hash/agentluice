import { verifyEmailAction } from "@/lib/actions";
export const metadata = { title: "Verify email — Agent Louis", robots: { index: false, follow: false } };
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <div className="mx-auto max-w-md py-14">
      <h1 className="display-md">Verify your email</h1>
      <p className="mt-3 text-ink-soft">Press the button to confirm this email address for your Agent Louis account.</p>
      <form action={verifyEmailAction} className="mt-6">
        <input type="hidden" name="token" value={token} />
        <button className="inline-flex min-h-11 items-center justify-center rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-deep" type="submit">Verify email</button>
      </form>
    </div>
  );
}
