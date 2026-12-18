import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import { Header, Footer } from "@/components/ui";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Louis Agent — Website, WhatsApp, Social Media and Ads for local businesses",
  description: "Choose a monthly or yearly plan, build your website from a template with AI help, connect your domain, and manage Website, WhatsApp, Social Media and Ads from one dashboard.",
  openGraph: { title: "Louis Agent", description: "Website, WhatsApp, Social Media and Ads for local businesses — one dashboard.", type: "website" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${inter.variable}`}>
      <body className="flex min-h-screen flex-col">
        <Header />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
