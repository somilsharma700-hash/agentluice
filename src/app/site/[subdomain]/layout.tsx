import type { Metadata } from "next";

/* A customer's published site carries the business's own metadata
   (page generateMetadata), not Louis Agent marketing OG/Twitter cards.
   The shell itself is bare via Shell in client-bits (route-aware). */
export const metadata: Metadata = {
  openGraph: { type: "website" },
  twitter: { card: "summary" },
};

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
