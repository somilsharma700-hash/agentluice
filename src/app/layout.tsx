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
  title: "AgentLuice — Website, WhatsApp, Social Media and Ads for local businesses",
  description: "Choose a monthly or yearly plan, build your website from a template, publish on a website link with assisted custom-domain setup, and manage Website, WhatsApp, Social Media and Ads from one dashboard.",
  openGraph: { title: "AgentLuice", description: "Website, WhatsApp, Social Media and Ads for local businesses — one dashboard.", type: "website", siteName: "AgentLuice", images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "AgentLuice — Website, WhatsApp, Social Media and Ads for local businesses" }] },
  twitter: { card: "summary_large_image", title: "AgentLuice", description: "Website, WhatsApp, Social Media and Ads for local businesses — one dashboard.", images: ["/opengraph-image"] },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable}`} suppressHydrationWarning>
      <head>
        {/* Pre-paint theme: stored choice, else system. Customer sites stay light. */}
        <script dangerouslySetInnerHTML={{ __html: `(function(){try{var p=location.pathname;if(p==="/site"||p.indexOf("/site/")===0)return;var t=localStorage.getItem("agentluice-theme");if(t!=="dark"&&t!=="light")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t;}catch(e){}})();` }} />
      </head>
      <body className="flex min-h-screen flex-col">
        <Shell footer={<SiteFooter />}>{children}</Shell>
      </body>
    </html>
  );
}
