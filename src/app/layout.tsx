import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import { Shell } from "@/components/client-bits";
import { SiteFooter } from "@/components/buyer-trust";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", axes: ["opsz","SOFT","WONK"] });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? "https://agentluice.vercel.app"),
  title: "Louis Agent — Website, WhatsApp, Social Media and Ads for local businesses",
  description: "Choose a monthly or yearly plan, build your website from a template, connect your domain, and manage Website, WhatsApp, Social Media and Ads from one dashboard.",
  openGraph: { title: "Louis Agent", description: "Website, WhatsApp, Social Media and Ads for local businesses — one dashboard.", type: "website" },
  twitter: { card: "summary_large_image", title: "Louis Agent", description: "Website, WhatsApp, Social Media and Ads for local businesses — one dashboard." },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${inter.variable}`}>
      <body className="flex min-h-screen flex-col">
        <Shell footer={<SiteFooter />}>{children}</Shell>
      </body>
    </html>
  );
}
