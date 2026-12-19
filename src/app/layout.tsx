import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Shell } from "@/components/client-bits";
import { SiteFooter } from "@/components/buyer-trust";
import { siteUrl } from "@/lib/seo";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  icons: { icon: [{ url: "/brand/favicon.svg", type: "image/svg+xml" }], apple: [{ url: "/brand/app-icon.svg", type: "image/svg+xml" }] },
  title: "Agent Louis — Website, WhatsApp, Social Media and Ads for local businesses",
  description: "Choose a monthly or yearly plan, build your website from a template, publish on a website link with assisted custom-domain setup, and manage Website, WhatsApp, Social Media and Ads from one dashboard.",
  openGraph: { title: "Agent Louis", description: "Website, WhatsApp, Social Media and Ads for local businesses — one dashboard.", type: "website", siteName: "Agent Louis", images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Agent Louis — Website, WhatsApp, Social Media and Ads for local businesses" }] },
  twitter: { card: "summary_large_image", title: "Agent Louis", description: "Website, WhatsApp, Social Media and Ads for local businesses — one dashboard.", images: ["/opengraph-image"] },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable}`}>
      <body className="flex min-h-screen flex-col">
        <Shell footer={<SiteFooter />}>{children}</Shell>
      </body>
    </html>
  );
}
